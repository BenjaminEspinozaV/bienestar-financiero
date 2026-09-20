const express = require("express");

const router = express.Router();

const communeController =
    require("../controllers/communeController");

router.get("/", communeController.getCommunes);

router.get("/:id", communeController.getCommune);

router.get(
    "/branch/:branchId",
    communeController.getCommunesByBranch
);

router.post("/", communeController.createCommune);

router.put("/:id", communeController.updateCommune);

router.delete("/:id", communeController.deleteCommune);

module.exports = router;