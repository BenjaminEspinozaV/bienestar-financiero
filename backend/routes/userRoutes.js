const express = require("express");

const router =
    express.Router();

const userController =
    require("../controllers/userController");

const {
    authenticateToken,
    requireRole
} = require("../middleware/authMiddleware");


/*
 * =========================================
 * PERFIL PROPIO
 * =========================================
 */

router.get(
    "/me",
    authenticateToken,
    userController.getMe
);


router.patch(
    "/me/password",
    authenticateToken,
    userController.changePassword
);


/*
 * =========================================
 * SUPERVISOR
 *
 * IMPORTANTE:
 * Estas rutas deben estar ANTES de /:id
 * porque "surveyors" podría interpretarse
 * como un valor para :id.
 * =========================================
 */


/*
 * CREAR ENCUESTADOR
 */

router.post(
    "/surveyors",
    authenticateToken,
    requireRole("SUPERVISOR"),
    userController.createSurveyor
);


/*
 * OBTENER ENCUESTADORES DEL SUPERVISOR
 */

router.get(
    "/surveyors",
    authenticateToken,
    requireRole("SUPERVISOR"),
    userController.getSurveyors
);


/*
 * =========================================
 * ADMIN
 * =========================================
 */


/*
 * OBTENER TODOS LOS USUARIOS
 */

router.get(
    "/",
    authenticateToken,
    requireRole("ADMIN"),
    userController.getUsers
);


/*
 * CREAR SUPERVISOR
 */

router.post(
    "/",
    authenticateToken,
    requireRole("ADMIN"),
    userController.createUser
);


/*
 * ACTUALIZAR SEDE DEL SUPERVISOR
 */

router.patch(
    "/:id/branch",
    authenticateToken,
    requireRole("ADMIN"),
    userController.updateUserBranch
);


/*
 * ACTIVAR / DESACTIVAR USUARIO
 */

router.patch(
    "/:id/status",
    authenticateToken,
    requireRole("ADMIN"),
    userController.updateUserStatus
);


/*
 * OBTENER USUARIO POR ID
 *
 * Esta ruta va después de /surveyors.
 */

router.get(
    "/:id",
    authenticateToken,
    requireRole("ADMIN"),
    userController.getUserById
);


module.exports = router;