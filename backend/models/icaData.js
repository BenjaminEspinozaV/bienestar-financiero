const db = require("../config/db");

async function createICAData(
  quarter,
  knowledge,
  usage,
  education,
  foresight,
  communeId,
  uploadedBy,
) {
  const [result] = await db.query(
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
        (
            ?,
            ?,
            ?,
            ?,
            ?,
            NOW(),
            ?,
            ?
        )
    `,
    [quarter, knowledge, usage, education, foresight, communeId, uploadedBy],
  );

  return result.insertId;
}
async function getPerfilPorComuna() {
  const [rows] = await db.query(`
        SELECT
            c.id,
            c.name,
            i.knowledge,
            i.usage,
            i.education,
            i.foresight,
            g.icaMen,
            g.icaWomen
        FROM icadata i
        INNER JOIN commune c
            ON c.id = i.Commune_id
        LEFT JOIN icagender g
            ON g.Commune_id = i.Commune_id
            AND g.quarter = i.quarter
        ORDER BY c.name
    `);

  return rows;
}
async function getRanking(quarter) {
  const [rows] = await db.query(
    `
        SELECT
            c.name,
            ROUND(
                (
                    i.knowledge +
                    i.\`usage\` +
                    i.education +
                    i.foresight
                ) / 4,
                2
            ) AS ica
        FROM icadata i
        INNER JOIN commune c
            ON c.id = i.Commune_id
        WHERE i.quarter = ?
        ORDER BY ica DESC
    `,
    [quarter],
  );

  return rows;
}

async function getPerfil() {
  const [rows] = await db.query(`
        SELECT
            ROUND(AVG(knowledge), 2) AS conocimiento,
            ROUND(AVG(\`usage\`), 2) AS uso,
            ROUND(AVG(education), 2) AS educacion,
            ROUND(AVG(foresight), 2) AS prevision
        FROM icadata
    `);

  return rows[0];
}

async function getICADataByCommuneAndQuarter(communeId, quarter) {
  const [rows] = await db.query(
    `
        SELECT id
        FROM icadata
        WHERE Commune_id = ?
        AND quarter = ?
    `,
    [communeId, quarter],
  );

  return rows[0];
}

async function updateICAData(id, knowledge, usage, education, foresight) {
  const [result] = await db.query(
    `
        UPDATE icadata
        SET
            knowledge = ?,
            \`usage\` = ?,
            education = ?,
            foresight = ?
        WHERE id = ?
    `,
    [knowledge, usage, education, foresight, id],
  );

  return result.affectedRows;
}

module.exports = {
  createICAData,
  updateICAData,
  getICADataByCommuneAndQuarter,
  getRanking,
  getPerfil,
  getPerfilPorComuna,
};
