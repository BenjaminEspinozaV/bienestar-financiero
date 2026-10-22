const db = require("../config/db");

async function getSemesters() {
    const [rows] = await db.execute(`
        SELECT
            semester,
            COUNT(*) AS surveyCount
        FROM privatesectorRespondents
        GROUP BY semester
        ORDER BY
            CAST(SUBSTRING_INDEX(semester, ' ', -1) AS UNSIGNED) DESC,
            CAST(SUBSTRING(semester, 2, 1) AS UNSIGNED) DESC
    `);

    return rows.map((row) => ({
        semester: row.semester,
        surveyCount: Number(row.surveyCount)
    }));
}

async function getSummary(semester) {
    const [rows] = await db.execute(`
        WITH ranked_answers AS (
            SELECT
                answer.id,
                answer.respondent_id,
                answer.question_id,
                ROW_NUMBER() OVER (
                    PARTITION BY answer.respondent_id, answer.question_id
                    ORDER BY answer.id ASC
                ) AS answer_rank
            FROM privatesectorAnswers answer
            INNER JOIN privatesectorRespondents respondent
                ON respondent.id = answer.respondent_id
            WHERE respondent.semester = ?
                AND answer.response IS NOT NULL
                AND TRIM(answer.response) <> ''
        )
        SELECT
            COUNT(DISTINCT respondent.id) AS surveyCount,
            COUNT(answer.id) AS answerCount,
            COUNT(DISTINCT answer.question_id) AS questionsWithResponses
        FROM privatesectorRespondents respondent
        LEFT JOIN ranked_answers answer
            ON answer.respondent_id = respondent.id
            AND answer.answer_rank = 1
        WHERE respondent.semester = ?
    `, [semester, semester]);

    const row = rows[0] || {};
    return {
        surveyCount: Number(row.surveyCount || 0),
        answerCount: Number(row.answerCount || 0),
        questionsWithResponses: Number(row.questionsWithResponses || 0)
    };
}

async function getQuestionResponses(semester, questionCodes) {
    const placeholders = questionCodes.map(() => "?").join(", ");
    const [rows] = await db.execute(`
        WITH ranked_answers AS (
            SELECT
                answer.respondent_id,
                answer.question_id,
                answer.response,
                ROW_NUMBER() OVER (
                    PARTITION BY answer.respondent_id, answer.question_id
                    ORDER BY answer.id ASC
                ) AS answer_rank
            FROM privatesectorAnswers answer
            INNER JOIN privatesectorRespondents respondent
                ON respondent.id = answer.respondent_id
            INNER JOIN privatesectorQuestions question
                ON question.id = answer.question_id
            WHERE respondent.semester = ?
                AND question.question_code IN (${placeholders})
                AND answer.response IS NOT NULL
                AND TRIM(answer.response) <> ''
        )
        SELECT
            question.question_code AS questionCode,
            answer.response,
            COUNT(*) AS responseCount
        FROM ranked_answers answer
        INNER JOIN privatesectorQuestions question
            ON question.id = answer.question_id
        WHERE answer.answer_rank = 1
        GROUP BY question.question_code, answer.response
    `, [semester, ...questionCodes]);

    return rows.map((row) => ({
        questionCode: row.questionCode,
        response: String(row.response).trim(),
        responseCount: Number(row.responseCount)
    }));
}

module.exports = {
    getSemesters,
    getSummary,
    getQuestionResponses
};
