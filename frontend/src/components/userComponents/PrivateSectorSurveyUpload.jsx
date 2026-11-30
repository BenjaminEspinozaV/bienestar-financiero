import { useRef, useState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    Download,
    FileSpreadsheet,
    Upload
} from "lucide-react";
import API_URL from "../../services/api";
import { getPrivateSectorSurveySemesterStatus } from "../../services/privateSectorSurveySemesterService";
import "./PrivateSectorSurveyUpload.css";

const PRIVATE_SECTOR_API_URL = `${API_URL}/private-sector`;

function normalizeSemester(value) {
    return value.trim().toUpperCase().replace(/\s+/g, " ");
}

function getAuthHeaders() {
    const token = localStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function PrivateSectorSurveyUpload() {
    const [downloadingTemplate, setDownloadingTemplate] = useState(false);
    const [surveySemester, setSurveySemester] = useState("");
    const [surveyFile, setSurveyFile] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");
    const [validationErrors, setValidationErrors] = useState([]);
    const [semesterStatus, setSemesterStatus] = useState(null);
    const [semesterStatusLoading, setSemesterStatusLoading] = useState(false);
    const [semesterStatusError, setSemesterStatusError] = useState("");
    const fileInput = useRef(null);
    const semesterRequestId = useRef(0);
    const semesterIsOpen = semesterStatus?.status === "OPEN";

    const semesterIsClosed = semesterStatus?.status === "CLOSED";

    const canUpload =
        semesterIsOpen &&
        !semesterStatusLoading &&
        !semesterStatusError;
    async function checkSemesterStatus(semester) {
        const requestId = ++semesterRequestId.current;
        setSemesterStatus(null);
        setSemesterStatusError("");
        setSemesterStatusLoading(true);
        try {
            const status = await getPrivateSectorSurveySemesterStatus(semester);
            if (requestId === semesterRequestId.current) {
                setSemesterStatus(status);
            }
            return status;
        } catch (statusError) {
            console.error("Error consultando el estado del semestre para carga SPE:", statusError);
            if (requestId === semesterRequestId.current) {
                setSemesterStatusError(
                    statusError.message || "No se pudo verificar el estado del semestre."
                );
            }
            return null;
        } finally {
            if (requestId === semesterRequestId.current) {
                setSemesterStatusLoading(false);
            }
        }
    }

    function clearMessages() {
        setError("");
        setValidationErrors([]);
        setSuccess("");
    }

    async function downloadSurveyTemplate() {
        clearMessages();
        setDownloadingTemplate(true);

        try {
            const response = await fetch(`${PRIVATE_SECTOR_API_URL}/survey-template`, {
                headers: getAuthHeaders()
            });
            const blob = await response.blob();

            if (!response.ok) {
                let message = "No se pudo descargar la plantilla de encuesta.";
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
            link.download = "Plantilla_Encuesta_Sector_Privado.xlsx";
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
        } catch (downloadError) {
            console.error("Error descargando la plantilla de encuesta:", downloadError);
            setError(
                downloadError.message
                || "No se pudo descargar la plantilla de encuesta. Inténtalo nuevamente."
            );
        } finally {
            setDownloadingTemplate(false);
        }
    }

    function selectSurveyFile(selectedFile) {
        clearMessages();

        if (!canUpload) {
            setSurveyFile(null);
            setError("No puedes cargar encuestas porque el semestre no está habilitado.");
            return;
        }

        if (!selectedFile) {
            setSurveyFile(null);
            return;
        }

        if (!selectedFile.name.toLowerCase().endsWith(".xlsx")) {
            setSurveyFile(null);
            setError("Selecciona la plantilla completada en formato .xlsx.");
            return;
        }

        setSurveyFile(selectedFile);
    }

    async function submitSurvey(event) {
        event.preventDefault();
        clearMessages();

        const normalizedSemester = normalizeSemester(surveySemester);
        if (!/^S[12] \d{4}$/.test(normalizedSemester)) {
            setError("Ingresa un semestre válido con el formato S1 2027 o S2 2027.");
            return;
        }
        if (!surveyFile) {
            setError("Selecciona el Excel oficial completado.");
            return;
        }
        setProcessing(true);
        try {
            const status = await checkSemesterStatus(normalizedSemester);
            if (!status) {
                setError("No se pudo verificar si el semestre SPE está abierto. Inténtalo nuevamente.");
                return;
            }
            if (status.status === "CLOSED") {
                setError("El semestre SPE está cerrado. No se pueden cargar nuevas encuestas.");
                return;
            }
        } finally {
            setProcessing(false);
        }

        setProcessing(true);
        try {
            const payload = new FormData();
            payload.append("file", surveyFile);
            payload.append("semester", normalizedSemester);
            const response = await fetch(`${PRIVATE_SECTOR_API_URL}/upload-survey`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: payload
            });
            let result;
            try {
                result = await response.json();
            } catch {
                throw new Error("El servidor devolvió una respuesta inválida.");
            }
            if (!response.ok) {
                const importError = new Error(
                    result.message || "No se pudo importar el Excel de encuestas."
                );
                importError.validationErrors = Array.isArray(result.errors)
                    ? result.errors
                    : [];
                throw importError;
            }

            setSuccess(result.message);
            setSurveyFile(null);
            if (fileInput.current) fileInput.current.value = "";
        } catch (submitError) {
            console.error("Error importando encuestas del Sector Privado:", submitError);
            setError(submitError.message);
            setValidationErrors(submitError.validationErrors || []);
        } finally {
            setProcessing(false);
        }
    }

    return (
        <section className="spe-survey">
            <header className="spe-survey-header">
                <span className="spe-survey-eyebrow">NUEVA ENTREVISTA SPE</span>
                <h1>Encuesta del Sector Privado Exportador</h1>
                <p>
                    Registra las respuestas de empresas exportadoras usando la plantilla oficial del Observatorio Pulso.
                </p>
            </header>

            <section className="spe-survey-card">
                <div className="spe-survey-card-heading">
                    <span className="spe-survey-card-icon" aria-hidden="true">
                        <FileSpreadsheet size={21} />
                    </span>
                    <div>
                        <h2>Registro de encuestas</h2>
                        <p>Descarga la plantilla, complétala y carga las respuestas del semestre.</p>
                    </div>
                </div>

                <div className="spe-survey-template">
                    <div className="spe-survey-template-copy">
                        <span className="spe-survey-template-icon" aria-hidden="true">
                            <FileSpreadsheet size={20} />
                        </span>
                        <div>
                            <h3>Plantilla oficial de encuesta</h3>
                            <p>Incluye las 53 preguntas, opciones e instrucciones para completar el archivo.</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="spe-survey-download"
                        onClick={downloadSurveyTemplate}
                        disabled={downloadingTemplate}
                    >
                        <Download size={17} aria-hidden="true" />
                        {downloadingTemplate ? "Descargando..." : "Descargar plantilla"}
                    </button>
                </div>

                <form className="spe-survey-form" onSubmit={submitSurvey}>
                    <div className="spe-survey-fields">
                        {/* SEMESTRE */}
                        <div className="spe-survey-field">
                            <label htmlFor="ps-survey-semester">
                                Semestre de la encuesta
                            </label>

                            <input
                                id="ps-survey-semester"
                                type="text"
                                value={surveySemester}
                                onChange={(event) => {
                                    const value = event.target.value;
                                    const normalized = normalizeSemester(value);

                                    setSurveySemester(value);
                                    clearMessages();
                                    setSurveyFile(null);

                                    if (fileInput.current) {
                                        fileInput.current.value = "";
                                    }

                                    if (/^S[12] \d{4}$/.test(normalized)) {
                                        checkSemesterStatus(normalized);
                                    } else {
                                        semesterRequestId.current += 1;
                                        setSemesterStatus(null);
                                        setSemesterStatusError("");
                                        setSemesterStatusLoading(false);
                                    }
                                }}
                                placeholder="S1 2027"
                                autoComplete="off"
                                aria-invalid={Boolean(
                                    error && error.includes("semestre válido")
                                )}
                                disabled={processing}
                            />

                            <span className="spe-survey-hint">
                                Formato: S1 2027 o S2 2027
                            </span>

                            {/* ESTADO DEL SEMESTRE */}
                            {semesterStatusLoading && (
                                <span
                                    className="spe-survey-semester-state"
                                    role="status"
                                >
                                    Verificando estado del semestre...
                                </span>
                            )}

                            {!semesterStatusLoading &&
                                semesterStatus?.status === "OPEN" && (
                                    <span className="spe-survey-semester-state is-open">
                                        Semestre abierto para nuevas encuestas.
                                    </span>
                                )}

                            {!semesterStatusLoading &&
                                semesterStatus?.status === "CLOSED" && (
                                    <span
                                        className="spe-survey-semester-state is-closed"
                                        role="alert"
                                    >
                                        Semestre cerrado. No se admiten nuevas cargas.
                                    </span>
                                )}

                            {!semesterStatusLoading && semesterStatusError && (
                                <span
                                    className="spe-survey-semester-state is-closed"
                                    role="alert"
                                >
                                    {semesterStatusError}
                                </span>
                            )}
                        </div>

                        {/* ARCHIVO EXCEL Y BOTÓN DE CARGA: SOLO SI EL SEMESTRE ESTÁ ABIERTO */}
                        {semesterStatus?.status === "OPEN" &&
                            !semesterStatusLoading &&
                            !semesterStatusError && (
                                <>
                                    <div className="spe-survey-field">
                                        <label htmlFor="ps-survey-file">
                                            Archivo Excel completado
                                        </label>

                                        <label
                                            className={`spe-survey-file-picker${surveyFile ? " has-file" : ""}${processing ? " is-disabled" : ""}`}
                                            htmlFor="ps-survey-file"
                                        >
                                            <input
                                                ref={fileInput}
                                                id="ps-survey-file"
                                                type="file"
                                                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                                                onChange={(event) =>
                                                    selectSurveyFile(event.target.files[0])
                                                }
                                                disabled={processing}
                                            />

                                            <span
                                                className="spe-survey-file-icon"
                                                aria-hidden="true"
                                            >
                                                <Upload size={20} />
                                            </span>

                                            <span className="spe-survey-file-copy">
                                                <strong>
                                                    {surveyFile
                                                        ? surveyFile.name
                                                        : "Selecciona el archivo Excel"}
                                                </strong>

                                                <small>
                                                    {surveyFile
                                                        ? "Archivo listo para importar"
                                                        : "Formato .xlsx · Haz clic para buscar en tu equipo"}
                                                </small>
                                            </span>

                                            <span className="spe-survey-file-action">
                                                {surveyFile ? "Cambiar" : "Examinar"}
                                            </span>
                                        </label>
                                    </div>

                                    <div className="spe-survey-submit-row">
                                        <div className="spe-survey-submit-copy">
                                            <strong>¿Todo listo?</strong>
                                            <span>
                                                Se validarán las respuestas antes de guardar.
                                            </span>
                                        </div>

                                        <button
                                            type="submit"
                                            className="spe-survey-submit"
                                            disabled={processing || !surveyFile}
                                        >
                                            <Upload size={17} aria-hidden="true" />
                                            {processing
                                                ? "Procesando encuesta..."
                                                : "Subir encuesta de empresas"}
                                        </button>
                                    </div>
                                </>
                            )}

                        {/* MENSAJE: SEMESTRE CERRADO */}
                        {!semesterStatusLoading &&
                            semesterStatus?.status === "CLOSED" && (
                                <div
                                    className="spe-survey-feedback is-error"
                                    role="alert"
                                >
                                    <AlertCircle size={20} aria-hidden="true" />
                                    <span>
                                        No es posible cargar encuestas porque el semestre
                                        seleccionado se encuentra cerrado.
                                    </span>
                                </div>
                            )}

                        {/* MENSAJE: SEMESTRE NO INGRESADO O INVÁLIDO */}
                        {!semesterStatusLoading &&
                            !semesterStatusError &&
                            !semesterStatus &&
                            !/^S[12] \d{4}$/.test(normalizeSemester(surveySemester)) && (
                                <div className="spe-survey-feedback">
                                    <AlertCircle size={20} aria-hidden="true" />
                                    <span>
                                        Ingresa un semestre válido para habilitar la carga
                                        de encuestas.
                                    </span>
                                </div>
                            )}

                        {/* MENSAJE: ERROR AL CONSULTAR EL ESTADO */}
                        {!semesterStatusLoading && semesterStatusError && (
                            <div
                                className="spe-survey-feedback is-error"
                                role="alert"
                            >
                                <AlertCircle size={20} aria-hidden="true" />
                                <span>
                                    No se pudo verificar el semestre. Intenta nuevamente.
                                </span>
                            </div>
                        )}
                    </div>

                    {/* PROCESAMIENTO */}
                    {processing && (
                        <div
                            className="spe-survey-feedback is-loading"
                            role="status"
                        >
                            <span
                                className="spe-survey-spinner"
                                aria-hidden="true"
                            />
                            <span>
                                Validando y guardando las encuestas...
                            </span>
                        </div>
                    )}

                    {/* ÉXITO */}
                    {success && (
                        <div
                            className="spe-survey-feedback is-success"
                            role="status"
                        >
                            <CheckCircle2 size={20} aria-hidden="true" />
                            <span>{success}</span>
                        </div>
                    )}

                    {/* ERROR */}
                    {error && (
                        <div
                            className="spe-survey-feedback is-error"
                            role="alert"
                        >
                            <AlertCircle size={20} aria-hidden="true" />

                            <div>
                                <p>{error}</p>

                                {validationErrors.length > 0 && (
                                    <ul>
                                        {validationErrors.map((item, index) => (
                                            <li
                                                key={`${item.row || "file"}-${item.questionCode || "error"}-${index}`}
                                            >
                                                {item.row
                                                    ? `Fila ${item.row}: `
                                                    : ""}

                                                {item.questionCode
                                                    ? `${item.questionCode}${item.question
                                                        ? ` (${item.question})`
                                                        : ""
                                                    }: `
                                                    : ""}

                                                {item.reason}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    )}
                </form>
            </section>
        </section>
    );
}

export default PrivateSectorSurveyUpload;
