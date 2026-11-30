const privateSectorSurveyResultsModel =
    require("../models/privateSectorSurveyResults");
const {
    getOfficialQuestionDefinitions
} = require("../services/privateSectorSurveyParser");
const {
    buildQuestionResults,
    QUESTION_CODES
} = require("../services/privateSectorSurveyResults");

function normalizeSemester(value) {
    const semester = String(value || "").trim().toUpperCase().replace(/\s+/g, " ");
    if (!/^S[12] \d{4}$/.test(semester)) {
        const error = new Error("El semestre debe tener el formato S1 2026 o S2 2026.");
        error.statusCode = 400;
        throw error;
    }
    return semester;
}

async function getResults(req, res) {
    let requestedSemester = null;
    if (req.query.semester) {
        try {
            requestedSemester = normalizeSemester(req.query.semester);
        } catch (error) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }
    }

    try {
        const semesters = await privateSectorSurveyResultsModel.getSemesters();
        const semester = requestedSemester || semesters[0]?.semester || null;
        const officialQuestions = getOfficialQuestionDefinitions()
            .filter((question) => QUESTION_CODES.includes(question.code));
        const summary = semester
            ? await privateSectorSurveyResultsModel.getSummary(semester)
            : {
                surveyCount: 0,
                answerCount: 0,
                questionsWithResponses: 0
            };
        const responseRows = semester && summary.surveyCount > 0
            ? await privateSectorSurveyResultsModel.getQuestionResponses(
                semester,
                QUESTION_CODES
            )
            : [];

        return res.json({
            semesters,
            semester,
            summary,
            questions: buildQuestionResults(officialQuestions, responseRows)
        });
    } catch (error) {
        console.error("Error al consultar resultados de encuestas SPE:", error);
        return res.status(500).json({
            message: "No fue posible cargar los resultados de encuestas SPE."
        });
    }
}

module.exports = { getResults };
