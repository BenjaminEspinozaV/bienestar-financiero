import API_URL from "./api";


function getAuthHeaders() {

    const token =
        localStorage.getItem("token");

    return {
        Authorization:
            `Bearer ${token}`
    };
}


// ======================================
// OBTENER SEDES
// ======================================

export async function getBranches() {

    const response =
        await fetch(
            `${API_URL}/branches`,
            {
                headers:
                    getAuthHeaders()
            }
        );


    const result =
        await response.json();


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al obtener sedes"
        );

    }


    return result;
}


// ======================================
// CREAR SEDE
// ======================================

export async function createBranch(branch) {

    const response =
        await fetch(
            `${API_URL}/branches`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json",

                    ...getAuthHeaders()
                },

                body:
                    JSON.stringify(branch)
            }
        );


    const result =
        await response.json();


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al crear sede"
        );

    }


    return result;
}


// ======================================
// ACTUALIZAR SEDE
// ======================================

export async function updateBranch(
    id,
    branch
) {

    const response =
        await fetch(
            `${API_URL}/branches/${id}`,
            {
                method: "PUT",

                headers: {
                    "Content-Type":
                        "application/json",

                    ...getAuthHeaders()
                },

                body:
                    JSON.stringify(branch)
            }
        );


    const result =
        await response.json();


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al actualizar sede"
        );

    }


    return result;
}


// ======================================
// ASIGNAR SUPERVISOR
// ======================================

export async function assignSupervisor(
    branchId,
    supervisorId
) {

    const response =
        await fetch(
            `${API_URL}/branches/${branchId}/assign-supervisor`,
            {
                method: "PUT",

                headers: {
                    "Content-Type":
                        "application/json",

                    ...getAuthHeaders()
                },

                body: JSON.stringify({
                    supervisorId
                })
            }
        );


    const result =
        await response.json();


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al asignar supervisor"
        );

    }


    return result;
}


// ======================================
// QUITAR SUPERVISOR
// ======================================

export async function removeSupervisor(
    branchId
) {

    const response =
        await fetch(
            `${API_URL}/branches/${branchId}/remove-supervisor`,
            {
                method: "PUT",

                headers:
                    getAuthHeaders()
            }
        );


    const result =
        await response.json();


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al quitar supervisor"
        );

    }


    return result;
}