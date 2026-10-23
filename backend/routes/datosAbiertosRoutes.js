const express = require("express");

const datosAbiertosController = require("../controllers/datosAbiertosController");
const {
    authenticateToken,
    requireRole
} = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", datosAbiertosController.getDatasets);
router.get("/download/:tipo", datosAbiertosController.downloadDataset);
router.get("/surveys/semesters", datosAbiertosController.getSurveySemesters);
router.get(
    "/surveys/download",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR", "SURVEYOR"),
    datosAbiertosController.downloadSurveyCsv
);

module.exports = router;