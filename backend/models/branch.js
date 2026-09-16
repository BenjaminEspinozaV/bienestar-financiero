const db = require("../config/db");

 
async function getAllBranches() {
    const [rows] = await db.query(`
        SELECT
            id,
            name,
            campus,
            status,
            creationDate,
            updatedDate,
            createdBy
        FROM branch
        ORDER BY id DESC
    `);

    return rows;
}

 
async function getBranchById(id) {
    const [rows] = await db.query(`
        SELECT
            id,
            name,
            campus,
            status,
            creationDate,
            updatedDate,
            createdBy
        FROM branch
        WHERE id = ?
    `, [id]);

    return rows[0];
}

 
async function createBranch(name, campus, status, createdBy) {
    const [result] = await db.query(`
        INSERT INTO branch (
            name,
            campus,
            status,
            createdBy
        )
        VALUES (?, ?, ?, ?)
    `, [
        name,
        campus,
        status,
        createdBy
    ]);

    return result.insertId;
}

 
async function updateBranch(id, name, campus, status) {
    const [result] = await db.query(`
        UPDATE branch
        SET
            name = ?,
            campus = ?,
            status = ?,
            updatedDate = CURRENT_TIMESTAMP
        WHERE id = ?
    `, [
        name,
        campus,
        status,
        id
    ]);

    return result.affectedRows;
}

 
async function deleteBranch(id) {
    const [result] = await db.query(`
        DELETE FROM branch
        WHERE id = ?
    `, [id]);

    return result.affectedRows;
}

module.exports = {
    getAllBranches,
    getBranchById,
    createBranch,
    updateBranch,
    deleteBranch
};