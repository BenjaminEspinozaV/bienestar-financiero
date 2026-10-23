const db = require("../config/db");
const { normalizeText } = require("../utils/encoding");

async function getPeriods() {

    const [rows] = await db.query(`
        SELECT
            semester,
            MIN(id) AS id,
            MAX(uploadDate) AS uploadDate
        FROM privatesector
        GROUP BY semester
        ORDER BY
            CAST(SUBSTRING(semester, 4) AS UNSIGNED) DESC,
            CAST(SUBSTRING(semester, 2, 1) AS UNSIGNED) DESC,
            id ASC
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
        ORDER BY
            CAST(SUBSTRING(semester, 4) AS UNSIGNED) DESC,
            CAST(SUBSTRING(semester, 2, 1) AS UNSIGNED) DESC,
            id ASC
        LIMIT 1
    `;

    const [rows] = await db.query(
        sql,
        params
    );

    return rows[0] || null;
}

async function getPreviousPrivateSector(semester) {
    const match = /^S([12])\s+(\d{4})$/.exec(String(semester || ""));
    if (!match) return null;

    const selectedHalf = Number(match[1]);
    const selectedYear = Number(match[2]);
    const previousSemester = selectedHalf === 2
        ? `S1 ${selectedYear}`
        : selectedYear > 1
            ? `S2 ${selectedYear - 1}`
            : null;
    if (!previousSemester) return null;

    const [rows] = await db.query(`
        SELECT
            period.id,
            period.semester,
            period.companyCount,
            period.ICE,
            period.positiveCount
        FROM privatesector period
        INNER JOIN (
            SELECT semester, MIN(id) AS id
            FROM privatesector
            GROUP BY semester
        ) canonical ON canonical.id = period.id
        WHERE period.semester = ?
        LIMIT 1
    `, [previousSemester]);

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
            period.id,
            period.semester,
            period.ICE,
            period.uploadDate
        FROM privatesector period
        INNER JOIN (
            SELECT semester, MIN(id) AS id
            FROM privatesector
            GROUP BY semester
        ) canonical ON canonical.id = period.id
        ORDER BY
            CAST(SUBSTRING(period.semester, 4) AS UNSIGNED) ASC,
            CAST(SUBSTRING(period.semester, 2, 1) AS UNSIGNED) ASC,
            period.id ASC
    `);

    return rows;
}

function normalizeSemester(value) {
    const semester = String(value || "").trim().toUpperCase();

    if (!/^S[12]\s+\d{4}$/.test(semester)) {
        const error = new Error("El periodo debe tener el formato S1 2026 o S2 2026");
        error.statusCode = 400;
        throw error;
    }

    return semester.replace(/\s+/g, " ");
}

async function mergeDataset(data) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const semester = normalizeSemester(data.semester);
        const mode = data.mode === "replace" ? "replace" : "append";
        let fileId = data.file_id || null;

        const [existingPeriods] = await connection.query(`
            SELECT id, companyCount, ICE
            FROM privatesector
            WHERE semester = ?
            ORDER BY id ASC
            LIMIT 1
            FOR UPDATE
        `, [semester]);

        const companyCount = Number(data.companyCount);
        let privateSectorId;

        if (existingPeriods.length) {
            privateSectorId = existingPeriods[0].id;
            if (mode === "append" && data.file?.sha256) {
                const [previousUploads] = await connection.query(`
                    SELECT id
                    FROM privatesectoruploadhistory
                    WHERE PrivateSector_id = ?
                      AND status = 'OK'
                      AND details LIKE ?
                    LIMIT 1
                    FOR UPDATE
                `, [
                    privateSectorId,
                    `%"fileSha256":"${data.file.sha256}"%`
                ]);
                if (previousUploads.length > 0) {
                    const error = new Error("Este archivo ya fue cargado para este semestre.");
                    error.statusCode = 409;
                    throw error;
                }
            }

        }

        if (data.file) {
            const [fileResult] = await connection.query(`
                INSERT INTO file (URL, name, type)
                VALUES (?, ?, ?)
            `, [
                data.file.URL,
                data.file.name,
                data.file.type
            ]);
            fileId = fileResult.insertId;
        }

        if (existingPeriods.length) {
            if (mode === "replace") {
                await connection.query(`
                    UPDATE privatesector
                    SET semester = ?, companyCount = ?, ICE = ?, positiveCount = ?,
                        uploadBy = ?, uploadDate = NOW(), file_id = ?
                    WHERE id = ?
                `, [
                    semester,
                    companyCount,
                    Number(data.ICE),
                    Number(data.positiveCount),
                    data.uploadBy,
                    fileId,
                    privateSectorId
                ]);
                await connection.query(
                    "DELETE FROM macroeconomicexpectations WHERE PrivateSector_id = ?",
                    [privateSectorId]
                );
                await connection.query(
                    "DELETE FROM economicbarrier WHERE PrivateSector_id = ?",
                    [privateSectorId]
                );
            } else {
                await connection.query(`
                    UPDATE privatesector
                    SET
                        ICE = IF(
                            companyCount + ? > 0,
                            (ICE * companyCount + ? * ?) / (companyCount + ?),
                            ICE
                        ),
                        companyCount = companyCount + ?,
                        positiveCount = positiveCount + ?,
                        uploadBy = ?,
                        uploadDate = NOW(),
                        file_id = COALESCE(?, file_id)
                    WHERE id = ?
                `, [
                    companyCount,
                    Number(data.ICE),
                    companyCount,
                    companyCount,
                    companyCount,
                    Number(data.positiveCount),
                    data.uploadBy,
                    fileId,
                    privateSectorId
                ]);
            }
        } else {
            const [privateSectorResult] = await connection.query(`
                INSERT INTO privatesector
                    (semester, companyCount, ICE, positiveCount, uploadBy, uploadDate, file_id)
                VALUES (?, ?, ?, ?, ?, NOW(), ?)
            `, [
                semester,
                companyCount,
                Number(data.ICE),
                Number(data.positiveCount),
                data.uploadBy,
                fileId
            ]);
            privateSectorId = privateSectorResult.insertId;
        }

        for (const item of data.macro || []) {
            const name = normalizeText(item.name);
            const count = Number(item.count);
            const questionNumber = Number(item.questionNumber);
            const [updateResult] = await connection.query(`
                UPDATE macroeconomicexpectations
                SET \`count\` = \`count\` + ?
                WHERE PrivateSector_id = ? AND questionNumber = ? AND name = ?
                LIMIT 1
            `, [count, privateSectorId, questionNumber, name]);

            if (updateResult.affectedRows === 0) {
                const [existingExpectation] = await connection.query(`
                    SELECT id
                    FROM macroeconomicexpectations
                    WHERE PrivateSector_id = ? AND questionNumber = ? AND name = ?
                    LIMIT 1
                `, [privateSectorId, questionNumber, name]);

                if (existingExpectation.length === 0) {
                    await connection.query(`
                        INSERT INTO macroeconomicexpectations
                            (name, \`count\`, questionNumber, PrivateSector_id)
                        VALUES (?, ?, ?, ?)
                    `, [name, count, questionNumber, privateSectorId]);
                }
            }
        }

        for (const item of data.barriers || []) {
            const name = normalizeText(item.name);
            const count = Number(item.count);
            const [updateResult] = await connection.query(`
                UPDATE economicbarrier
                SET \`count\` = \`count\` + ?
                WHERE PrivateSector_id = ? AND name = ?
                LIMIT 1
            `, [count, privateSectorId, name]);

            if (updateResult.affectedRows === 0) {
                const [existingBarrier] = await connection.query(`
                    SELECT id
                    FROM economicbarrier
                    WHERE PrivateSector_id = ? AND name = ?
                    LIMIT 1
                `, [privateSectorId, name]);

                if (existingBarrier.length === 0) {
                    await connection.query(`
                        INSERT INTO economicbarrier (name, \`count\`, PrivateSector_id)
                        VALUES (?, ?, ?)
                    `, [name, count, privateSectorId]);
                }
            }
        }

        const details = JSON.stringify({
            companyCount,
            macroExpectations: (data.macro || []).length,
            barriers: (data.barriers || []).length,
            ...(data.file?.sha256 ? { fileSha256: data.file.sha256 } : {})
        });
        await connection.query(`
            INSERT INTO privatesectoruploadhistory
                (PrivateSector_id, semester, fileName, fileURL, uploadedBy, mode, status, details)
            VALUES (?, ?, ?, ?, ?, ?, 'OK', ?)
        `, [
            privateSectorId,
            semester,
            data.file ? data.file.name : null,
            data.file ? data.file.URL : null,
            data.uploadBy,
            mode,
            details
        ]);

        await connection.commit();

        return { id: privateSectorId, fileId, semester, mode };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function createPrivateSector(data) {
    const [result] = await db.query(`
        INSERT INTO privatesector
            (semester, companyCount, ICE, positiveCount, uploadBy, uploadDate, file_id)
        VALUES (?, ?, ?, ?, ?, NOW(), ?)
    `, [
        data.semester,
        data.companyCount,
        data.ICE,
        data.positiveCount,
        data.uploadBy,
        data.file_id || null
    ]);

    return result.insertId;
}





async function createMacroExpectation(
    data
) {
    const sanitizedName = normalizeText(data.name);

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

        sanitizedName,

        data.count,

        data.questionNumber,

        data.privateSectorId

    ]);


}






async function createEconomicBarrier(
    data
){
    const sanitizedName = normalizeText(data.name);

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

        sanitizedName,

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
            history.id,
            history.semester,
            history.fileName,
            history.fileURL,
            history.mode,
            history.status,
            history.details,
            history.uploadedDate AS uploadDate,
            TRIM(CONCAT(COALESCE(users.names, ''), ' ', COALESCE(users.surnames, ''))) AS uploadedBy
        FROM privatesectoruploadhistory history
        LEFT JOIN users ON users.id = history.uploadedBy
        ORDER BY history.uploadedDate DESC, history.id DESC
    `);


    return rows;

}

module.exports = {
    getPeriods,
    getPrivateSectorBySemester,
    getPreviousPrivateSector,
    getMacroExpectations,
    getEconomicBarriers,
    getIceHistory,
    

    createPrivateSector,
    mergeDataset,
    createMacroExpectation,
    createEconomicBarrier,
    createFile,
    getUploadHistory
};