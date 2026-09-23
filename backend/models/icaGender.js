const db = require("../config/db");

async function createICAGender(
  quarter,
  icaMen,
  icaWomen,
  uploadedBy,
  communeId,
) {
  const [result] = await db.query(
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
        (
            ?,
            ?,
            ?,
            NOW(),
            ?,
            ?
        )
    `,
    [quarter, icaMen, icaWomen, uploadedBy, communeId],
  );

  return result.insertId;
}

async function getBrecha() {
  const [rows] = await db.query(`
        SELECT
            c.name,
            g.icaMen,
            g.icaWomen
        FROM icagender g
        INNER JOIN commune c
            ON c.id = g.Commune_id
        ORDER BY c.name
    `);

  return rows;
}
async function getICAGenderByCommuneAndQuarter(communeId, quarter) {
  const [rows] = await db.query(
    `
        SELECT *
        FROM icagender
        WHERE Commune_id = ?
        AND quarter = ?
        LIMIT 1
    `,
    [communeId, quarter],
  );

  return rows[0];
}

async function updateICAGender(id, icaMen, icaWomen) {
  await db.query(
    `
        UPDATE icagender
        SET
            icaMen = ?,
            icaWomen = ?,
            uploadDate = NOW()
        WHERE id = ?
    `,
    [icaMen, icaWomen, id],
  );
}
module.exports = {
  createICAGender,
  getBrecha,
  getICAGenderByCommuneAndQuarter,
  updateICAGender,
};
