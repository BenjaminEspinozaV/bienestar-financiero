const db = require("../config/db");

function createConflict(message) {
    const error = new Error(message);
    error.statusCode = 409;
    return error;
}

async function ensureAndLockSemester(connection, semester) {
    await connection.execute(`
        INSERT IGNORE INTO privatesectorSurveySemesterStates
            (semester, status)
        VALUES (?, 'OPEN')
    `, [semester]);

    const [rows] = await connection.execute(`
        SELECT status, closed_at AS closedAt, closed_by_id AS closedById,
            closed_by_name AS closedByName
        FROM privatesectorSurveySemesterStates
        WHERE semester = ?
        FOR UPDATE
    `, [semester]);

    if (!rows[0]) {
        throw new Error(`No se pudo bloquear el estado SPE del semestre ${semester}.`);
    }
    return rows[0];
}

async function getSemesterCounts(connection, semester) {
    const [rows] = await connection.execute(`
        SELECT
            COUNT(DISTINCT respondent.id) AS surveyCount,
            COUNT(answer.id) AS answerCount
        FROM privatesectorRespondents respondent
        LEFT JOIN privatesectorAnswers answer
            ON answer.respondent_id = respondent.id
        WHERE respondent.semester = ?
    `, [semester]);

    return {
        surveyCount: Number(rows[0]?.surveyCount || 0),
        answerCount: Number(rows[0]?.answerCount || 0)
    };
}

async function getSemesterSnapshot(connection, semester) {
    const [stateRows] = await connection.execute(`
        SELECT
            status,
            closed_at AS closedAt,
            closed_by_name AS closedByName
        FROM privatesectorSurveySemesterStates
        WHERE semester = ?
    `, [semester]);
    const counts = await getSemesterCounts(connection, semester);
    const state = stateRows[0] || {};

    return {
        semester,
        status: state.status || "OPEN",
        ...counts,
        closedAt: state.closedAt || null,
        closedByName: state.closedByName || null
    };
}

async function withTransaction(callback) {
    const connection = await db.getConnection();
    let transactionStarted = false;

    try {
        await connection.beginTransaction();
        transactionStarted = true;
        const result = await callback(connection);
        await connection.commit();
        return result;
    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }
        throw error;
    } finally {
        connection.release();
    }
}

async function getSemesterStates() {
    const [rows] = await db.execute(`
        WITH semesters AS (
            SELECT semester COLLATE utf8mb4_0900_ai_ci AS semester
            FROM privatesectorRespondents
            UNION
            SELECT semester COLLATE utf8mb4_0900_ai_ci AS semester
            FROM privatesectorSurveyImports
            UNION
            SELECT semester COLLATE utf8mb4_0900_ai_ci AS semester
            FROM privatesectorSurveySemesterStates
        ),
        survey_counts AS (
            SELECT
                respondent.semester,
                COUNT(DISTINCT respondent.id) AS surveyCount,
                COUNT(answer.id) AS answerCount
            FROM privatesectorRespondents respondent
            LEFT JOIN privatesectorAnswers answer
                ON answer.respondent_id = respondent.id
            GROUP BY respondent.semester
        )
        SELECT
            semesters.semester,
            COALESCE(states.status, 'OPEN') AS status,
            COALESCE(survey_counts.surveyCount, 0) AS surveyCount,
            COALESCE(survey_counts.answerCount, 0) AS answerCount,
            states.closed_at AS closedAt,
            states.closed_by_name AS closedByName
        FROM semesters
        LEFT JOIN privatesectorSurveySemesterStates states
            ON states.semester = semesters.semester
        LEFT JOIN survey_counts
            ON survey_counts.semester = semesters.semester
        ORDER BY
            CAST(SUBSTRING_INDEX(semesters.semester, ' ', -1) AS UNSIGNED) DESC,
            CAST(SUBSTRING(semesters.semester, 2, 1) AS UNSIGNED) DESC
    `);

    return rows.map((row) => ({
        semester: row.semester,
        status: row.status,
        surveyCount: Number(row.surveyCount),
        answerCount: Number(row.answerCount),
        closedAt: row.closedAt || null,
        closedByName: row.closedByName || null
    }));
}

async function getSemesterState(semester) {
    const connection = await db.getConnection();
    try {
        return await getSemesterSnapshot(connection, semester);
    } finally {
        connection.release();
    }
}

async function getSemesterHistory(semester) {
    const [rows] = await db.execute(`
        SELECT
            action,
            previous_status AS previousStatus,
            new_status AS newStatus,
            admin_name AS adminName,
            acted_at AS actedAt,
            justification,
            survey_count AS surveyCount
        FROM privatesectorSurveySemesterAudit
        WHERE semester = ?
        ORDER BY acted_at DESC, id DESC
    `, [semester]);

    return rows.map((row) => ({
        action: row.action,
        previousStatus: row.previousStatus,
        newStatus: row.newStatus,
        adminName: row.adminName,
        actedAt: row.actedAt,
        justification: row.justification,
        surveyCount: Number(row.surveyCount)
    }));
}

async function closeSemester({ semester, adminUserId, adminName }) {
    return withTransaction(async (connection) => {
        const current = await ensureAndLockSemester(connection, semester);
        if (current.status === "CLOSED") {
            throw createConflict("El semestre SPE ya está cerrado.");
        }

        const counts = await getSemesterCounts(connection, semester);
        await connection.execute(`
            UPDATE privatesectorSurveySemesterStates
            SET status = 'CLOSED',
                closed_at = CURRENT_TIMESTAMP,
                closed_by_id = ?,
                closed_by_name = ?
            WHERE semester = ?
        `, [adminUserId, adminName, semester]);
        await connection.execute(`
            INSERT INTO privatesectorSurveySemesterAudit
                (semester, action, previous_status, new_status, admin_user_id,
                    admin_name, justification, survey_count)
            VALUES (?, 'CLOSE', 'OPEN', 'CLOSED', ?, ?, NULL, ?)
        `, [semester, adminUserId, adminName, counts.surveyCount]);

        return getSemesterSnapshot(connection, semester);
    });
}

async function reopenSemester({
    semester,
    adminUserId,
    adminName,
    justification
}) {
    return withTransaction(async (connection) => {
        const current = await ensureAndLockSemester(connection, semester);
        if (current.status !== "CLOSED") {
            throw createConflict("El semestre SPE ya está abierto.");
        }

        const counts = await getSemesterCounts(connection, semester);
        await connection.execute(`
            UPDATE privatesectorSurveySemesterStates
            SET status = 'OPEN'
            WHERE semester = ?
        `, [semester]);
        await connection.execute(`
            INSERT INTO privatesectorSurveySemesterAudit
                (semester, action, previous_status, new_status, admin_user_id,
                    admin_name, justification, survey_count)
            VALUES (?, 'REOPEN', 'CLOSED', 'OPEN', ?, ?, ?, ?)
        `, [semester, adminUserId, adminName, justification, counts.surveyCount]);

        return getSemesterSnapshot(connection, semester);
    });
}

module.exports = {
    closeSemester,
    getSemesterHistory,
    getSemesterState,
    getSemesterStates,
    reopenSemester
};
