import API_URL from "./api";


export async function getEvents() {

    const token =
        localStorage.getItem("token");


    const response =
        await fetch(
            `${API_URL}/events`,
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
            "Error al obtener eventos"
        );

    }


    return await response.json();
}


export async function createEvent(data) {

    const token =
        localStorage.getItem("token");


    const response =
        await fetch(
            `${API_URL}/events`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json",

                    Authorization:
                        `Bearer ${token}`
                },

                body: JSON.stringify({

                    title:
                        data.title,

                    date:
                        data.date,

                    modality:
                        data.modality,

                    location:
                        data.location,

                    URL:
                        data.URL,

                    description:
                        data.description,

                    file_id:
                        data.file_id || null

                })
            }
        );


    const result =
        await response.json();


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al crear evento"
        );

    }


    return result;
}


export async function updateEvent(
    id,
    data
) {

    const token =
        localStorage.getItem("token");


    const response =
        await fetch(
            `${API_URL}/events/${id}`,
            {
                method: "PUT",

                headers: {
                    "Content-Type":
                        "application/json",

                    Authorization:
                        `Bearer ${token}`
                },

                body: JSON.stringify({

                    title:
                        data.title,

                    date:
                        data.date,

                    modality:
                        data.modality,

                    location:
                        data.location,

                    URL:
                        data.URL,

                    description:
                        data.description,

                    file_id:
                        data.file_id || null

                })
            }
        );


    const result =
        await response.json();


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al actualizar evento"
        );

    }


    return result;
}


export async function deleteEvent(id) {

    const token =
        localStorage.getItem("token");


    const response =
        await fetch(
            `${API_URL}/events/${id}`,
            {
                method: "DELETE",

                headers: {
                    Authorization:
                        `Bearer ${token}`
                }
            }
        );


    const result =
        await response.json();


    if (!response.ok) {

        throw new Error(
            result.message ||
            "Error al eliminar evento"
        );

    }


    return result;
}