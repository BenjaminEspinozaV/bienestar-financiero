
import { useEffect, useState } from "react";
import Header from "../../components/Header";
import Footer from "../../components/Footer";

import {
  downloadDataset,
  downloadSurveyCsv,
  getDatasets,
  getSurveySemesters,
  getArchivosICA,
  downloadArchivoICA,
} from "../../services/datosAbiertosService";

import "../User/dashboard.css";
import "./DatosAbiertos.css";

const ELEMENTOS_POR_PAGINA = 6;

function tienePermisoDescargaEncuestas() {
  try {
    const usuario = JSON.parse(localStorage.getItem("user") || "null");
    const rol = String(usuario?.role || "").toUpperCase();
    return rol === "ADMIN" || rol === "SUPERVISOR" || rol === "SURVEYOR";
  } catch {
    return false;
  }
}

function DatasetCard({ dataset, onDownload, downloading }) {
  return (
    <article className="open-dataset-card">
      <span className="open-dataset-label">
        DATASET · {dataset.etiqueta}
      </span>

      <h2>{dataset.nombre}</h2>

      {dataset.titulo && <h3>{dataset.titulo}</h3>}

      <p className="open-dataset-description">
        {dataset.descripcion}
      </p>

      <dl className="open-dataset-details">
        <div>
          <dt>Periodo</dt>
          <dd>{dataset.periodo}</dd>
        </div>

        <div>
          <dt>Registros</dt>
          <dd>
            {Number(dataset.registros || 0).toLocaleString("es-BO")}
          </dd>
        </div>
      </dl>

      <button
        className="open-dataset-download"
        type="button"
        disabled={downloading}
        onClick={() => onDownload(dataset)}
      >
        {downloading ? "Generando CSV..." : "Descargar CSV"}
      </button>
    </article>
  );
}

function Paginacion({ paginaActual, totalElementos, cambiarPagina }) {
  const totalPaginas = Math.ceil(
    totalElementos / ELEMENTOS_POR_PAGINA
  );

  if (totalPaginas <= 1) return null;

  return (
    <nav className="open-data-pagination" aria-label="Paginación">
      <button
        type="button"
        className="open-data-page-button"
        disabled={paginaActual === 1}
        onClick={() => cambiarPagina(paginaActual - 1)}
      >
        Anterior
      </button>

      <div className="open-data-page-numbers">
        {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(
          (pagina) => (
            <button
              key={pagina}
              type="button"
              className={`open-data-page-button ${paginaActual === pagina ? "active" : ""
                }`}
              aria-current={paginaActual === pagina ? "page" : undefined}
              onClick={() => cambiarPagina(pagina)}
            >
              {pagina}
            </button>
          )
        )}
      </div>

      <button
        type="button"
        className="open-data-page-button"
        disabled={paginaActual === totalPaginas}
        onClick={() => cambiarPagina(paginaActual + 1)}
      >
        Siguiente
      </button>
    </nav>
  );
}

function obtenerTrimestre(fecha) {
  if (!fecha) return "No disponible";

  const fechaSubida = new Date(fecha);

  if (isNaN(fechaSubida.getTime())) {
    return "No disponible";
  }

  const mes = fechaSubida.getMonth();
  const anio = fechaSubida.getFullYear();
  const trimestre = Math.floor(mes / 3) + 1;

  const trimestres = {
    1: "Enero – Marzo",
    2: "Abril – Junio",
    3: "Julio – Septiembre",
    4: "Octubre – Diciembre",
  };

  return `T${trimestre} · ${trimestres[trimestre]} ${anio}`;
}

function DatosAbiertos() {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [downloading, setDownloading] = useState("");

  const [archivosICA, setArchivosICA] = useState([]);
  const [cargandoArchivos, setCargandoArchivos] = useState(true);
  const [errorArchivos, setErrorArchivos] = useState("");
  const [descargandoArchivo, setDescargandoArchivo] = useState(null);
  const [encuestasSPE, setEncuestasSPE] = useState([]);
  const [cargandoEncuestasSPE, setCargandoEncuestasSPE] = useState(true);
  const [errorEncuestasSPE, setErrorEncuestasSPE] = useState("");
  const [descargandoEncuestaSPE, setDescargandoEncuestaSPE] = useState("");
  const [permiteDescargarEncuestas] = useState(tienePermisoDescargaEncuestas);

  const [paginaExcel, setPaginaExcel] = useState(1);
  const [paginaDatasets, setPaginaDatasets] = useState(1);

  useEffect(() => {
    let activo = true;

    async function cargarDatasets() {
      try {
        const resultado = await getDatasets();

        if (activo) {
          setDatasets(resultado.datasets || []);
        }
      } catch (errorCarga) {
        console.error(errorCarga);

        if (activo) {
          setError(
            errorCarga.message || "No fue posible cargar los datos."
          );
        }
      } finally {
        if (activo) setLoading(false);
      }
    }

    cargarDatasets();

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    let activo = true;

    async function cargarEncuestasSPE() {
      try {
        const semestres = await getSurveySemesters();
        if (activo) setEncuestasSPE(semestres);
      } catch (errorCarga) {
        console.error(errorCarga);
        if (activo) {
          setErrorEncuestasSPE(
            errorCarga.message || "No fue posible cargar las encuestas SPE."
          );
        }
      } finally {
        if (activo) setCargandoEncuestasSPE(false);
      }
    }

    cargarEncuestasSPE();

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    let activo = true;

    async function cargarArchivosICA() {
      try {
        const archivos = await getArchivosICA();

        if (activo) {
          setArchivosICA(Array.isArray(archivos) ? archivos : []);
        }
      } catch (errorCarga) {
        console.error(errorCarga);

        if (activo) {
          setErrorArchivos(
            errorCarga.message ||
            "No se pudo cargar el historial de Excel."
          );
        }
      } finally {
        if (activo) setCargandoArchivos(false);
      }
    }

    cargarArchivosICA();

    return () => {
      activo = false;
    };
  }, []);

  async function handleDownload(dataset) {
    try {
      setDownloadError("");
      setDownloading(dataset.tipo);

      await downloadDataset(
        dataset.tipo,
        dataset.archivo,
        dataset.periodo
      );
    } catch (errorDescarga) {
      console.error(errorDescarga);

      setDownloadError(
        errorDescarga.message || "No fue posible descargar el CSV."
      );
    } finally {
      setDownloading("");
    }
  }

  async function handleDescargarExcel(archivo) {
    try {
      setErrorArchivos("");
      setDescargandoArchivo(archivo.id);

      // Descarga el CSV correspondiente a esta tarjeta
      await downloadArchivoICA(archivo);
    } catch (errorDescarga) {
      console.error(errorDescarga);

      setErrorArchivos(
        errorDescarga.message || "No se pudo descargar el CSV del ICA."
      );
    } finally {
      setDescargandoArchivo(null);
    }
  }


  async function handleDescargarEncuestaSPE(semester) {
    try {
      setErrorEncuestasSPE("");
      setDescargandoEncuestaSPE(semester);

      await downloadSurveyCsv(semester);
    } catch (errorDescarga) {
      console.error(errorDescarga);

      setErrorEncuestasSPE(
        errorDescarga.message ||
          "No fue posible descargar el CSV de encuestas SPE."
      );
    } finally {
      setDescargandoEncuestaSPE("");
    }
  }


  const totalRows = datasets.reduce(
    (total, dataset) => total + Number(dataset.registros || 0),
    0
  );

  const archivosPagina = archivosICA.slice(
    (paginaExcel - 1) * ELEMENTOS_POR_PAGINA,
    paginaExcel * ELEMENTOS_POR_PAGINA
  );

  const datasetsPagina = datasets.slice(
    (paginaDatasets - 1) * ELEMENTOS_POR_PAGINA,
    paginaDatasets * ELEMENTOS_POR_PAGINA
  );

  return (
    <>
      <Header />

      <main className="dashboard-page open-data-page">
        <div className="dashboard-container">
          <section className="dashboard-header open-data-header">
            <div>
              <span className="dashboard-eyebrow">OPEN DATA</span>
              <h1>Datos Abiertos</h1>
              <p>
                Consultá los datasets publicados y los recursos del
                observatorio. Las respuestas individuales de encuestas SPE
                tienen descarga restringida a cuentas autorizadas.
              </p>
            </div>
          </section>

          {/* ESTADÍSTICAS */}
          <section
            className="stats-grid open-data-stats"
            aria-label="Resumen de datasets"
          >
            <div className="stat-card">
              <span className="stat-card-title">
                DATASETS DISPONIBLES
              </span>
              <strong className="stat-card-value">
                {loading ? "..." : datasets.length}
              </strong>
            </div>

            <div className="stat-card">
              <span className="stat-card-title">FILAS TOTALES</span>
              <strong className="stat-card-value">
                {loading ? "..." : totalRows.toLocaleString("es-BO")}
              </strong>
            </div>
          </section>

          {/* ARCHIVOS EXCEL */}
          <section
            className="open-datasets-section"
            aria-label="Archivos Excel subidos"
          >
            <div className="open-datasets-heading">
              <h2>Archivos ICA</h2>
              <span>{archivosICA.length} archivos</span>
            </div>

            {errorArchivos && (
              <p className="open-data-download-error" role="alert">
                {errorArchivos}
              </p>
            )}

            {cargandoArchivos ? (
              <p className="dashboard-loading" role="status">
                Cargando archivos...
              </p>
            ) : archivosICA.length === 0 ? (
              <p className="open-data-empty">
                Todavía no hay archivos Excel registrados.
              </p>
            ) : (
              <>
                <div className="open-datasets-grid">
                  {archivosPagina.map((archivo) => (
                    <article
                      className="open-dataset-card"
                      key={archivo.id}
                    >
                      <span className="open-dataset-label">
                        CSV · ICA
                      </span>

                      <h2>{archivo.name}</h2>

                      <p className="open-dataset-description">
                        Datos del Índice de Conocimiento y Acceso (ICA).
                      </p>

                      <dl className="open-dataset-details">
                        <div>
                          <dt>Trimestre de subida</dt>
                          <dd>
                            {obtenerTrimestre(archivo.uploadedDate)}
                          </dd>
                        </div>
                      </dl>

                      <button
                        className="open-dataset-download"
                        type="button"
                        disabled={descargandoArchivo === archivo.id}
                        onClick={() => handleDescargarExcel(archivo)}
                      >
                        {descargandoArchivo === archivo.id
                          ? "Generando CSV..."
                          : "Descargar CSV"}
                      </button>
                    </article>
                  ))}
                </div>

                <Paginacion
                  paginaActual={paginaExcel}
                  totalElementos={archivosICA.length}
                  cambiarPagina={setPaginaExcel}
                />
              </>
            )}
          </section>

          {/* DATASETS CSV */}
          <section
            className="open-datasets-section"
            aria-label="Datasets disponibles"
          >
            <div className="open-datasets-heading">
              <h2>Datasets disponibles</h2>
              <span>{datasets.length} publicados</span>
            </div>

            {error && (
              <p className="dashboard-error" role="alert">
                {error}
              </p>
            )}

            {downloadError && (
              <p className="open-data-download-error" role="alert">
                {downloadError}
              </p>
            )}

            {loading ? (
              <p className="dashboard-loading" role="status">
                Cargando datasets...
              </p>
            ) : datasets.length === 0 ? (
              <p className="open-data-empty">
                No hay datasets disponibles.
              </p>
            ) : (
              <>
                <div className="open-datasets-grid">
                  {datasetsPagina.map((dataset) => (
                    <DatasetCard
                      key={`${dataset.tipo}-${dataset.periodo}`}
                      dataset={dataset}
                      onDownload={handleDownload}
                      downloading={downloading === dataset.tipo}
                    />
                  ))}
                </div>

                <Paginacion
                  paginaActual={paginaDatasets}
                  totalElementos={datasets.length}
                  cambiarPagina={setPaginaDatasets}
                />
              </>
            )}
          </section>

          {/* ENCUESTAS SPE */}
          <section
            className="open-datasets-section"
            aria-label="Encuestas del Sector Privado Exportador"
          >
            <div className="open-datasets-heading">
              <h2>Encuestas SPE</h2>
              <span>
                {encuestasSPE.length}{" "}
                {encuestasSPE.length === 1 ? "semestre" : "semestres"}
              </span>
            </div>

            {errorEncuestasSPE && (
              <p className="open-data-download-error" role="alert">
                {errorEncuestasSPE}
              </p>
            )}

            {cargandoEncuestasSPE ? (
              <p className="dashboard-loading" role="status">
                Cargando semestres de encuestas...
              </p>
            ) : encuestasSPE.length === 0 ? (
              !errorEncuestasSPE && (
                <p className="open-data-empty">
                  Todavía no hay encuestas SPE registradas.
                </p>
              )
            ) : (
              <div className="open-datasets-grid">
                {encuestasSPE.map(({ semester, surveyCount }) => (
                  <article
                    className="open-dataset-card open-survey-card"
                    key={semester}
                  >
                    <span className="open-dataset-label">
                      ENCUESTAS SPE · ACCESO AUTORIZADO
                    </span>

                    <h2>Encuestas del Sector Privado Exportador</h2>

                    <p className="open-dataset-description">
                      Respuestas individuales almacenadas en el observatorio.
                      Esta exportación puede incluir respuestas de texto abierto.
                    </p>

                    <dl className="open-dataset-details">
                      <div>
                        <dt>Semestre</dt>
                        <dd>{semester}</dd>
                      </div>
                      <div>
                        <dt>Encuestas</dt>
                        <dd>{Number(surveyCount || 0).toLocaleString("es-BO")}</dd>
                      </div>
                      <div>
                        <dt>Formato disponible</dt>
                        <dd>CSV</dd>
                      </div>
                    </dl>

                    {permiteDescargarEncuestas ? (
                      <button
                        className="open-dataset-download"
                        type="button"
                        disabled={Boolean(descargandoEncuestaSPE)}
                        onClick={() => handleDescargarEncuestaSPE(semester)}
                      >
                        {descargandoEncuestaSPE === semester
                          ? "Generando CSV..."
                          : "Descargar CSV"}
                      </button>
                    ) : (
                      <p className="open-survey-authorization" role="note">
                        La descarga completa requiere iniciar sesión con una
                        cuenta ADMIN, SUPERVISOR o SURVEYOR autorizada.
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* LICENCIA */}
          <section
            className="open-data-license"
            aria-labelledby="open-data-license-title"
          >
            <h2 id="open-data-license-title">Licencia</h2>

            <div className="open-data-license-grid">
              <article className="open-data-license-card">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <path d="m8.7 10.5 6.6-4m-6.6 7 6.6 4" />
                </svg>
                <h3>Compartir</h3>
                <p>
                  Podés copiar y redistribuir el material en cualquier
                  medio o formato.
                </p>
              </article>

              <article className="open-data-license-card">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20 7v5h-5M4 17v-5h5" />
                  <path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3" />
                </svg>
                <h3>Adaptar</h3>
                <p>
                  Podés remezclar, transformar y crear a partir de estos
                  datos para cualquier propósito, incluso comercial.
                </p>
              </article>

              <article className="open-data-license-card">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 3h7l5 5v13H7z" />
                  <path d="M14 3v6h5M10 14h6m-6 3h6" />
                </svg>
                <h3>Atribuir</h3>
                <p>
                  Debés dar crédito al observatorio, proveer un enlace
                  a la licencia y señalar si el material fue modificado.
                </p>
              </article>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default DatosAbiertos;
