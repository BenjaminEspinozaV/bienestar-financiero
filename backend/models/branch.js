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

            u.id AS supervisorId,
            u.names AS supervisorNames,
            u.surnames AS supervisorSurnames,
            u.email AS supervisorEmail

        FROM branch b

        LEFT JOIN (
            SELECT
                branchId,
                MIN(id) AS supervisorId
            FROM users
            WHERE role = 'SUPERVISOR'
            GROUP BY branchId
        ) su ON su.branchId = b.id

        LEFT JOIN users u
            ON u.id = su.supervisorId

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

            u.id AS supervisorId,
            u.names AS supervisorNames,
            u.surnames AS supervisorSurnames,
            u.email AS supervisorEmail

        FROM branch b

        LEFT JOIN (
            SELECT
                branchId,
                MIN(id) AS supervisorId
            FROM users
            WHERE role = 'SUPERVISOR'
            GROUP BY branchId
        ) su ON su.branchId = b.id

        LEFT JOIN users u
            ON u.id = su.supervisorId

        WHERE b.id = ?
        LIMIT 1
    `, [id]);

    return rows[0];
}



async function createBranch(
    name,
    campus,
    status
) {

    const [result] = await db.query(`
        INSERT INTO branch (
            name,
            campus,
            status,
            managedBy
        )
        VALUES (?, ?, ?, NULL)
    `, [
        name,
        campus,
        status
    ]);

    return result.insertId;
}


async function updateBranch(
    id,
    name,
    campus,
    status
) {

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