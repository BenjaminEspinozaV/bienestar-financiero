const bcrypt = require("bcrypt");
const crypto = require("crypto");

const userModel =
    require("../models/user");

const branchModel =
    require("../models/branch");

const transporter =
    require("../config/mailer");


/*
 * =========================================
 * GENERAR PASSWORD
 * =========================================
 */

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
        upper +
        lower +
        numbers +
        symbols;

    let password = "";


    password += upper[
        crypto.randomInt(
            0,
            upper.length
        )
    ];

    password += lower[
        crypto.randomInt(
            0,
            lower.length
        )
    ];

    password += numbers[
        crypto.randomInt(
            0,
            numbers.length
        )
    ];

    password += symbols[
        crypto.randomInt(
            0,
            symbols.length
        )
    ];


    for (
        let i = password.length;
        i < length;
        i++
    ) {

        password += all[
            crypto.randomInt(
                0,
                all.length
            )
        ];
    }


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
 * =========================================
 * OBTENER TODOS
 * =========================================
 */

async function getUsers(req, res) {

    try {

        const users =
            await userModel.getAllUsers();

        return res.json(users);

    } catch (error) {

        console.error(
            "Error al obtener usuarios:",
            error
        );

        return res.status(500).json({
            message:
                "Error al obtener los usuarios"
        });
    }
}


/*
 * =========================================
 * OBTENER POR ID
 * =========================================
 */

async function getUserById(req, res) {

    try {

        const { id } = req.params;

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

        console.error(
            "Error al obtener usuario:",
            error
        );

        return res.status(500).json({
            message:
                "Error al obtener el usuario"
        });
    }
}


/*
 * =========================================
 * CREAR SUPERVISOR
 * =========================================
 */

async function createUser(req, res) {

    try {

        const {
            names,
            surnames,
            email,
            branchId
        } = req.body;


        const role =
            "SUPERVISOR";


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
            String(names).trim();

        const cleanSurnames =
            String(surnames).trim();

        const cleanEmail =
            String(email)
                .trim()
                .toLowerCase();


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


        let normalizedBranchId = null;


        if (
            branchId !== null &&
            branchId !== undefined &&
            branchId !== ""
        ) {

            normalizedBranchId =
                Number(branchId);


            if (
                !Number.isInteger(
                    normalizedBranchId
                ) ||
                normalizedBranchId <= 0
            ) {

                return res.status(400).json({
                    message:
                        "La sede seleccionada no es válida"
                });
            }


            const branch =
                await branchModel.getBranchById(
                    normalizedBranchId
                );


            if (!branch) {

                return res.status(404).json({
                    message:
                        "La sede seleccionada no existe"
                });
            }


            if (
                String(branch.status) !== "1"
            ) {

                return res.status(400).json({
                    message:
                        "La sede seleccionada está inactiva"
                });
            }


            const assignedSupervisor =
                await userModel.getSupervisorByBranchId(
                    normalizedBranchId
                );


            if (assignedSupervisor) {

                return res.status(409).json({
                    message:
                        "La sede seleccionada ya está asignada a otro supervisor"
                });
            }
        }


        const initialPassword =
            generatePassword(14);


        const hashedPassword =
            await bcrypt.hash(
                initialPassword,
                10
            );


        const userId =
            await userModel.createUser(
                cleanNames,
                cleanSurnames,
                role,
                cleanEmail,
                hashedPassword,
                "1",
                normalizedBranchId
            );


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

Se ha creado tu cuenta de SUPERVISOR.

Correo: ${cleanEmail}
Contraseña temporal: ${initialPassword}

${normalizedBranchId
    ? "Tienes una sede asignada desde el momento de creación."
    : "Actualmente no tienes una sede asignada."
}

Por seguridad, cambia tu contraseña después de iniciar sesión.

Observatorio de Bienestar Financiero
                `
            });

        } catch (mailError) {

            console.error(
                "Error al enviar correo:",
                mailError
            );


            await userModel.deleteUser(
                userId
            );


            return res.status(500).json({
                message:
                    "No se pudo enviar el correo con las credenciales"
            });
        }


        const createdUser =
            await userModel.getUserById(
                userId
            );


        return res.status(201).json({

            message:
                "Supervisor creado correctamente y credenciales enviadas por correo",

            user:
                createdUser

        });

    } catch (error) {

        console.error(
            "Error al crear supervisor:",
            error
        );

        return res.status(
            error.statusCode || 500
        ).json({
            message:
                error.message ||
                "El usuario no pudo ser creado"
        });
    }
}


/*
 * =========================================
 * CREAR ENCUESTADOR
 * =========================================
 */

async function createSurveyor(req, res) {

    try {

        const {
            names,
            surnames,
            email
        } = req.body;


        const supervisorId =
            req.user.id;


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
            String(names).trim();

        const cleanSurnames =
            String(surnames).trim();

        const cleanEmail =
            String(email)
                .trim()
                .toLowerCase();


        const supervisor =
            await userModel.getUserById(
                supervisorId
            );


        if (!supervisor) {

            return res.status(404).json({
                message:
                    "Supervisor no encontrado"
            });
        }


        if (
            String(supervisor.role)
                .toUpperCase() !==
            "SUPERVISOR"
        ) {

            return res.status(403).json({
                message:
                    "Solo un supervisor puede crear encuestadores"
            });
        }


        if (!supervisor.branchId) {

            return res.status(400).json({
                message:
                    "No tienes una sede asignada. El administrador debe asignarte una sede antes de crear encuestadores."
            });
        }


        const branch =
            await branchModel.getBranchById(
                supervisor.branchId
            );


        if (!branch) {

            return res.status(400).json({
                message:
                    "La sede asignada ya no existe"
            });
        }


        if (
            String(branch.status) !== "1"
        ) {

            return res.status(400).json({
                message:
                    "Tu sede está inactiva. No puedes crear encuestadores."
            });
        }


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


        const role =
            "SURVEYOR";


        const initialPassword =
            generatePassword(14);


        const hashedPassword =
            await bcrypt.hash(
                initialPassword,
                10
            );


        const userId =
            await userModel.createUser(
                cleanNames,
                cleanSurnames,
                role,
                cleanEmail,
                hashedPassword,
                "1",
                supervisor.branchId
            );


        try {

            await transporter.sendMail({

                from:
                    process.env.SMTP_FROM,

                to:
                    cleanEmail,

                subject:
                    "Acceso como encuestador - Observatorio",

                text: `
Hola ${cleanNames} ${cleanSurnames}.

Tu cuenta de ENCUESTADOR ha sido creada correctamente.

Sede: ${branch.name}
Campus: ${branch.campus}

Correo: ${cleanEmail}
Contraseña temporal: ${initialPassword}

Por seguridad, cambia tu contraseña después de iniciar sesión.

Observatorio de Bienestar Financiero
                `
            });

        } catch (mailError) {

            console.error(
                "Error al enviar correo:",
                mailError
            );


            await userModel.deleteUser(
                userId
            );


            return res.status(500).json({
                message:
                    "No se pudo enviar el correo con las credenciales"
            });
        }


        const createdUser =
            await userModel.getUserById(
                userId
            );


        return res.status(201).json({

            message:
                "Encuestador creado correctamente y credenciales enviadas por correo",

            user:
                createdUser

        });

    } catch (error) {

        console.error(
            "Error al crear encuestador:",
            error
        );

        return res.status(500).json({
            message:
                "El encuestador no pudo ser creado"
        });
    }
}


/*
 * =========================================
 * OBTENER ENCUESTADORES DEL SUPERVISOR
 * =========================================
 */

async function getSurveyors(req, res) {

    try {

        const supervisor =
            await userModel.getUserById(
                req.user.id
            );


        if (!supervisor) {

            return res.status(404).json({
                message:
                    "Supervisor no encontrado"
            });
        }


        if (!supervisor.branchId) {
            return res.json([]);
        }


        const surveyors =
            await userModel.getSurveyorsByBranch(
                supervisor.branchId
            );


        return res.json(surveyors);

    } catch (error) {

        console.error(
            "Error cargando encuestadores:",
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
 * ACTIVAR / DESACTIVAR SUPERVISOR
 * =========================================
 */

async function updateUserStatus(
    req,
    res
) {

    try {

        const { id } = req.params;

        const { status } = req.body;


        let normalizedStatus;


        if (
            status === "1" ||
            status === 1 ||
            status === true
        ) {

            normalizedStatus = "1";

        } else if (
            status === "0" ||
            status === 0 ||
            status === false
        ) {

            normalizedStatus = "0";

        } else {

            return res.status(400).json({
                message:
                    "El estado debe ser 1 o 0"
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
                normalizedStatus
            );


        if (!affectedRows) {

            return res.status(400).json({
                message:
                    "No se pudo actualizar el estado"
            });
        }


        return res.json({

            message:
                normalizedStatus === "1"
                    ? "Supervisor activado correctamente"
                    : "Supervisor desactivado correctamente",

            user: {
                id:
                    user.id,

                status:
                    normalizedStatus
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


/*
 * =========================================
 * ACTUALIZAR SEDE DEL SUPERVISOR
 * =========================================
 */

async function updateUserBranch(
    req,
    res
) {

    try {

        const { id } = req.params;

        let { branchId } = req.body;


        if (
            branchId === "" ||
            branchId === undefined
        ) {
            branchId = null;
        }


        if (
            branchId !== null
        ) {

            branchId =
                Number(branchId);


            if (
                !Number.isInteger(branchId) ||
                branchId <= 0
            ) {

                return res.status(400).json({
                    message:
                        "La sede seleccionada no es válida"
                });
            }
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


        if (
            String(user.role)
                .toUpperCase() !==
            "SUPERVISOR"
        ) {

            return res.status(400).json({
                message:
                    "Solo se puede asignar sede a supervisores"
            });
        }


        await userModel.updateUserBranch(
            id,
            branchId
        );


        const updatedUser =
            await userModel.getUserById(
                id
            );


        return res.json({

            message:
                branchId === null
                    ? "Sede retirada correctamente"
                    : "Sede actualizada correctamente",

            user:
                updatedUser

        });

    } catch (error) {

        console.error(
            "Error actualizando sede:",
            error
        );

        return res.status(
            error.statusCode || 500
        ).json({
            message:
                error.message ||
                "No se pudo actualizar la sede"
        });
    }
}


/*
 * =========================================
 * MI PERFIL
 * =========================================
 */

async function getMe(req, res) {

    try {

        const user =
            await userModel.getUserById(
                req.user.id
            );


        if (!user) {

            return res.status(404).json({
                message:
                    "Usuario no encontrado"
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


        return res.json(user);

    } catch (error) {

        console.error(
            "Error al obtener perfil:",
            error
        );

        return res.status(500).json({
            message:
                "Error al obtener el perfil"
        });
    }
}


/*
 * =========================================
 * CAMBIAR MI PASSWORD
 * =========================================
 */

async function changePassword(
    req,
    res
) {

    try {

        const {
            currentPassword,
            newPassword
        } = req.body;


        if (
            !currentPassword ||
            !newPassword
        ) {

            return res.status(400).json({
                message:
                    "La contraseña actual y la nueva son obligatorias"
            });
        }


        if (
            newPassword.length < 8
        ) {

            return res.status(400).json({
                message:
                    "La nueva contraseña debe tener al menos 8 caracteres"
            });
        }


        const user =
            await userModel.getUserByIdWithPassword(
                req.user.id
            );


        if (!user) {

            return res.status(404).json({
                message:
                    "Usuario no encontrado"
            });
        }


        const correct =
            await bcrypt.compare(
                currentPassword,
                user.password
            );


        if (!correct) {

            return res.status(400).json({
                message:
                    "La contraseña actual es incorrecta"
            });
        }


        const samePassword =
            await bcrypt.compare(
                newPassword,
                user.password
            );


        if (samePassword) {

            return res.status(400).json({
                message:
                    "La nueva contraseña debe ser diferente"
            });
        }


        const hashedPassword =
            await bcrypt.hash(
                newPassword,
                10
            );


        await userModel.updatePassword(
            user.id,
            hashedPassword
        );


        return res.json({
            message:
                "Contraseña actualizada correctamente"
        });

    } catch (error) {

        console.error(
            "Error al cambiar contraseña:",
            error
        );

        return res.status(500).json({
            message:
                "No se pudo cambiar la contraseña"
        });
    }
}


module.exports = {
    getUsers,
    getUserById,
    createUser,
    createSurveyor,
    getSurveyors,
    updateUserStatus,
    updateUserBranch,
    getMe,
    changePassword
};