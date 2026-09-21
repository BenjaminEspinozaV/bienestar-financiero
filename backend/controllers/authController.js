const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const userModel = require("../models/user");


async function login(req, res) {

    try {

        const {
            email,
            password
        } = req.body;


        if (!email || !password) {

            return res.status(400).json({
                message: "El email y la contraseña son obligatorios"
            });
        }


        const user =
            await userModel.getUserByEmail(email);


        if (!user) {

            return res.status(401).json({
                message: "Credenciales incorrectas"
            });
        }


        if (!user.status) {

            return res.status(403).json({
                message: "El usuario está inactivo"
            });
        }


        const passwordCorrect =
            await bcrypt.compare(
                password,
                user.password
            );


        if (!passwordCorrect) {

            return res.status(401).json({
                message: "Credenciales incorrectas"
            });
        }


        const role =
            String(user.role).toUpperCase();


        const token =
            jwt.sign(
                {
                    id: user.id,
                    role: role
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "8h"
                }
            );


        const userResponse = {

            id: user.id,

            names: user.names,

            surnames: user.surnames,

            role: role,

            email: user.email,

            status: user.status,

            managedBranch: user.managedBranch,

            creationDate: user.creationDate
        };


        res.json({

            message: "Inicio de sesión exitoso",

            token,

            user: userResponse
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error interno del servidor"
        });
    }
}


module.exports = {
    login
};