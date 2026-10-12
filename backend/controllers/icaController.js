const ExcelJS = require("exceljs");

const communeModel = require("../models/commune");
const icaDataModel = require("../models/icaData");
const icaGenderModel = require("../models/icaGender");
const fileModel = require("../models/file");
const db = require("../config/db");
const fs = require("fs");
const path = require("path");
function obtenerQuarter(fecha) {
  const año = fecha.getFullYear();
  const mes = fecha.getMonth() + 1;

  const trimestre = Math.ceil(mes / 3);

  return `${año}-Q${trimestre}`;
}

async function trimestreCerrado(branchId, quarter) {
  const [filas] = await db.query(
    `SELECT COUNT(*) AS total
     FROM icadata i
     INNER JOIN commune c ON c.id = i.Commune_id
     WHERE c.Branch_id = ?
       AND i.quarter = ?
       AND i.closureStatus = 'CERRADO'`,
    [branchId, quarter],
  );

  return Number(filas[0].total) > 0;
}

function limpiarTexto(valor) {
  if (valor === null || valor === undefined) {
    return "";
  }

  return String(valor).trim();
}

function obtenerNumero(valor) {
  if (valor === null || valor === undefined) {
    return 0;
  }

  if (typeof valor === "string" && valor.trim() === "") {
    return 0;
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    throw new Error("Hay un valor numérico inválido en el Excel");
  }

  return numero;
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

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(req.file.path);

    const sheet = workbook.getWorksheet(1);

    if (!sheet) {
      return res.status(400).json({
        message: "El archivo Excel no contiene una hoja válida",
      });
    }

    // Obtener todas las comunas, incluidas las inactivas
    const comunasBD = await communeModel.getCommunesByBranch(1);
    const comunasExcel = [];

    for (let fila = 6; fila <= sheet.rowCount; fila++) {
      const row = sheet.getRow(fila);

      const nombreComuna = limpiarTexto(row.getCell(1).value);

      if (nombreComuna === "") {
        continue;
      }

      // No guardar filas con dimensiones incompletas
      let filaCompleta = true;

      for (let columna = 2; columna <= 6; columna++) {
        if (limpiarTexto(row.getCell(columna).value) === "") {
          filaCompleta = false;
        }
      }

      if (!filaCompleta) {
        console.log("Fila ICA incompleta, se omite:", nombreComuna);
        continue;
      }

      // Evitar procesar dos veces la misma comuna en el Excel
      const nombreNormalizado = nombreComuna.toLowerCase();

      if (
        comunasExcel.some(
          (nombre) => nombre.toLowerCase() === nombreNormalizado,
        )
      ) {
        console.log("Comuna repetida en Excel, se omite:", nombreComuna);
        continue;
      }

      comunasExcel.push(nombreComuna);

      const conocimiento = obtenerNumero(row.getCell(2).value);
      const educacion = obtenerNumero(row.getCell(3).value);
      const prevision = obtenerNumero(row.getCell(4).value);
      const uso = obtenerNumero(row.getCell(5).value);
      const predisposicion = obtenerNumero(row.getCell(6).value);

      let comuna = comunasBD.find(
        (c) => limpiarTexto(c.name).toLowerCase() === nombreNormalizado,
      );

      // Crear solo si realmente no existe
      if (!comuna) {
        const communeId = await communeModel.createCommune(
          nombreComuna,
          "ACTIVO",
          1,
        );

        comuna = {
          id: communeId,
          name: nombreComuna,
          status: "ACTIVO",
          Branch_id: 1,
        };

        comunasBD.push(comuna);
      } else if (comuna.status !== "ACTIVO") {
        // Reactivar la comuna existente, sin crear otro ID
        await communeModel.updateCommune(
          comuna.id,
          comuna.name,
          "ACTIVO",
          comuna.Branch_id,
        );

        comuna.status = "ACTIVO";
      }

      // Actualizar ICA si ya existe para el periodo
      const registroExistente =
        await icaDataModel.getICADataByCommuneAndQuarter(comuna.id, quarter);

      if (registroExistente) {
        await icaDataModel.updateICAData(
          registroExistente.id,
          conocimiento,
          uso,
          educacion,
          prevision,
          predisposicion,
        );
      } else {
        await icaDataModel.createICAData(
          quarter,
          conocimiento,
          uso,
          educacion,
          prevision,
          predisposicion,
          comuna.id,
          req.user.id,
        );
      }

      console.log("ICA guardado:", comuna.name);
    }

    // No desactivar comunas si el Excel no contiene filas ICA válidas
    if (comunasExcel.length === 0) {
      return res.status(400).json({
        message:
          "No se encontraron filas ICA completas. Verifica las columnas A-F.",
      });
    }

    // =========================================
    // 2. ACTUALIZAR ESTADOS DE LAS COMUNAS
    // =========================================

    for (const comuna of comunasBD) {
      const apareceEnExcel = comunasExcel.some(
        (nombre) =>
          limpiarTexto(nombre).toLowerCase() ===
          limpiarTexto(comuna.name).toLowerCase(),
      );

      if (apareceEnExcel) {
        await communeModel.updateCommuneStatus(comuna.id, "ACTIVO");
        comuna.status = "ACTIVO";
      } else {
        await communeModel.updateCommuneStatus(comuna.id, "INACTIVO");
        comuna.status = "INACTIVO";
      }
    }

    // =========================================
    // 3. LEER LA TABLA DERECHA: ICA POR GÉNERO
    // Columnas H-J
    // =========================================

    for (let fila = 6; fila <= sheet.rowCount; fila++) {
      const row = sheet.getRow(fila);

      // H: nombre, I: hombres, J: mujeres
      const nombreComuna = limpiarTexto(row.getCell(8).value);

      if (nombreComuna === "") {
        continue;
      }

      // Ignorar comunas que no tienen una fila ICA válida
      const estaEnTablaICA = comunasExcel.some(
        (nombre) =>
          limpiarTexto(nombre).toLowerCase() === nombreComuna.toLowerCase(),
      );

      if (!estaEnTablaICA) {
        console.log(
          "Comuna de género sin fila ICA válida, se omite:",
          nombreComuna,
        );
        continue;
      }

      // No convertir celdas vacías en ceros
      if (
        limpiarTexto(row.getCell(9).value) === "" ||
        limpiarTexto(row.getCell(10).value) === ""
      ) {
        console.log("Fila de género incompleta:", nombreComuna);
        continue;
      }

      const hombres = obtenerNumero(row.getCell(9).value);
      const mujeres = obtenerNumero(row.getCell(10).value);

      const comuna = comunasBD.find(
        (c) =>
          limpiarTexto(c.name).toLowerCase() === nombreComuna.toLowerCase(),
      );

      if (!comuna) {
        console.log("Comuna de género no encontrada:", nombreComuna);
        continue;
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
          req.user.id,
          comuna.id,
        );
      }

      console.log("Género guardado:", comuna.name);
    }

    await fileModel.createFile(
      req.file.path,
      req.file.originalname,
      "ICA",
      req.user.id,
    );

    return res.json({
      message: "Datos guardados correctamente",
      quarter: quarter,
      comunasProcesadas: comunasExcel.length,
    });
  } catch (error) {
    console.error("ERROR AL IMPORTAR ICA:", error);

    return res.status(500).json({
      message: "Error al importar archivo",
      error: error.message,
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
      const uso = Number(comuna.icaUsage ?? comuna.usage);
      const educacion = Number(comuna.education);
      const prevision = Number(comuna.foresight);
      const predisposition = Number(comuna.predisposition);

      if (
        !Number.isFinite(conocimiento) ||
        !Number.isFinite(uso) ||
        !Number.isFinite(educacion) ||
        !Number.isFinite(prevision) ||
        !Number.isFinite(predisposition)
      ) {
        throw new Error(
          "Hay un valor ICA vacío o inválido en la comuna: " + comuna.name,
        );
      }
      const valores = [
        { nombre: "Conocimiento", valor: comuna.knowledge },
        { nombre: "Uso", valor: comuna.icaUsage ?? comuna.usage },
        { nombre: "Educación", valor: comuna.education },
        { nombre: "Previsión", valor: comuna.foresight },
        { nombre: "Predisposición", valor: comuna.predisposition },
        { nombre: "ICA hombres", valor: comuna.icaMen },
        { nombre: "ICA mujeres", valor: comuna.icaWomen },
      ];

      for (const campo of valores) {
        if (
          campo.valor === "" ||
          campo.valor === null ||
          campo.valor === undefined ||
          !Number.isFinite(Number(campo.valor)) ||
          Number(campo.valor) < 0 ||
          Number(campo.valor) > 100
        ) {
          return res.status(400).json({
            message:
              campo.nombre +
              " de la comuna " +
              (comuna.name || "sin nombre") +
              " debe ser un número entre 0 y 100.",
          });
        }
      }
      const registroExistente =
        await icaDataModel.getICADataByCommuneAndQuarter(communeId, quarter);

      if (registroExistente) {
        await icaDataModel.updateICAData(
          registroExistente.id,
          conocimiento,
          uso,
          educacion,
          prevision,
          Number(comuna.predisposition),
        );
      } else {
        await icaDataModel.createICAData(
          quarter,
          conocimiento,
          uso,
          educacion,
          prevision,
          Number(comuna.predisposition),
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
async function descargarArchivo(req, res) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Identificador de archivo inválido.",
      });
    }

    const archivo = await fileModel.getFileById(id);

    if (!archivo || archivo.type !== "ICA") {
      return res.status(404).json({
        message: "No se encontró el archivo solicitado.",
      });
    }

    const carpetaUploads = path.resolve(process.cwd(), "uploads");
    const rutaArchivo = path.resolve(process.cwd(), archivo.URL);

    // Impedir que la descarga salga de la carpeta uploads.
    if (
      !rutaArchivo.startsWith(carpetaUploads + path.sep) ||
      !fs.existsSync(rutaArchivo)
    ) {
      return res.status(404).json({
        message: "El archivo ya no está disponible en el servidor.",
      });
    }

    return res.download(rutaArchivo, path.basename(archivo.name));
  } catch (error) {
    console.error("ERROR AL DESCARGAR ARCHIVO ICA:", error);

    return res.status(500).json({
      message: "No fue posible descargar el archivo.",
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
  descargarArchivo
};
