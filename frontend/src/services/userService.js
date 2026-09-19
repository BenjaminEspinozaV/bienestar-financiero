import API_URL from "./api";


export async function getUsers() {

    const token =
        localStorage.getItem("token");


    const response =
        await fetch(
            `${API_URL}/users`,
            {
                headers: {
                    Authorization:
                        `Bearer ${token}`
                }
            }
        );


    if (!response.ok) {

        const result =
            await response.json()
                .catch(() => ({}));

        throw new Error(
            result.message ||
            "Error al obtener usuarios"
        );

    }


    return await response.json();
}


export async function createSupervisor(data) {

    const token =
        localStorage.getItem("token");


    const response =
        await fetch(
            `${API_URL}/users`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json",

                    Authorization:
                        `Bearer ${token}`
                },

                body: JSON.stringify({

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
        await response.json();


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al crear supervisor"
        );

    }


    return result;
}
export async function updateUserStatus(
    id,
    status
) {

    const token =
        localStorage.getItem("token");


    const response =
        await fetch(
            `${API_URL}/users/${id}/status`,
            {
                method: "PATCH",

                headers: {

                    "Content-Type":
                        "application/json",

                    Authorization:
                        `Bearer ${token}`

                },

                body: JSON.stringify({
                    status
                })
            }
        );


    const result =
        await response.json();


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al actualizar el estado del usuario"
        );

    }


    return result;
}