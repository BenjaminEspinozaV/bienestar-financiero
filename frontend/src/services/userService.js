import API_URL from "./api";

import {
    authFetch
} from "./authFetch";


/*
 * =========================================
 * OBTENER USUARIOS
 * =========================================
 */

export async function getUsers() {

    const response =
        await authFetch(
            `${API_URL}/users`
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al obtener usuarios"
        );
    }


    return result;
}


/*
 * =========================================
 * CREAR SUPERVISOR
 * =========================================
 */

export async function createSupervisor(
    data
) {

    const response =
        await authFetch(
            `${API_URL}/users`,
            {
                method:
                    "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify({
                        names:
                            data.names,

                        surnames:
                            data.surnames,

                        email:
                            data.email,

                        branchId:
                            data.branchId ?? null
                    })
            }
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al crear supervisor"
        );
    }


    return result;
}


/*
 * =========================================
 * CREAR ENCUESTADOR
 * =========================================
 */

export async function createSurveyor(
    data
) {

    const response =
        await authFetch(
            `${API_URL}/users/surveyors`,
            {
                method:
                    "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify({
                        names:
                            data.names,

                        surnames:
                            data.surnames,

                        email:
                            data.email
                    })
            }
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al crear encuestador"
        );
    }


    return result;
}


/*
 * =========================================
 * MIS ENCUESTADORES
 * =========================================
 */

export async function getSurveyors() {

    const response =
        await authFetch(
            `${API_URL}/users/surveyors`
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al obtener encuestadores"
        );
    }


    return result;
}


/*
 * =========================================
 * ACTUALIZAR ESTADO
 * =========================================
 */

export async function updateUserStatus(
    id,
    status
) {

    const normalizedStatus =
        String(status) === "1"
            ? "1"
            : "0";


    const response =
        await authFetch(
            `${API_URL}/users/${id}/status`,
            {
                method:
                    "PATCH",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify({
                        status:
                            normalizedStatus
                    })
            }
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al actualizar el estado"
        );
    }


    return result;
}


/*
 * =========================================
 * ACTUALIZAR SEDE DEL SUPERVISOR
 * =========================================
 */

export async function updateUserBranch(
    id,
    branchId
) {

    const response =
        await authFetch(
            `${API_URL}/users/${id}/branch`,
            {
                method:
                    "PATCH",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify({
                        branchId:
                            branchId ?? null
                    })
            }
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al actualizar la sede"
        );
    }


    return result;
}


/*
 * =========================================
 * USUARIO ACTUAL
 * =========================================
 */

export async function getCurrentUser() {

    const response =
        await authFetch(
            `${API_URL}/users/me`
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al obtener el perfil"
        );
    }


    return result;
}


/*
 * =========================================
 * CAMBIAR PASSWORD
 * =========================================
 */

export async function changePassword(
    currentPassword,
    newPassword
) {

    const response =
        await authFetch(
            `${API_URL}/users/me/password`,
            {
                method:
                    "PATCH",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify({
                        currentPassword,
                        newPassword
                    })
            }
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al cambiar la contraseña"
        );
    }


    return result;
}