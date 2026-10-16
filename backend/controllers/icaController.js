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


function obtenerNumero(valor, nombreComuna, nombreIndicador) {
  if (valor === null || valor === undefined || String(valor).trim() === "") {
    throw new Error(
      `${nombreIndicador} de la comuna ${nombreComuna} está vacío.`
    );
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero) || numero < 0 || numero > 100) {
    throw new Error(
      `${nombreIndicador} de la comuna ${nombreComuna} debe ser un número entre 0 y 100. Valor recibido: ${valor}`
    );
  }

  return numero;
}

async function importarICA(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: "Solo se permiten archivos Excel" });
  }

  let connection;
  try {
    const quarter = obtenerQuarter(new Date());
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(req.file.path);
    const sheet = workbook.getWorksheet(1);

    if (!sheet) {
      return res.status(400).json({ message: "El archivo Excel no contiene una hoja válida" });
    }

    // FASE 1: validar y preparar todas las filas antes de escribir en la BD.
    const comunasBD = await communeModel.getCommunesByBranch(1);
    const filasICA = [];
    const nombresProcesados = new Set();

    for (let fila = 6; fila <= sheet.rowCount; fila++) {
      const row = sheet.getRow(fila);
      const nombre = limpiarTexto(row.getCell(1).value);
      if (!nombre) continue;

      const nombreNormalizado = nombre.toLocaleLowerCase();
      if (nombresProcesados.has(nombreNormalizado)) continue;

      // Se conserva el comportamiento actual: omitir filas incompletas.
      let completa = true;
      for (let columna = 2; columna <= 6; columna++) {
        if (limpiarTexto(row.getCell(columna).value) === "") completa = false;
      }
      if (!completa) continue;

      const datos = {
        nombre,
        nombreNormalizado,
        conocimiento: obtenerNumero(row.getCell(2).value, nombre, "Conocimiento técnico"),
        educacion: obtenerNumero(row.getCell(3).value, nombre, "Educación aseguradora"),
        prevision: obtenerNumero(row.getCell(4).value, nombre, "Actitud de previsión"),
        uso: obtenerNumero(row.getCell(5).value, nombre, "Comportamiento seguro de vida"),
        predisposicion: obtenerNumero(row.getCell(6).value, nombre, "Predisposición"),
      };
      nombresProcesados.add(nombreNormalizado);
      filasICA.push(datos);
    }

    if (filasICA.length === 0) {
      return res.status(400).json({
        message: "No se encontraron filas ICA completas. Verifica las columnas A-F.",
      });
    }

    // Validar también la tabla de género antes de comenzar a guardar.
    const filasGenero = [];
    for (let fila = 6; fila <= sheet.rowCount; fila++) {
      const row = sheet.getRow(fila);
      const nombre = limpiarTexto(row.getCell(8).value);
      if (!nombre) continue;
      const nombreNormalizado = nombre.toLocaleLowerCase();
      if (!nombresProcesados.has(nombreNormalizado)) continue;
      if (limpiarTexto(row.getCell(9).value) === "" || limpiarTexto(row.getCell(10).value) === "") continue;
      filasGenero.push({
        nombre,
        nombreNormalizado,
        hombres: obtenerNumero(row.getCell(9).value, nombre, "ICA hombres"),
        mujeres: obtenerNumero(row.getCell(10).value, nombre, "ICA mujeres"),
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // FASE 2: guardar todo dentro de una sola transacción.
    for (const datos of filasICA) {
      let comuna = comunasBD.find(
        c => limpiarTexto(c.name).toLocaleLowerCase() === datos.nombreNormalizado
      );

      if (!comuna) {
        const id = await communeModel.createCommune(datos.nombre, "ACTIVO", 1, connection);
        comuna = { id, name: datos.nombre, status: "ACTIVO", Branch_id: 1 };
        comunasBD.push(comuna);
      } else if (comuna.status !== "ACTIVO") {
        await communeModel.updateCommune(comuna.id, comuna.name, "ACTIVO", comuna.Branch_id, connection);
        comuna.status = "ACTIVO";
      }

      const existente = await icaDataModel.getICADataByCommuneAndQuarter(comuna.id, quarter, connection);
      if (existente) {
        await icaDataModel.updateICAData(
          existente.id, datos.conocimiento, datos.uso, datos.educacion,
          datos.prevision, datos.predisposicion, connection
        );
      } else {
        await icaDataModel.createICAData(
          quarter, datos.conocimiento, datos.uso, datos.educacion,
          datos.prevision, datos.predisposicion, comuna.id, req.user.id, connection
        );
      }
    }

    const nombresEnExcel = new Set(filasICA.map(f => f.nombreNormalizado));
    for (const comuna of comunasBD) {
      const estado = nombresEnExcel.has(limpiarTexto(comuna.name).toLocaleLowerCase())
        ? "ACTIVO" : "INACTIVO";
      await communeModel.updateCommuneStatus(comuna.id, estado, connection);
      comuna.status = estado;
    }

    for (const datos of filasGenero) {
      const comuna = comunasBD.find(
        c => limpiarTexto(c.name).toLocaleLowerCase() === datos.nombreNormalizado
      );
      if (!comuna) continue;
      const existente = await icaGenderModel.getICAGenderByCommuneAndQuarter(comuna.id, quarter, connection);
      if (existente) {
        await icaGenderModel.updateICAGender(existente.id, datos.hombres, datos.mujeres, connection);
      } else {
        await icaGenderModel.createICAGender(
          quarter, datos.hombres, datos.mujeres, req.user.id, comuna.id, connection
        );
      }
    }

    await connection.commit();
    connection.release();
    connection = null;

    // El registro del archivo se hace después de confirmar los datos.
    await fileModel.createFile(req.file.path, req.file.originalname, "ICA", req.user.id);
    return res.json({
      message: "Datos guardados correctamente",
      quarter,
      comunasProcesadas: filasICA.length,
    });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch (rollbackError) {
        console.error("Error al revertir importación ICA:", rollbackError);
      }
      connection.release();
    }
    console.error("ERROR AL IMPORTAR ICA:", error);
    return res.status(400).json({
      message: "No se pudo importar el archivo ICA. No se guardaron cambios de la transacción.",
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
  let connection;
  try {
    const { comunas } = req.body;
    if (!Array.isArray(comunas) || comunas.length === 0) {
      return res.status(400).json({ message: "No hay datos para guardar" });
    }

    // Validar TODAS las comunas antes de crear o modificar registros.
    const comunasValidadas = [];
    for (const comuna of comunas) {
      const nombre = limpiarTexto(comuna.name) || "sin nombre";
      if (!comuna.id && nombre === "sin nombre") {
        return res.status(400).json({ message: "La comuna nueva debe tener nombre." });
      }

      const campos = [
        { key: "knowledge", label: "Conocimiento" },
        { key: "icaUsage", alternate: "usage", label: "Uso" },
        { key: "education", label: "Educación" },
        { key: "foresight", label: "Previsión" },
        { key: "predisposition", label: "Predisposición" },
        { key: "icaMen", label: "ICA hombres" },
        { key: "icaWomen", label: "ICA mujeres" },
      ];
      const valores = {};
      for (const campo of campos) {
        const raw = comuna[campo.key] ?? (campo.alternate ? comuna[campo.alternate] : undefined);
        if (raw === "" || raw === null || raw === undefined || !Number.isFinite(Number(raw)) || Number(raw) < 0 || Number(raw) > 100) {
          return res.status(400).json({
            message: `${campo.label} de la comuna ${nombre} debe ser un número entre 0 y 100.`,
          });
        }
        valores[campo.key] = Number(raw);
      }
      comunasValidadas.push({ ...comuna, nombre, valores });
    }

    const quarter = obtenerQuarter(new Date());
    connection = await db.getConnection();
    await connection.beginTransaction();

    for (const comuna of comunasValidadas) {
      let communeId = comuna.id;
      if (!communeId) {
        communeId = await communeModel.createCommune(comuna.nombre, "ACTIVO", 1, connection);
      }

      const v = comuna.valores;
      const existente = await icaDataModel.getICADataByCommuneAndQuarter(communeId, quarter, connection);
      if (existente) {
        await icaDataModel.updateICAData(
          existente.id, v.knowledge, v.icaUsage, v.education,
          v.foresight, v.predisposition, connection
        );
      } else {
        await icaDataModel.createICAData(
          quarter, v.knowledge, v.icaUsage, v.education, v.foresight,
          v.predisposition, communeId, req.user?.id ?? 1, connection
        );
      }

      const generoExistente = await icaGenderModel.getICAGenderByCommuneAndQuarter(communeId, quarter, connection);
      if (generoExistente) {
        await icaGenderModel.updateICAGender(generoExistente.id, v.icaMen, v.icaWomen, connection);
      } else {
        await icaGenderModel.createICAGender(
          quarter, v.icaMen, v.icaWomen, req.user?.id ?? 1, communeId, connection
        );
      }
    }

    await connection.commit();
    connection.release();
    connection = null;
    return res.json({ message: "Datos ICA guardados correctamente", quarter });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch (rollbackError) {
        console.error("Error al revertir registro manual ICA:", rollbackError);
      }
      connection.release();
    }
    console.error("ERROR AL GUARDAR DATOS ICA:", error);
    return res.status(500).json({ message: "Error al guardar los datos ICA", error: error.message });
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

    // Buscar el archivo seleccionado en la base de datos.
    const archivo = await fileModel.getFileById(id);

    if (!archivo || archivo.type !== "ICA") {
      return res.status(404).json({
        message: "No se encontró el archivo solicitado.",
      });
    }

    // Comprobar que el Excel exista dentro de uploads.
    const carpetaUploads = path.resolve(process.cwd(), "uploads");
    const rutaArchivo = path.resolve(process.cwd(), archivo.URL);

    if (
      !rutaArchivo.startsWith(carpetaUploads + path.sep) ||
      !fs.existsSync(rutaArchivo)
    ) {
      return res.status(404).json({
        message: "El archivo original ya no está disponible.",
      });
    }

    // Leer el Excel original de esta tarjeta.
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(rutaArchivo);

    // Convertir cada celda a texto compatible con CSV.
    function valorCSV(valor) {
      if (valor === null || valor === undefined) return "";

      if (valor instanceof Date) {
        valor = valor.toISOString();
      } else if (typeof valor === "object") {
        if (Array.isArray(valor.richText)) {
          valor = valor.richText.map((parte) => parte.text).join("");
        } else if ("result" in valor) {
          valor = valor.result ?? "";
        } else if ("text" in valor) {
          valor = valor.text ?? "";
        } else if ("hyperlink" in valor) {
          valor = valor.text ?? valor.hyperlink;
        } else {
          valor = JSON.stringify(valor);
        }
      }

      const texto = String(valor);
      return `"${texto.replace(/"/g, '""')}"`;
    }

    const lineas = [];

    workbook.eachSheet((hoja) => {
      // Separar las hojas en el CSV con una línea vacía
      // y un título para identificar cada una.
      if (lineas.length > 0) lineas.push("");

      lineas.push(valorCSV(hoja.name));

      hoja.eachRow({ includeEmpty: true }, (fila) => {
        const celdas = [];

        for (let columna = 1; columna <= fila.cellCount; columna++) {
          celdas.push(valorCSV(fila.getCell(columna).text || ""));
        }

        lineas.push(celdas.join(";"));
      });
    });

    const contenido = "\uFEFF" + lineas.join("\r\n");
    const nombreCSV =
      path.basename(archivo.name, path.extname(archivo.name)) + ".csv";

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(nombreCSV)}`
    );

    return res.send(contenido);
  } catch (error) {
    console.error("ERROR AL CONVERTIR ICA A CSV:", error);

    return res.status(500).json({
      message: "No fue posible convertir el Excel seleccionado a CSV.",
    });
  }
}

function valorCSV(valor) {
  if (valor === null || valor === undefined) return "";

  return `"${String(valor).replace(/"/g, '""')}"`;
}

async function descargarICA_CSV(req, res) {
  try {
    const [filas] = await db.query(`
      SELECT
        c.name AS comuna,
        d.quarter AS trimestre,
        d.conocimiento_tecnico AS conocimiento,
        d.comportamiento_seguro_vida AS comportamiento_seguro_vida,
        d.educacion_aseguradora AS educacion,
        d.actitud_prevision AS prevision,
        d.predisposition AS predisposicion,
        g.icaMen AS ica_hombres,
        g.icaWomen AS ica_mujeres
      FROM icadata d
      INNER JOIN commune c ON c.id = d.Commune_id
      LEFT JOIN icagender g
        ON g.Commune_id = d.Commune_id
        AND g.quarter = d.quarter
      ORDER BY d.quarter DESC, c.name ASC
    `);

    if (filas.length === 0) {
      return res.status(404).json({
        message: "No hay datos ICA disponibles para descargar.",
      });
    }

    const columnas = [
      ["comuna", "Comuna"],
      ["trimestre", "Trimestre"],
      ["conocimiento", "Conocimiento técnico"],
      ["comportamiento_seguro_vida", "Comportamiento seguro de vida"],
      ["educacion", "Educación aseguradora"],
      ["prevision", "Actitud de previsión"],
      ["predisposicion", "Predisposición"],
      ["ica_hombres", "ICA hombres"],
      ["ica_mujeres", "ICA mujeres"],
    ];

    const contenido = [
      columnas.map(([, titulo]) => valorCSV(titulo)).join(";"),
      ...filas.map((fila) =>
        columnas.map(([clave]) => valorCSV(fila[clave])).join(";")
      ),
    ].join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="datos_ica.csv"'
    );

    return res.send("\uFEFF" + contenido);
  } catch (error) {
    console.error("Error al generar CSV ICA:", error);

    return res.status(500).json({
      message: "No fue posible generar el CSV de datos ICA.",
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
  descargarArchivo,
  descargarICA_CSV,
};
