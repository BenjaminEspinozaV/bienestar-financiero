/*
 * =========================================
 * OBTENER TOKEN
 * =========================================
 */

export function getToken() {
    return localStorage.getItem("token");
}


/*
 * =========================================
 * LIMPIAR SESIÓN
 * =========================================
 */

export function clearSession() {

    localStorage.removeItem("token");
    localStorage.removeItem("user");
}


/*
 * =========================================
 * FETCH AUTENTICADO
 * =========================================
 */

export async function authFetch(
    url,
    options = {}
) {

    const token =
        getToken();


    if (!token) {

        clearSession();

        window.location.replace("/login");

        throw new Error(
            "Sesión no encontrada"
        );
    }


    const headers =
        new Headers(
            options.headers || {}
        );


    headers.set(
        "Authorization",
        `Bearer ${token}`
    );


    const response =
        await fetch(
            url,
            {
                ...options,
                headers
            }
        );


    /*
     * JWT inválido / expirado
     */

    if (
        response.status === 401
    ) {

        clearSession();

        window.location.replace("/login");

        throw new Error(
            "Sesión expirada"
        );
    }


    return response;
}