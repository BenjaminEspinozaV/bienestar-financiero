const db = require("../config/db");
const icaQuestionsModel = require("../models/icaQuestions");
const ExcelJS = require("exceljs");
const fs = require("fs");

function obtenerQuarter(fecha) {
  const año = fecha.getFullYear();
  const mes = fecha.getMonth() + 1;
  const trimestre = Math.ceil(mes / 3);

  return `${año}-Q${trimestre}`;
}


async function importarEntrevistasExcel(req, res) {
  if (!req.file) {
    return res.status(400).json({
      message: "Selecciona un archivo Excel.",
    });
  }

  const connection = await db.getConnection();

  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(req.file.path);

    const sheet = workbook.getWorksheet("Datos");

    if (!sheet || sheet.rowCount < 2) {
      return res.status(400).json({
        message: "El archivo no contiene filas de datos en la hoja Datos.",
      });
    }

    const encabezados = {};

    sheet.getRow(1).eachCell((cell, colNumber) => {
      encabezados[String(cell.value || "").trim()] = colNumber;
    });

    const columnasNecesarias = [
      "p02_edad",
      "p03_sexo",
      "comuna",
      "p24_razon_otra",
    ];

    const faltantes = columnasNecesarias.filter(
      (columna) => !encabezados[columna]
    );

    if (faltantes.length) {
      return res.status(400).json({
        message: `Faltan columnas en el Excel: ${faltantes.join(", ")}`,
      });
    }

    const columnasPreguntas = [
      ...Array.from({ length: 23 }, (_, i) => ({
        columna: `p${String(i + 5).padStart(2, "0")}_`,
        preguntaId: i + 1,
      })),
      ...Array.from({ length: 5 }, (_, i) => ({
        columna: `p${String(i + 28).padStart(2, "0")}_`,
        preguntaId: i + 26,
      })),
    ];

    const [preguntasBD] = await connection.query(
      "SELECT id, answers FROM icaquestions ORDER BY id"
    );

    const idsDisponibles = new Set(
      preguntasBD.map((pregunta) => Number(pregunta.id))
    );

    const mapaPreguntas = columnasPreguntas.map((item) => {
      const nombreColumna = Object.keys(encabezados).find(
        (nombre) => nombre.startsWith(item.columna)
      );

      return {
        ...item,
        nombreColumna,
        colNumber: nombreColumna ? encabezados[nombreColumna] : null,
      };
    });

    const columnasSinCorrespondencia = mapaPreguntas
      .filter((item) => !item.colNumber || !idsDisponibles.has(item.preguntaId))
      .map((item) => item.columna);

    if (columnasSinCorrespondencia.length) {
      return res.status(400).json({
        message:
          "No se pudieron relacionar todas las columnas del Excel con las preguntas de la base de datos.",
        columnas: columnasSinCorrespondencia,
      });
    }

    const quarter = obtenerQuarter(new Date());

    const [cierre] = await connection.query(
      `SELECT COUNT(*) AS total
       FROM icadata i
       INNER JOIN commune c ON c.id = i.Commune_id
       WHERE c.Branch_id = ?
         AND i.quarter = ?
         AND i.closureStatus = 'CERRADO'`,
      [req.user.branchId, quarter]
    );

    if (Number(cierre[0].total) > 0) {
      return res.status(403).json({
        message: "El trimestre está cerrado para tu sede.",
      });
    }

    const errores = [];
    let importadas = 0;

    for (let numeroFila = 2; numeroFila <= sheet.rowCount; numeroFila++) {
      const row = sheet.getRow(numeroFila);

      if (row.values.slice(1).every((value) => value == null || value === "")) {
        continue;
      }

      try {
        const valor = (nombre) => {
          const columna = encabezados[nombre];
          if (!columna) return null;

          const cell = row.getCell(columna);
          return cell.value?.text ?? cell.value ?? null;
        };

        const edad = Number(valor("p02_edad"));
        const genero = String(valor("p03_sexo") || "").trim();
        const comunaNombre = String(valor("comuna") || "").trim();

        if (!Number.isInteger(edad) || edad < 1 || edad > 120) {
          throw new Error("Edad inválida.");
        }

        if (!genero || !comunaNombre) {
          throw new Error("Faltan género o comuna.");
        }

        const [comunasEncontradas] = await connection.query(
          `SELECT id
           FROM commune
           WHERE LOWER(TRIM(name)) = LOWER(TRIM(?))
           LIMIT 1`,
          [comunaNombre]
        );

        if (!comunasEncontradas.length) {
          throw new Error(`No existe la comuna "${comunaNombre}".`);
        }

        const comunaId = comunasEncontradas[0].id;

        const [registrosICA] = await connection.query(
          `SELECT id
           FROM icadata
           WHERE Commune_id = ? AND quarter = ?
           LIMIT 1`,
          [comunaId, quarter]
        );

        if (!registrosICA.length) {
          throw new Error(
            `No existe un registro ICA para ${comunaNombre} en ${quarter}.`
          );
        }

        const respuestas = {};

        for (const item of mapaPreguntas) {
          const cell = row.getCell(item.colNumber);
          let respuesta = cell.value?.text ?? cell.value;

          if (respuesta == null || String(respuesta).trim() === "") {
            continue;
          }

          respuesta = String(respuesta).trim();

          if (item.nombreColumna === "p24_razon_vida") {
            const razonOtra = valor("p24_razon_otra");

            respuestas[item.preguntaId] = {
              respuesta: respuesta,
              otra: razonOtra ? String(razonOtra).trim() : "",
            };

            continue;
          }

          const letras = respuesta
            .split(";")
            .map((letra) => letra.trim().toUpperCase())
            .filter(Boolean);

          const indices = letras.map((letra) => {
            if (!/^[A-Z]$/.test(letra)) {
              throw new Error(
                `Respuesta inválida en ${item.nombreColumna}: ${letra}`
              );
            }

            return letra.charCodeAt(0) - 65;
          });

          respuestas[item.preguntaId] =
            indices.length > 1 ? indices : indices[0];
        }

        const razonOtra = valor("p24_razon_otra");

        if (razonOtra && respuestas[20] !== undefined) {
          const anterior = respuestas[20];

          respuestas[20] = Array.isArray(anterior)
            ? [...anterior, String(razonOtra).trim()]
            : [anterior, String(razonOtra).trim()];
        }

        if (Object.keys(respuestas).length === 0) {
          throw new Error("La fila no contiene respuestas.");
        }

        await connection.beginTransaction();

        const calculo = calcularICA(respuestas, preguntasBD);

        const [resultado] = await connection.query(
          `INSERT INTO respondent
            (age, gender, knowledge, \`usage\`, education,
             foresight, predisposition, icaScore, education_level,
             contributes, result, fkIcaData, surveyedBy)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'No especificado', 0, ?, ?, ?)`,
          [
            edad,
            genero,
            calculo.knowledge,
            calculo.usage,
            calculo.education,
            calculo.foresight,
            calculo.predisposition,
            calculo.icaScore,
            calculo.result,
            registrosICA[0].id,
            req.user.id,
          ]
        );

        for (const [preguntaId, respuesta] of Object.entries(respuestas)) {
          await connection.query(
            `INSERT INTO respondentAnswer
             (respondent_id, question_id, response)
             VALUES (?, ?, ?)`,
            [
              resultado.insertId,
              Number(preguntaId),
              JSON.stringify(respuesta),
            ]
          );
        }

        await connection.commit();
        importadas++;
      } catch (errorFila) {
        await connection.rollback();

        errores.push({
          fila: numeroFila,
          error: errorFila.message,
        });
      }
    }

    return res.status(200).json({
      message: "Proceso de importación finalizado.",
      importadas,
      errores,
    });
  } catch (error) {
    console.error("Error al importar entrevistas:", error);

    return res.status(500).json({
      message: "No se pudo procesar el archivo Excel.",
    });
  } finally {
    connection.release();

    if (req.file?.path) {
      fs.promises.unlink(req.file.path).catch(() => { });
    }
  }
}
async function obtenerPreguntasICA(req, res) {
  try {
    const preguntas = await icaQuestionsModel.getICAQuestions();
    res.json(preguntas);
  } catch (error) {
    console.error("ERROR AL OBTENER PREGUNTAS ICA:", error);

    res.status(500).json({
      message: "Error al obtener las preguntas ICA",
    });
  }
}

async function guardarEntrevista(req, res) {
  const { edad, genero, comuna, respuestas } = req.body;

  if (!edad || !genero || !comuna || !respuestas) {
    return res.status(400).json({
      message: "Completa todos los datos de la entrevista.",
    });
  }

  const connection = await db.getConnection();

  try {
    const fechaActual = new Date();
    const quarter = obtenerQuarter(fechaActual);

    const [registros] = await connection.query(
      `SELECT id
   FROM icadata
   WHERE Commune_id = ? AND quarter = ?
   LIMIT 1`,
      [comuna, quarter],
    );

    if (registros.length === 0) {
      return res.status(400).json({
        message:
          "No existe un registro ICA para esta comuna en el trimestre actual. Registra primero los datos ICA.",
      });
    }

    const [cierre] = await connection.query(
      `SELECT COUNT(*) AS total
   FROM icadata i
   INNER JOIN commune c ON c.id = i.Commune_id
   WHERE c.Branch_id = ?
     AND i.quarter = ?
     AND i.closureStatus = 'CERRADO'`,
      [req.user.branchId, quarter],
    );

    if (Number(cierre[0].total) > 0) {
      return res.status(403).json({
        message:
          "El trimestre está cerrado para tu sede. No se pueden registrar más entrevistas.",
      });
    }

    if (registros.length === 0) {
      return res.status(400).json({
        message:
          "No existe un registro ICA para esta comuna en el trimestre actual. Registra primero los datos ICA.",
      });
    }
    if (registros[0].closureStatus === "CERRADO") {
      return res.status(403).json({
        message:
          "El trimestre está cerrado. No se pueden registrar más entrevistas.",
      });
    }
    await connection.beginTransaction();

    const [preguntasBD] = await connection.query(
      "SELECT id, answers FROM icaquestions",
    );
    const calculo = calcularICA(respuestas, preguntasBD);

    const [resultado] = await connection.query(
      `INSERT INTO respondent
   (
     age,
     gender,
     knowledge,
     \`usage\`,
     education,
     foresight,
     predisposition,
     icaScore,
     education_level,
     contributes,
     result,
     fkIcaData,
     surveyedBy
   )
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'No especificado', 0, ?, ?, ?)`,
      [
        edad,
        genero,
        calculo.knowledge,
        calculo.usage,
        calculo.education,
        calculo.foresight,
        calculo.predisposition,
        calculo.icaScore,
        calculo.result,
        registros[0].id,
        req.user.id,
      ],
    );

    const respondentId = resultado.insertId;

    for (const preguntaId of Object.keys(respuestas)) {
      await connection.query(
        `INSERT INTO respondentAnswer
     (respondent_id, question_id, response)
     VALUES (?, ?, ?)`,
        [
          respondentId,
          Number(preguntaId),
          JSON.stringify(respuestas[preguntaId]),
        ],
      );
    }

    await connection.commit();

    return res.status(201).json({
      message: "Entrevista guardada correctamente",
      respondentId,
      calculo,
    });
  } catch (error) {
    await connection.rollback();

    console.error("Error al guardar entrevista:", error);

    res.status(500).json({
      message: "Error al guardar la entrevista",
    });
  } finally {
    connection.release();
  }
}

async function obtenerMisEntrevistas(req, res) {
  try {
    const [entrevistas] = await db.query(
      `SELECT
        r.id,
        r.surveyedAt,
        r.age,
        r.gender,
        r.icaScore,
        r.result,
        c.name AS comuna,
        i.quarter
      FROM respondent r
      INNER JOIN icadata i ON r.fkIcaData = i.id
      INNER JOIN commune c ON i.Commune_id = c.id
      WHERE r.surveyedBy = ?
      ORDER BY r.id DESC`,
      [req.user.id],
    );

    const puntajes = entrevistas
      .map((entrevista) => Number(entrevista.icaScore))
      .filter((puntaje) => Number.isFinite(puntaje));

    const promedioICA =
      puntajes.length > 0
        ? Number(
          (
            puntajes.reduce((total, puntaje) => total + puntaje, 0) /
            puntajes.length
          ).toFixed(2),
        )
        : 0;

    res.json({
      totalEntrevistas: entrevistas.length,
      promedioICA,
      entrevistas,
    });
  } catch (error) {
    console.error("Error al obtener mis entrevistas:", error);

    res.status(500).json({
      message: "Error al obtener tus entrevistas",
    });
  }
}

function calcularICA(respuestas, preguntasBD) {
  const puntajes = {
    knowledge: [],
    education: [],
    foresight: [],
    usage: [],
    predisposition: [],
  };

  const reglas = {
    // Conocimiento técnico: preguntas 1 a 10
    1: { d: "knowledge", p: [100, 0, 0, 0, 0] },
    2: { d: "knowledge", p: [0, 100, 0, 0, 0, 0, 0] },
    3: { d: "knowledge", p: [100, 0, 0, 0, 0] },
    4: { d: "knowledge", p: [100, 0, 0, 0, 0] },
    5: { d: "knowledge", p: [100, 0, 0, 0, 0] },
    6: { d: "knowledge", p: [100, 0, 0, 0, 0] },
    7: { d: "knowledge", p: [100, 0, 0, 0, 0] },
    8: { d: "knowledge", p: [0, 100, 100, 0, 0, 0] },
    9: { d: "knowledge", p: [0, 0, 0, 100, 0] },
    10: { d: "knowledge", p: [0, 100, 0, 0, 0] },

    // Educación aseguradora: preguntas 11 a 13
    11: { d: "education", p: [0, 50, 60, 80, 100] },
    12: { d: "education", p: [0, 100, 40, 80, 0] },
    13: { d: "education", p: [40, 80, 100, 60, 0] },

    // Actitud de previsión: preguntas 14 a 17
    14: { d: "foresight", p: [60, 80, 100, 50, 0] },
    15: { d: "foresight", p: [0, 25, 60, 100, 30] },
    16: { d: "foresight", p: [80, 60, 40, 100, 0] },
    17: { d: "foresight", p: [0, 25, 50, 75, 100] },

    // Comportamiento seguro de vida
    18: { d: "usage", p: [100, 0] },

    // Predisposición y confianza: preguntas 19 a 23
    19: { d: "predisposition", p: [0, 25, 50, 75, 100] },
    20: { d: "predisposition", p: [50, 25, 50, 0, 25] },
    21: { d: "predisposition", p: [0, 25, 50, 75, 100] },
    22: { d: "predisposition", p: [0, 25, 50, 75, 100] },
    23: { d: "predisposition", p: [50, 50, 50, 50, 50] },

    // Preguntas nuevas: comportamiento seguro de vida
    // Estos puntajes son una propuesta inicial.
    26: { d: "usage", p: [25, 60, 100] },
    27: { d: "usage", p: [100, 50, 50, 25] },
    28: { d: "usage", p: [100, 75, 25, 0] },
    29: { d: "usage", p: [100, 100, 75, 25] },
    30: { d: "usage", p: [0, 25, 50, 75, 100] },
  };

  function normalizar(valor) {
    return String(valor)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase();
  }

  const tieneSeguro = normalizar(respuestas[18]) === "si";

  for (const pregunta of preguntasBD) {
    const regla = reglas[pregunta.id];

    if (!regla) continue;

    // Las preguntas 26 a 30 solo se puntúan
    // si la persona tiene seguro de vida.
    if (pregunta.id >= 26 && pregunta.id <= 30 && !tieneSeguro) {
      continue;
    }

    let opciones = pregunta.answers;

    if (typeof opciones === "string") {
      opciones = JSON.parse(opciones);
    }

    let respuesta = respuestas[pregunta.id];

    if (respuesta === undefined || respuesta === null) continue;

    const seleccionadas = Array.isArray(respuesta) ? respuesta : [respuesta];

    const indices = seleccionadas
      .map((valor) => {
        if (
          typeof valor === "number" &&
          valor >= 0 &&
          valor < opciones.length
        ) {
          return valor;
        }

        const texto = normalizar(valor);

        if (/^\d+$/.test(texto) && Number(texto) < opciones.length) {
          return Number(texto);
        }

        return opciones.findIndex((opcion) => normalizar(opcion) === texto);
      })
      .filter((indice) => indice >= 0);

    if (indices.length === 0) continue;

    const puntuacion = Math.max(
      ...indices.map((indice) => regla.p[indice] ?? 0),
    );

    puntajes[regla.d].push(puntuacion);
  }

  function promedio(valores) {
    if (valores.length === 0) return 0;

    return valores.reduce((total, valor) => total + valor, 0) / valores.length;
  }

  const knowledge = promedio(puntajes.knowledge);
  const education = promedio(puntajes.education);
  const foresight = promedio(puntajes.foresight);
  const usage = promedio(puntajes.usage);
  const predisposition = promedio(puntajes.predisposition);

  const icaScore =
    knowledge * 0.25 +
    education * 0.15 +
    foresight * 0.2 +
    usage * 0.2 +
    predisposition * 0.2;

  let result;

  if (icaScore < 40) {
    result = "Bajo";
  } else if (icaScore < 60) {
    result = "Medio";
  } else if (icaScore < 75) {
    result = "Alto";
  } else {
    result = "Óptimo";
  }

  return {
    knowledge: Number(knowledge.toFixed(2)),
    education: Number(education.toFixed(2)),
    foresight: Number(foresight.toFixed(2)),
    usage: Number(usage.toFixed(2)),
    predisposition: Number(predisposition.toFixed(2)),
    icaScore: Number(icaScore.toFixed(2)),
    result,
  };
}

async function obtenerEstadoCierre(req, res) {
  try {
    const branchId = req.user.branchId;

    if (!branchId) {
      return res.status(400).json({
        message: "El usuario no tiene una sede asignada.",
      });
    }

    const quarter = obtenerQuarter(new Date());

    const [resultado] = await db.query(
      `SELECT
          i.quarter,
          MAX(i.surveyGoal) AS meta,
          MAX(i.closureStatus) AS estadoCierre,
          MAX(i.closureRequestedAt) AS fechaSolicitud,
          COUNT(DISTINCT CASE
            WHEN r.icaScore IS NOT NULL THEN r.id
          END) AS totalEntrevistas
       FROM icadata i
       INNER JOIN commune c ON c.id = i.Commune_id
       LEFT JOIN respondent r ON r.fkIcaData = i.id
       WHERE c.Branch_id = ?
         AND i.quarter = ?
       GROUP BY i.quarter`,
      [branchId, quarter],
    );

    const estado =
      resultado.length > 0
        ? resultado[0]
        : {
          quarter,
          meta: 100,
          estadoCierre: "ABIERTO",
          fechaSolicitud: null,
          totalEntrevistas: 0,
        };

    return res.json({
      ...estado,
      meta: Number(estado.meta || 100),
      totalEntrevistas: Number(estado.totalEntrevistas || 0),
      puedeSolicitar:
        Number(estado.totalEntrevistas || 0) >= Number(estado.meta || 100) &&
        estado.estadoCierre !== "CERRADO" &&
        estado.estadoCierre !== "SOLICITADO",
    });
  } catch (error) {
    console.error("Error al consultar el cierre:", error);
    return res.status(500).json({
      message: "Error al consultar el progreso de entrevistas.",
    });
  }
}

async function solicitarCierre(req, res) {
  try {
    const branchId = req.user.branchId;
    const userId = req.user.id;

    if (req.user.role !== "SURVEYOR") {
      return res.status(403).json({
        message: "Solo un encuestador puede solicitar el cierre.",
      });
    }

    if (!branchId) {
      return res.status(400).json({
        message: "El usuario no tiene una sede asignada.",
      });
    }

    const quarter = obtenerQuarter(new Date());

    const [registros] = await db.query(
      `SELECT
          MAX(i.surveyGoal) AS meta,
          MAX(i.closureStatus) AS estadoCierre,
          COUNT(DISTINCT CASE
            WHEN r.icaScore IS NOT NULL THEN r.id
          END) AS totalEntrevistas
       FROM icadata i
       INNER JOIN commune c ON c.id = i.Commune_id
       LEFT JOIN respondent r ON r.fkIcaData = i.id
       WHERE c.Branch_id = ?
         AND i.quarter = ?
       GROUP BY i.quarter`,
      [branchId, quarter],
    );

    if (registros.length === 0) {
      return res.status(400).json({
        message: "No existen registros ICA para este trimestre.",
      });
    }

    const { meta, estadoCierre, totalEntrevistas } = registros[0];

    if (estadoCierre === "CERRADO") {
      return res.status(400).json({
        message: "Este trimestre ya está cerrado.",
      });
    }

    if (estadoCierre === "SOLICITADO") {
      return res.status(400).json({
        message: "Ya existe una solicitud de cierre pendiente.",
      });
    }

    if (Number(totalEntrevistas) < Number(meta || 100)) {
      return res.status(400).json({
        message: `Faltan ${Number(meta || 100) - Number(totalEntrevistas)} entrevistas para solicitar el cierre.`,
      });
    }

    await db.query(
      `UPDATE icadata i
       INNER JOIN commune c ON c.id = i.Commune_id
       SET i.closureStatus = 'SOLICITADO',
           i.closureRequestedBy = ?,
           i.closureRequestedAt = NOW(),
           i.closureApprovedBy = NULL,
           i.closureApprovedAt = NULL
       WHERE c.Branch_id = ?
         AND i.quarter = ?`,
      [userId, branchId, quarter],
    );

    return res.json({
      message: "Solicitud de cierre enviada al administrador.",
      quarter,
      estadoCierre: "SOLICITADO",
    });
  } catch (error) {
    console.error("Error al solicitar cierre:", error);
    return res.status(500).json({
      message: "Error al solicitar el cierre del trimestre.",
    });
  }
}

async function resolverCierre(req, res) {
  const { decision } = req.body;
  const userId = req.user.id;
  const branchId = req.user.branchId;

  if (req.user.role !== "SUPERVISOR") {
    return res.status(403).json({
      message: "Solo el administrador puede resolver el cierre.",
    });
  }

  if (!["APROBAR", "RECHAZAR"].includes(decision)) {
    return res.status(400).json({
      message: "La decisión debe ser APROBAR o RECHAZAR.",
    });
  }

  if (!branchId) {
    return res.status(400).json({
      message: "El administrador no tiene una sede asignada.",
    });
  }

  try {
    const quarter = obtenerQuarter(new Date());

    const nuevoEstado = decision === "APROBAR" ? "CERRADO" : "RECHAZADO";

    const [resultado] = await db.query(
      `UPDATE icadata i
       INNER JOIN commune c ON c.id = i.Commune_id
       SET i.closureStatus = ?,
           i.closureApprovedBy = ?,
           i.closureApprovedAt = NOW()
       WHERE c.Branch_id = ?
         AND i.quarter = ?
         AND i.closureStatus = 'SOLICITADO'`,
      [nuevoEstado, userId, branchId, quarter],
    );

    if (resultado.affectedRows === 0) {
      return res.status(400).json({
        message: "No hay solicitudes pendientes para este trimestre.",
      });
    }

    return res.json({
      message:
        decision === "APROBAR"
          ? "Trimestre cerrado correctamente."
          : "Solicitud rechazada. Las entrevistas pueden continuar.",
      quarter,
      estadoCierre: nuevoEstado,
    });
  } catch (error) {
    console.error("Error al resolver cierre:", error);
    return res.status(500).json({
      message: "Error al resolver la solicitud de cierre.",
    });
  }
}


async function obtenerSolicitudesCierre(req, res) {
  try {
    const branchId = req.user.branchId;

    if (req.user.role !== "SUPERVISOR") {
      return res.status(403).json({
        message: "Solo el administrador puede consultar las solicitudes."
      });
    }

    if (!branchId) {
      return res.status(400).json({
        message: "El administrador no tiene una sede asignada."
      });
    }

    const [solicitudes] = await db.query(
      `SELECT
          c.Branch_id AS branchId,
          i.quarter,
          MAX(i.closureRequestedAt) AS fechaSolicitud,
          MAX(i.closureRequestedBy) AS solicitadoPorId,
          MAX(CONCAT(u.names, ' ', u.surnames)) AS solicitadoPor,
          COUNT(DISTINCT i.Commune_id) AS totalComunas
       FROM icadata i
       INNER JOIN commune c ON c.id = i.Commune_id
       LEFT JOIN users u ON u.id = i.closureRequestedBy
       WHERE c.Branch_id = ?
         AND i.closureStatus = 'SOLICITADO'
       GROUP BY c.Branch_id, i.quarter
       ORDER BY MAX(i.closureRequestedAt) DESC`,
      [branchId]
    );

    return res.json({ solicitudes });
  } catch (error) {
    console.error("Error al consultar solicitudes de cierre:", error);

    return res.status(500).json({
      message: "Error al consultar las solicitudes de cierre."
    });
  }
}


/* =========================================================
   ADMINISTRACIÓN DE CIERRES TRIMESTRALES ICA
   ========================================================= */

function validarFormatoQuarter(quarter) {
  return /^\d{4}-Q[1-4]$/.test(String(quarter || ""));
}

function obtenerBranchId(req) {
  return Number(req.user?.branchId);
}

function obtenerUsuarioId(req) {
  // Se admiten ambos nombres por si el JWT utiliza userId.
  return Number(req.user?.id ?? req.user?.userId);
}

/**
 * Consulta el estado de un trimestre para la sede
 * del supervisor autenticado.
 *
 * GET /admin/estado-cierre?quarter=2026-Q4
 */
async function obtenerEstadoCierreAdmin(req, res) {
  try {
    const quarter = String(req.query.quarter || "").trim().toUpperCase();

    if (!validarFormatoQuarter(quarter)) {
      return res.status(400).json({
        message: "El trimestre debe tener el formato YYYY-Q1, YYYY-Q2, YYYY-Q3 o YYYY-Q4."
      });
    }

    const [rows] = await db.execute(
      `SELECT
          COUNT(DISTINCT i.id) AS totalRegistros,
          COALESCE(MAX(i.surveyGoal), 0) AS surveyGoal,
          COUNT(DISTINCT CASE
            WHEN r.icaScore IS NOT NULL THEN r.id
          END) AS totalInterviews,
          COUNT(DISTINCT CASE
            WHEN i.closureStatus = 'CERRADO' THEN i.id
          END) AS registrosCerrados,
          MAX(i.closureApprovedAt) AS closedAt,
          MAX(i.closureApprovedBy) AS closedById
       FROM icadata i
       INNER JOIN commune c ON c.id = i.Commune_id
       LEFT JOIN respondent r ON r.fkIcaData = i.id
       WHERE i.quarter = ?`,
      [quarter]
    );

    const row = rows[0];
    const totalRegistros = Number(row.totalRegistros || 0);
    const registrosCerrados = Number(row.registrosCerrados || 0);

    if (totalRegistros === 0) {
      return res.json({
        state: {
          quarter,
          status: "SIN_RECORDS",
          totalInterviews: 0,
          surveyGoal: 0,
          closedAt: null,
          closedByName: null
        }
      });
    }

    const [closedByRows] = row.closedById
      ? await db.execute(
          `SELECT names, surnames
           FROM users
           WHERE id = ?
           LIMIT 1`,
          [row.closedById]
        )
      : [[]];

    return res.json({
      state: {
        quarter,
        status: registrosCerrados === totalRegistros ? "CLOSED" : "OPEN",
        totalInterviews: Number(row.totalInterviews || 0),
        surveyGoal: Number(row.surveyGoal || 0),
        closedAt: row.closedAt || null,
        closedByName: closedByRows[0]
          ? `${closedByRows[0].names} ${closedByRows[0].surnames}`.trim()
          : null
      }
    });

  } catch (error) {
    console.error("Error consultando estado de cierre ICA:", error);

    return res.status(500).json({
      message: "Error interno al consultar el estado del trimestre."
    });
  }
}


async function cambiarEstadoTrimestre(req, res, nuevoEstado) {
  let connection;

  try {
    const userId = obtenerUsuarioId(req);
    const quarter = String(req.body.quarter || "").trim().toUpperCase();

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({
        message: "No se pudo identificar al usuario autenticado."
      });
    }

    if (!validarFormatoQuarter(quarter)) {
      return res.status(400).json({
        message: "El trimestre debe tener un formato válido, por ejemplo 2026-Q4."
      });
    }

    const isClosing = nuevoEstado === "CERRADO";
    const justification = String(req.body.justification || "").trim();

    if (!isClosing && !justification) {
      return res.status(400).json({
        message: "La justificación para reabrir el trimestre es obligatoria."
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Bloquear registros de todas las sedes para ese trimestre.
    const [records] = await connection.execute(
      `SELECT
          i.id,
          i.closureStatus,
          c.Branch_id AS branchId
       FROM icadata i
       INNER JOIN commune c ON c.id = i.Commune_id
       WHERE i.quarter = ?
       FOR UPDATE`,
      [quarter]
    );

    if (records.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "No existen registros ICA para ese trimestre en ninguna sede."
      });
    }

    const allClosed = records.every(
      record => record.closureStatus === "CERRADO"
    );

    const allOpen = records.every(
      record =>
        !record.closureStatus ||
        record.closureStatus === "ABIERTO" ||
        record.closureStatus === "RECHAZADO"
    );

    if (isClosing && allClosed) {
      await connection.rollback();

      return res.status(409).json({
        message: "El trimestre ya está cerrado en todas las sedes."
      });
    }

    if (!isClosing && allOpen) {
      await connection.rollback();

      return res.status(409).json({
        message: "El trimestre ya está abierto en todas las sedes."
      });
    }

    // Agrupar los registros por sede.
    const branchMap = new Map();

    for (const record of records) {
      const branchId = Number(record.branchId);

      if (!branchMap.has(branchId)) {
        branchMap.set(branchId, {
          records: [],
          allClosed: true,
          allOpen: true
        });
      }

      const branch = branchMap.get(branchId);
      branch.records.push(record);

      if (record.closureStatus !== "CERRADO") {
        branch.allClosed = false;
      }

      if (
        record.closureStatus &&
        !["ABIERTO", "RECHAZADO"].includes(record.closureStatus)
      ) {
        branch.allOpen = false;
      }
    }

    // Contar entrevistas por sede.
    const [countRows] = await connection.execute(
      `SELECT
          c.Branch_id AS branchId,
          COUNT(DISTINCT r.id) AS totalInterviews
       FROM icadata i
       INNER JOIN commune c ON c.id = i.Commune_id
       LEFT JOIN respondent r ON r.fkIcaData = i.id
       WHERE i.quarter = ?
         AND r.icaScore IS NOT NULL
       GROUP BY c.Branch_id`,
      [quarter]
    );

    const countMap = new Map(
      countRows.map(row => [
        Number(row.branchId),
        Number(row.totalInterviews || 0)
      ])
    );

    // Actualizar todos los registros del trimestre.
    if (isClosing) {
      await connection.execute(
        `UPDATE icadata i
         INNER JOIN commune c ON c.id = i.Commune_id
         SET
           i.closureStatus = 'CERRADO',
           i.closureApprovedBy = ?,
           i.closureApprovedAt = NOW()
         WHERE i.quarter = ?`,
        [userId, quarter]
      );
    } else {
      await connection.execute(
        `UPDATE icadata i
         INNER JOIN commune c ON c.id = i.Commune_id
         SET
           i.closureStatus = 'ABIERTO',
           i.closureRequestedBy = NULL,
           i.closureRequestedAt = NULL,
           i.closureApprovedBy = NULL,
           i.closureApprovedAt = NULL
         WHERE i.quarter = ?`,
        [quarter]
      );
    }

    // Registrar auditoría individual por cada sede.
    for (const [branchId, branch] of branchMap.entries()) {
      const previousStatus = branch.allClosed
        ? "CLOSED"
        : branch.allOpen
          ? "OPEN"
          : "MIXED";

      const newStatus = isClosing ? "CLOSED" : "OPEN";
      const surveyCount = countMap.get(branchId) || 0;

      await connection.execute(
        `INSERT INTO ica_closure_audit (
          branchId,
          quarter,
          action,
          previousStatus,
          newStatus,
          adminId,
          justification,
          surveyCount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          branchId,
          quarter,
          isClosing ? "CLOSE" : "REOPEN",
          previousStatus,
          newStatus,
          userId,
          isClosing ? null : justification,
          surveyCount
        ]
      );
    }

    await connection.commit();

    return res.json({
      message: isClosing
        ? `El trimestre ${quarter} se cerró correctamente en todas las sedes.`
        : `El trimestre ${quarter} se reabrió correctamente en todas las sedes.`,
      state: {
        quarter,
        status: isClosing ? "CLOSED" : "OPEN",
        totalBranches: branchMap.size,
        totalInterviews: countRows.reduce(
          (total, row) => total + Number(row.totalInterviews || 0),
          0
        )
      }
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Error revirtiendo la transacción:", rollbackError);
      }
    }

    console.error("Error cambiando estado del trimestre ICA:", error);

    return res.status(500).json({
      message: "Error interno al cambiar el estado del trimestre."
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
}

async function cerrarTrimestre(req, res) {
  return cambiarEstadoTrimestre(req, res, "CERRADO");
}

async function reabrirTrimestre(req, res) {
  return cambiarEstadoTrimestre(req, res, "ABIERTO");
}

async function obtenerHistorialCierre(req, res) {
  try {
    const quarter = String(req.query.quarter || "").trim().toUpperCase();

    if (!validarFormatoQuarter(quarter)) {
      return res.status(400).json({
        message: "El trimestre debe tener un formato válido."
      });
    }

    const [history] = await db.execute(
      `SELECT
          a.id,
          a.branchId,
          a.quarter,
          a.action,
          a.previousStatus,
          a.newStatus,
          a.justification,
          a.surveyCount,
          a.actedAt,
          TRIM(CONCAT(u.names, ' ', u.surnames)) AS adminName
       FROM ica_closure_audit a
       LEFT JOIN users u ON u.id = a.adminId
       WHERE a.quarter = ?
       ORDER BY a.actedAt DESC, a.id DESC`,
      [quarter]
    );

    return res.json({ history });

  } catch (error) {
    console.error("Error consultando historial de cierre ICA:", error);

    return res.status(500).json({
      message: "Error interno al consultar el historial de cierres."
    });
  }
}

module.exports = {
  obtenerPreguntasICA,
  guardarEntrevista,
  obtenerMisEntrevistas,
  calcularICA,
  obtenerEstadoCierre,
  solicitarCierre,
  resolverCierre,
  obtenerSolicitudesCierre,
  importarEntrevistasExcel,
  obtenerEstadoCierreAdmin,
  cerrarTrimestre,
  reabrirTrimestre,
  obtenerHistorialCierre
};
