const express = require("express");

const router = express.Router();

const branchController =
    require("../controllers/branchController");

router.get("/", branchController.getBranches);

router.get("/:id", branchController.getBranch);

router.post("/", branchController.createBranch);

router.put("/:id", branchController.updateBranch);

router.delete("/:id", branchController.deleteBranch);

module.exports = router;