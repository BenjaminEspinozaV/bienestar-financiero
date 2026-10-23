import API_URL from "./api";

export async function getPrivateSectorSurveyResults(semester = "") {
    const params = new URLSearchParams();
    if (semester) {
        params.set("semester", semester);
    }

    const query = params.toString();
    const url = `${API_URL}/private-sector/survey-results${query ? `?${query}` : ""}`;
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "No se pudieron cargar los resultados de encuestas SPE."
        );
    }

    return data;
}
