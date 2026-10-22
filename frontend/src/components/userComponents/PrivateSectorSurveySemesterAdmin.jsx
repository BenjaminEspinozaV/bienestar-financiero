import { useCallback, useEffect, useRef, useState } from "react";
import {
    closePrivateSectorSurveySemester,
    getPrivateSectorSurveySemesterHistory,
    getPrivateSectorSurveySemesterStatus,
    getPrivateSectorSurveySemesters,
    reopenPrivateSectorSurveySemester
} from "../../services/privateSectorSurveySemesterService";
import "./PrivateSectorSurveySemesterAdmin.css";

function formatDate(value) {
    return value
        ? new Date(value).toLocaleString("es-BO")
        : "No disponible";
}

function PrivateSectorSurveySemesterAdmin() {
    const [semesters, setSemesters] = useState([]);
    const [selectedSemester, setSelectedSemester] = useState("");
    const [state, setState] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const loadRequestId = useRef(0);

    const loadSemester = useCallback(async (semester) => {
        const requestId = ++loadRequestId.current;
        if (!semester) {
            setState(null);
            setHistory([]);
            return;
        }

        setSelectedSemester(semester);
        setLoading(true);
        setError("");
        setSuccess("");
        try {
            const [status, audit] = await Promise.all([
                getPrivateSectorSurveySemesterStatus(semester),
                getPrivateSectorSurveySemesterHistory(semester)
            ]);
            if (requestId !== loadRequestId.current) return;
            setState(status);
            setHistory(audit);
            setSemesters((current) => (
                current.some((item) => item.semester === status.semester)
                    ? current.map((item) => (
                        item.semester === status.semester ? status : item
                    ))
                    : [status, ...current]
            ));
        } catch (loadError) {
            if (requestId !== loadRequestId.current) return;
            console.error("Error consultando el control de semestres SPE:", loadError);
            setError(loadError.message || "No se pudo cargar el estado del semestre SPE.");
            setState(null);
            setHistory([]);
        } finally {
            if (requestId === loadRequestId.current) {
                setLoading(false);
            }
        }
    }, []);

    const refreshSemesters = useCallback(async () => {
        const results = await getPrivateSectorSurveySemesters();
        setSemesters(results);
        return results;
    }, []);

    useEffect(() => {
        let mounted = true;

        async function loadInitialState() {
            try {
                const results = await refreshSemesters();
                if (!mounted) return;
                const initialSemester = results[0]?.semester || "";
                if (initialSemester) {
                    await loadSemester(initialSemester);
                } else {
                    setLoading(false);
                }
            } catch (loadError) {
                console.error("Error consultando semestres SPE:", loadError);
                if (mounted) {
                    setError(loadError.message || "No se pudieron cargar los semestres SPE.");
                    setLoading(false);
                }
            }
        }

        loadInitialState();
        return () => {
            mounted = false;
        };
    }, [loadSemester, refreshSemesters]);

    async function handleClose() {
        if (!state || state.status !== "OPEN") return;
        const semester = state.semester;
        const confirmed = window.confirm(
            `¿Confirmas cerrar ${semester}?\n\n`
            + `Encuestas actuales: ${state.surveyCount}\n\n`
            + "No se podrán subir nuevas encuestas a este semestre. "
            + "Los datos históricos permanecerán disponibles."
        );
        if (!confirmed) return;

        setSaving(true);
        setError("");
        setSuccess("");
        try {
            const result = await closePrivateSectorSurveySemester(semester);
            setState(result.state);
            setSuccess(result.message);
            const [freshState, audit] = await Promise.all([
                getPrivateSectorSurveySemesterStatus(semester),
                getPrivateSectorSurveySemesterHistory(semester)
            ]);
            setState(freshState);
            setHistory(audit);
            await refreshSemesters();
        } catch (actionError) {
            console.error("Error cerrando semestre SPE:", actionError);
            setError(
                actionError.message
                || "No se pudo cerrar o actualizar el estado del semestre SPE."
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleReopen() {
        if (!state || state.status !== "CLOSED") return;
        const justification = window.prompt(
            `Ingresa la justificación para reabrir ${state.semester}:`
        );
        if (justification === null) return;
        if (!justification.trim()) {
            setError("La justificación para reabrir el semestre es obligatoria.");
            return;
        }
        const semester = state.semester;
        const confirmed = window.confirm(
            `¿Confirmas reabrir ${semester}?\n\n`
            + "Al reabrirlo se permitirán nuevas cargas conforme a los permisos actuales. "
            + "Los datos existentes y el historial de auditoría se conservarán."
        );
        if (!confirmed) return;

        setSaving(true);
        setError("");
        setSuccess("");
        try {
            const result = await reopenPrivateSectorSurveySemester(
                semester,
                justification.trim()
            );
            setState(result.state);
            setSuccess(result.message);
            const [freshState, audit] = await Promise.all([
                getPrivateSectorSurveySemesterStatus(semester),
                getPrivateSectorSurveySemesterHistory(semester)
            ]);
            setState(freshState);
            setHistory(audit);
            await refreshSemesters();
        } catch (actionError) {
            console.error("Error reabriendo semestre SPE:", actionError);
            setError(
                actionError.message
                || "No se pudo reabrir o actualizar el estado del semestre SPE."
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="spe-semester-admin">
            <header className="spe-semester-admin-heading">
                <span className="dashboard-eyebrow">ADMINISTRACIÓN SPE</span>
                <h1>Control de semestres SPE</h1>
                <p>
                    Consulta los registros agregados y administra la disponibilidad de carga
                    de cada semestre.
                </p>
            </header>

            <label className="spe-semester-admin-picker">
                <span>SEMESTRE</span>
                <input
                    list="spe-admin-semester-options"
                    value={selectedSemester}
                    onChange={(event) => {
                        const semester = event.target.value.trim().toUpperCase();
                        setSelectedSemester(semester);
                        if (/^S[12] \d{4}$/.test(semester)) {
                            loadSemester(semester);
                        } else {
                            loadRequestId.current += 1;
                            setState(null);
                            setHistory([]);
                            setLoading(false);
                        }
                    }}
                    placeholder="Selecciona o ingresa S1 2026"
                    aria-label="Selecciona o ingresa un semestre SPE"
                />
                <datalist id="spe-admin-semester-options">
                    {semesters.map((item) => (
                        <option key={item.semester} value={item.semester} />
                    ))}
                </datalist>
            </label>

            {error && <div className="spe-semester-admin-message error" role="alert">{error}</div>}
            {success && <div className="spe-semester-admin-message success" role="status">{success}</div>}

            {loading ? (
                <p className="dashboard-loading" role="status">Cargando estado del semestre...</p>
            ) : state ? (
                <>
                    <section className="spe-semester-state-card">
                        <div className="spe-semester-state-heading">
                            <div>
                                <span className="dashboard-eyebrow">ESTADO DEL SEMESTRE</span>
                                <h2>{state.semester}</h2>
                            </div>
                            <span className={`spe-semester-status ${state.status.toLowerCase()}`}>
                                {state.status === "CLOSED" ? "Cerrado" : "Abierto"}
                            </span>
                        </div>

                        <div className="spe-semester-metrics">
                            <article>
                                <span>ENCUESTAS</span>
                                <strong>{state.surveyCount}</strong>
                            </article>
                            <article>
                                <span>RESPUESTAS</span>
                                <strong>{state.answerCount}</strong>
                            </article>
                        </div>

                        {state.closedAt && (
                            <dl className="spe-semester-closure-details">
                                <div>
                                    <dt>Último cierre</dt>
                                    <dd>{formatDate(state.closedAt)}</dd>
                                </div>
                                <div>
                                    <dt>Administrador</dt>
                                    <dd>{state.closedByName || "No disponible"}</dd>
                                </div>
                            </dl>
                        )}

                        {state.status === "OPEN" ? (
                            <button
                                type="button"
                                className="spe-semester-action close"
                                onClick={handleClose}
                                disabled={saving}
                            >
                                {saving ? "Procesando..." : "Cerrar semestre"}
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="spe-semester-action reopen"
                                onClick={handleReopen}
                                disabled={saving}
                            >
                                {saving ? "Procesando..." : "Reabrir semestre"}
                            </button>
                        )}
                    </section>

                    <section className="spe-semester-audit">
                        <div className="spe-semester-audit-heading">
                            <h2>Historial de cierres y reaperturas</h2>
                            <span>{history.length} acciones</span>
                        </div>
                        {history.length === 0 ? (
                            <p className="spe-semester-empty">
                                Este semestre aún no tiene cierres ni reaperturas registrados.
                            </p>
                        ) : (
                            <div className="spe-semester-audit-list">
                                {history.map((entry, index) => (
                                    <article
                                        className="spe-semester-audit-entry"
                                        key={`${entry.actedAt}-${entry.action}-${index}`}
                                    >
                                        <div>
                                            <strong>
                                                {entry.action === "CLOSE" ? "Semestre cerrado" : "Semestre reabierto"}
                                            </strong>
                                            <span>{formatDate(entry.actedAt)}</span>
                                        </div>
                                        <p>
                                            {entry.previousStatus === "OPEN" ? "Abierto" : "Cerrado"}
                                            {" → "}
                                            {entry.newStatus === "OPEN" ? "Abierto" : "Cerrado"}
                                            {" · "}
                                            {entry.adminName}
                                            {" · "}
                                            {entry.surveyCount} encuestas al momento de la acción
                                        </p>
                                        {entry.justification && (
                                            <small>Justificación: {entry.justification}</small>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                </>
            ) : (
                <p className="spe-semester-empty">
                    Ingresa un semestre con formato S1 2026 o S2 2026 para consultar su estado.
                </p>
            )}
        </section>
    );
}

export default PrivateSectorSurveySemesterAdmin;
