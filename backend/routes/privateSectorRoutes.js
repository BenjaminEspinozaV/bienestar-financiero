const express = require("express");

const privateSectorController =
    require("../controllers/privateSectorController");

const upload = require("../config/multer");

const router = express.Router();



router.get(
    "/dashboard",
    privateSectorController.getDashboard
);



router.post(
    "/manual",
    privateSectorController.createManual
);

router.post(

    "/upload-excel",

    upload.single("file"),

    privateSectorController.uploadExcel

);

router.post(
    "/upload-csv",
    upload.single("file"),
    privateSectorController.uploadCSV
);

router.get(
    "/history",
    privateSectorController.getHistory
);

module.exports = router;