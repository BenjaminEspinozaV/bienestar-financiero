const db = require("../config/db");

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
        LEFT JOIN branch b ON u.branchId = b.id
        WHERE u.status <> -1
        ORDER BY u.id DESC
    `);

    return rows;
}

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
        LEFT JOIN branch b ON u.branchId = b.id
        WHERE u.id = ?
          AND u.status <> -1
        LIMIT 1
    `, [id]);

    return rows[0] || null;
}

async function getUserByIdWithPassword(id) {
    const [rows] = await db.query(`
        SELECT *
        FROM users
        WHERE id = ?
          AND status = 1
        LIMIT 1
    `, [id]);

    return rows[0] || null;
}

async function getUserByEmail(email) {
    const [rows] = await db.query(`
        SELECT
            u.*,
            b.name AS branchName,
            b.campus AS branchCampus
        FROM users u
        LEFT JOIN branch b ON u.branchId = b.id
        WHERE LOWER(TRIM(u.email)) = LOWER(TRIM(?))
          AND u.status <> -1
        LIMIT 1
    `, [email]);

    return rows[0] || null;
}

async function getUserByEmailIncludingDeleted(email) {
    const [rows] = await db.query(`
        SELECT
            u.*,
            b.name AS branchName,
            b.campus AS branchCampus
        FROM users u
        LEFT JOIN branch b ON u.branchId = b.id
        WHERE LOWER(TRIM(u.email)) = LOWER(TRIM(?))
        ORDER BY u.id ASC
        LIMIT 1
    `, [email]);

    return rows[0] || null;
}

/*
 * Comprueba si el correo pertenece a OTRA cuenta.
 * Se excluye el ID recibido para permitir que un usuario conserve
 * su propio correo al editar su perfil.
 *
 * También comprueba las cuentas eliminadas lógicamente.
 */
async function getUserByEmailExcludingId(email, excludeUserId = null) {
    let sql = `
        SELECT id, email, status
        FROM users
        WHERE LOWER(TRIM(email)) = LOWER(TRIM(?))
    `;

    const params = [email];

    if (excludeUserId !== null && excludeUserId !== undefined) {
        sql += " AND id <> ?";
        params.push(excludeUserId);
    }

    sql += " ORDER BY id ASC LIMIT 1";

    const [rows] = await db.query(sql, params);

    return rows[0] || null;
}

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

async function updateUserStatus(id, status) {
    const [result] = await db.query(`
        UPDATE users
        SET status = ?
        WHERE id = ?
          AND status <> -1
    `, [status, id]);

    return result.affectedRows;
}

async function softDeleteUser(id) {
    const [result] = await db.query(`
        UPDATE users
        SET status = -1
        WHERE id = ?
          AND status <> -1
    `, [id]);

    return result.affectedRows;
}

async function deleteUser(id) {
    const [result] = await db.query(
        "DELETE FROM users WHERE id = ?",
        [id]
    );

    return result.affectedRows;
}

/*
 * Actualiza únicamente los campos incluidos en data.
 *
 * Un campo omitido no se modifica.
 * Si branchId es null, se quita la sede.
 * Un role omitido no se convierte en NULL.
 */
async function updateBasicUser(id, data = {}) {
    const allowedFields = [
        "names",
        "surnames",
        "email",
        "role",
        "branchId"
    ];

    const assignments = [];
    const values = [];

    for (const field of allowedFields) {
        if (!Object.prototype.hasOwnProperty.call(data, field)) {
            continue;
        }

        // Nunca se debe sobrescribir accidentalmente el rol con NULL.
        if (
            field === "role" &&
            (
                data[field] === null ||
                data[field] === undefined ||
                data[field] === ""
            )
        ) {
            continue;
        }

        assignments.push(`${field} = ?`);
        values.push(data[field]);
    }

    if (assignments.length === 0) {
        return 0;
    }

    values.push(id);

    const [result] = await db.query(`
        UPDATE users
        SET ${assignments.join(", ")}
        WHERE id = ?
          AND status <> -1
    `, values);

    return result.affectedRows;
}

/*
 * Actualiza el perfil propio.
 *
 * Solo modifica nombres, apellidos y correo.
 * NO modifica role, branchId, status ni password.
 */
async function updateUserProfile(id, { names, surnames, email }) {
    const [result] = await db.query(`
        UPDATE users
        SET
            names = ?,
            surnames = ?,
            email = ?
        WHERE id = ?
          AND status = 1
    `, [
        names,
        surnames,
        email,
        id
    ]);

    return result.affectedRows;
}

async function updatePassword(id, password) {
    const [result] = await db.query(`
        UPDATE users
        SET password = ?
        WHERE id = ?
          AND status = 1
    `, [password, id]);

    return result.affectedRows;
}

async function getUserBranch(userId) {
    const [rows] = await db.query(`
        SELECT
            b.id,
            b.name,
            b.campus,
            b.status
        FROM users u
        INNER JOIN branch b ON u.branchId = b.id
        WHERE u.id = ?
          AND u.status <> -1
        LIMIT 1
    `, [userId]);

    return rows[0] || null;
}

/*
 * Se conserva por compatibilidad con otras partes del proyecto.
 * No se utiliza para bloquear asignaciones compartidas de sedes.
 */
async function getSupervisorByBranchId(
    branchId,
    excludeUserId = null
) {
    let sql = `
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
          AND status <> -1
    `;

    const params = [branchId];

    if (excludeUserId !== null && excludeUserId !== undefined) {
        sql += " AND id <> ?";
        params.push(excludeUserId);
    }

    sql += " ORDER BY id ASC LIMIT 1";

    const [rows] = await db.query(sql, params);

    return rows[0] || null;
}

/*
 * Asigna o retira la sede de un supervisor.
 *
 * Se permite que varios supervisores compartan la misma sede.
 */
async function updateUserBranch(userId, branchId) {
    const connection = await db.getConnection();

    let transactionStarted = false;

    try {
        await connection.beginTransaction();
        transactionStarted = true;

        const [userRows] = await connection.query(`
            SELECT id, role
            FROM users
            WHERE id = ?
              AND status <> -1
            FOR UPDATE
        `, [userId]);

        if (userRows.length === 0) {
            const error = new Error("Usuario no encontrado");
            error.statusCode = 404;
            throw error;
        }

        if (
            String(userRows[0].role).toUpperCase() !== "SUPERVISOR"
        ) {
            const error = new Error(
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
            normalizedBranchId = Number(branchId);

            if (
                !Number.isInteger(normalizedBranchId) ||
                normalizedBranchId <= 0
            ) {
                const error = new Error(
                    "La sede seleccionada no es válida"
                );

                error.statusCode = 400;
                throw error;
            }

            const [branchRows] = await connection.query(`
                SELECT id, status
                FROM branch
                WHERE id = ?
                FOR UPDATE
            `, [normalizedBranchId]);

            if (branchRows.length === 0) {
                const error = new Error("La sede no existe");
                error.statusCode = 404;
                throw error;
            }

            if (String(branchRows[0].status) !== "1") {
                const error = new Error(
                    "La sede seleccionada está inactiva"
                );

                error.statusCode = 400;
                throw error;
            }
        }

        const [result] = await connection.query(`
            UPDATE users
            SET branchId = ?
            WHERE id = ?
              AND role = 'SUPERVISOR'
              AND status <> -1
        `, [
            normalizedBranchId,
            userId
        ]);

        await connection.commit();
        transactionStarted = false;

        return result.affectedRows;
    } catch (error) {
        if (transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error(
                    "Error al revertir la asignación de sede:",
                    rollbackError
                );
            }
        }

        throw error;
    } finally {
        connection.release();
    }
}

async function getSurveyorsByBranch(branchId) {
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
        LEFT JOIN branch b ON u.branchId = b.id
        WHERE u.role = 'SURVEYOR'
          AND u.branchId = ?
          AND u.status <> -1
        ORDER BY u.id DESC
    `, [branchId]);

    return rows;
}

module.exports = {
    getAllUsers,
    getUserById,
    getUserByIdWithPassword,
    getUserByEmail,
    getUserByEmailIncludingDeleted,
    getUserByEmailExcludingId,
    createUser,
    updateUserStatus,
    softDeleteUser,
    deleteUser,
    updateBasicUser,
    updateUserProfile,
    updatePassword,
    getUserBranch,
    getSupervisorByBranchId,
    updateUserBranch,
    getSurveyorsByBranch
};