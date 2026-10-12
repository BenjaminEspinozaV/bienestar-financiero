
const express = require("express");
const router = express.Router();

const interviewController = require("../controllers/interviewController");
const {
  authenticateToken,
  requireRole,
} = require("../middleware/authMiddleware");

// =========================================
// ENTREVISTAS
// =========================================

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

router.get(
  "/mis-entrevistas",
  authenticateToken,
  interviewController.obtenerMisEntrevistas,
);

// =========================================
// CIERRE TRIMESTRAL - ENCUESTADOR
// =========================================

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

// =========================================
// CIERRE TRIMESTRAL - ADMINISTRADOR
// =========================================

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
module.exports = router;
