const express = require("express");

const datosAbiertosController = require("../controllers/datosAbiertosController");

const router = express.Router();

router.get("/", datosAbiertosController.getDatasets);
router.get("/download/:tipo", datosAbiertosController.downloadDataset);

module.exports = router;