const db = require("../config/db");


async function getAllBranches() {

    const [rows] = await db.query(`
        SELECT
            b.id,
            b.name,
            b.campus,
            b.status,
            b.creationDate,
            b.updatedDate,
            b.managedBy,

            u.id AS supervisorId,
            u.names AS supervisorNames,
            u.surnames AS supervisorSurnames,
            u.email AS supervisorEmail

        FROM branch b

        LEFT JOIN users u
            ON b.managedBy = u.id

        ORDER BY b.id DESC
    `);

    return rows;
}


async function getBranchById(id) {

    const [rows] = await db.query(`
        SELECT
            b.id,
            b.name,
            b.campus,
            b.status,
            b.creationDate,
            b.updatedDate,
            b.managedBy,

            u.id AS supervisorId,
            u.names AS supervisorNames,
            u.surnames AS supervisorSurnames,
            u.email AS supervisorEmail

        FROM branch b

        LEFT JOIN users u
            ON b.managedBy = u.id

        WHERE b.id = ?
    `, [id]);

    return rows[0];
}


async function createBranch(
    name,
    campus,
    status,
    managedBy = null
) {

    const [result] = await db.query(`
        INSERT INTO branch (
            name,
            campus,
            status,
            managedBy
        )
        VALUES (?, ?, ?, ?)
    `, [
        name,
        campus,
        status,
        managedBy
    ]);

    return result.insertId;
}


async function updateBranch(
    id,
    name,
    campus,
    status,
    managedBy = null
) {

    const [result] = await db.query(`
        UPDATE branch
        SET
            name = ?,
            campus = ?,
            status = ?,
            managedBy = ?,
            updatedDate = CURRENT_TIMESTAMP
        WHERE id = ?
    `, [
        name,
        campus,
        status,
        managedBy,
        id
    ]);

    return result.affectedRows;
}


/*
    Asignar un supervisor a una sede
*/

async function assignSupervisor(
    branchId,
    supervisorId
) {

    const [result] = await db.query(`
        UPDATE branch
        SET
            managedBy = ?,
            updatedDate = CURRENT_TIMESTAMP
        WHERE id = ?
    `, [
        supervisorId,
        branchId
    ]);

    return result.affectedRows;
}


/*
    Quitar supervisor de una sede
    y dejar managedBy = NULL
*/

async function removeSupervisor(branchId) {

    const [result] = await db.query(`
        UPDATE branch
        SET
            managedBy = NULL,
            updatedDate = CURRENT_TIMESTAMP
        WHERE id = ?
    `, [branchId]);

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
    assignSupervisor,
    removeSupervisor,
    deleteBranch
};