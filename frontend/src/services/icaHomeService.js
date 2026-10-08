import API_URL from "./api";

export async function getICAHomeProfile() {
    const response = await fetch(`${API_URL}/ica/perfil`);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "No se pudo cargar el perfil del ICA"
        );
    }

    return data;
}

export async function getICAHomeGenderGap() {
    const response = await fetch(`${API_URL}/ica/brecha`);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "No se pudo cargar la brecha de género del ICA"
        );
    }

    return data;
}