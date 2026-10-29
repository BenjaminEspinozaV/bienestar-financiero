
const express = require("express");
const multer = require("multer");

const interviewController = require("../controllers/interviewController");

const {
  authenticateToken,
  requireRole,
} = require("../middleware/authMiddleware");

const router = express.Router();

const upload = multer({
  dest: "uploads/",

  fileFilter: (req, file, cb) => {
    const tiposPermitidos = [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    if (tiposPermitidos.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Solo se permiten archivos Excel"), false);
    }
  },
});

router.get(
  "/questions",
  authenticateToken,
  interviewController.obtenerPreguntasICA,
);

router.post(
  "/entrevista",
  authenticateToken,
  interviewController.guardarEntrevista,
);

router.post(
  "/importar-excel",
  authenticateToken,
  upload.single("archivo"),
  interviewController.importarEntrevistasExcel,
);

router.get(
  "/mis-entrevistas",
  authenticateToken,
  interviewController.obtenerMisEntrevistas,
);

router.get(
  "/estado-cierre",
  authenticateToken,
  requireRole("SURVEYOR"),
  interviewController.obtenerEstadoCierre,
);

router.post(
  "/solicitar-cierre",
  authenticateToken,
  requireRole("SURVEYOR"),
  interviewController.solicitarCierre,
);

router.get(
  "/solicitudes-cierre",
  authenticateToken,
  requireRole("SUPERVISOR"),
  interviewController.obtenerSolicitudesCierre,
);

router.post(
  "/resolver-cierre",
  authenticateToken,
  requireRole("SUPERVISOR"),
  interviewController.resolverCierre,
);
// Administración de cierres trimestrales ICA
router.get(
  "/admin/estado-cierre",
  authenticateToken,
  requireRole("SUPERVISOR"),
  interviewController.obtenerEstadoCierreAdmin
);

router.post(
  "/cerrar-trimestre",
  authenticateToken,
  requireRole("SUPERVISOR"),
  interviewController.cerrarTrimestre
);

router.post(
  "/reabrir-trimestre",
  authenticateToken,
  requireRole("SUPERVISOR"),
  interviewController.reabrirTrimestre
);

router.get(
  "/historial-cierre",
  authenticateToken,
  requireRole("SUPERVISOR"),
  interviewController.obtenerHistorialCierre
);
module.exports = router;
