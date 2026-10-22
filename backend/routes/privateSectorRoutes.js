const express = require("express");

const privateSectorController =
    require("../controllers/privateSectorController");
const privateSectorSurveyResultsController =
    require("../controllers/privateSectorSurveyResultsController");
const privateSectorSurveyImportHistoryController =
    require("../controllers/privateSectorSurveyImportHistoryController");
const privateSectorSurveySemesterController =
    require("../controllers/privateSectorSurveySemesterController");

const upload = require("../config/multer");
const multer = require("multer");
const {
    authenticateToken,
    requireRole
} = require("../middleware/authMiddleware");

const router = express.Router();
const surveyUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter(req, file, callback) {
        if (file.originalname.toLowerCase().endsWith(".xlsx")) {
            callback(null, true);
            return;
        }
        callback(new Error("Para esta importación selecciona un archivo .xlsx."));
    }
});

function receiveSurveyFile(req, res, next) {
    surveyUpload.single("file")(req, res, (error) => {
        if (!error) {
            next();
            return;
        }
        const isTooLarge = error.code === "LIMIT_FILE_SIZE";
        return res.status(isTooLarge ? 413 : 400).json({
            message: isTooLarge
                ? "El archivo supera el límite de 10 MB."
                : error.message || "No se pudo recibir el archivo Excel."
        });
    });
}

router.get(
    "/dashboard",
    privateSectorController.getDashboard
);

router.get(
    "/survey-results",
    privateSectorSurveyResultsController.getResults
);

router.get(
    "/survey-imports",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR", "SURVEYOR"),
    privateSectorSurveyImportHistoryController.getImportHistory
);

router.get(
    "/survey-semesters",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR", "SURVEYOR"),
    privateSectorSurveySemesterController.getSemesters
);

router.get(
    "/survey-semester-status",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR", "SURVEYOR"),
    privateSectorSurveySemesterController.getSemesterState
);

router.get(
    "/survey-semester-history",
    authenticateToken,
    requireRole("ADMIN"),
    privateSectorSurveySemesterController.getHistory
);

router.post(
    "/survey-semesters/:semester/close",
    authenticateToken,
    requireRole("ADMIN"),
    privateSectorSurveySemesterController.closeSemester
);

router.post(
    "/survey-semesters/:semester/reopen",
    authenticateToken,
    requireRole("ADMIN"),
    privateSectorSurveySemesterController.reopenSemester
);

router.get(
    "/template",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    privateSectorController.downloadTemplate
);

router.get(
    "/survey-template",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR", "SURVEYOR"),
    privateSectorController.downloadSurveyTemplate
);

router.post(
    "/upload-survey",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR", "SURVEYOR"),
    receiveSurveyFile,
    privateSectorController.uploadSurvey
);

router.post(
    "/manual",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    privateSectorController.createManual
);

router.post(
    "/upload-excel",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    upload.single("file"),
    privateSectorController.uploadExcel
);

router.post(
    "/upload-csv",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    upload.single("file"),
    privateSectorController.uploadCSV
);

router.get(
    "/history",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    privateSectorController.getHistory
);

module.exports = router;