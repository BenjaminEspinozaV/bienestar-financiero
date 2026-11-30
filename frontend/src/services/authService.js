import API_URL from "./api";


export async function login(
    email,
    password
) {

    const response =
        await fetch(
            `${API_URL}/auth/login`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    email,
                    password
                })
            }
        );

    const data =
        await response.json();

    if (!response.ok) {

        throw new Error(
            data.message ||
            "Error al iniciar sesión"
        );

    }

    return data;
}


export async function forgotPassword(
    email
) {

    const response =
        await fetch(
            `${API_URL}/auth/forgot-password`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    email
                })
            }
        );

    const data =
        await response.json();

    if (!response.ok) {

        throw new Error(
            data.message ||
            "Error al solicitar recuperación"
        );

    }

    return data;
}


export async function resetPassword(
    token,
    newPassword
) {

    const response =
        await fetch(
            `${API_URL}/auth/reset-password`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({

                    token,

                    newPassword

                })
            }
        );

    const data =
        await response.json();

    if (!response.ok) {

        throw new Error(
            data.message ||
            "Error al cambiar la contraseña"
        );

    }

    return data;
}