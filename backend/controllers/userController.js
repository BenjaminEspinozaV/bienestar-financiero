const bcrypt = require("bcrypt");
const crypto = require("crypto");

const userModel = require("../models/user");
const transporter = require("../config/mailer");


 
function generatePassword(length = 14) {

    const upper =
        "ABCDEFGHJKLMNPQRSTUVWXYZ";

    const lower =
        "abcdefghijkmnopqrstuvwxyz";

    const numbers =
        "23456789";

    const symbols =
        "!@#$%&*";

    const all =
        upper + lower + numbers + symbols;


    let password = "";


  
    password +=
        upper[
            crypto.randomInt(
                0,
                upper.length
            )
        ];

    password +=
        lower[
            crypto.randomInt(
                0,
                lower.length
            )
        ];

    password +=
        numbers[
            crypto.randomInt(
                0,
                numbers.length
            )
        ];

    password +=
        symbols[
            crypto.randomInt(
                0,
                symbols.length
            )
        ];


    /*
        Completar el resto
    */

    for (
        let i = password.length;
        i < length;
        i++
    ) {

        password +=
            all[
                crypto.randomInt(
                    0,
                    all.length
                )
            ];

    }


    /*
        Mezclar los caracteres usando
        Fisher-Yates.
    */

    const characters =
        password.split("");


    for (
        let i = characters.length - 1;
        i > 0;
        i--
    ) {

        const j =
            crypto.randomInt(
                0,
                i + 1
            );


        [
            characters[i],
            characters[j]
        ] = [
            characters[j],
            characters[i]
        ];

    }


    return characters.join("");
}


/*
    OBTENER TODOS LOS USUARIOS
*/

async function getUsers(req, res) {

    try {

        const users =
            await userModel.getAllUsers();

        return res.json(users);

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            message:
                "Error al obtener los usuarios"
        });

    }
}


/*
    OBTENER USUARIO POR ID
*/

async function getUserById(req, res) {

    try {

        const { id } =
            req.params;


        const user =
            await userModel.getUserById(id);


        if (!user) {

            return res.status(404).json({
                message:
                    "Usuario no encontrado"
            });

        }


        return res.json(user);

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            message:
                "Error al obtener el usuario"
        });

    }
}


/*
    CREAR SUPERVISOR

    IMPORTANTE:
    Este endpoint NO recibe branch.

    La sede se asignará posteriormente
    desde el módulo de gestión de sedes.
*/

async function createUser(req, res) {

    try {

        const {
            names,
            surnames,
            email
        } = req.body;


        /*
            Desde este módulo únicamente
            se pueden crear SUPERVISORES.
        */

        const role =
            "SUPERVISOR";


        /*
            Validaciones
        */

        if (
            !names ||
            !surnames ||
            !email
        ) {

            return res.status(400).json({
                message:
                    "Nombres, apellidos y correo son obligatorios"
            });

        }


        const cleanNames =
            names.trim();

        const cleanSurnames =
            surnames.trim();

        const cleanEmail =
            email.trim().toLowerCase();


        if (
            !cleanNames ||
            !cleanSurnames ||
            !cleanEmail
        ) {

            return res.status(400).json({
                message:
                    "Los datos proporcionados no son válidos"
            });

        }


        /*
            Comprobar email existente
        */

        const existingUser =
            await userModel.getUserByEmail(
                cleanEmail
            );


        if (existingUser) {

            return res.status(409).json({
                message:
                    "El email ya está registrado"
            });

        }


        /*
            Generar contraseña temporal
        */

        const initialPassword =
            generatePassword(14);


        /*
            Hash de la contraseña

            La contraseña original NO se guarda
            en la base de datos.
        */

        const hashedPassword =
            await bcrypt.hash(
                initialPassword,
                10
            );


        /*
            Crear usuario

            NO se envía branch.
            La sede se asignará posteriormente.
        */

        const userId =
            await userModel.createUser(
                cleanNames,
                cleanSurnames,
                role,
                cleanEmail,
                hashedPassword,
                true
            );


        /*
            Enviar credenciales por correo
        */

        try {

            await transporter.sendMail({

                from:
                    process.env.SMTP_FROM,

                to:
                    cleanEmail,

                subject:
                    "Acceso al Observatorio de Bienestar Financiero",

                text: `
Hola ${cleanNames} ${cleanSurnames}.

Se ha creado tu cuenta de SUPERVISOR en el Observatorio de Bienestar Financiero.

Tus datos de acceso son:

Correo: ${cleanEmail}
Contraseña temporal: ${initialPassword}

Por seguridad, no compartas estas credenciales.

Saludos,
Observatorio de Bienestar Financiero
                `,

                html: `
                    <div style="
                        font-family: Arial, sans-serif;
                        max-width: 600px;
                        margin: 0 auto;
                    ">

                        <h2>
                            Observatorio de Bienestar Financiero
                        </h2>

                        <p>
                            Hola
                            <strong>
                                ${cleanNames} ${cleanSurnames}
                            </strong>.
                        </p>

                        <p>
                            Se ha creado tu cuenta de
                            <strong>SUPERVISOR</strong>.
                        </p>

                        <p>
                            Tus datos de acceso son:
                        </p>

                        <div style="
                            padding: 15px;
                            background: #f4f4f4;
                            border-radius: 8px;
                        ">

                            <p>
                                <strong>Correo:</strong>
                                ${cleanEmail}
                            </p>

                            <p>
                                <strong>
                                    Contraseña temporal:
                                </strong>
                                ${initialPassword}
                            </p>

                        </div>

                        <p>
                            Por seguridad, no compartas
                            estas credenciales.
                        </p>

                        <p>
                            Observatorio de Bienestar Financiero
                        </p>

                    </div>
                `
            });


        } catch (mailError) {

            console.error(
                "Error al enviar correo:",
                mailError
            );


            /*
                Intentamos eliminar el usuario
                creado si el correo falla.
            */

            try {

                await userModel.deleteUser(
                    userId
                );

            } catch (deleteError) {

                console.error(
                    "No se pudo eliminar el usuario después del fallo del correo:",
                    deleteError
                );

            }


            return res.status(500).json({
                message:
                    "No se pudo enviar el correo con las credenciales"
            });

        }


        /*
            No devolvemos la contraseña
            al frontend.

            Tampoco devolvemos branch,
            porque todavía no existe una
            asignación de sede.
        */

        return res.status(201).json({

            message:
                "Supervisor creado correctamente y credenciales enviadas por correo",

            user: {
                id: userId,
                names: cleanNames,
                surnames: cleanSurnames,
                role,
                email: cleanEmail,
                status: true
            }

        });

    } catch (error) {

        console.error(
            "Error al crear usuario:",
            error
        );


        return res.status(500).json({

            message:
                "El usuario no pudo ser creado"

        });

    }
}

/*
    ACTIVAR / DESACTIVAR USUARIO
*/

async function updateUserStatus(
    req,
    res
) {

    try {

        const { id } =
            req.params;

        const { status } =
            req.body;


        if (
            typeof status !== "boolean"
        ) {

            return res.status(400).json({
                message:
                    "El estado debe ser booleano"
            });

        }


        const user =
            await userModel.getUserById(
                id
            );


        if (!user) {

            return res.status(404).json({
                message:
                    "Usuario no encontrado"
            });

        }


        /*
            Desde este módulo únicamente
            se gestionan SUPERVISORES.
        */

        if (
            String(user.role)
                .toUpperCase() !==
            "SUPERVISOR"
        ) {

            return res.status(403).json({
                message:
                    "Solo se pueden gestionar supervisores"
            });

        }


        const affectedRows =
            await userModel.updateUserStatus(
                id,
                status
            );


        if (!affectedRows) {

            return res.status(400).json({
                message:
                    "No se pudo actualizar el estado"
            });

        }


        return res.json({

            message:
                status
                    ? "Supervisor activado correctamente"
                    : "Supervisor desactivado correctamente",

            user: {

                id:
                    user.id,

                status

            }

        });


    } catch (error) {

        console.error(
            "Error al actualizar estado:",
            error
        );


        return res.status(500).json({
            message:
                "Error interno del servidor"
        });

    }
}
module.exports = {
    getUsers,
    getUserById,
    createUser,
    updateUserStatus
};
