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

async function createPrivateSector(data) {


    const [result] = await db.query(`

        INSERT INTO privatesector
        (
            semester,
            companyCount,
            ICE,
            positiveCount,
            uploadBy,
            uploadDate
        )

        VALUES (?, ?, ?, ?, ?, NOW())

    `,

    [

        data.semester,

        data.companyCount,

        data.ICE,

        data.positiveCount,

        data.uploadBy

    ]);


    return result.insertId;

}





async function createMacroExpectation(
    data
) {


    await db.query(`

        INSERT INTO macroeconomicexpectations

        (
            name,
            count,
            questionNumber,
            PrivateSector_id
        )

        VALUES (?, ?, ?, ?)

    `,

    [

        data.name,

        data.count,

        data.questionNumber,

        data.privateSectorId

    ]);


}






async function createEconomicBarrier(
    data
){


    await db.query(`

        INSERT INTO economicbarrier

        (
            name,
            count,
            PrivateSector_id
        )

        VALUES (?, ?, ?)

    `,

    [

        data.name,

        data.count,

        data.privateSectorId

    ]);


}

async function createFile(data){


    const [result] = await db.query(`

        INSERT INTO file
        (
            URL,
            name,
            type
        )

        VALUES (?,?,?)

    `,
    [

        data.URL,

        data.name,

        data.type

    ]);



    return result.insertId;

}

async function getUploadHistory(){

    const [rows] = await db.query(`

        SELECT
            id,
            name,
            type,
            uploadedDate,
            URL
        FROM file
        ORDER BY uploadedDate DESC

    `);


    return rows;

}

module.exports = {
    getPeriods,
    getPrivateSectorBySemester,
    getMacroExpectations,
    getEconomicBarriers,
    getIceHistory,
    

    createPrivateSector,
    createMacroExpectation,
    createEconomicBarrier,
    createFile,
    getUploadHistory
};