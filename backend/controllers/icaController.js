const ExcelJS = require("exceljs");

const communeModel = require("../models/commune");
const icaDataModel = require("../models/icaData");
const icaGenderModel = require("../models/icaGender");
const fileModel = require("../models/file");
const icaQuestionsModel = require("../models/icaQuestions");
const db = require("../config/db");

function obtenerQuarter(fecha) {
  const año = fecha.getFullYear();
  const mes = fecha.getMonth() + 1;

  const trimestre = Math.ceil(mes / 3);

  return `${año}-Q${trimestre}`;
}

function calcularICA(respuestas, preguntasBD) {
  const puntajes = {
    knowledge: [],
    education: [],
    foresight: [],
    usage: [],
    predisposition: [],
  };

  // Puntaje por alternativa, empezando desde la primera opción.
  const reglas = {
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

    11: { d: "education", p: [0, 50, 60, 80, 100] },
    12: { d: "education", p: [0, 100, 40, 80, 0] },
    13: { d: "education", p: [40, 80, 100, 60, 0] },

    14: { d: "foresight", p: [60, 80, 100, 50, 0] },
    15: { d: "foresight", p: [0, 25, 60, 100, 30] },
    16: { d: "foresight", p: [80, 60, 40, 100, 0] },
    17: { d: "foresight", p: [0, 25, 50, 75, 100] },

    18: { d: "usage", p: [100, 0] },

    19: { d: "predisposition", p: [0, 25, 50, 75, 100] },
    20: { d: "predisposition", p: [50, 25, 50, 0, 25] },
    21: { d: "predisposition", p: [0, 25, 50, 75, 100] },
    22: { d: "predisposition", p: [0, 25, 50, 75, 100] },
    23: { d: "predisposition", p: [50, 50, 50, 50, 50] },
  };

  function normalizar(valor) {
    return String(valor)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase();
  }

  for (const pregunta of preguntasBD) {
    const regla = reglas[pregunta.id];
    if (!regla) continue;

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

        // También admite respuestas enviadas como índice en texto.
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
async function importarICA(req, res) {
  if (!req.file) {
    return res.status(400).json({
      message: "Solo se permiten archivos Excel",
    });
  }

  try {
    const fechaMedicion = new Date();
    const quarter = obtenerQuarter(fechaMedicion);

    console.log("Fecha de medición:", fechaMedicion);
    console.log("Quarter:", quarter);
    const workbook = new ExcelJS.Workbook();

    await workbook.xlsx.readFile(req.file.path);

    const sheet = workbook.getWorksheet(1);

    if (!sheet) {
      return res.status(400).json({
        message: "El archivo Excel no contiene una hoja válida",
      });
    }

    const comunasBD = await communeModel.getAllCommunes();
    const comunasExcel = [];

    for (let fila = 3; fila <= sheet.rowCount; fila++) {
      const row = sheet.getRow(fila);

      const nombreComuna = row.getCell(1).value;

      if (nombreComuna) {
        comunasExcel.push(nombreComuna.toString().trim());
      }
    }

    const comunasFaltantes = comunasBD.filter(
      (comuna) => !comunasExcel.includes(comuna.name.trim()),
    );

    if (comunasFaltantes.length > 0) {
      return res.status(400).json({
        message:
          "El archivo Excel no contiene todas las comunas registradas en el sistema.",
        comunasFaltantes: comunasFaltantes.map((comuna) => comuna.name),
      });
    }

    const comunasNoRegistradas = comunasExcel.filter(
      (nombreExcel) =>
        !comunasBD.some((comuna) => comuna.name.trim() === nombreExcel),
    );

    if (comunasNoRegistradas.length > 0) {
      return res.status(400).json({
        message:
          "El archivo Excel contiene comunas que no están registradas en el sistema.",
        comunasNoRegistradas,
      });
    }

    for (let fila = 3; fila <= sheet.rowCount; fila++) {
      const row = sheet.getRow(fila);

      const nombreComuna = row.getCell(1).value;

      if (!nombreComuna) {
        continue;
      }

      const conocimiento = parseFloat(row.getCell(2).value);

      const uso = parseFloat(row.getCell(3).value);

      const educacion = parseFloat(row.getCell(4).value);

      const prevision = parseFloat(row.getCell(5).value);

      const hombres = parseFloat(row.getCell(9).value);

      const mujeres = parseFloat(row.getCell(10).value);

      const comuna = comunasBD.find(
        (c) => c.name.trim() === nombreComuna.toString().trim(),
      );

      if (!comuna) {
        continue;
      }

      const registroExistente =
        await icaDataModel.getICADataByCommuneAndQuarter(comuna.id, quarter);
      if (registroExistente) {
        await icaDataModel.updateICAData(
          registroExistente.id,
          conocimiento,
          uso,
          educacion,
          prevision,
        );
      } else {
        await icaDataModel.createICAData(
          quarter,
          conocimiento,
          uso,
          educacion,
          prevision,
          comuna.id,
          1,
        );
      }

      const generoExistente =
        await icaGenderModel.getICAGenderByCommuneAndQuarter(
          comuna.id,
          quarter,
        );

      if (generoExistente) {
        await icaGenderModel.updateICAGender(
          generoExistente.id,
          hombres,
          mujeres,
        );
      } else {
        await icaGenderModel.createICAGender(
          quarter,
          hombres,
          mujeres,
          1,
          comuna.id,
        );
      }
    }

    await fileModel.createFile(
      req.file.path,
      req.file.originalname,
      "ICA",
      req.user.id,
    );

    res.json({
      message: "Datos guardados correctamente",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al importar archivo",
    });
  }
}

async function obtenerRanking(req, res) {
  try {
    const fechaActual = new Date();
    const quarter = obtenerQuarter(fechaActual);

    console.log("Quarter del ranking:", quarter);

    const datos = await icaDataModel.getRanking(quarter);

    res.json(datos);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener ranking",
    });
  }
}

async function obtenerPerfil(req, res) {
  try {
    const datos = await icaDataModel.getPerfil();

    res.json(datos);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener perfil",
    });
  }
}

async function obtenerBrecha(req, res) {
  try {
    const datos = await icaGenderModel.getBrecha();

    res.json(datos);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener brecha",
    });
  }
}

async function obtenerPerfilComunas(req, res) {
  try {
    const datos = await icaDataModel.getPerfilPorComuna();

    res.json(datos);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener perfil por comuna",
    });
  }
}

async function guardarDatosManuales(req, res) {
  try {
    const { comunas } = req.body;

    if (!comunas || comunas.length === 0) {
      return res.status(400).json({
        message: "No hay datos para guardar",
      });
    }
    const fechaMedicion = new Date();
    const quarter = obtenerQuarter(fechaMedicion);

    for (const comuna of comunas) {
      let communeId = comuna.id;

      if (!communeId) {
        if (!comuna.name || comuna.name.trim() === "") {
          continue;
        }

        communeId = await communeModel.createCommune(comuna.name, "ACTIVO", 1);
      }

      const conocimiento = Number(comuna.knowledge);
      const uso = Number(comuna.usage);
      const educacion = Number(comuna.education);
      const prevision = Number(comuna.foresight);

      const registroExistente =
        await icaDataModel.getICADataByCommuneAndQuarter(communeId, quarter);

      if (registroExistente) {
        await icaDataModel.updateICAData(
          registroExistente.id,
          conocimiento,
          uso,
          educacion,
          prevision,
        );
      } else {
        await icaDataModel.createICAData(
          quarter,
          conocimiento,
          uso,
          educacion,
          prevision,
          communeId,
          1,
        );
      }

      const hombres = Number(comuna.icaMen);
      const mujeres = Number(comuna.icaWomen);

      const generoExistente =
        await icaGenderModel.getICAGenderByCommuneAndQuarter(
          communeId,
          quarter,
        );

      if (generoExistente) {
        await icaGenderModel.updateICAGender(
          generoExistente.id,
          hombres,
          mujeres,
        );
      } else {
        await icaGenderModel.createICAGender(
          quarter,
          hombres,
          mujeres,
          1,
          communeId,
        );
      }
    }

    res.json({
      message: "Datos ICA guardados correctamente",
      quarter: quarter,
    });
  } catch (error) {
    console.error("ERROR AL GUARDAR DATOS ICA:", error);

    res.status(500).json({
      message: "Error al guardar los datos ICA",
      error: error.message,
    });
  }
}

async function obtenerHistorial(req, res) {
  try {
    const historial = await fileModel.getHistorialArchivos();

    res.json(historial);
  } catch (error) {
    console.error("ERROR AL OBTENER HISTORIAL:", error);

    res.status(500).json({
      message: "Error al obtener el historial",
    });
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
      `SELECT id FROM icadata
       WHERE Commune_id = ? AND quarter = ?
       LIMIT 1`,
      [comuna, quarter],
    );

    if (registros.length === 0) {
      connection.release();
      return res.status(400).json({
        message:
          "No existe un registro ICA para esta comuna en el trimestre actual. Registra primero los datos ICA.",
      });
    }

    await connection.beginTransaction();

    // const [resultado] = await connection.query(
    //   `INSERT INTO respondent
    //    (age, gender, fkIcaData, surveyedBy)
    //    VALUES (?, ?, ?, ?)`,
    //   [edad, genero, registros[0].id, req.user.id],
    // );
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

    res.status(201).json({
      message: "Entrevista guardada correctamente",
      respondentId: resultado.insertId,
      calculo,
    });
  } catch (error) {
    await connection.rollback();

    console.error("Error al guardar entrevista:", error);

    res.status(500).json({
      message: "Error al guardar la entrevista",
    });
  } finally {
    if (connection.connection) {
      connection.release();
    }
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

    const totalEntrevistas = entrevistas.length;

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
      totalEntrevistas,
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
module.exports = {
  importarICA,
  obtenerRanking,
  obtenerPerfil,
  obtenerBrecha,
  obtenerPerfilComunas,
  guardarDatosManuales,
  obtenerHistorial,
  obtenerPreguntasICA,
  guardarEntrevista,
  obtenerMisEntrevistas,
};
