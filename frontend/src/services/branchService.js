import API_URL from "./api";

import {
    authFetch
} from "./authFetch";


/*
 * =========================================
 * OBTENER SEDES
 * =========================================
 */

export async function getBranches() {

    const response =
        await authFetch(
            `${API_URL}/branches`
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al obtener sedes"
        );
    }


    return result;
}


/*
 * =========================================
 * OBTENER SEDE
 * =========================================
 */

export async function getBranchById(
    id
) {

    const response =
        await authFetch(
            `${API_URL}/branches/${id}`
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al obtener la sede"
        );
    }


    return result;
}


/*
 * =========================================
 * CREAR SEDE
 * =========================================
 */

export async function createBranch(
    branch
) {

    const response =
        await authFetch(
            `${API_URL}/branches`,
            {
                method:
                    "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify(branch)
            }
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al crear sede"
        );
    }


    return result;
}


/*
 * =========================================
 * ACTUALIZAR SEDE
 * =========================================
 */

export async function updateBranch(
    id,
    branch
) {

    const response =
        await authFetch(
            `${API_URL}/branches/${id}`,
            {
                method:
                    "PUT",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify(branch)
            }
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al actualizar sede"
        );
    }


    return result;
}


/*
 * =========================================
 * ASIGNAR SUPERVISOR
 * =========================================
 */

export async function assignSupervisor(
    branchId,
    supervisorId
) {

    const response =
        await authFetch(
            `${API_URL}/branches/${branchId}/supervisor`,
            {
                method:
                    "PATCH",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify({
                        supervisorId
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
            "Error al asignar la sede"
        );
    }


    return result;
}


/*
 * =========================================
 * QUITAR SUPERVISOR
 * =========================================
 */

export async function removeSupervisor(
    branchId
) {

    const response =
        await authFetch(
            `${API_URL}/branches/${branchId}/supervisor`,
            {
                method:
                    "DELETE"
            }
        );


    const result =
        await response
            .json()
            .catch(() => ({}));


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al retirar el supervisor"
        );
    }


    return result;
}