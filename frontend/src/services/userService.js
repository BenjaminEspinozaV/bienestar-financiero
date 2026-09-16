import API_URL from "./api";

export async function getUsers() {
    const response = await fetch(`${API_URL}/users`);

    if (!response.ok) {
        throw new Error("Error al obtener usuarios");
    }

    return await response.json();
}

export async function getUserById(id) {
    const response = await fetch(`${API_URL}/users/${id}`);

    if (!response.ok) {
        throw new Error("Error al obtener el usuario");
    }

    return await response.json();
}

export async function createUser(user) {
    const response = await fetch(`${API_URL}/users`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(user)
    });

    if (!response.ok) {
        const error = await response.json();

        throw new Error(
            error.message || "Error al crear usuario"
        );
    }

    return await response.json();
}