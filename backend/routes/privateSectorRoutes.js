const express = require("express");

const privateSectorController =
    require("../controllers/privateSectorController");

const upload = require("../config/multer");
const {
    authenticateToken,
    requireRole
} = require("../middleware/authMiddleware");

const router = express.Router();

router.get(
    "/dashboard",
    privateSectorController.getDashboard
);

router.get(
    "/template",
    authenticateToken,
    requireRole("ADMIN", "SUPERVISOR"),
    privateSectorController.downloadTemplate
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