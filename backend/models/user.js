const db = require("../config/db");


/*
 * =========================================
 * OBTENER TODOS LOS USUARIOS
 * =========================================
 */

async function getAllUsers() {

    const [rows] = await db.query(`
        SELECT
            u.id,
            u.names,
            u.surnames,
            u.role,
            u.email,
            u.status,
            u.branchId,
            b.name AS branchName,
            b.campus AS branchCampus,
            u.creationDate
        FROM users u
        LEFT JOIN branch b
            ON u.branchId = b.id
        ORDER BY u.id DESC
    `);

    return rows;
}


/*
 * =========================================
 * OBTENER USUARIO POR ID
 * =========================================
 */

async function getUserById(id) {

    const [rows] = await db.query(`
        SELECT
            u.id,
            u.names,
            u.surnames,
            u.role,
            u.email,
            u.status,
            u.branchId,
            b.name AS branchName,
            b.campus AS branchCampus,
            u.creationDate
        FROM users u
        LEFT JOIN branch b
            ON u.branchId = b.id
        WHERE u.id = ?
        LIMIT 1
    `, [id]);

    return rows[0];
}


/*
 * =========================================
 * USUARIO + PASSWORD
 * =========================================
 */

async function getUserByIdWithPassword(id) {

    const [rows] = await db.query(`
        SELECT *
        FROM users
        WHERE id = ?
        LIMIT 1
    `, [id]);

    return rows[0];
}


/*
 * =========================================
 * OBTENER POR EMAIL
 * =========================================
 */

async function getUserByEmail(email) {

    const [rows] = await db.query(`
        SELECT
            u.*,
            b.name AS branchName,
            b.campus AS branchCampus
        FROM users u
        LEFT JOIN branch b
            ON u.branchId = b.id
        WHERE u.email = ?
        LIMIT 1
    `, [email]);

    return rows[0];
}


/*
 * =========================================
 * CREAR USUARIO
 * =========================================
 */

async function createUser(
    names,
    surnames,
    role,
    email,
    password,
    status,
    branchId = null
) {

    const [result] = await db.query(`
        INSERT INTO users (
            names,
            surnames,
            role,
            email,
            password,
            status,
            branchId
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
        names,
        surnames,
        role,
        email,
        password,
        status,
        branchId
    ]);

    return result.insertId;
}


/*
 * =========================================
 * ESTADO
 * =========================================
 */

async function updateUserStatus(id, status) {

    const [result] = await db.query(`
        UPDATE users
        SET status = ?
        WHERE id = ?
    `, [
        status,
        id
    ]);

    return result.affectedRows;
}


/*
 * =========================================
 * ELIMINAR
 * =========================================
 */

async function deleteUser(id) {

    const [result] = await db.query(`
        DELETE FROM users
        WHERE id = ?
    `, [id]);

    return result.affectedRows;
}


/*
 * =========================================
 * CAMBIAR PASSWORD
 * =========================================
 */

async function updatePassword(id, password) {

    const [result] = await db.query(`
        UPDATE users
        SET password = ?
        WHERE id = ?
    `, [
        password,
        id
    ]);

    return result.affectedRows;
}


/*
 * =========================================
 * OBTENER SEDE DEL USUARIO
 * =========================================
 */

async function getUserBranch(userId) {

    const [rows] = await db.query(`
        SELECT
            b.id,
            b.name,
            b.campus,
            b.status
        FROM users u
        INNER JOIN branch b
            ON u.branchId = b.id
        WHERE u.id = ?
        LIMIT 1
    `, [userId]);

    return rows[0];
}


/*
 * =========================================
 * SUPERVISOR QUE TIENE UNA SEDE
 * =========================================
 */

async function getSupervisorByBranchId(branchId) {

    const [rows] = await db.query(`
        SELECT
            id,
            names,
            surnames,
            role,
            email,
            status,
            branchId
        FROM users
        WHERE role = 'SUPERVISOR'
          AND branchId = ?
        LIMIT 1
    `, [branchId]);

    return rows[0];
}


/*
 * =========================================
 * ACTUALIZAR SEDE DEL SUPERVISOR
 *
 * users.branchId es la única relación
 * utilizada para determinar la sede.
 *
 * =========================================
 */

async function updateUserBranch(
    userId,
    branchId
) {

    const connection =
        await db.getConnection();

    try {

        await connection.beginTransaction();


        const [userRows] =
            await connection.query(`
                SELECT
                    id,
                    role
                FROM users
                WHERE id = ?
                FOR UPDATE
            `, [userId]);


        if (userRows.length === 0) {

            const error =
                new Error(
                    "Usuario no encontrado"
                );

            error.statusCode = 404;

            throw error;
        }


        if (
            String(userRows[0].role)
                .toUpperCase() !== "SUPERVISOR"
        ) {

            const error =
                new Error(
                    "Solo se puede asignar una sede a un supervisor"
                );

            error.statusCode = 400;

            throw error;
        }


        let normalizedBranchId = null;


        if (
            branchId !== null &&
            branchId !== undefined &&
            branchId !== ""
        ) {

            normalizedBranchId =
                Number(branchId);


            if (
                !Number.isInteger(
                    normalizedBranchId
                ) ||
                normalizedBranchId <= 0
            ) {

                const error =
                    new Error(
                        "La sede seleccionada no es válida"
                    );

                error.statusCode = 400;

                throw error;
            }


            const [branchRows] =
                await connection.query(`
                    SELECT
                        id,
                        status
                    FROM branch
                    WHERE id = ?
                    FOR UPDATE
                `, [normalizedBranchId]);


            if (branchRows.length === 0) {

                const error =
                    new Error(
                        "La sede no existe"
                    );

                error.statusCode = 404;

                throw error;
            }


            if (
                String(branchRows[0].status) !== "1"
            ) {

                const error =
                    new Error(
                        "La sede seleccionada está inactiva"
                    );

                error.statusCode = 400;

                throw error;
            }


            /*
             * Si otro supervisor ya tiene
             * esta sede, se le quita.
             */

            const [otherSupervisorRows] =
                await connection.query(`
                    SELECT id
                    FROM users
                    WHERE role = 'SUPERVISOR'
                      AND branchId = ?
                      AND id <> ?
                    FOR UPDATE
                `, [
                    normalizedBranchId,
                    userId
                ]);


            if (
                otherSupervisorRows.length > 0
            ) {

                for (
                    const otherSupervisor
                    of otherSupervisorRows
                ) {

                    await connection.query(`
                        UPDATE users
                        SET branchId = NULL
                        WHERE id = ?
                    `, [
                        otherSupervisor.id
                    ]);
                }
            }
        }


        /*
         * Finalmente actualizar
         * el branchId del supervisor.
         */

        const [result] =
            await connection.query(`
                UPDATE users
                SET branchId = ?
                WHERE id = ?
                  AND role = 'SUPERVISOR'
            `, [
                normalizedBranchId,
                userId
            ]);


        await connection.commit();


        return result.affectedRows;

    } catch (error) {

        await connection.rollback();

        throw error;

    } finally {

        connection.release();
    }
}


/*
 * =========================================
 * ENCUESTADORES DE UNA SEDE
 * =========================================
 */

async function getSurveyorsByBranch(
    branchId
) {

    const [rows] = await db.query(`
        SELECT
            u.id,
            u.names,
            u.surnames,
            u.role,
            u.email,
            u.status,
            u.branchId,
            b.name AS branchName,
            b.campus AS branchCampus,
            u.creationDate
        FROM users u
        LEFT JOIN branch b
            ON u.branchId = b.id
        WHERE u.role = 'SURVEYOR'
          AND u.branchId = ?
        ORDER BY u.id DESC
    `, [branchId]);

    return rows;
}


module.exports = {
    getAllUsers,
    getUserById,
    getUserByIdWithPassword,
    getUserByEmail,
    createUser,
    updateUserStatus,
    deleteUser,
    updatePassword,
    getUserBranch,
    getSupervisorByBranchId,
    updateUserBranch,
    getSurveyorsByBranch
};