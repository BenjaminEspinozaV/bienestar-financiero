const db = require("../config/db");


async function createICAData(
  quarter,
  knowledge,
  usage,
  education,
  foresight,
  predisposition,
  communeId,
  uploadedBy,
  connection = db,
) {
  const [result] = await connection.query(
    `
      INSERT INTO icadata (
        quarter,
        conocimiento_tecnico,
        comportamiento_seguro_vida,
        educacion_aseguradora,
        actitud_prevision,
        predisposition,
        uploadDate,
        Commune_id,
        uploadedBy,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?, NOW(), ?, ?, ?)
    `,
    [
      quarter,
      knowledge,
      usage,
      education,
      foresight,
      predisposition,
      communeId,
      uploadedBy,
      "ACTIVO",
    ],
  );

  return result.insertId;
}

async function getICADataByCommuneAndQuarter(
  communeId,
  quarter,
  connection = db,
) {
  const [rows] = await connection.query(
    `
      SELECT id
      FROM icadata
      WHERE Commune_id = ? AND quarter = ?
      LIMIT 1
    `,
    [communeId, quarter],
  );

  return rows[0];
}

async function updateICAData(
  id,
  knowledge,
  usage,
  education,
  foresight,
  predisposition,
  connection = db,
) {
  const [result] = await connection.query(
    `
      UPDATE icadata
      SET
        conocimiento_tecnico = ?,
        comportamiento_seguro_vida = ?,
        educacion_aseguradora = ?,
        actitud_prevision = ?,
        predisposition = ?
      WHERE id = ?
    `,
    [knowledge, usage, education, foresight, predisposition, id],
  );

  return result.affectedRows;
}


async function getPerfilPorComuna() {
  const [rows] = await db.query(`
    SELECT
      c.id,
      c.name,
      ROUND(
        CASE
          WHEN r.totalEncuestas > 0
          THEN (i.conocimiento_tecnico + r.knowledge) / 2
          ELSE i.conocimiento_tecnico
        END, 2
      ) AS knowledge,
      ROUND(
        CASE
          WHEN r.totalEncuestas > 0
          THEN (i.educacion_aseguradora + r.education) / 2
          ELSE i.educacion_aseguradora
        END, 2
      ) AS education,
      ROUND(
        CASE
          WHEN r.totalEncuestas > 0
          THEN (i.actitud_prevision + r.foresight) / 2
          ELSE i.actitud_prevision
        END, 2
      ) AS foresight,
      ROUND(
        CASE
          WHEN r.totalEncuestas > 0
          THEN (i.comportamiento_seguro_vida + r.promedioUso) / 2
          ELSE i.comportamiento_seguro_vida
        END, 2
      ) AS icaUsage,
      ROUND(
        CASE
          WHEN r.totalEncuestas > 0
          THEN (i.predisposition + r.predisposition) / 2
          ELSE i.predisposition
        END, 2
      ) AS predisposition,
      g.icaMen,
      g.icaWomen
    FROM icadata i
    INNER JOIN commune c
      ON c.id = i.Commune_id
    LEFT JOIN (
      SELECT
        fkIcaData,
        COUNT(*) AS totalEncuestas,
        AVG(knowledge) AS knowledge,
        AVG(education) AS education,
        AVG(foresight) AS foresight,
        AVG(\`usage\`) AS promedioUso,
        AVG(predisposition) AS predisposition
      FROM respondent
      GROUP BY fkIcaData
    ) r ON r.fkIcaData = i.id
    LEFT JOIN icagender g
      ON g.Commune_id = i.Commune_id
      AND g.quarter = i.quarter
    WHERE c.status = 'ACTIVO'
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
            (
              CASE
                WHEN r.totalEncuestas > 0
                THEN (i.conocimiento_tecnico + r.knowledge) / 2
                ELSE i.conocimiento_tecnico
              END
            ) * 0.25
            +
            (
              CASE
                WHEN r.totalEncuestas > 0
                THEN (i.educacion_aseguradora + r.education) / 2
                ELSE i.educacion_aseguradora
              END
            ) * 0.15
            +
            (
              CASE
                WHEN r.totalEncuestas > 0
                THEN (i.actitud_prevision + r.foresight) / 2
                ELSE i.actitud_prevision
              END
            ) * 0.20
            +
            (
              CASE
                WHEN r.totalEncuestas > 0
                THEN (i.comportamiento_seguro_vida + r.promedioUso) / 2
                ELSE i.comportamiento_seguro_vida
              END
            ) * 0.20
            +
            (
              CASE
                WHEN r.totalEncuestas > 0
                THEN (i.predisposition + r.predisposition) / 2
                ELSE i.predisposition
              END
            ) * 0.20
          ),
          2
        ) AS ica
      FROM icadata i
      INNER JOIN commune c
        ON c.id = i.Commune_id
      LEFT JOIN (
        SELECT
          fkIcaData,
          COUNT(*) AS totalEncuestas,
          AVG(knowledge) AS knowledge,
          AVG(education) AS education,
          AVG(foresight) AS foresight,
          AVG(\`usage\`) AS promedioUso,
          AVG(predisposition) AS predisposition
        FROM respondent
        GROUP BY fkIcaData
      ) r
        ON r.fkIcaData = i.id
      WHERE i.quarter = ?
        AND c.status = 'ACTIVO'
      ORDER BY ica DESC
    `,
    [quarter],
  );

  return rows;
}

async function getPerfil() {
  const [rows] = await db.query(`
    SELECT
      ROUND(AVG(
        CASE
          WHEN r.knowledge IS NOT NULL
          THEN (i.conocimiento_tecnico + r.knowledge) / 2
          ELSE i.conocimiento_tecnico
        END
      ), 2) AS conocimiento,

      ROUND(AVG(
        CASE
          WHEN r.education IS NOT NULL
          THEN (i.educacion_aseguradora + r.education) / 2
          ELSE i.educacion_aseguradora
        END
      ), 2) AS educacion,

      ROUND(AVG(
        CASE
          WHEN r.foresight IS NOT NULL
          THEN (i.actitud_prevision + r.foresight) / 2
          ELSE i.actitud_prevision
        END
      ), 2) AS prevision,

      ROUND(AVG(
        CASE
          WHEN r.promedioUso IS NOT NULL
          THEN (i.comportamiento_seguro_vida + r.promedioUso) / 2
          ELSE i.comportamiento_seguro_vida
        END
      ), 2) AS uso,

      ROUND(AVG(
        CASE
          WHEN r.predisposition IS NOT NULL
          THEN (i.predisposition + r.predisposition) / 2
          ELSE i.predisposition
        END
      ), 2) AS predisposicion

    FROM icadata i

    INNER JOIN commune c
      ON c.id = i.Commune_id

    LEFT JOIN (
      SELECT
        fkIcaData,
        AVG(knowledge) AS knowledge,
        AVG(education) AS education,
        AVG(foresight) AS foresight,
        AVG(\`usage\`) AS promedioUso,
        AVG(predisposition) AS predisposition
      FROM respondent
      WHERE icaScore IS NOT NULL
      GROUP BY fkIcaData
    ) r ON r.fkIcaData = i.id

    WHERE c.status = 'ACTIVO'
      AND i.quarter = CONCAT(
        YEAR(CURDATE()),
        '-Q',
        QUARTER(CURDATE())
      )
  `);

  return rows[0];
}



module.exports = {
  createICAData,
  updateICAData,
  getICADataByCommuneAndQuarter,
  getRanking,
  getPerfil,
  getPerfilPorComuna,
};
