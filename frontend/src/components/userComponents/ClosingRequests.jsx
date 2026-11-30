
import { useCallback, useEffect, useRef, useState } from "react";
import "./ClosingRequests.css";
import Swal from "sweetalert2";
const API = "http://localhost:3000/pulsoApi/ica";

function formatDate(value) {
  return value
    ? new Date(value).toLocaleString("es-BO")
    : "No disponible";
}

function getCurrentQuarter() {
  const now = new Date();
  const quarter = Math.floor(now.getMonth() / 3) + 1;

  return `${now.getFullYear()}-Q${quarter}`;
}

function getToken() {
  return localStorage.getItem("token");
}

async function requestICA(url, options = {}) {
  const token = getToken();

  const response = await fetch(`${API}${url}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "No se pudo completar la operación."
    );
  }

  return data;
}

function ClosingRequests() {
  const [selectedQuarter, setSelectedQuarter] = useState(
    getCurrentQuarter()
  );
  const [quarters, setQuarters] = useState([]);
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRequestId = useRef(0);
  const [history, setHistory] = useState([]);
  const loadQuarter = useCallback(async (quarter) => {
    const requestId = ++loadRequestId.current;

    if (!/^\d{4}-Q[1-4]$/.test(quarter)) {
      setState(null);
      setLoading(false);
      setError("Ingresa un trimestre válido, por ejemplo 2026-Q4.");
      return;
    }

    setSelectedQuarter(quarter);
    setLoading(true);
    setError("");
    setSuccess("");


    try {
      const [data, auditData] = await Promise.all([
        requestICA(
          `/admin/estado-cierre?quarter=${encodeURIComponent(quarter)}`
        ),
        requestICA(
          `/historial-cierre?quarter=${encodeURIComponent(quarter)}`
        )
      ]);

      if (requestId !== loadRequestId.current) return;

      const quarterState = data.state || data;

      setState(quarterState);
      setHistory(auditData.history || []);

      setQuarters((current) => {
        if (current.includes(quarter)) return current;
        return [quarter, ...current].sort().reverse();
      });
    } catch (loadError) {
      if (requestId !== loadRequestId.current) return;

      console.error("Error consultando el cierre ICA:", loadError);
      setError(loadError.message);
      setState(null);
      setHistory([]);
    } finally {
      if (requestId === loadRequestId.current) {
        setLoading(false);
      }
    }

  }, []);

  useEffect(() => {
    loadQuarter(getCurrentQuarter());
  }, [loadQuarter]);

  async function handleClose() {
    if (!state || state.status === "CLOSED" || saving) return;

    const quarter = selectedQuarter;

    const confirmed = await Swal.fire({
      icon: "warning",
      title: "¿Cerrar trimestre?",
      html: `
      <p>¿Confirmas cerrar el trimestre <strong>${quarter}</strong>?</p>
      <br/>
      <p>Entrevistas registradas: <strong>${state.totalInterviews ?? 0}</strong></p>
      <br/>
      <p>Después del cierre no se podrán registrar nuevas entrevistas ICA
      en tu sede hasta que se reabra el trimestre.</p>
    `,
      background: "#050c1c",
      color: "#f8fafc",
      showCancelButton: true,
      confirmButtonText: "Sí, cerrar trimestre",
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
      const result = await requestICA("/cerrar-trimestre", {
        method: "POST",
        body: JSON.stringify({ quarter }),
      });

      await loadQuarter(quarter);

      Swal.fire({
        icon: "success",
        title: "¡Trimestre cerrado!",
        text: result.message || "Trimestre cerrado correctamente.",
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
      console.error("Error cerrando trimestre ICA:", actionError);

      Swal.fire({
        icon: "error",
        title: "Error al cerrar trimestre",
        text: actionError.message || "No se pudo cerrar el trimestre.",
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

    const quarter = selectedQuarter;

    const { value: justification, isConfirmed } = await Swal.fire({
      icon: "warning",
      title: "Reabrir trimestre",
      html: `
      <p>Ingresa la justificación para reabrir el trimestre <strong>${quarter}</strong>.</p>
    `,
      input: "textarea",
      inputPlaceholder: "Escribe la justificación...",
      inputAttributes: {
        "aria-label": "Justificación para reabrir el trimestre",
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

    const confirmation = await Swal.fire({
      icon: "question",
      title: "¿Reabrir trimestre?",
      text: `Se permitirá nuevamente el registro de entrevistas ICA en tu sede para ${quarter}.`,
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
      const result = await requestICA("/reabrir-trimestre", {
        method: "POST",
        body: JSON.stringify({
          quarter,
          justification: justification.trim(),
        }),
      });

      await loadQuarter(quarter);

      Swal.fire({
        icon: "success",
        title: "¡Trimestre reabierto!",
        text: result.message || "Trimestre reabierto correctamente.",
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
      console.error("Error reabriendo trimestre ICA:", actionError);

      Swal.fire({
        icon: "error",
        title: "Error al reabrir trimestre",
        text: actionError.message || "No se pudo reabrir el trimestre.",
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

  const isClosed =
    state?.status === "CLOSED" ||
    state?.estadoCierre === "CERRADO";

  const hasRecords =
    state &&
    state.status !== "SIN_RECORDS" &&
    state.estadoCierre !== "SIN_REGISTROS";

  const totalInterviews =
    state?.totalInterviews ?? state?.totalEntrevistas ?? 0;

  const goal = state?.surveyGoal ?? state?.meta ?? 0;

  const closedAt = state?.closedAt ?? state?.fechaCierre ?? null;

  const closedByName =
    state?.closedByName ?? state?.cerradoPor ?? null;

  return (
    <section className="ica-quarter-admin">
      <header className="ica-quarter-admin-heading">
        <span className="dashboard-eyebrow">
          ADMINISTRACIÓN ICA
        </span>

        <h1>Control de cierres trimestrales</h1>

        <p>
          Consulta las entrevistas registradas y administra la
          disponibilidad de cada trimestre ICA para tu sede.
        </p>
      </header>

      <label className="ica-quarter-admin-picker">
        <span>TRIMESTRE</span>

        <input
          id="ica-quarter-picker"
          list="ica-quarter-options"
          value={selectedQuarter}
          onChange={(event) => {
            const quarter = event.target.value
              .trim()
              .toUpperCase();

            setSelectedQuarter(quarter);
            setError("");
            setSuccess("");

            if (/^\d{4}-Q[1-4]$/.test(quarter)) {
              loadQuarter(quarter);
            } else {
              loadRequestId.current += 1;
              setState(null);
              setLoading(false);
            }
          }}
          placeholder="Selecciona o ingresa 2026-Q4"
          aria-label="Selecciona o ingresa un trimestre ICA"
        />

        <datalist id="ica-quarter-options">
          {quarters.map((quarter) => (
            <option key={quarter} value={quarter} />
          ))}
        </datalist>
      </label>

      <div className="ica-quarter-admin-toolbar">
        <button
          type="button"
          className="ica-quarter-refresh"
          onClick={() => loadQuarter(selectedQuarter)}
          disabled={loading || saving}
        >
          {loading ? "Consultando..." : "Actualizar estado"}
        </button>
      </div>

      {error && (
        <div
          className="ica-quarter-message error"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="ica-quarter-message success"
          role="status"
        >
          {success}
        </div>
      )}

      {loading ? (
        <p className="dashboard-loading" role="status">
          Cargando estado del trimestre...
        </p>
      ) : state ? (
        <>
          <section className="ica-quarter-state-card">
            <div className="ica-quarter-state-heading">
              <div>
                <span className="dashboard-eyebrow">
                  ESTADO DEL TRIMESTRE
                </span>

                <h2>{selectedQuarter}</h2>
              </div>

              <span
                id="ica-quarter-status"
                className={
                  `ica-quarter-status ${isClosed ? "closed" : "open"
                  }`
                }
              >
                {isClosed ? "Cerrado" : "Abierto"}
              </span>
            </div>

            {!hasRecords && (
              <p className="ica-quarter-empty">
                No hay datos ICA registrados para este
                trimestre en tu sede.
              </p>
            )}

            <div className="ica-quarter-metrics">
              <article>
                <span>ENTREVISTAS REGISTRADAS</span>
                <strong>{totalInterviews}</strong>
              </article>

              <article>
                <span>META DE ENTREVISTAS</span>
                <strong>{goal}</strong>
              </article>

              <article>
                <span>AVANCE</span>
                <strong>
                  {goal > 0
                    ? `${Math.min(
                      100,
                      Math.round(
                        (totalInterviews / goal) * 100
                      )
                    )}%`
                    : "0%"}
                </strong>
              </article>
            </div>

            <div
              className="ica-quarter-progress"
              role="progressbar"
              aria-valuenow={
                goal > 0
                  ? Math.min(100, (totalInterviews / goal) * 100)
                  : 0
              }
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                style={{
                  width: `${goal > 0
                    ? Math.min(
                      100,
                      (totalInterviews / goal) * 100
                    )
                    : 0
                    }%`,
                }}
              />
            </div>

            {closedAt && (
              <dl className="ica-quarter-closure-details">
                <div>
                  <dt>Fecha del cierre</dt>
                  <dd>{formatDate(closedAt)}</dd>
                </div>

                <div>
                  <dt>Responsable</dt>
                  <dd>{closedByName || "No disponible"}</dd>
                </div>
              </dl>
            )}

            {isClosed ? (
              <button
                type="button"
                className="ica-quarter-action reopen"
                id="ica-quarter-reopen"
                onClick={handleReopen}
                disabled={saving || !hasRecords}
              >
                {saving ? "Procesando..." : "Reabrir trimestre"}
              </button>
            ) : (
              <button
                type="button"
                className="ica-quarter-action close"
                id="ica-quarter-close"
                onClick={handleClose}
                disabled={saving || !hasRecords}
              >
                {saving ? "Procesando..." : "Cerrar trimestre"}
              </button>
            )}
          </section>


          <section className="ica-quarter-audit">
            <div className="ica-quarter-audit-heading">
              <h2>Historial de cierres y reaperturas</h2>
              <span>
                {history.length} {history.length === 1 ? "acción" : "acciones"}
              </span>
            </div>

            {history.length === 0 ? (
              <p className="ica-quarter-empty">
                Este trimestre todavía no tiene cierres ni reaperturas
                registrados en el historial de auditoría.
              </p>
            ) : (
              <div className="ica-quarter-audit-list">
                {history.map((entry) => (
                  <article
                    className="ica-quarter-audit-entry"
                    key={entry.id}
                  >
                    <div>
                      <strong>
                        {entry.action === "CLOSE"
                          ? "Trimestre cerrado"
                          : "Trimestre reabierto"}
                      </strong>

                      <span>{formatDate(entry.actedAt)}</span>
                    </div>

                    <p>
                      {entry.previousStatus === "OPEN"
                        ? "Abierto"
                        : "Cerrado"}
                      {" → "}
                      {entry.newStatus === "OPEN"
                        ? "Abierto"
                        : "Cerrado"}
                      {" · "}
                      {entry.adminName || "Responsable no disponible"}
                      {" · "}
                      {entry.surveyCount} entrevistas al momento de la acción
                    </p>

                    {entry.justification && (
                      <small>
                        Justificación: {entry.justification}
                      </small>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

        </>
      ) : (
        <p className="ica-quarter-empty">
          Ingresa un trimestre con formato 2026-Q1, 2026-Q2,
          2026-Q3 o 2026-Q4 para consultar su estado.
        </p>
      )}
    </section>
  );
}

export default ClosingRequests;
