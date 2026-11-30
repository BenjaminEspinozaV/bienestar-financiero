import { useEffect, useState } from "react";
import {
  FileSpreadsheet,
  ClipboardList,
  Upload,
  Download,
  AlertCircle,
  CheckCircle2
} from "lucide-react";
import "./New_interview.css";

function NuevaEntrevista() {
  const [preguntas, setPreguntas] = useState([]);
  const [respuestas, setRespuestas] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [edad, setEdad] = useState("");
  const [genero, setGenero] = useState("");
  const [comuna, setComuna] = useState("");
  const [comunas, setComunas] = useState([]);
  const [modo, setModo] = useState("manual");
  const [archivoExcel, setArchivoExcel] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");
  const [verificandoCierre, setVerificandoCierre] = useState(true);
  const [trimestreCerrado, setTrimestreCerrado] = useState(false);
  const [errorCierre, setErrorCierre] = useState("");
  useEffect(() => {
    async function cargarPreguntas() {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          "http://localhost:3000/pulsoApi/ica/questions",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("No se pudieron cargar las preguntas");
        }

        const data = await response.json();
        setPreguntas(data);
      } catch (error) {
        console.error(error);
        setError("Error al cargar las preguntas");
      } finally {
        setLoading(false);
      }
    }

    cargarPreguntas();
  }, []);

  useEffect(() => {
    async function cargarComunas() {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          "http://localhost:3000/pulsoApi/communes",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("No se pudieron cargar las comunas");
        }

        const data = await response.json();
        setComunas(data);
      } catch (error) {
        console.error("Error al cargar comunas:", error);
      }
    }

    cargarComunas();
  }, []);
  useEffect(() => {
    async function verificarCierreTrimestre() {
      try {
        setVerificandoCierre(true);
        setErrorCierre("");

        const token = localStorage.getItem("token");

        const response = await fetch(
          "http://localhost:3000/pulsoApi/ica/estado-cierre",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "No se pudo verificar el estado del trimestre."
          );
        }

        const estado = String(
          data.estadoCierre ?? data.status ?? ""
        ).toUpperCase();

        setTrimestreCerrado(
          estado === "CERRADO" || estado === "CLOSED"
        );

      } catch (error) {
        console.error("Error verificando cierre:", error);
        setErrorCierre(
          error.message || "No se pudo verificar el estado del trimestre."
        );
      } finally {
        setVerificandoCierre(false);
      }
    }

    verificarCierreTrimestre();
  }, []);

  function seleccionarRespuesta(preguntaId, respuesta) {
    setRespuestas((previas) => ({
      ...previas,
      [preguntaId]: respuesta,
    }));
  }

  const preguntasVisibles = preguntas.filter((pregunta) => {
    if (pregunta.id >= 26 && pregunta.id <= 30) {
      return respuestas[18] === "Sí";
    }

    return true;
  });

  const respondidas = preguntasVisibles.filter(
    (pregunta) =>
      respuestas[pregunta.id] !== undefined &&
      respuestas[pregunta.id] !== null &&
      respuestas[pregunta.id] !== ""
  ).length;

  const totalPreguntas = preguntasVisibles.length;
  const progreso =
    totalPreguntas > 0
      ? Math.round((respondidas / totalPreguntas) * 100)
      : 0;

  async function guardarEntrevista() {
    if (!edad || !genero || !comuna) {
      alert("Completa la edad, el género y la comuna.");
      return;
    }
    setMensajeError("");
    setMensajeExito("");
    const preguntasObligatorias = preguntas.filter((pregunta) => {
      if (pregunta.id >= 26 && pregunta.id <= 30) {
        return respuestas[18] === "Sí";
      }

      return true;
    });

    const faltanRespuestas = preguntasObligatorias.some((pregunta) => {
      const respuesta = respuestas[pregunta.id];
      return respuesta === undefined || respuesta === null || respuesta === "";
    });

    if (faltanRespuestas || preguntasObligatorias.length === 0) {
      alert("Responde todas las preguntas obligatorias.");
      return;
    }

    try {
      setGuardando(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/entrevista",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            edad: Number(edad),
            genero,
            comuna: Number(comuna),
            respuestas,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "No se pudo guardar la entrevista");
      }

      alert("Entrevista guardada correctamente.");
      setEdad("");
      setGenero("");
      setComuna("");
      setRespuestas({});
    } catch (error) {
      setMensajeError(error.message || "No se pudo guardar la entrevista.");
    } finally {
      setGuardando(false);
    }
  }

  async function importarExcel() {
    if (!archivoExcel) {
      alert("Selecciona un archivo Excel.");
      return;
    }
    setMensajeError("");
    setMensajeExito("");
    const formData = new FormData();
    formData.append("archivo", archivoExcel);

    try {
      setGuardando(true);

      const token = localStorage.getItem("token");

      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/importar-excel",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "No se pudo importar el Excel.");
      }

      alert(
        `Importadas: ${data.importadas}\nErrores: ${data.errores.length}` +
        (data.errores.length
          ? "\n" + data.errores.map((e) => `Fila ${e.fila}: ${e.error}`).join("\n")
          : "")
      );

      setArchivoExcel(null);
    } catch (error) {
      setMensajeError(error.message || "No se pudo importar el archivo Excel.");
    } finally {
      setGuardando(false);
    }
  }

  function descargarPlantilla() {
    const link = document.createElement("a");
    link.href = "/Plantillas/Plantilla_Encuesta_ICA.xlsx";
    link.download = "Plantilla_Encuesta_ICA.xlsx";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function seleccionarArchivo(event) {
    const file = event.target.files?.[0];

    if (!file) {
      setArchivoExcel(null);
      return;
    }

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      alert("Selecciona un archivo Excel con formato .xlsx");
      event.target.value = "";
      setArchivoExcel(null);
      return;
    }

    setArchivoExcel(file);
  }

  if (loading) {
    return (
      <section className="nueva-entrevista">
        <div className="entrevista-loading">
          <div className="loading-circle"></div>
          <p>Cargando cuestionario...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="nueva-entrevista">
        <div className="entrevista-error">
          <span>!</span>
          <h3>No se pudo cargar el cuestionario</h3>
          <p>{error}</p>
        </div>
      </section>
    );
  }

  return (
    <section id="ica-survey" className="ica-survey">
      <header className="ica-survey-header">
        <span className="ica-survey-eyebrow">NUEVA ENTREVISTA ICA</span>
        <h1>Encuesta de Cultura Aseguradora</h1>
        <p>
          Registra las respuestas del entrevistado para generar posteriormente
          su evaluación de cultura aseguradora.
        </p>
      </header>

      <div className="ica-upload">
        <div className="upload-tabs">
          <button
            type="button"
            className={`tab-btn ${modo === "excel" ? "active" : ""}`}
            onClick={() => setModo("excel")}
          >
            <FileSpreadsheet size={18} />
            Cargar Excel
          </button>

          <button
            type="button"
            className={`tab-btn ${modo === "manual" ? "active" : ""}`}
            onClick={() => setModo("manual")}
          >
            <ClipboardList size={18} />
            Carga Manual
          </button>
        </div>
        {mensajeError && (
          <div className="ica-feedback ica-feedback-error" role="alert">
            <AlertCircle size={20} />
            <span>{mensajeError}</span>
          </div>
        )}

        {mensajeExito && (
          <div className="ica-feedback ica-feedback-success" role="status">
            <CheckCircle2 size={20} />
            <span>{mensajeExito}</span>
          </div>
        )}


        {verificandoCierre ? (
          <div className="cierre-loading">
            <div className="loading-circle"></div>
            <p>Verificando disponibilidad del trimestre...</p>
          </div>

        ) : errorCierre ? (

          <div className="cierre-error">
            <AlertCircle size={32} />
            <h3>No se pudo verificar el trimestre</h3>
            <p>{errorCierre}</p>
          </div>

        ) : trimestreCerrado ? (

          <div className="trimestre-cerrado">
            <div className="trimestre-cerrado-icon">
              <AlertCircle size={36} />
            </div>

            <span className="dashboard-eyebrow">
              REGISTRO DE ENTREVISTAS
            </span>

            <h2>Trimestre cerrado</h2>

            <p>
              El trimestre está cerrado para tu sede.
              No es posible registrar nuevas entrevistas ICA
              ni importar encuestas durante este periodo.
            </p>

            <div className="trimestre-cerrado-info">
              <span>Estado del periodo</span>
              <strong>CERRADO</strong>
            </div>
          </div>

        ) : modo === "excel" ? (
          <section className="ica-excel-module">
            <div className="ica-excel-heading">
              <span className="ica-survey-card-icon" aria-hidden="true">
                <FileSpreadsheet size={21} />
              </span>
              <div>
                <h2>Cargar encuestas desde Excel</h2>
                <p>
                  Selecciona el archivo Excel con las respuestas de las entrevistas ICA.
                </p>
              </div>
            </div>

            <div className="ica-excel-template">
              <div className="ica-excel-template-copy">
                <span className="ica-excel-template-icon" aria-hidden="true">
                  <FileSpreadsheet size={21} />
                </span>

                <div>
                  <h3>Plantilla oficial de encuesta</h3>
                  <p>
                    Incluye las 53 preguntas, opciones e instrucciones para completar el archivo.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="ica-excel-download"
                onClick={descargarPlantilla}
              >
                <Download size={18} />
                Descargar plantilla
              </button>
            </div>

            <div className="ica-excel-field">
              <label htmlFor="ica-excel-file">Archivo Excel</label>

              <label
                className={`ica-excel-picker ${archivoExcel ? "has-file" : ""}`}
                htmlFor="ica-excel-file"
              >
                <input
                  id="ica-excel-file"
                  type="file"
                  accept=".xlsx"
                  onChange={seleccionarArchivo}
                />

                <span className="ica-excel-file-icon" aria-hidden="true">
                  <Upload size={21} />
                </span>

                <span className="ica-excel-file-copy">
                  <strong>
                    {archivoExcel ? archivoExcel.name : "Selecciona el archivo Excel"}
                  </strong>

                  <small>
                    {archivoExcel
                      ? "Archivo seleccionado"
                      : "Formato .xlsx · Haz clic para buscar en tu equipo"}
                  </small>
                </span>

                <span className="ica-excel-file-action">
                  {archivoExcel ? "Cambiar" : "Examinar"}
                </span>
              </label>
            </div>

            <div className="ica-excel-submit-row">
              <div className="ica-excel-submit-copy">
                <strong>¿Todo listo?</strong>
                <span>
                  {archivoExcel
                    ? "El archivo está seleccionado."
                    : "Selecciona un archivo para continuar."}
                </span>
              </div>

              <button
                type="button"
                className="ica-excel-submit"
                disabled={!archivoExcel || guardando}
                onClick={importarExcel}
              >
                <Upload size={17} />
                {guardando ? "Importando..." : "Importar encuestas"}
              </button>
            </div>
          </section>

        ) : verificandoCierre ? (

          <div className="cierre-loading">
            <div className="loading-circle"></div>
            <p>Verificando disponibilidad del trimestre...</p>
          </div>

        ) : errorCierre ? (

          <div className="cierre-error">
            <AlertCircle size={32} />
            <h3>No se pudo verificar el trimestre</h3>
            <p>{errorCierre}</p>
          </div>

        ) : trimestreCerrado ? (

          <div className="trimestre-cerrado">
            <div className="trimestre-cerrado-icon">
              <AlertCircle size={36} />
            </div>

            <span className="dashboard-eyebrow">
              REGISTRO DE ENTREVISTAS
            </span>

            <h2>Trimestre cerrado</h2>

            <p>
              El trimestre está cerrado para tu sede.
              No es posible registrar nuevas entrevistas ICA
              durante este periodo.
            </p>

            <div className="trimestre-cerrado-info">
              <span>Estado del periodo</span>
              <strong>CERRADO</strong>
            </div>
          </div>

        ) : (

          <section className="nueva-entrevista">
            <div className="entrevista-header">
              <div>
                <span className="dashboard-eyebrow">NUEVA ENTREVISTA</span>
                <h2>Cuestionario ICA</h2>
                <p>
                  Registra las respuestas del entrevistado para generar
                  posteriormente su evaluación de cultura aseguradora.
                </p>
              </div>

              <div className="entrevista-counter">
                <strong>{respondidas}</strong>
                <span>/ {totalPreguntas}</span>
                <small>respondidas</small>
              </div>
            </div>

            <div className="progreso-entrevista">
              <div className="progreso-info">
                <span>Progreso de la entrevista</span>
                <strong>{progreso}%</strong>
              </div>

              <div className="progreso-barra">
                <div
                  className="progreso-barra-fill"
                  style={{ width: `${progreso}%` }}
                ></div>
              </div>
            </div>

            <div className="datos-entrevistado">
              <h3>Datos del entrevistado</h3>
              <p>Completa la información antes de comenzar el cuestionario.</p>

              <div className="datos-entrevistado-grid">
                <div className="campo-entrevistado">
                  <label htmlFor="edad">Edad</label>
                  <input
                    id="edad"
                    name="edad"
                    type="number"
                    min="1"
                    max="120"
                    placeholder="Ej. 25"
                    value={edad}
                    onChange={(event) => setEdad(event.target.value)}
                  />
                </div>

                <div className="campo-entrevistado">
                  <label htmlFor="genero">Género</label>
                  <select
                    id="genero"
                    name="genero"
                    value={genero}
                    onChange={(event) => setGenero(event.target.value)}
                  >
                    <option value="">Seleccionar género</option>
                    <option value="Masculino">Masculino</option>
                    <option value="Femenino">Femenino</option>
                  </select>
                </div>

                <div className="campo-entrevistado">
                  <label htmlFor="comuna">Comuna</label>
                  <select
                    id="comuna"
                    name="comuna"
                    value={comuna}
                    onChange={(event) => setComuna(event.target.value)}
                  >
                    <option value="">Seleccionar comuna</option>

                    {comunas
                      .filter((item) => item.status?.toLowerCase() === "activo")
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="preguntas-ica">
              {preguntas.map((pregunta, index) => {
                if (
                  pregunta.id >= 26 &&
                  pregunta.id <= 30 &&
                  respuestas[18] !== "Sí"
                ) {
                  return null;
                }

                return (
                  <div
                    id={`ica-question-${pregunta.id}`}
                    className={`pregunta-ica ${respuestas[pregunta.id] ? "pregunta-respondida" : ""
                      }`}
                    key={pregunta.id}
                  >
                    <div className="pregunta-top">
                      <span className="numero-pregunta">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span className="dimension-pregunta">
                        {pregunta.dimension}
                      </span>
                    </div>

                    <h3>{pregunta.question}</h3>

                    <div className="respuestas-ica">
                      {pregunta.answers.map((respuesta, respuestaIndex) => (
                        <label
                          className={`respuesta-ica ${respuestas[pregunta.id] === respuesta
                            ? "respuesta-seleccionada"
                            : ""
                            }`}
                          key={respuestaIndex}
                        >
                          <input
                            id={`ica-answer-${pregunta.id}-${respuestaIndex}`}
                            type="radio"
                            name={`pregunta-${pregunta.id}`}
                            value={respuesta}
                            checked={respuestas[pregunta.id] === respuesta}
                            onChange={() =>
                              seleccionarRespuesta(pregunta.id, respuesta)
                            }
                          />

                          <span className="respuesta-radio"></span>
                          <span className="respuesta-texto">{respuesta}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="entrevista-footer">
              <div>
                <span>Entrevista ICA</span>
                <p>
                  {respondidas === totalPreguntas
                    ? "Todas las preguntas fueron respondidas."
                    : `Faltan ${totalPreguntas - respondidas} preguntas por responder.`}
                </p>
              </div>

              <button
                id="ica-save-interview"
                className="btn-guardar-entrevista"
                type="button"
                disabled={
                  respondidas !== totalPreguntas ||
                  totalPreguntas === 0 ||
                  guardando
                }
                onClick={guardarEntrevista}
              >
                {guardando ? "Guardando..." : "Guardar entrevista"}
              </button>
            </div>
          </section>
        )}

      </div>
    </section>
  );
}

export default NuevaEntrevista;
