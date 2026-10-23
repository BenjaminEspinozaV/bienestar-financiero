import API_URL from "./api";
import { authFetch } from "./authFetch";

const SEMESTER_API_URL = `${API_URL}/private-sector`;

async function requestSemesterApi(path, options) {
    const response = await authFetch(`${SEMESTER_API_URL}${path}`, options);
    let data;
    try {
        data = await response.json();
    } catch {
        throw new Error("El servidor devolvió una respuesta inválida.");
    }

    if (!response.ok) {
        throw new Error(data.message || "No se pudo completar la operación del semestre SPE.");
    }
    return data;
}

export function getPrivateSectorSurveySemesters() {
    return requestSemesterApi("/survey-semesters");
}

export function getPrivateSectorSurveySemesterStatus(semester) {
    const params = new URLSearchParams({ semester });
    return requestSemesterApi(`/survey-semester-status?${params.toString()}`);
}

export function getPrivateSectorSurveySemesterHistory(semester) {
    const params = new URLSearchParams({ semester });
    return requestSemesterApi(`/survey-semester-history?${params.toString()}`);
}

export function closePrivateSectorSurveySemester(semester) {
    return requestSemesterApi(
        `/survey-semesters/${encodeURIComponent(semester)}/close`,
        { method: "POST" }
    );
}

export function reopenPrivateSectorSurveySemester(semester, justification) {
    return requestSemesterApi(
        `/survey-semesters/${encodeURIComponent(semester)}/reopen`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ justification })
        }
    );
}
