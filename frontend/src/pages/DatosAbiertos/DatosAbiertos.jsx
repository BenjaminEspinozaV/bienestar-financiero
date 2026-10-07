import { useEffect, useState } from "react";

import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { downloadDataset, getDatasets } from "../../services/datosAbiertosService";

import "../User/dashboard.css";
import "./DatosAbiertos.css";

function DatasetCard({ dataset, onDownload, downloading }) {
  return (
    <article className="open-dataset-card">
      <span className="open-dataset-label">DATASET · {dataset.etiqueta}</span>
      <h2>{dataset.nombre}</h2>
      {dataset.titulo && <h3>{dataset.titulo}</h3>}
      <p className="open-dataset-description">{dataset.descripcion}</p>

      <dl className="open-dataset-details">
        <div>
          <dt>Periodo</dt>
          <dd>{dataset.periodo}</dd>
        </div>
        <div>
          <dt>Registros</dt>
          <dd>{dataset.registros.toLocaleString("es-CL")}</dd>
        </div>
      </dl>

      <button
        className="open-dataset-download"
        type="button"
        disabled={downloading}
        onClick={() => onDownload(dataset)}
      >
        {downloading ? "Generando CSV..." : "CSV"}
      </button>
    </article>
  );
}

function DatosAbiertos() {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [downloading, setDownloading] = useState("");

  useEffect(() => {
    let active = true;
    getDatasets()
      .then((result) => {
        if (!active) return;
        setDatasets(result.datasets);
      })
      .catch((loadError) => {
        console.error(loadError);
        if (active) setError(loadError.message || "No fue posible cargar los datos.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleDownload(dataset) {
    try {
      setDownloadError("");
      setDownloading(dataset.tipo);
      await downloadDataset(dataset.tipo, dataset.archivo, dataset.periodo);
    } catch (downloadError) {
      console.error(downloadError);
      setDownloadError(downloadError.message || "No fue posible descargar el archivo CSV.");
    } finally {
      setDownloading("");
    }
  }

  const totalRows = datasets.reduce(
    (total, dataset) => total + Number(dataset.registros || 0),
    0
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
                Todos los datos que alimentan los dashboards del observatorio son de acceso libre y descarga gratuita.
              </p>
            </div>
          </section>

          {loading ? (
            <p className="dashboard-loading" role="status">Cargando datos...</p>
          ) : error ? (
            <div className="dashboard-error" role="alert">{error}</div>
          ) : (
            <>
              <section className="stats-grid open-data-stats" aria-label="Resumen de datasets">
                <div className="stat-card">
                  <span className="stat-card-title">DATASETS DISPONIBLES</span>
                  <strong className="stat-card-value">{datasets.length}</strong>
                </div>
                <div className="stat-card">
                  <span className="stat-card-title">FILAS TOTALES</span>
                  <strong className="stat-card-value">{totalRows.toLocaleString("es-CL")}</strong>
                </div>
              </section>

              {datasets.length === 0 ? (
                <p className="open-data-empty">No hay datasets disponibles.</p>
              ) : (
                <section className="open-datasets-section" aria-label="Datasets disponibles">
                  <div className="open-datasets-heading">
                    <h2>Datasets disponibles</h2>
                    <span>{datasets.length} publicados</span>
                  </div>
                  {downloadError && <p className="open-data-download-error" role="alert">{downloadError}</p>}
                  <div className="open-datasets-grid">
                    {datasets.map((dataset) => (
                      <DatasetCard
                        key={`${dataset.tipo}-${dataset.periodo}`}
                        dataset={dataset}
                        onDownload={handleDownload}
                        downloading={downloading === dataset.tipo}
                      />
                    ))}
                  </div>
                </section>
              )}

              <section className="open-data-license" aria-labelledby="open-data-license-title">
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
                    <p>Podés copiar y redistribuir el material en cualquier medio o formato.</p>
                  </article>
                  <article className="open-data-license-card">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M20 7v5h-5M4 17v-5h5" />
                      <path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3" />
                    </svg>
                    <h3>Adaptar</h3>
                    <p>Podés remezclar, transformar y crear a partir de estos datos para cualquier propósito, incluso comercial.</p>
                  </article>
                  <article className="open-data-license-card">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M7 3h7l5 5v13H7z" />
                      <path d="M14 3v6h5M10 14h6m-6 3h6" />
                    </svg>
                    <h3>Atribuir</h3>
                    <p>Debés dar crédito al observatorio, proveer un enlace a la licencia y señalar si el material fue modificado.</p>
                  </article>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default DatosAbiertos;