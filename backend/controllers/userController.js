const bcrypt = require("bcrypt");
const crypto = require("crypto");

const userModel = require("../models/user");
const branchModel = require("../models/branch");
const transporter = require("../config/mailer");

function httpError(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function generatePassword(length = 14) {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const numbers = "23456789";
    const symbols = "!@#$%&*";

    const all = upper + lower + numbers + symbols;

    let password = "";

    password += upper[crypto.randomInt(0, upper.length)];
    password += lower[crypto.randomInt(0, lower.length)];
    password += numbers[crypto.randomInt(0, numbers.length)];
    password += symbols[crypto.randomInt(0, symbols.length)];

    while (password.length < length) {
        password += all[crypto.randomInt(0, all.length)];
    }

    const characters = password.split("");

    for (let i = characters.length - 1; i > 0; i -= 1) {
        const j = crypto.randomInt(0, i + 1);

        [characters[i], characters[j]] = [
            characters[j],
            characters[i]
        ];
    }

    return characters.join("");
}

function normalizeRole(role) {
    return String(role || "").trim().toUpperCase();
}

function normalizeText(value) {
    return String(value ?? "").trim();
}

function validateUserFields({ names, surnames, email }) {
    const cleanNames = normalizeText(names);
    const cleanSurnames = normalizeText(surnames);
    const cleanEmail = normalizeText(email).toLowerCase();

    if (!cleanNames || !cleanSurnames || !cleanEmail) {
        throw httpError(
            "Nombres, apellidos y correo son obligatorios"
        );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        throw httpError("El correo electrónico no es válido");
    }

    return {
        names: cleanNames,
        surnames: cleanSurnames,
        email: cleanEmail
    };
}

/*
 * Valida que la sede exista y esté activa.
 *
 * IMPORTANTE:
 * No se comprueba si ya hay otro supervisor en esa sede.
 * Se permiten varios supervisores por sede.
 */
async function validateBranch(branchId, { required = false } = {}) {
    if (
        branchId === "" ||
        branchId === undefined ||
        branchId === null
    ) {
        if (required) {
            throw httpError(
                "Debes asignar una sede al encuestador"
            );
        }

        return null;
    }

    const normalizedId = Number(branchId);

    if (
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {
        throw httpError("La sede seleccionada no es válida");
    }

    const branch = await branchModel.getBranchById(normalizedId);

    if (!branch) {
        throw httpError("La sede seleccionada no existe", 404);
    }

    if (String(branch.status) !== "1") {
        throw httpError("La sede seleccionada está inactiva");
    }

    return normalizedId;
}

/*
 * El correo se considera duplicado únicamente si pertenece a
 * una cuenta diferente a la que se está editando.
 */
async function ensureEmailAvailable(email, exceptId = null) {
    const existing = await userModel.getUserByEmailExcludingId(
        email,
        exceptId
    );

    if (existing) {
        throw httpError(
            "El correo electrónico ya está registrado",
            409
        );
    }
}

/*
 * Restringe al supervisor a la gestión de encuestadores
 * pertenecientes a su propia sede.
 */
async function ensureSupervisorCanManageSurveyor(req, target) {
    if (normalizeRole(req.user?.role) !== "SUPERVISOR") {
        return null;
    }

    const supervisor = await userModel.getUserById(req.user.id);

    if (!supervisor || String(supervisor.status) !== "1") {
        throw httpError(
            "La cuenta del supervisor no está activa",
            403
        );
    }

    if (normalizeRole(target.role) !== "SURVEYOR") {
        throw httpError(
            "Solo puedes gestionar cuentas de encuestadores",
            403
        );
    }

    if (
        !supervisor.branchId ||
        Number(target.branchId) !== Number(supervisor.branchId)
    ) {
        throw httpError(
            "Solo puedes gestionar encuestadores de tu sede",
            403
        );
    }

    return supervisor;
}

/* =========================================
   OBTENER TODOS LOS USUARIOS
========================================= */

async function getUsers(req, res) {
    try {
        const users = await userModel.getAllUsers();

        return res.json(users);
    } catch (error) {
        console.error("Error al obtener usuarios:", error);

        return res.status(500).json({
            message: "Error al obtener los usuarios"
        });
    }
}

/* =========================================
   OBTENER USUARIO POR ID
========================================= */

async function getUserById(req, res) {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "El ID del usuario no es válido"
            });
        }

        const user = await userModel.getUserById(id);

        if (!user) {
            return res.status(404).json({
                message: "Usuario no encontrado"
            });
        }

        return res.json(user);
    } catch (error) {
        console.error("Error al obtener usuario:", error);

        return res.status(500).json({
            message: "Error al obtener el usuario"
        });
    }
}

/* =========================================
   CREAR CUENTA
========================================= */

async function createAccount({
    names,
    surnames,
    email,
    role,
    branchId,
    requester
}) {
    const fields = validateUserFields({
        names,
        surnames,
        email
    });

    const cleanRole = normalizeRole(role);

    const allowedRoles = [
        "ADMIN",
        "SUPERVISOR",
        "SURVEYOR"
    ];

    if (!allowedRoles.includes(cleanRole)) {
        throw httpError("El rol seleccionado no es válido");
    }

    const requesterRole = normalizeRole(requester?.role);

    let normalizedBranchId = null;

    if (requesterRole === "SUPERVISOR") {
        if (cleanRole !== "SURVEYOR") {
            throw httpError(
                "Un supervisor solo puede crear encuestadores",
                403
            );
        }

        const supervisor = await userModel.getUserById(requester.id);

        if (!supervisor || String(supervisor.status) !== "1") {
            throw httpError(
                "La cuenta del supervisor no está activa",
                403
            );
        }

        if (!supervisor.branchId) {
            throw httpError(
                "No tienes una sede asignada. El administrador debe asignarte una sede antes de crear encuestadores."
            );
        }

        const branch = await branchModel.getBranchById(
            supervisor.branchId
        );

        if (!branch || String(branch.status) !== "1") {
            throw httpError(
                "Tu sede no está activa. No puedes crear encuestadores."
            );
        }

        // El encuestador hereda la sede de su supervisor.
        normalizedBranchId = Number(supervisor.branchId);
    } else if (requesterRole === "ADMIN") {
        if (cleanRole === "ADMIN") {
            normalizedBranchId = null;
        } else {
            normalizedBranchId = await validateBranch(branchId, {
                required: cleanRole === "SURVEYOR"
            });
        }
    } else {
        throw httpError(
            "No tienes permisos para crear usuarios",
            403
        );
    }

    await ensureEmailAvailable(fields.email);

    const initialPassword = generatePassword(14);
    const hashedPassword = await bcrypt.hash(initialPassword, 10);

    const userId = await userModel.createUser(
        fields.names,
        fields.surnames,
        cleanRole,
        fields.email,
        hashedPassword,
        1,
        normalizedBranchId
    );

    let branch = null;

    if (normalizedBranchId) {
        branch = await branchModel.getBranchById(
            normalizedBranchId
        );
    }

    try {
        const branchText = branch
            ? `Sede: ${branch.name}\nCampus: ${branch.campus || "No especificado"}`
            : cleanRole === "ADMIN"
                ? "Esta cuenta no requiere sede asignada."
                : "Actualmente no tienes una sede asignada.";

        await transporter.sendMail({
            from: process.env.SMTP_FROM,
            to: fields.email,
            subject: "Acceso al Observatorio de Bienestar Financiero",
            text:
                `Hola ${fields.names} ${fields.surnames}.\n\n` +
                `Se ha creado tu cuenta con el rol ${cleanRole}.\n\n` +
                `Correo: ${fields.email}\n` +
                `Contraseña temporal: ${initialPassword}\n` +
                `${branchText}\n\n` +
                "Por seguridad, cambia tu contraseña después de iniciar sesión.\n\n" +
                "Observatorio de Bienestar Financiero"
        });
    } catch (mailError) {
        console.error(
            "Error al enviar correo de credenciales:",
            mailError
        );

        try {
            await userModel.deleteUser(userId);
        } catch (deleteError) {
            console.error(
                "No se pudo revertir la cuenta sin correo:",
                deleteError
            );
        }

        throw httpError(
            "No se pudo enviar el correo con las credenciales. No se creó la cuenta.",
            500
        );
    }

    const roleLabel = cleanRole === "SURVEYOR"
        ? "Encuestador"
        : cleanRole === "SUPERVISOR"
            ? "Supervisor"
            : "Administrador";

    return {
        message:
            `${roleLabel} creado correctamente y credenciales enviadas por correo`,
        user: await userModel.getUserById(userId)
    };
}

/* =========================================
   CREAR USUARIO DESDE ADMINISTRADOR
========================================= */

async function createUser(req, res) {
    try {
        const result = await createAccount({
            ...req.body,
            role: req.body.role || "SUPERVISOR",
            requester: req.user
        });

        return res.status(201).json(result);
    } catch (error) {
        console.error("Error al crear usuario:", error);

        return res.status(error.statusCode || 500).json({
            message: error.message || "El usuario no pudo ser creado"
        });
    }
}

/* =========================================
   CREAR ENCUESTADOR DESDE SUPERVISOR
========================================= */

async function createSurveyor(req, res) {
    try {
        const result = await createAccount({
            ...req.body,
            role: "SURVEYOR",
            requester: req.user
        });

        return res.status(201).json(result);
    } catch (error) {
        console.error("Error al crear encuestador:", error);

        return res.status(error.statusCode || 500).json({
            message: error.message || "El encuestador no pudo ser creado"
        });
    }
}

/* =========================================
   OBTENER ENCUESTADORES DEL SUPERVISOR
========================================= */

async function getSurveyors(req, res) {
    try {
        const supervisor = await userModel.getUserById(req.user.id);

        if (
            !supervisor ||
            normalizeRole(supervisor.role) !== "SUPERVISOR"
        ) {
            return res.status(403).json({
                message: "Solo un supervisor puede consultar sus encuestadores"
            });
        }

        if (String(supervisor.status) !== "1") {
            return res.status(403).json({
                message: "La cuenta del supervisor no está activa"
            });
        }

        if (!supervisor.branchId) {
            return res.json([]);
        }

        const surveyors = await userModel.getSurveyorsByBranch(
            supervisor.branchId
        );

        return res.json(surveyors);
    } catch (error) {
        console.error("Error cargando encuestadores:", error);

        return res.status(500).json({
            message: "Error al obtener encuestadores"
        });
    }
}

/* =========================================
   EDITAR USUARIO
========================================= */

async function updateUser(req, res) {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "El ID del usuario no es válido"
            });
        }

        if (Number(req.user.id) === id) {
            return res.status(400).json({
                message: "Para editar tu propia cuenta, utiliza Mi perfil"
            });
        }

        const existing = await userModel.getUserById(id);

        if (!existing) {
            return res.status(404).json({
                message: "Usuario no encontrado"
            });
        }

        const requesterRole = normalizeRole(req.user.role);

        if (requesterRole === "SUPERVISOR") {
            await ensureSupervisorCanManageSurveyor(req, existing);
        } else if (requesterRole !== "ADMIN") {
            return res.status(403).json({
                message: "No tienes permisos para editar usuarios"
            });
        }

        const fields = validateUserFields({
            names: req.body.names,
            surnames: req.body.surnames,
            email: req.body.email
        });

        // No marca como duplicado el correo del mismo usuario.
        await ensureEmailAvailable(fields.email, id);

        // El supervisor no puede modificar roles.
        // El administrador puede cambiar el rol.
        const targetRole = requesterRole === "ADMIN"
            ? normalizeRole(req.body.role || existing.role)
            : "SURVEYOR";

        const allowedRoles = [
            "ADMIN",
            "SUPERVISOR",
            "SURVEYOR"
        ];

        if (!allowedRoles.includes(targetRole)) {
            return res.status(400).json({
                message: "El rol seleccionado no es válido"
            });
        }

        let normalizedBranchId = null;

        if (targetRole !== "ADMIN") {
            const hasBranchInRequest =
                Object.prototype.hasOwnProperty.call(
                    req.body,
                    "branchId"
                );

            const branchCandidate = hasBranchInRequest
                ? req.body.branchId
                : existing.branchId;

            const candidateIsEmpty =
                branchCandidate === "" ||
                branchCandidate === undefined ||
                branchCandidate === null;

            if (
                targetRole === "SURVEYOR" &&
                candidateIsEmpty
            ) {
                return res.status(400).json({
                    message: "Debes asignar una sede al encuestador"
                });
            }

            normalizedBranchId = candidateIsEmpty
                ? null
                : await validateBranch(branchCandidate, {
                    required: targetRole === "SURVEYOR"
                });
        }

        /*
         * ADMIN no tiene sede.
         * SUPERVISOR puede no tener sede o compartirla con otros.
         * SURVEYOR requiere sede.
         */
        await userModel.updateBasicUser(id, {
            names: fields.names,
            surnames: fields.surnames,
            email: fields.email,
            role: targetRole,
            branchId: normalizedBranchId
        });

        return res.json({
            message: "Usuario actualizado correctamente",
            user: await userModel.getUserById(id)
        });
    } catch (error) {
        console.error("Error al actualizar usuario:", error);

        return res.status(error.statusCode || 500).json({
            message: error.message || "No se pudo actualizar el usuario"
        });
    }
}

/* =========================================
   ACTIVAR / DESACTIVAR USUARIO
========================================= */

async function updateUserStatus(req, res) {
    try {
        const id = Number(req.params.id);
        const status = String(req.body.status);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "El ID del usuario no es válido"
            });
        }

        if (status !== "0" && status !== "1") {
            return res.status(400).json({
                message: "El estado debe ser 1 o 0"
            });
        }

        if (Number(req.user.id) === id) {
            return res.status(400).json({
                message: "No puedes cambiar el estado de tu propia cuenta"
            });
        }

        const user = await userModel.getUserById(id);

        if (!user) {
            return res.status(404).json({
                message: "Usuario no encontrado"
            });
        }

        const requesterRole = normalizeRole(req.user.role);

        if (requesterRole === "SUPERVISOR") {
            await ensureSupervisorCanManageSurveyor(req, user);
        } else if (requesterRole !== "ADMIN") {
            return res.status(403).json({
                message: "No tienes permisos para cambiar el estado"
            });
        }

        const affectedRows = await userModel.updateUserStatus(
            id,
            Number(status)
        );

        if (!affectedRows) {
            return res.status(400).json({
                message: "No se pudo actualizar el estado"
            });
        }

        return res.json({
            message: status === "1"
                ? "Usuario activado correctamente"
                : "Usuario desactivado correctamente",
            user: {
                id: user.id,
                status: Number(status)
            }
        });
    } catch (error) {
        console.error("Error al actualizar estado:", error);

        return res.status(error.statusCode || 500).json({
            message: error.message || "Error al actualizar el estado"
        });
    }
}

/* =========================================
   ELIMINAR USUARIO LÓGICAMENTE
========================================= */

async function removeUser(req, res) {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "El ID del usuario no es válido"
            });
        }

        if (Number(req.user.id) === id) {
            return res.status(400).json({
                message: "No puedes eliminar tu propia cuenta"
            });
        }

        const user = await userModel.getUserById(id);

        if (!user) {
            return res.status(404).json({
                message: "Usuario no encontrado"
            });
        }

        const requesterRole = normalizeRole(req.user.role);

        if (requesterRole === "SUPERVISOR") {
            await ensureSupervisorCanManageSurveyor(req, user);
        } else if (requesterRole !== "ADMIN") {
            return res.status(403).json({
                message: "No tienes permisos para eliminar usuarios"
            });
        }

        const affectedRows = await userModel.softDeleteUser(id);

        if (!affectedRows) {
            return res.status(400).json({
                message: "No se pudo eliminar la cuenta"
            });
        }

        return res.json({
            message: "Cuenta eliminada correctamente"
        });
    } catch (error) {
        console.error("Error al eliminar usuario:", error);

        return res.status(error.statusCode || 500).json({
            message: error.message || "No se pudo eliminar la cuenta"
        });
    }
}

/* =========================================
   ACTUALIZAR SEDE DEL SUPERVISOR
========================================= */

async function updateUserBranch(req, res) {
    try {
        const id = Number(req.params.id);
        let { branchId } = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "El ID del usuario no es válido"
            });
        }

        if (branchId === "" || branchId === undefined) {
            branchId = null;
        }

        const user = await userModel.getUserById(id);

        if (!user) {
            return res.status(404).json({
                message: "Usuario no encontrado"
            });
        }

        if (normalizeRole(user.role) !== "SUPERVISOR") {
            return res.status(400).json({
                message: "Solo se puede asignar sede a supervisores"
            });
        }

        await userModel.updateUserBranch(id, branchId);

        return res.json({
            message: branchId === null
                ? "Sede retirada correctamente"
                : "Sede actualizada correctamente",
            user: await userModel.getUserById(id)
        });
    } catch (error) {
        console.error("Error actualizando sede:", error);

        return res.status(error.statusCode || 500).json({
            message: error.message || "No se pudo actualizar la sede"
        });
    }
}

/* =========================================
   OBTENER PERFIL PROPIO
========================================= */

async function getMe(req, res) {
    try {
        const user = await userModel.getUserById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "Usuario no encontrado"
            });
        }

        if (String(user.status) !== "1") {
            return res.status(403).json({
                message: "El usuario está inactivo"
            });
        }

        return res.json(user);
    } catch (error) {
        console.error("Error al obtener perfil:", error);

        return res.status(500).json({
            message: "Error al obtener el perfil"
        });
    }
}

/* =========================================
   ACTUALIZAR PERFIL PROPIO
========================================= */

async function updateMe(req, res) {
    try {
        const user = await userModel.getUserById(req.user.id);

        if (!user || String(user.status) !== "1") {
            return res.status(403).json({
                message: "La cuenta no está activa"
            });
        }

        const fields = validateUserFields({
            names: req.body.names,
            surnames: req.body.surnames,
            email: req.body.email
        });

        /*
         * Se excluye el ID propio al revisar el correo.
         * El correo actual se puede conservar.
         * El correo de otra cuenta no se puede utilizar.
         */
        await ensureEmailAvailable(fields.email, user.id);

        /*
         * Actualización exclusiva de nombres, apellidos y correo.
         * No envía ni modifica el rol ni la sede.
         */
        await userModel.updateUserProfile(user.id, fields);

        return res.json({
            message: "Perfil actualizado correctamente",
            user: await userModel.getUserById(user.id)
        });
    } catch (error) {
        console.error("Error actualizando perfil:", error);

        return res.status(error.statusCode || 500).json({
            message: error.message || "No se pudo actualizar el perfil"
        });
    }
}

/* =========================================
   CAMBIAR CONTRASEÑA
========================================= */

async function changePassword(req, res) {
    try {
        const {
            currentPassword,
            newPassword
        } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "La contraseña actual y la nueva son obligatorias"
            });
        }

        if (String(newPassword).length < 8) {
            return res.status(400).json({
                message: "La nueva contraseña debe tener al menos 8 caracteres"
            });
        }

        const user = await userModel.getUserByIdWithPassword(
            req.user.id
        );

        if (!user) {
            return res.status(404).json({
                message: "Usuario no encontrado o inactivo"
            });
        }

        const correct = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!correct) {
            return res.status(400).json({
                message: "La contraseña actual es incorrecta"
            });
        }

        const samePassword = await bcrypt.compare(
            newPassword,
            user.password
        );

        if (samePassword) {
            return res.status(400).json({
                message: "La nueva contraseña debe ser diferente"
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await userModel.updatePassword(
            user.id,
            hashedPassword
        );

        return res.json({
            message: "Contraseña actualizada correctamente"
        });
    } catch (error) {
        console.error("Error al cambiar contraseña:", error);

        return res.status(500).json({
            message: "No se pudo cambiar la contraseña"
        });
    }
}

module.exports = {
    getUsers,
    getUserById,
    createUser,
    createSurveyor,
    getSurveyors,
    updateUser,
    updateUserStatus,
    removeUser,
    updateUserBranch,
    getMe,
    updateMe,
    changePassword
};