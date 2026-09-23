const ExcelJS = require("exceljs");

const communeModel = require("../models/commune");
const icaDataModel = require("../models/icaData");
const icaGenderModel = require("../models/icaGender");

async function importarICA(req, res) {
  if (!req.file) {
    return res.status(400).json({
      message: "Solo se permiten archivos Excel",
    });
  }

  try {
    const workbook = new ExcelJS.Workbook();

    await workbook.xlsx.readFile(req.file.path);

    const sheet = workbook.getWorksheet(1);

    const comunas = await communeModel.getAllCommunes();

    for (let fila = 3; fila <= 8; fila++) {
      const row = sheet.getRow(fila);

      const nombreComuna = row.getCell(1).value;

      const conocimiento = parseFloat(row.getCell(2).value);

      const uso = parseFloat(row.getCell(3).value);

      const educacion = parseFloat(row.getCell(4).value);

      const prevision = parseFloat(row.getCell(5).value);

      const hombres = parseFloat(row.getCell(9).value);

      const mujeres = parseFloat(row.getCell(10).value);

      const comuna = comunas.find((c) => c.name === nombreComuna);

      if (!comuna) {
        continue;
      }

      const registroExistente =
        await icaDataModel.getICADataByCommuneAndQuarter(comuna.id, "2026-Q3");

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
          "2026-Q3",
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
          "2026-Q3",
        );

      if (generoExistente) {
        await icaGenderModel.updateICAGender(
          generoExistente.id,
          hombres,
          mujeres,
        );
      } else {
        await icaGenderModel.createICAGender(
          "2026-Q3",
          hombres,
          mujeres,
          1,
          comuna.id,
        );
      }
    }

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
    const datos = await icaDataModel.getRanking();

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

    const datos =
      await icaDataModel.getPerfilPorComuna();

    res.json(datos);

  } catch (error) {

    console.error(error);

    res.status(500).json({
      message: "Error al obtener perfil por comuna",
    });

  }
}

module.exports = {
  importarICA,
  obtenerRanking,
  obtenerPerfil,
  obtenerBrecha,
  obtenerPerfilComunas,
};
