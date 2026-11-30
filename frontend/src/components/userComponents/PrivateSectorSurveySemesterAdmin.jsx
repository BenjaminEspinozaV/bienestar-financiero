import { useCallback, useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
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
        if (!state || state.status !== "OPEN" || saving) return;

        const semester = state.semester;

        const confirmed = await Swal.fire({
            icon: "warning",
            title: "¿Cerrar semestre?",
            html: `
            <p>¿Confirmas cerrar el semestre <strong>${semester}</strong>?</p>
            <br/>
            <p>Encuestas actuales: <strong>${state.surveyCount ?? 0}</strong></p>
            <br/>
            <p>No se podrán subir nuevas encuestas a este semestre.
            Los datos históricos permanecerán disponibles.</p>
        `,
            background: "#050c1c",
            color: "#f8fafc",
            showCancelButton: true,
            confirmButtonText: "Sí, cerrar semestre",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#22d3ee",
            cancelButtonColor: "#475569",
            customClass: {
                popup: "ica-swal-popup",
                title: "ica-swal-title",
                confirmButton: "ica-swal-button",
            },
        });

        if (!confirmed.isConfirmed) return;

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

            Swal.fire({
                icon: "success",
                title: "¡Semestre cerrado!",
                text: result.message || "El semestre se cerró correctamente.",
                background: "#050c1c",
                color: "#f8fafc",
                confirmButtonText: "Aceptar",
                confirmButtonColor: "#22d3ee",
                customClass: {
                    popup: "ica-swal-popup",
                    title: "ica-swal-title",
                    confirmButton: "ica-swal-button",
                },
            });

        } catch (actionError) {
            console.error("Error cerrando semestre SPE:", actionError);

            Swal.fire({
                icon: "error",
                title: "Error al cerrar semestre",
                text: actionError.message
                    || "No se pudo cerrar o actualizar el estado del semestre SPE.",
                background: "#050c1c",
                color: "#f8fafc",
                confirmButtonText: "Aceptar",
                confirmButtonColor: "#22d3ee",
                customClass: {
                    popup: "ica-swal-popup",
                    title: "ica-swal-title",
                    confirmButton: "ica-swal-button",
                },
            });

        } finally {
            setSaving(false);
        }
    }

    async function handleReopen() {
        if (!state || state.status !== "CLOSED" || saving) return;

        const semester = state.semester;

        // 1. Solicitar justificación
        const { value: justification, isConfirmed } = await Swal.fire({
            icon: "warning",
            title: "Reabrir semestre",
            html: `
            <p>Ingresa la justificación para reabrir el semestre
            <strong>${semester}</strong>.</p>
        `,
            input: "textarea",
            inputPlaceholder: "Escribe la justificación...",
            inputAttributes: {
                "aria-label": "Justificación para reabrir el semestre",
            },
            background: "#050c1c",
            color: "#f8fafc",
            showCancelButton: true,
            confirmButtonText: "Continuar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#22d3ee",
            cancelButtonColor: "#475569",
            customClass: {
                popup: "ica-swal-popup",
                title: "ica-swal-title",
                confirmButton: "ica-swal-button",
            },
            inputValidator: (value) => {
                if (!value || !value.trim()) {
                    return "La justificación es obligatoria.";
                }
            },
        });

        if (!isConfirmed) return;

        // 2. Confirmar reapertura
        const confirmation = await Swal.fire({
            icon: "question",
            title: "¿Reabrir semestre?",
            text: `Se permitirán nuevas cargas para ${semester} conforme a los permisos actuales. Los datos existentes y el historial de auditoría se conservarán.`,
            background: "#050c1c",
            color: "#f8fafc",
            showCancelButton: true,
            confirmButtonText: "Sí, reabrir",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#22d3ee",
            cancelButtonColor: "#475569",
            customClass: {
                popup: "ica-swal-popup",
                title: "ica-swal-title",
                confirmButton: "ica-swal-button",
            },
        });

        if (!confirmation.isConfirmed) return;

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

            Swal.fire({
                icon: "success",
                title: "¡Semestre reabierto!",
                text: result.message || "El semestre se reabrió correctamente.",
                background: "#050c1c",
                color: "#f8fafc",
                confirmButtonText: "Aceptar",
                confirmButtonColor: "#22d3ee",
                customClass: {
                    popup: "ica-swal-popup",
                    title: "ica-swal-title",
                    confirmButton: "ica-swal-button",
                },
            });

        } catch (actionError) {
            console.error("Error reabriendo semestre SPE:", actionError);

            Swal.fire({
                icon: "error",
                title: "Error al reabrir semestre",
                text: actionError.message
                    || "No se pudo reabrir o actualizar el estado del semestre SPE.",
                background: "#050c1c",
                color: "#f8fafc",
                confirmButtonText: "Aceptar",
                confirmButtonColor: "#22d3ee",
                customClass: {
                    popup: "ica-swal-popup",
                    title: "ica-swal-title",
                    confirmButton: "ica-swal-button",
                },
            });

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
                    id="spe-semester-picker"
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
                            <span id="spe-semester-status" className={`spe-semester-status ${state.status.toLowerCase()}`}>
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
                                id="spe-semester-close"
                                onClick={handleClose}
                                disabled={saving}
                            >
                                {saving ? "Procesando..." : "Cerrar semestre"}
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="spe-semester-action reopen"
                                id="spe-semester-reopen"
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
