const privateSectorSurveyImportHistory =
    require("../models/privateSectorSurveyImportHistory");

function normalizeSemester(value) {
    const semester = String(value || "").trim().toUpperCase().replace(/\s+/g, " ");
    if (!/^S[12] \d{4}$/.test(semester)) {
        const error = new Error("El semestre debe tener el formato S1 2026 o S2 2026.");
        error.statusCode = 400;
        throw error;
    }
    return semester;
}

async function getImportHistory(req, res) {
    let semester;
    try {
        semester = normalizeSemester(req.query.semester);
    } catch (error) {
        return res.status(error.statusCode).json({ message: error.message });
    }

    try {
        const imports = await privateSectorSurveyImportHistory.getImportHistory(semester);
        return res.json(imports);
    } catch (error) {
        console.error("Error al consultar el historial de importaciones SPE:", error);
        return res.status(500).json({
            message: "No fue posible cargar el historial de encuestas SPE."
        });
    }
}

module.exports = { getImportHistory };
