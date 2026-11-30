const db = require("../config/db");

async function createFile(url, name, type, uploadedBy) {
  const [result] = await db.query(
    `
        INSERT INTO file
        (
            URL,
            name,
            type,
            uploadedDate,
            uploadedBy
        )
        VALUES
        (
            ?,
            ?,
            ?,
            NOW(),
            ?
        )
    `,
    [url, name, type, uploadedBy],
  );

  return result.insertId;
}

async function getHistorialArchivos() {
  const [rows] = await db.query(`
        SELECT
            f.id,
            f.URL,
            f.name,
            f.type,
            f.uploadedDate,
            u.id AS userId,
            CONCAT(u.names, ' ', u.surnames) AS usuario
        FROM file f
        LEFT JOIN users u
            ON u.id = f.uploadedBy
        WHERE f.type = 'ICA'
        ORDER BY f.uploadedDate DESC
    `);

  return rows;
}

async function getFileById(id) {
  const [rows] = await db.query(
    `SELECT id, URL, name, type, uploadedDate
     FROM file
     WHERE id = ?
     LIMIT 1`,
    [id],
  );

  return rows[0];
}

module.exports = {
  createFile,
  getHistorialArchivos,
  getFileById
};
