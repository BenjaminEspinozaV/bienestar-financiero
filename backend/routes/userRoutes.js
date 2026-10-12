const express = require("express");

const router = express.Router();

const userController = require("../controllers/userController");

const {
    authenticateToken,
    requireRole
} = require("../middleware/authMiddleware");

// Perfil propio
router.get(
    "/me",
    authenticateToken,
    userController.getMe
);

router.patch(
    "/me",
    authenticateToken,
    userController.updateMe
);

router.patch(
    "/me/password",
    authenticateToken,
    userController.changePassword
);

// Supervisor: solo gestiona encuestadores de su sede.
router.post(
    "/surveyors",
    authenticateToken,
    requireRole("SUPERVISOR"),
    userController.createSurveyor
);

router.get(
    "/surveyors",
    authenticateToken,
    requireRole("SUPERVISOR"),
    userController.getSurveyors
);

router.patch(
    "/surveyors/:id/status",
    authenticateToken,
    requireRole("SUPERVISOR"),
    userController.updateUserStatus
);

router.patch(
    "/surveyors/:id",
    authenticateToken,
    requireRole("SUPERVISOR"),
    userController.updateUser
);

router.delete(
    "/surveyors/:id",
    authenticateToken,
    requireRole("SUPERVISOR"),
    userController.removeUser
);

// Administrador: gestión completa de usuarios.
router.get(
    "/",
    authenticateToken,
    requireRole("ADMIN"),
    userController.getUsers
);

router.post(
    "/",
    authenticateToken,
    requireRole("ADMIN"),
    userController.createUser
);

router.patch(
    "/:id/branch",
    authenticateToken,
    requireRole("ADMIN"),
    userController.updateUserBranch
);

router.patch(
    "/:id/status",
    authenticateToken,
    requireRole("ADMIN"),
    userController.updateUserStatus
);

router.patch(
    "/:id",
    authenticateToken,
    requireRole("ADMIN"),
    userController.updateUser
);

router.delete(
    "/:id",
    authenticateToken,
    requireRole("ADMIN"),
    userController.removeUser
);

router.get(
    "/:id",
    authenticateToken,
    requireRole("ADMIN"),
    userController.getUserById
);

module.exports = router;