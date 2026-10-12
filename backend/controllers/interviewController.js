const db = require("../config/db");
const icaQuestionsModel = require("../models/icaQuestions");

function obtenerQuarter(fecha) {
  const año = fecha.getFullYear();
  const mes = fecha.getMonth() + 1;
  const trimestre = Math.ceil(mes / 3);

  return `${año}-Q${trimestre}`;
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


module.exports = {
  obtenerPreguntasICA,
  guardarEntrevista,
  obtenerMisEntrevistas,
  calcularICA,
  obtenerEstadoCierre,
  solicitarCierre,
  resolverCierre,
  obtenerSolicitudesCierre
};
