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

    const formData =
        new FormData();

    formData.append(
        "title",
        data.title
    );

    formData.append(
        "date",
        data.date
    );

    formData.append(
        "modality",
        data.modality
    );

    formData.append(
        "location",
        data.location
    );

    formData.append(
        "URL",
        data.URL || ""
    );

    formData.append(
        "description",
        data.description || ""
    );

    if (data.imageFile) {

        formData.append(
            "image",
            data.imageFile
        );

    }

    const response =
        await fetch(
            `${API_URL}/events`,
            {
                method: "POST",

                headers: {
                    Authorization:
                        `Bearer ${token}`
                },

                body: formData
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


export async function updateEvent(id, data) {

    const token =
        localStorage.getItem("token");

    const formData =
        new FormData();

    formData.append(
        "title",
        data.title
    );

    formData.append(
        "date",
        data.date
    );

    formData.append(
        "modality",
        data.modality
    );

    formData.append(
        "location",
        data.location
    );

    formData.append(
        "URL",
        data.URL || ""
    );

    formData.append(
        "description",
        data.description || ""
    );

    if (data.imageFile) {

        formData.append(
            "image",
            data.imageFile
        );

    }

    if (data.removeImage) {

        formData.append(
            "removeImage",
            "true"
        );

    }

    const response =
        await fetch(
            `${API_URL}/events/${id}`,
            {
                method: "PUT",

                headers: {
                    Authorization:
                        `Bearer ${token}`
                },

                body: formData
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