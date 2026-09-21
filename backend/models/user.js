const db = require("../config/db");

async function getAllUsers() {
    const [rows] = await db.query(`
        SELECT
            id,
            names,
            surnames,
            role,
            email,
            status,
         
            creationDate
        FROM users
        ORDER BY id DESC
    `);

    return rows;
}

async function getUserById(id) {
    const [rows] = await db.query(`
        SELECT
            id,
            names,
            surnames,
            role,
            email,
            status,
            creationDate
        FROM users
        WHERE id = ?
    `, [id]);

    return rows[0];
}

async function getUserByEmail(email) {
    const [rows] = await db.query(`
        SELECT *
        FROM users
        WHERE email = ?
    `, [email]);

    return rows[0];
}

async function createUser(
    names,
    surnames,
    role,
    email,
    password,
    status
) {
    const [result] = await db.query(`
        INSERT INTO users (
            names,
            surnames,
            role,
            email,
            password,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `, [
        names,
        surnames,
        role,
        email,
        password,
        status
    ]);

    return result.insertId;
}
async function updateUserStatus(
    id,
    status
) {

    const [result] =
        await db.query(`
            UPDATE users
            SET status = ?
            WHERE id = ?
        `, [
            status,
            id
        ]);


    return result.affectedRows;
}
module.exports = {
    getAllUsers,
    getUserById,
    getUserByEmail,
    createUser,
    updateUserStatus
};
