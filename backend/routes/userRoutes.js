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
    OBTENER USUARIOS

    Solo ADMIN
*/

router.get(
    "/",
    authenticateToken,
    requireRole("ADMIN"),
    userController.getUsers
);


/*
    CREAR SUPERVISOR

    Solo ADMIN
*/

router.post(
    "/",
    authenticateToken,
    requireRole("ADMIN"),
    userController.createUser
);


/*
    ACTIVAR / DESACTIVAR SUPERVISOR

    Solo ADMIN
*/

router.patch(
    "/:id/status",
    authenticateToken,
    requireRole("ADMIN"),
    userController.updateUserStatus
);


/*
    OBTENER USUARIO POR ID

    Solo ADMIN
*/

router.get(
    "/:id",
    authenticateToken,
    requireRole("ADMIN"),
    userController.getUserById
);


module.exports = router;