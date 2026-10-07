const ExcelJS = require("exceljs");

const communeModel = require("../models/commune");
const icaDataModel = require("../models/icaData");
const icaGenderModel = require("../models/icaGender");
const fileModel = require("../models/file");

function obtenerQuarter(fecha) {
  const año = fecha.getFullYear();
  const mes = fecha.getMonth() + 1;

  const trimestre = Math.ceil(mes / 3);

  return `${año}-Q${trimestre}`;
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

module.exports = {
  importarICA,
  obtenerRanking,
  obtenerPerfil,
  obtenerBrecha,
  obtenerPerfilComunas,
  guardarDatosManuales,
  obtenerHistorial,
};
