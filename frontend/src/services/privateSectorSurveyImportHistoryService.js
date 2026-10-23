import API_URL from "./api";
import { authFetch } from "./authFetch";

export async function getPrivateSectorSurveyImportHistory(semester) {
    const params = new URLSearchParams({ semester });
    const response = await authFetch(
        `${API_URL}/private-sector/survey-imports?${params.toString()}`
    );
    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "No fue posible cargar el historial de encuestas SPE."
        );
    }

    return data;
}
