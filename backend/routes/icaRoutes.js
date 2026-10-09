const express = require("express");
const multer = require("multer");

const icaController = require("../controllers/icaController");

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

const { authenticateToken } = require("../middleware/authMiddleware");

router.post(
  "/importar",
  authenticateToken,
  upload.single("archivo"),
  icaController.importarICA,
);

router.get("/ranking", icaController.obtenerRanking);

router.get("/perfil", icaController.obtenerPerfil);

router.get("/brecha", icaController.obtenerBrecha);

router.get("/perfil-comunas", icaController.obtenerPerfilComunas);

router.post("/manual", icaController.guardarDatosManuales);

router.get("/historial", icaController.obtenerHistorial);

router.get("/questions", icaController.obtenerPreguntasICA);

router.post("/entrevista", authenticateToken, icaController.guardarEntrevista);

router.get("/mis-entrevistas", authenticateToken, icaController.obtenerMisEntrevistas);

module.exports = router;
