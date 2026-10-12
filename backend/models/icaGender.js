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
      g.quarter,

      ROUND(
        CASE
          WHEN r.totalHombres > 0
          THEN (g.icaMen + r.promedioHombres) / 2
          ELSE g.icaMen
        END,
        2
      ) AS icaMen,

      ROUND(
        CASE
          WHEN r.totalMujeres > 0
          THEN (g.icaWomen + r.promedioMujeres) / 2
          ELSE g.icaWomen
        END,
        2
      ) AS icaWomen

    FROM icagender g

    INNER JOIN commune c
      ON c.id = g.Commune_id

    LEFT JOIN (
      SELECT
        i.id AS icaDataId,

        COUNT(
          CASE WHEN LOWER(r.gender) IN ('masculino', 'hombre', 'm') 
          THEN 1 END
        ) AS totalHombres,

        AVG(
          CASE WHEN LOWER(r.gender) IN ('masculino', 'hombre', 'm')
          THEN r.icaScore END
        ) AS promedioHombres,

        COUNT(
          CASE WHEN LOWER(r.gender) IN ('femenino', 'mujer', 'f')
          THEN 1 END
        ) AS totalMujeres,

        AVG(
          CASE WHEN LOWER(r.gender) IN ('femenino', 'mujer', 'f')
          THEN r.icaScore END
        ) AS promedioMujeres

      FROM respondent r
      INNER JOIN icadata i
        ON i.id = r.fkIcaData
      WHERE r.icaScore IS NOT NULL
      GROUP BY i.id
    ) r
      ON r.icaDataId = (
        SELECT i.id
        FROM icadata i
        WHERE i.Commune_id = g.Commune_id
          AND i.quarter = g.quarter
        LIMIT 1
      )

    WHERE c.status = 'ACTIVO'
  AND g.quarter = CONCAT(
    YEAR(CURDATE()),
    '-Q',
    QUARTER(CURDATE())
  )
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
