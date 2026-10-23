const privateSectorSurveySemester =
    require("../models/privateSectorSurveySemester");

function normalizeSemester(value) {
    const semester = String(value || "").trim().toUpperCase().replace(/\s+/g, " ");
    if (!/^S[12] \d{4}$/.test(semester)) {
        const error = new Error("El semestre debe tener el formato S1 2026 o S2 2026.");
        error.statusCode = 400;
        throw error;
    }
    return semester;
}

function getAdminIdentity(req) {
    const adminName = [req.user.names, req.user.surnames]
        .filter(Boolean)
        .join(" ")
        .trim();
    return {
        adminUserId: req.user.id,
        adminName: adminName || req.user.email || `Administrador ${req.user.id}`
    };
}

async function getSemesters(req, res) {
    try {
        return res.json(await privateSectorSurveySemester.getSemesterStates());
    } catch (error) {
        console.error("Error al consultar estados de semestres SPE:", error);
        return res.status(500).json({
            message: "No fue posible consultar los estados de semestres SPE."
        });
    }
}

async function getSemesterState(req, res) {
    let semester;
    try {
        semester = normalizeSemester(req.query.semester);
    } catch (error) {
        return res.status(error.statusCode).json({ message: error.message });
    }

    try {
        return res.json(await privateSectorSurveySemester.getSemesterState(semester));
    } catch (error) {
        console.error("Error al consultar el estado del semestre SPE:", error);
        return res.status(500).json({
            message: "No fue posible consultar el estado del semestre SPE."
        });
    }
}

async function getHistory(req, res) {
    let semester;
    try {
        semester = normalizeSemester(req.query.semester);
    } catch (error) {
        return res.status(error.statusCode).json({ message: error.message });
    }

    try {
        return res.json(await privateSectorSurveySemester.getSemesterHistory(semester));
    } catch (error) {
        console.error("Error al consultar el historial de cierres SPE:", error);
        return res.status(500).json({
            message: "No fue posible consultar el historial de cierres SPE."
        });
    }
}

async function closeSemester(req, res) {
    let semester;
    try {
        semester = normalizeSemester(req.params.semester);
    } catch (error) {
        return res.status(error.statusCode).json({ message: error.message });
    }

    try {
        const state = await privateSectorSurveySemester.closeSemester({
            semester,
            ...getAdminIdentity(req)
        });
        return res.json({
            message: `El semestre ${semester} se cerró correctamente.`,
            state
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        console.error("Error al cerrar el semestre SPE:", error);
        return res.status(500).json({
            message: "No fue posible cerrar el semestre SPE."
        });
    }
}

async function reopenSemester(req, res) {
    let semester;
    try {
        semester = normalizeSemester(req.params.semester);
    } catch (error) {
        return res.status(error.statusCode).json({ message: error.message });
    }

    const justification = String(req.body?.justification || "").trim();
    if (!justification) {
        return res.status(400).json({
            message: "Ingresa una justificación para reabrir el semestre SPE."
        });
    }

    try {
        const state = await privateSectorSurveySemester.reopenSemester({
            semester,
            ...getAdminIdentity(req),
            justification
        });
        return res.json({
            message: `El semestre ${semester} se reabrió correctamente.`,
            state
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        console.error("Error al reabrir el semestre SPE:", error);
        return res.status(500).json({
            message: "No fue posible reabrir el semestre SPE."
        });
    }
}

module.exports = {
    closeSemester,
    getHistory,
    getSemesterState,
    getSemesters,
    reopenSemester
};
