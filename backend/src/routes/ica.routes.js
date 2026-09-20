const express = require("express");
const multer = require("multer");
const ExcelJS = require("exceljs");
const db = require("../../config/db");

const router = express.Router();

const upload = multer({
  dest: "uploads/",
});

router.post("/importar", upload.single("archivo"), async (req, res) => {
  console.log(req.file);

  const workbook = new ExcelJS.Workbook();

  await workbook.xlsx.readFile(req.file.path);

  const sheet = workbook.getWorksheet(1);

  console.log("Nombre hoja:", sheet.name);

  const [comunas] = await db.query(`
            SELECT id, name
            FROM commune
        `);

  console.log("COMUNAS MYSQL:");
  console.log(comunas);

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
      console.log(`Comuna no encontrada: ${nombreComuna}`);
      continue;
    }

    console.log({
      comuna: nombreComuna,
      comunaId: comuna.id,
      conocimiento,
      uso,
      educacion,
      prevision,
      hombres,
      mujeres,
    });

    await db.query(
      `
    INSERT INTO icadata
    (
        quarter,
        knowledge,
         \`usage\`,
        education,
        foresight,
        uploadDate,
        Commune_id,
        uploadedBy
    )
    VALUES
    (?, ?, ?, ?, ?, NOW(), ?, ?)
    `,
      ["2026-Q3", conocimiento, uso, educacion, prevision, comuna.id, 1],
    );
    await db.query(
      `
    INSERT INTO icagender
    (
        quarter,
        icaMen,
        icaWomen,
        uploadDate,
        uploadedBy,
        Commune_id
    )
    VALUES
    (?, ?, ?, NOW(), ?, ?)
    `,
      ["2026-Q3", hombres, mujeres, 1, comuna.id],
    );
  }

  res.json({
    message: "Datos guardados correctamente",
  });
});
router.get("/ranking", async (req, res) => {
  const [datos] = await db.query(`
        SELECT
            c.name,
            (
                i.knowledge +
                i.\`usage\` +
                i.education +
                i.foresight
            ) / 4 AS ica
        FROM icadata i
        INNER JOIN commune c
            ON c.id = i.Commune_id
        ORDER BY ica DESC
    `);

  res.json(datos);
});

router.get("/perfil", async (req, res) => {
  const [datos] = await db.query(`
        SELECT
            ROUND(AVG(knowledge), 2) AS conocimiento,
            ROUND(AVG(\`usage\`), 2) AS uso,
            ROUND(AVG(education), 2) AS educacion,
            ROUND(AVG(foresight), 2) AS prevision
        FROM icadata
    `);

  res.json(datos[0]);
});

router.get("/brecha", async (req, res) => {

    const [datos] = await db.query(`
        SELECT
            c.name,
            g.icaMen,
            g.icaWomen
        FROM icagender g
        INNER JOIN commune c
            ON c.id = g.Commune_id
        ORDER BY c.name
    `);

    res.json(datos);

});
module.exports = router;
