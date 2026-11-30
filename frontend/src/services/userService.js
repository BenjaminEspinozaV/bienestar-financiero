import API_URL from "./api";
import { authFetch } from "./authFetch";

async function request(
    path,
    options = {},
    fallbackMessage = "Error al procesar la solicitud"
) {
    const response = await authFetch(`${API_URL}${path}`, options);

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.message || fallbackMessage);
    }

    return result;
}

function jsonOptions(method, body) {
    return {
        method,
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    };
}

/* =========================================
   OBTENER USUARIOS
========================================= */

export function getUsers() {
    return request(
        "/users",
        {},
        "Error al obtener usuarios"
    );
}

/* =========================================
   CREAR USUARIO
========================================= */

export function createUser(data) {
    const role = String(
        data.role || "SUPERVISOR"
    ).toUpperCase();

    return request(
        "/users",
        jsonOptions("POST", {
            names: data.names,
            surnames: data.surnames,
            email: data.email,
            role,
            branchId: role === "ADMIN"
                ? null
                : data.branchId ?? null
        }),
        "Error al crear usuario"
    );
}

export function createSupervisor(data) {
    return createUser({
        ...data,
        role: "SUPERVISOR"
    });
}

/* =========================================
   CREAR ENCUESTADOR
========================================= */

export function createSurveyor(data, supervisorScope = true) {
    if (supervisorScope) {
        return request(
            "/users/surveyors",
            jsonOptions("POST", {
                names: data.names,
                surnames: data.surnames,
                email: data.email
            }),
            "Error al crear encuestador"
        );
    }

    return createUser({
        ...data,
        role: "SURVEYOR"
    });
}

/* =========================================
   OBTENER ENCUESTADORES
========================================= */

export function getSurveyors() {
    return request(
        "/users/surveyors",
        {},
        "Error al obtener encuestadores"
    );
}

/* =========================================
   ACTIVAR / DESACTIVAR USUARIO
========================================= */

export function updateUserStatus(
    id,
    status,
    supervisorScope = false
) {
    const normalizedStatus = String(status) === "1"
        ? "1"
        : "0";

    const path = supervisorScope
        ? `/users/surveyors/${id}/status`
        : `/users/${id}/status`;

    return request(
        path,
        jsonOptions("PATCH", {
            status: normalizedStatus
        }),
        "Error al actualizar el estado"
    );
}

/* =========================================
   ACTUALIZAR SEDE DE SUPERVISOR
========================================= */

export function updateUserBranch(id, branchId) {
    return request(
        `/users/${id}/branch`,
        jsonOptions("PATCH", {
            branchId: branchId ?? null
        }),
        "Error al actualizar la sede"
    );
}

/* =========================================
   EDITAR USUARIO
========================================= */

export function updateUser(
    id,
    data,
    supervisorScope = false
) {
    const path = supervisorScope
        ? `/users/surveyors/${id}`
        : `/users/${id}`;

    const payload = {
        names: data.names,
        surnames: data.surnames,
        email: data.email
    };

    /*
     * Cuando un supervisor edita a un encuestador,
     * solo envía nombres, apellidos y correo.
     *
     * Cuando un administrador edita una cuenta,
     * envía el rol y la sede únicamente si esos campos
     * están presentes en data.
     */
    if (!supervisorScope) {
        if (
            Object.prototype.hasOwnProperty.call(
                data,
                "role"
            )
        ) {
            payload.role = data.role;
        }

        if (
            Object.prototype.hasOwnProperty.call(
                data,
                "branchId"
            )
        ) {
            payload.branchId =
                String(data.role || "").toUpperCase() === "ADMIN"
                    ? null
                    : data.branchId ?? null;
        }
    }

    return request(
        path,
        jsonOptions("PATCH", payload),
        "Error al actualizar usuario"
    );
}

/* =========================================
   ELIMINAR USUARIO
========================================= */

export function removeUser(
    id,
    supervisorScope = false
) {
    const path = supervisorScope
        ? `/users/surveyors/${id}`
        : `/users/${id}`;

    return request(
        path,
        {
            method: "DELETE"
        },
        "Error al eliminar usuario"
    );
}

/* =========================================
   OBTENER PERFIL PROPIO
========================================= */

export function getCurrentUser() {
    return request(
        "/users/me",
        {},
        "Error al obtener el perfil"
    );
}

/* =========================================
   EDITAR PERFIL PROPIO
========================================= */

export function updateMe(data) {
    return request(
        "/users/me",
        jsonOptions("PATCH", {
            names: data.names,
            surnames: data.surnames,
            email: data.email
        }),
        "Error al actualizar el perfil"
    );
}

/* =========================================
   CAMBIAR CONTRASEÑA
========================================= */

export function changePassword(
    currentPassword,
    newPassword
) {
    return request(
        "/users/me/password",
        jsonOptions("PATCH", {
            currentPassword,
            newPassword
        }),
        "Error al cambiar la contraseña"
    );
}