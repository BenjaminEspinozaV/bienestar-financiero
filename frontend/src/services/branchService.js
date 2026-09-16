import API_URL from "./api";

export async function getBranches() {
    const response = await fetch(`${API_URL}/branches`);

    if (!response.ok) {
        throw new Error("Error al obtener sedes");
    }

    return await response.json();
}

export async function createBranch(branch) {
    const response = await fetch(`${API_URL}/branches`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(branch)
    });

    if (!response.ok) {
        const error = await response.json();

        throw new Error(
            error.message || "Error al crear sede"
        );
    }

    return await response.json();
}