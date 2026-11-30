const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const userModel =
    require("../models/user");

const resetTokenModel =
    require("../models/passwordResetToken");

const transporter =
    require("../config/mailer");


/*
 * =========================================
 * LOGIN
 * =========================================
 */

async function login(req, res) {

    try {

        const {
            email,
            password
        } = req.body;


        if (
            !email ||
            !password
        ) {

            return res.status(400).json({
                message:
                    "El email y la contraseña son obligatorios"
            });
        }


        if (!process.env.JWT_SECRET) {

            console.error(
                "JWT_SECRET no está configurado."
            );

            return res.status(500).json({
                message:
                    "Error de configuración del servidor"
            });
        }


        const cleanEmail =
            String(email)
                .trim()
                .toLowerCase();


        const user =
            await userModel.getUserByEmail(
                cleanEmail
            );


        if (!user) {

            return res.status(401).json({
                message:
                    "Credenciales incorrectas"
            });
        }


        if (
            String(user.status) !== "1"
        ) {

            return res.status(403).json({
                message:
                    "El usuario está inactivo"
            });
        }


        const passwordCorrect =
            await bcrypt.compare(
                password,
                user.password
            );


        if (!passwordCorrect) {

            return res.status(401).json({
                message:
                    "Credenciales incorrectas"
            });
        }


        const role =
            String(user.role)
                .toUpperCase();


        const token =
            jwt.sign(
                {
                    id:
                        user.id,

                    role:
                        role
                },
                process.env.JWT_SECRET,
                {
                    expiresIn:
                        "8h"
                }
            );


        const userResponse = {

            id:
                user.id,

            names:
                user.names,

            surnames:
                user.surnames,

            role:
                role,

            email:
                user.email,

            status:
                user.status,

            branchId:
                user.branchId ?? null,

            branchName:
                user.branchName ?? null,

            branchCampus:
                user.branchCampus ?? null,

            creationDate:
                user.creationDate
        };


        return res.json({

            message:
                "Inicio de sesión exitoso",

            token,

            user:
                userResponse

        });

    } catch (error) {

        console.error(
            "Error login:",
            error
        );

        return res.status(500).json({
            message:
                "Error interno del servidor"
        });
    }
}


/*
 * =========================================
 * OLVIDÉ MI PASSWORD
 * =========================================
 */

async function forgotPassword(req, res) {

    try {

        const { email } =
            req.body;


        if (!email) {

            return res.status(400).json({
                message:
                    "El correo electrónico es obligatorio"
            });
        }


        const cleanEmail =
            String(email)
                .trim()
                .toLowerCase();


        const user =
            await userModel.getUserByEmail(
                cleanEmail
            );


        if (!user) {

            return res.json({
                message:
                    "Si el correo está registrado, recibirás un enlace para recuperar tu contraseña."
            });
        }


        await resetTokenModel.deleteUserTokens(
            user.id
        );


        const rawToken =
            crypto.randomBytes(32)
                .toString("hex");


        const tokenHash =
            crypto.createHash("sha256")
                .update(rawToken)
                .digest("hex");


        await resetTokenModel.createToken(
            user.id,
            tokenHash
        );


        const resetUrl =
            `${process.env.FRONTEND_URL}/reset-password?token=${rawToken}`;


        await transporter.sendMail({

            from:
                process.env.SMTP_FROM,

            to:
                cleanEmail,

            subject:
                "Recuperación de contraseña",

            text: `
Hola ${user.names}.

Recibimos una solicitud para cambiar tu contraseña.

Ingresa al siguiente enlace:

${resetUrl}

Este enlace expira en 15 minutos.

Si no solicitaste este cambio, puedes ignorar este correo.

Observatorio de Bienestar Financiero
            `
        });


        return res.json({
            message:
                "Si el correo está registrado, recibirás un enlace para recuperar tu contraseña."
        });

    } catch (error) {

        console.error(
            "Error recuperación:",
            error
        );

        return res.status(500).json({
            message:
                "No se pudo procesar la solicitud"
        });
    }
}


/*
 * =========================================
 * RESET PASSWORD
 * =========================================
 */

async function resetPassword(req, res) {

    try {

        const {
            token,
            newPassword
        } = req.body;


        if (
            !token ||
            !newPassword
        ) {

            return res.status(400).json({
                message:
                    "Token y nueva contraseña son obligatorios"
            });
        }


        if (
            newPassword.length < 8
        ) {

            return res.status(400).json({
                message:
                    "La contraseña debe tener al menos 8 caracteres"
            });
        }


        const tokenHash =
            crypto.createHash("sha256")
                .update(token)
                .digest("hex");


        const resetToken =
            await resetTokenModel.getValidToken(
                tokenHash
            );


        if (!resetToken) {

            return res.status(400).json({
                message:
                    "El enlace es inválido o ya expiró"
            });
        }


        const hashedPassword =
            await bcrypt.hash(
                newPassword,
                10
            );


        const affectedRows =
            await userModel.updatePassword(
                resetToken.userId,
                hashedPassword
            );


        if (!affectedRows) {

            return res.status(404).json({
                message:
                    "No se pudo actualizar la contraseña"
            });
        }


        await resetTokenModel.markAsUsed(
            resetToken.id
        );


        return res.json({
            message:
                "Contraseña restablecida correctamente"
        });

    } catch (error) {

        console.error(
            "Error al restablecer:",
            error
        );

        return res.status(500).json({
            message:
                "No se pudo restablecer la contraseña"
        });
    }
}


module.exports = {
    login,
    forgotPassword,
    resetPassword
};