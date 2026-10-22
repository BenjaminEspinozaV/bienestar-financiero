const crypto = require("crypto");
const db = require("../config/db");

function normalizeSemester(value) {
    const semester = String(value || "").trim().toUpperCase().replace(/\s+/g, " ");
    if (!/^S[12] \d{4}$/.test(semester)) {
        const error = new Error("El semestre debe tener el formato S1 2026 o S2 2026.");
        error.statusCode = 400;
        throw error;
    }
    return semester;
}

async function registerQuestions(connection, questions) {
    const questionIds = new Map();

    for (const question of questions) {
        await connection.execute(`
            INSERT INTO privatesectorQuestions (question_code, question_text)
            VALUES (?, ?)
            ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)
        `, [question.code, question.text]);

        const [rows] = await connection.execute(`
            SELECT id, question_code, question_text
            FROM privatesectorQuestions
            WHERE question_code = ?
            LIMIT 1
        `, [question.code]);
        if (
            !rows.length
            || rows[0].question_code !== question.code
            || rows[0].question_text !== question.text
        ) {
            const error = new Error(
                `El catálogo de preguntas no coincide con la pregunta oficial ${question.code}.`
            );
            error.statusCode = 409;
            throw error;
        }
        questionIds.set(question.code, rows[0].id);
    }

    return questionIds;
}

async function insertAnswers(connection, answerRows) {
    const chunkSize = 500;
    for (let index = 0; index < answerRows.length; index += chunkSize) {
        const chunk = answerRows.slice(index, index + chunkSize);
        await connection.query(`
            INSERT INTO privatesectorAnswers
                (respondent_id, question_id, response)
            VALUES ?
        `, [chunk]);
    }
}

async function importSurveyFile({
    semester: rawSemester,
    fileName,
    fileSha256,
    questions,
    respondents
}) {
    const semester = normalizeSemester(rawSemester);
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        try {
            await connection.execute(`
                INSERT IGNORE INTO privatesectorSurveySemesterStates
                    (semester, status)
                VALUES (?, 'OPEN')
            `, [semester]);

            const [stateRows] = await connection.execute(`
                SELECT status
                FROM privatesectorSurveySemesterStates
                WHERE semester = ?
                FOR UPDATE
            `, [semester]);

            if (!stateRows[0]) {
                throw new Error(
                    `No se pudo verificar el estado SPE del semestre ${semester}.`
                );
            }

            if (stateRows[0]?.status === "CLOSED") {
                const error = new Error(
                    "El semestre SPE está cerrado y no admite nuevas importaciones."
                );
                error.statusCode = 423;
                throw error;
            }

            await connection.execute(`
                INSERT INTO privatesectorSurveyImports
                    (semester, file_name, file_sha256, respondent_count, answer_count)
                VALUES (?, ?, ?, ?, ?)
            `, [
                semester,
                fileName,
                fileSha256,
                respondents.length,
                respondents.reduce((total, respondent) => total + respondent.answers.length, 0)
            ]);
        } catch (error) {
            if (error.code === "ER_DUP_ENTRY") {
                const duplicate = new Error(
                    "Ya se importó correctamente un archivo con este nombre o contenido para el semestre seleccionado."
                );
                duplicate.statusCode = 409;
                throw duplicate;
            }
            throw error;
        }

        const questionIds = await registerQuestions(connection, questions);
        let answerCount = 0;

        for (const respondent of respondents) {
            const companyCode = crypto.randomUUID();
            const [result] = await connection.execute(`
                INSERT INTO privatesectorRespondents
                    (company_code, semester, survey_date)
                VALUES (?, ?, ?)
            `, [companyCode, semester, respondent.surveyDate]);

            const answers = respondent.answers.map((answer) => [
                result.insertId,
                questionIds.get(answer.questionCode),
                answer.response
            ]);
            answerCount += answers.length;
            await insertAnswers(connection, answers);
        }

        await connection.commit();
        return {
            semester,
            respondentCount: respondents.length,
            answerCount
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = { importSurveyFile, normalizeSemester };
