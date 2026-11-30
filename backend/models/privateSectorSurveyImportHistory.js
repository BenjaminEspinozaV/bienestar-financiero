const db = require("../config/db");

async function getImportHistory(semester) {
    const [rows] = await db.execute(`
        SELECT
            file_name AS fileName,
            created_at AS createdAt,
            semester,
            respondent_count AS surveyCount,
            answer_count AS answerCount
        FROM privatesectorSurveyImports
        WHERE semester = ?
        ORDER BY created_at DESC, id DESC
    `, [semester]);

    return rows.map((row) => ({
        fileName: row.fileName,
        createdAt: row.createdAt,
        semester: row.semester,
        surveyCount: Number(row.surveyCount),
        answerCount: Number(row.answerCount),
        status: "Importación exitosa"
    }));
}

module.exports = { getImportHistory };
