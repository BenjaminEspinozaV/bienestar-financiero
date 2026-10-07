const express = require("express");

const router =
    express.Router();

const branchController =
    require("../controllers/branchController");

const {
    authenticateToken,
    requireRole
} = require("../middleware/authMiddleware");


/*
 * =========================================
 * SEDES
 * =========================================
 */

router.get(
    "/",
    authenticateToken,
    requireRole("ADMIN"),
    branchController.getBranches
);


router.get(
    "/:id",
    authenticateToken,
    requireRole("ADMIN"),
    branchController.getBranch
);


router.post(
    "/",
    authenticateToken,
    requireRole("ADMIN"),
    branchController.createBranch
);


router.put(
    "/:id",
    authenticateToken,
    requireRole("ADMIN"),
    branchController.updateBranch
);


router.delete(
    "/:id",
    authenticateToken,
    requireRole("ADMIN"),
    branchController.deleteBranch
);


/*
 * =========================================
 * ASIGNAR SUPERVISOR
 * =========================================
 */

router.patch(
    "/:id/supervisor",
    authenticateToken,
    requireRole("ADMIN"),
    branchController.assignSupervisor
);


router.delete(
    "/:id/supervisor",
    authenticateToken,
    requireRole("ADMIN"),
    branchController.removeSupervisor
);


module.exports = router;