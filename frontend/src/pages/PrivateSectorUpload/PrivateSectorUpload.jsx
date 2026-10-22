import { useEffect, useRef, useState } from "react";
import API_URL from "../../services/api";
import "./PrivateSectorUpload.css";

const PRIVATE_SECTOR_API_URL = `${API_URL}/private-sector`;

const initialForm = {
    semester: "",
    companyCount: "",
    favorable: "",
    neutral: "",
    desfavorable: "",
    pib: "",
    inflacion: "",
    tipoCambio: "",
    empleo: "",
    barrier1: "",
    barrier2: "",
    barrier3: ""
};

function parseHistoryDetails(details) {
    if (details && typeof details === "object" && !Array.isArray(details)) {
        return details;
    }
    if (typeof details !== "string") return null;
    try {
        const parsed = JSON.parse(details);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed)
            ? parsed
            : null;
    } catch {
        return null;
    }
}

function getAuthHeaders() {
    const token = localStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function PrivateSectorUpload() {
    const [activeTab, setActiveTab] = useState("excel");
    const [file, setFile] = useState(null);
    const [dragging, setDragging] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [downloadingTemplate, setDownloadingTemplate] = useState(false);
    const [uploadStatus, setUploadStatus] = useState("");
    const [error, setError] = useState("");
    const [history, setHistory] = useState([]);
    const [expandedHistory, setExpandedHistory] = useState(null);
    const [form, setForm] = useState(initialForm);
    const fileInput = useRef(null);

    async function loadHistory() {
        const response = await fetch(`${PRIVATE_SECTOR_API_URL}/history`, {
            headers: getAuthHeaders()
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.message || "No se pudo cargar el historial");
        }
        setHistory(result);
        setError("");
    }

    useEffect(() => {
        let active = true;
        fetch(`${PRIVATE_SECTOR_API_URL}/history`, { headers: getAuthHeaders() })
            .then(async (response) => {
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.message || "No se pudo cargar el historial");
                }
                return result;
            })
            .then((result) => {
                if (active) setHistory(result);
            })
            .catch((loadError) => {
                console.error("Error cargando historial de Sector Privado:", loadError);
                if (active) setError(loadError.message);
            });
        return () => {
            active = false;
        };
    }, []);

    function updateForm(name, value) {
        setForm((current) => ({ ...current, [name]: value }));
    }

    function selectFile(selectedFile) {
        if (!selectedFile) return;
        setFile(selectedFile);
        setError("");
        setUploadStatus("Archivo seleccionado");
    }

    function validateManual() {
        const semester = form.semester.trim().toUpperCase().replace(/\s+/g, " ");
        if (!/^S[12] \d{4}$/.test(semester)) {
            return "Selecciona el semestre desde la pestaña Cargar Excel antes de guardar.";
        }
        const companyCount = Number(form.companyCount);
        if (
            String(form.companyCount).trim() === ""
            || !Number.isInteger(companyCount)
            || companyCount <= 0
        ) {
            return "Ingresa una cantidad total de empresas válida (entero mayor que cero).";
        }
        for (const field of [
            "favorable",
            "neutral",
            "desfavorable",
            "pib",
            "inflacion",
            "tipoCambio",
            "empleo"
        ]) {
            const value = Number(form[field]);
            if (
                String(form[field]).trim() === ""
                || !Number.isFinite(value)
                || value < 0
                || value > 100
            ) {
                return "Completa todos los porcentajes con números entre 0 y 100.";
            }
        }
        const propensityTotal =
            Number(form.favorable)
            + Number(form.neutral)
            + Number(form.desfavorable);
        if (Math.abs(propensityTotal - 100) > 0.0100001) {
            return "Los porcentajes de Propensión a invertir deben sumar 100%.";
        }
        if (![form.barrier1, form.barrier2, form.barrier3].every((barrier) => barrier.trim())) {
            return "Completa las tres barreras al comercio.";
        }
        return "";
    }

    async function submitManual(event) {
        event.preventDefault();
        setError("");
        const validationError = validateManual();
        if (validationError) {
            setError(validationError);
            return;
        }

        setProcessing(true);
        setUploadStatus("Actualizando dashboard");
        try {
            const response = await fetch(`${PRIVATE_SECTOR_API_URL}/manual`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...getAuthHeaders()
                },
                body: JSON.stringify({
                    semester: form.semester.trim().toUpperCase().replace(/\s+/g, " "),
                    companyCount: Number(form.companyCount),
                    favorable: Number(form.favorable),
                    neutral: Number(form.neutral),
                    desfavorable: Number(form.desfavorable),
                    pib: Number(form.pib),
                    inflacion: Number(form.inflacion),
                    tipoCambio: Number(form.tipoCambio),
                    empleo: Number(form.empleo),
                    barriers: [form.barrier1, form.barrier2, form.barrier3].map((name) => ({
                        name: name.trim(),
                        count: 1
                    }))
                })
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.message || "No se pudieron guardar los datos.");
            }
            setUploadStatus("Datos cargados correctamente");
            setForm(initialForm);
            await loadHistory();
        } catch (submitError) {
            setError(submitError.message);
            setUploadStatus("");
        } finally {
            setProcessing(false);
        }
    }

    async function submitFile() {
        if (!file) {
            setError("Selecciona un archivo antes de continuar.");
            return;
        }
        const semester = form.semester.trim().toUpperCase().replace(/\s+/g, " ");
        if (!/^S[12] \d{4}$/.test(semester)) {
            setError("El semestre debe tener el formato S1 2026 o S2 2026.");
            return;
        }

        setProcessing(true);
        setError("");
        setUploadStatus("Validando archivo");
        try {
            const payload = new FormData();
            payload.append("file", file);
            payload.append("semester", semester);
            setUploadStatus("Procesando datos");
            const endpoint = file.name.toLowerCase().endsWith(".csv") ? "upload-csv" : "upload-excel";
            const response = await fetch(`${PRIVATE_SECTOR_API_URL}/${endpoint}`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: payload
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.message || "No se pudo procesar el archivo.");
            }
            setUploadStatus("Actualizando dashboard");
            await loadHistory();
            setUploadStatus("Datos cargados correctamente");
            setFile(null);
            if (fileInput.current) fileInput.current.value = "";
        } catch (submitError) {
            setError(submitError.message);
            setUploadStatus("");
        } finally {
            setProcessing(false);
        }
    }

    async function downloadTemplate() {
        setError("");
        setDownloadingTemplate(true);

        try {
            const response = await fetch(`${PRIVATE_SECTOR_API_URL}/template`, {
                headers: getAuthHeaders()
            });
            const blob = await response.blob();

            if (!response.ok) {
                let message = "No se pudo descargar la plantilla oficial de Sector Privado.";
                try {
                    const result = JSON.parse(await blob.text());
                    message = result.message || message;
                } catch (parseError) {
                    if (!(parseError instanceof SyntaxError)) throw parseError;
                }
                throw new Error(message);
            }

            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download = "Plantilla_Sector_Privado_Exportador.xlsx";
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
        } catch (downloadError) {
            console.error("Error descargando la plantilla de Sector Privado:", downloadError);
            setError(
                downloadError.message
                || "No se pudo descargar la plantilla oficial. Inténtalo nuevamente."
            );
        } finally {
            setDownloadingTemplate(false);
        }
    }

    function handleDrop(event) {
        event.preventDefault();
        setDragging(false);
        selectFile(event.dataTransfer.files[0]);
    }

    return (
        <section className="private-sector-upload">
            <div className="ps-upload-tabs" role="tablist" aria-label="Tipo de carga">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "excel"}
                    className={activeTab === "excel" ? "active" : ""}
                    onClick={() => setActiveTab("excel")}
                >
                    Cargar Excel
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "manual"}
                    className={activeTab === "manual" ? "active" : ""}
                    onClick={() => setActiveTab("manual")}
                >
                    Carga manual
                </button>
            </div>

            {activeTab === "excel" ? (
                <div className="ps-upload-content">
                    <header className="ps-upload-header">
                        <h2>Cargar datos Sector Privado Exportador</h2>
                        <p>Observatorio empresas exportadoras. El dato es nacional.</p>
                    </header>

                    <div className="ps-upload-fields">
                        <div className="ps-upload-field">
                            <label htmlFor="ps-upload-semester">SEMESTRE</label>
                            <input
                                id="ps-upload-semester"
                                value={form.semester}
                                onChange={(event) => updateForm("semester", event.target.value)}
                                placeholder="S1 2026"
                                list="ps-semester-options"
                            />
                            <datalist id="ps-semester-options">
                                <option value="S1 2026" />
                                <option value="S2 2026" />
                            </datalist>
                        </div>
                    </div>

                    <label
                        className={`ps-dropzone${dragging ? " is-dragging" : ""}${processing ? " is-disabled" : ""}`}
                        onDragOver={(event) => {
                            event.preventDefault();
                            if (!processing) setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={handleDrop}
                    >
                        <input
                            ref={fileInput}
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            hidden
                            disabled={processing}
                            onChange={(event) => selectFile(event.target.files[0])}
                        />
                        <div className="ps-dropzone-content">
                            <span className="ps-dropzone-icon" aria-hidden="true">📄</span>
                            <h3>Arrastrá el archivo aquí o hacé clic para seleccionar</h3>
                            <p>Plantilla Sector Privado.xlsx · .xls · .csv</p>
                            {file && <span className="ps-selected-file">{file.name}</span>}
                        </div>
                    </label>

                    <div className="ps-upload-actions">
                        <button
                            type="button"
                            className="ps-btn-secondary"
                            onClick={downloadTemplate}
                            disabled={downloadingTemplate}
                        >
                            📄 {downloadingTemplate ? "Descargando..." : "Descargar plantilla oficial (Excel)"}
                        </button>
                        <button type="button" className="ps-btn-primary" onClick={submitFile} disabled={processing}>
                            {processing ? "Procesando..." : "⬆ Subir y procesar"}
                        </button>
                    </div>
                    {uploadStatus && (
                        <ol className="ps-upload-status" aria-live="polite">
                            {[
                                "Archivo seleccionado",
                                "Validando archivo",
                                "Procesando datos",
                                "Actualizando dashboard",
                                "Datos cargados correctamente"
                            ].map((status) => (
                                <li key={status} className={status === uploadStatus ? "current" : status === "Datos cargados correctamente" && uploadStatus === status ? "complete" : ""}>
                                    {status}
                                </li>
                            ))}
                        </ol>
                    )}
                    {error && <div className="ps-upload-error" role="alert">{error}</div>}
                </div>
            ) : (
                <form className="ps-upload-content ps-manual-form" onSubmit={submitManual}>
                    <header className="ps-upload-header">
                        <h2>Registro manual Sector Privado Exportador</h2>
                        <p>Ingresá los agregados del semestre. Para las 41 respuestas individuales, usá la opción Excel.</p>
                    </header>

                    <h3 className="ps-manual-section-title">Datos generales</h3>

                    <section className="ps-form-card ps-form-card--propensity">
                        <h3>PROPENSIÓN A INVERTIR</h3>
                        <div className="ps-form-grid ps-form-grid--one-column">
                            <label>
                                Cantidad total de empresas
                                <input type="number" min="1" step="1" required value={form.companyCount} onChange={(event) => updateForm("companyCount", event.target.value)} />
                            </label>
                            <label>
                                Favorable (%)
                                <input type="number" min="0" max="100" step="0.01" required value={form.favorable} onChange={(event) => updateForm("favorable", event.target.value)} />
                            </label>
                            <label>
                                Neutral (%)
                                <input type="number" min="0" max="100" step="0.01" required value={form.neutral} onChange={(event) => updateForm("neutral", event.target.value)} />
                            </label>
                            <label>
                                Desfavorable (%)
                                <input type="number" min="0" max="100" step="0.01" required value={form.desfavorable} onChange={(event) => updateForm("desfavorable", event.target.value)} />
                            </label>
                        </div>
                    </section>

                    <section className="ps-form-card ps-form-card--macro">
                        <h3>EXPECTATIVAS MACRO (% EMPRESAS OPTIMISTAS)</h3>
                        <div className="ps-form-grid ps-form-grid--one-column">
                            <label>
                                Expectativas PIB (%)
                                <input type="number" min="0" max="100" step="0.01" required value={form.pib} onChange={(event) => updateForm("pib", event.target.value)} />
                            </label>
                            <label>
                                Expectativas Inflación (%)
                                <input type="number" min="0" max="100" step="0.01" required value={form.inflacion} onChange={(event) => updateForm("inflacion", event.target.value)} />
                            </label>
                            <label>
                                Expectativas Tipo de Cambio
                                <input type="number" min="0" max="100" step="0.01" required value={form.tipoCambio} onChange={(event) => updateForm("tipoCambio", event.target.value)} />
                            </label>
                            <label>
                                Expectativas Empleo (%)
                                <input type="number" min="0" max="100" step="0.01" required value={form.empleo} onChange={(event) => updateForm("empleo", event.target.value)} />
                            </label>
                        </div>
                    </section>

                    <section className="ps-form-card ps-form-card--barriers">
                        <h3>BARRERAS AL COMERCIO (TOP 3)</h3>
                        <div className="ps-form-grid ps-form-grid--one-column">
                            <label>
                                1ª Barrera principal
                                <input type="text" required placeholder="Ej: Tipo de cambio" value={form.barrier1} onChange={(event) => updateForm("barrier1", event.target.value)} />
                            </label>
                            <label>
                                2ª Barrera
                                <input type="text" required placeholder="Ej: Tipo de cambio" value={form.barrier2} onChange={(event) => updateForm("barrier2", event.target.value)} />
                            </label>
                            <label>
                                3ª Barrera
                                <input type="text" required placeholder="Ej: Tipo de cambio" value={form.barrier3} onChange={(event) => updateForm("barrier3", event.target.value)} />
                            </label>
                        </div>
                    </section>
                    {error && <div className="ps-upload-error" role="alert">{error}</div>}
                    {uploadStatus && <p className="ps-upload-success" aria-live="polite">{uploadStatus}</p>}
                    <button type="submit" className="ps-btn-primary ps-save-button" disabled={processing}>
                        {processing ? "Guardando..." : "Guardar semestre"}
                    </button>
                </form>
            )}

            <section className="ps-history">
                <h2>Historial de cargas</h2>
                <span className="ps-history-count">
                    {new Set(history.map((item) => item.semester)).size} semestres registrados
                </span>
                {history.length === 0 ? (
                    <div className="ps-history-empty">Aún no existen cargas registradas.</div>
                ) : (
                    <div className="ps-history-list">
                        {history.map((item) => {
                            const details = parseHistoryDetails(item.details);
                            const fileName = item.fileName || "";
                            const uploadType = /\.csv$/i.test(fileName)
                                ? "CSV"
                                : /\.(xlsx?|xlsm)$/i.test(fileName)
                                    ? "Excel"
                                    : fileName
                                        ? "Archivo"
                                        : item.mode === "legacy"
                                            ? "No registrado"
                                            : "Manual";
                            const modeLabel = item.mode === "append"
                                ? "Agregar/complementar"
                                : item.mode === "replace"
                                    ? "Reemplazar datos del semestre"
                                    : "No registrado";
                            const metrics = [
                                ["companyCount", "Empresas procesadas"],
                                ["macroExpectations", "Expectativas registradas"],
                                ["barriers", "Barreras registradas"]
                            ].filter(([key]) => (
                                typeof details?.[key] === "number"
                                && Number.isFinite(details[key])
                            ));
                            const additionalDetails = typeof item.details === "string"
                                && !details
                                && item.details.trim()
                                && !item.details.trim().startsWith("{")
                                && !item.details.trim().startsWith("[")
                                ? item.details
                                : null;

                            return (
                                <article className="ps-history-card" key={item.id}>
                                    <div className="ps-history-info">
                                        <div className="ps-history-top">
                                            <strong>{item.semester}</strong>
                                            <span>· {item.uploadDate ? new Date(item.uploadDate).toLocaleDateString("es-ES") : "Fecha no disponible"}</span>
                                        </div>
                                        <p>
                                            {item.fileName
                                                || (item.mode === "legacy"
                                                    ? "Archivo no registrado"
                                                    : "Registro manual")}
                                        </p>
                                        <p>
                                            Por {item.uploadedBy || "Usuario no disponible"}
                                            {" · "}
                                            {item.mode === "append"
                                                ? "Agregar/complementar"
                                                : item.mode === "replace"
                                                    ? "Reemplazar datos del semestre"
                                                    : "Modo no registrado"}
                                        </p>
                                    </div>
                                    <div className="ps-history-actions">
                                        <span className="ps-history-status">{item.status || "OK"}</span>
                                        <button type="button" className="ps-history-link" onClick={() => setExpandedHistory(expandedHistory === item.id ? null : item.id)}>
                                            {expandedHistory === item.id ? "Ocultar detalles" : "Ver detalles"}
                                        </button>
                                    </div>
                                    {expandedHistory === item.id && (
                                        <section className="ps-history-details">
                                            <h3>Detalles de la carga</h3>
                                            <dl>
                                                <div><dt>Semestre</dt><dd>{item.semester || "No registrado"}</dd></div>
                                                <div><dt>Tipo de carga</dt><dd>{uploadType}</dd></div>
                                                <div><dt>Archivo</dt><dd>{fileName || "No registrado"}</dd></div>
                                                <div><dt>Responsable</dt><dd>{item.uploadedBy || "No registrado"}</dd></div>
                                                <div><dt>Modo</dt><dd>{modeLabel}</dd></div>
                                                <div><dt>Estado</dt><dd>{item.status || "No registrado"}</dd></div>
                                                {metrics.map(([key, label]) => (
                                                    <div key={key}>
                                                        <dt>{label}</dt>
                                                        <dd>{details[key]}</dd>
                                                    </div>
                                                ))}
                                            </dl>
                                            {additionalDetails && <p>{additionalDetails}</p>}
                                        </section>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </section>
    );
}

export default PrivateSectorUpload;
