import API_URL
    from "./api";


export async function
getPrivateSectorDashboard(
    semester = ""
) {

    const params =
        new URLSearchParams();


    if (semester) {

        params.set(
            "semester",
            semester
        );

    }


    const query =
        params.toString();


    const url =
        `${API_URL}/private-sector/dashboard${
            query
                ? `?${query}`
                : ""
        }`;


    const response =
        await fetch(url);


    const data =
        await response.json();


    if (!response.ok) {

        throw new Error(

            data.message
            ||
            "No se pudo cargar el dashboard del Sector Privado"

        );

    }


    return data;
}