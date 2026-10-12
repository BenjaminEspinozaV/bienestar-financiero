const db = require("../config/db");

// Obtener todas las comunas
async function getAllCommunes() {
  const [rows] = await db.query(`
        SELECT
            id,
            name,
            status,
            creationDate,
            Branch_id
        FROM commune
        ORDER BY id DESC
    `);

  return rows;
}

// Obtener comuna por ID
async function getCommuneById(id) {
  const [rows] = await db.query(
    `
        SELECT
            id,
            name,
            status,
            creationDate,
            Branch_id
        FROM commune
        WHERE id = ?
    `,
    [id],
  );

  return rows[0];
}

// Obtener comunas activas de una sede específica
async function getCommunesByBranch(branchId) {
    const [rows] = await db.query(`
        SELECT
            id,
            name,
            status,
            creationDate,
            Branch_id
        FROM commune
        WHERE Branch_id = ?
        ORDER BY id DESC
    `, [branchId]);

    return rows;
}

// Crear comuna
async function createCommune(name, status, branchId) {
  const [result] = await db.query(
    `
        INSERT INTO commune (
            name,
            status,
            Branch_id
        )
        VALUES (?, ?, ?)
    `,
    [name, status, branchId],
  );

  return result.insertId;
}

// Actualizar comuna
async function updateCommune(id, name, status, branchId) {
  const [result] = await db.query(
    `
        UPDATE commune
        SET
            name = ?,
            status = ?,
            Branch_id = ?
        WHERE id = ?
    `,
    [name, status, branchId, id],
  );

  return result.affectedRows;
}

// Eliminar comuna
async function deleteCommune(id) {
  const [result] = await db.query(
    `
        DELETE FROM commune
        WHERE id = ?
    `,
    [id],
  );

  return result.affectedRows;
}

async function updateCommuneStatus(id, status) {
  await db.query("UPDATE commune SET status = ? WHERE id = ?", [status, id]);
}

module.exports = {
  getAllCommunes,
  getCommuneById,
  getCommunesByBranch,
  createCommune,
  updateCommune,
  deleteCommune,
  updateCommuneStatus,
};
