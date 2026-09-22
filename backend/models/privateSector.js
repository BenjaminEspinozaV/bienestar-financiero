const db = require("../config/db");


async function getPeriods() {

    const [rows] = await db.query(`
        SELECT
            id,
            semester,
            uploadDate
        FROM privatesector
        ORDER BY uploadDate DESC, id DESC
    `);

    return rows;
}


async function getPrivateSectorBySemester(semester) {

    let sql = `
        SELECT
            id,
            semester,
            companyCount,
            ICE,
            positiveCount,
            uploadBy,
            uploadDate,
            file_id
        FROM privatesector
    `;

    const params = [];

    if (semester) {

        sql += `
            WHERE semester = ?
        `;

        params.push(semester);
    }

    sql += `
        ORDER BY uploadDate DESC, id DESC
        LIMIT 1
    `;

    const [rows] = await db.query(
        sql,
        params
    );

    return rows[0] || null;
}


async function getMacroExpectations(
    privateSectorId
) {

    const [rows] = await db.query(`
        SELECT
            id,
            name,
            \`count\` AS count,
            questionNumber
        FROM macroeconomicexpectations
        WHERE PrivateSector_id = ?
        ORDER BY
            questionNumber ASC,
            \`count\` DESC,
            id ASC
    `, [
        privateSectorId
    ]);

    return rows;
}


async function getEconomicBarriers(
    privateSectorId
) {

    const [rows] = await db.query(`
        SELECT
            id,
            name,
            \`count\` AS count
        FROM economicbarrier
        WHERE PrivateSector_id = ?
        ORDER BY
            \`count\` DESC,
            id ASC
    `, [
        privateSectorId
    ]);

    return rows;
}


async function getIceHistory() {

    const [rows] = await db.query(`
        SELECT
            id,
            semester,
            ICE,
            uploadDate
        FROM privatesector
        ORDER BY uploadDate ASC, id ASC
    `);

    return rows;
}


module.exports = {
    getPeriods,
    getPrivateSectorBySemester,
    getMacroExpectations,
    getEconomicBarriers,
    getIceHistory
};