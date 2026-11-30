const db = require("../config/db");


/*
 * =========================================
 * ELIMINAR TOKENS ANTERIORES
 * =========================================
 */

async function deleteUserTokens(userId) {

    await db.query(`
        DELETE FROM password_reset_tokens
        WHERE userId = ?
    `, [userId]);
}


/*
 * =========================================
 * CREAR TOKEN
 *
 * La expiración se genera en MySQL usando
 * UTC para evitar problemas de timezone.
 * =========================================
 */

async function createToken(
    userId,
    tokenHash
) {

    const [result] = await db.query(`
        INSERT INTO password_reset_tokens (
            userId,
            tokenHash,
            expiresAt
        )
        VALUES (
            ?,
            ?,
            DATE_ADD(
                UTC_TIMESTAMP(),
                INTERVAL 15 MINUTE
            )
        )
    `, [
        userId,
        tokenHash
    ]);

    return result.insertId;
}


/*
 * =========================================
 * OBTENER TOKEN VÁLIDO
 * =========================================
 */

async function getValidToken(
    tokenHash
) {

    const [rows] = await db.query(`
        SELECT
            id,
            userId,
            expiresAt,
            used
        FROM password_reset_tokens
        WHERE tokenHash = ?
          AND used = 0
          AND expiresAt > UTC_TIMESTAMP()
        LIMIT 1
    `, [tokenHash]);

    return rows[0];
}


/*
 * =========================================
 * MARCAR USADO
 * =========================================
 */

async function markAsUsed(id) {

    await db.query(`
        UPDATE password_reset_tokens
        SET used = 1
        WHERE id = ?
    `, [id]);
}


module.exports = {
    deleteUserTokens,
    createToken,
    getValidToken,
    markAsUsed
};