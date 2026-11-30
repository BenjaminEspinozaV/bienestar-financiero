import { useEffect, useState } from "react";
import "./MyInterviews.css";

function MyInterviews() {
  const [entrevistas, setEntrevistas] = useState([]);
  const [totalEntrevistas, setTotalEntrevistas] = useState(0);
  const [promedioICA, setPromedioICA] = useState(0);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [paginaActual, setPaginaActual] = useState(1);
  const entrevistasPorPagina = 10;

  useEffect(() => {
    async function cargarEntrevistas() {
      try {
        const token = localStorage.getItem("token");

        const respuesta = await fetch(
          "http://localhost:3000/pulsoApi/ica/mis-entrevistas",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(
            datos.message || "No se pudieron cargar las entrevistas",
          );
        }

        setEntrevistas(datos.entrevistas || []);
        setTotalEntrevistas(datos.totalEntrevistas || 0);
        setPromedioICA(datos.promedioICA || 0);
      } catch (error) {
        setError(error.message);
      } finally {
        setCargando(false);
      }
    }

    cargarEntrevistas();
  }, []);

  const entrevistasFiltradas = entrevistas.filter(
    (entrevista) => busqueda === "" || entrevista.comuna === busqueda,
  );

  const totalPaginas = Math.ceil(
    entrevistasFiltradas.length / entrevistasPorPagina,
  );

  const indiceUltimaEntrevista = paginaActual * entrevistasPorPagina;
  const indicePrimeraEntrevista = indiceUltimaEntrevista - entrevistasPorPagina;

  const entrevistasPaginadas = entrevistasFiltradas.slice(
    indicePrimeraEntrevista,
    indiceUltimaEntrevista,
  );
  if (cargando) {
    return <p className="mis-entrevistas-mensaje">Cargando entrevistas...</p>;
  }

  if (error) {
    return <p className="mis-entrevistas-error">{error}</p>;
  }

  return (
    <section id="my-interviews" className="mis-entrevistas">
      <div className="mis-entrevistas-cabecera">
        <div>
          <br></br>
          <h2>Mis entrevistas</h2>
          <p>Consulta las entrevistas que has registrado.</p>
        </div>
      </div>
      <div className="mis-entrevistas-estadisticas">
        <article className="entrevista-estadistica">
          <span>Total de entrevistas</span>
          <strong>{totalEntrevistas}</strong>
        </article>

        <article className="entrevista-estadistica">
          <span>ICA promedio</span>
          <strong>{Number(promedioICA).toFixed(2)}</strong>
        </article>
      </div>
      <div className="mis-entrevistas-busqueda">
        <select
          value={busqueda}
          onChange={(e) => {
            setBusqueda(e.target.value);
            setPaginaActual(1);
          }}
        >
          <option value="">Todas las comunas</option>

          {[
            ...new Set(
              entrevistas
                .map((entrevista) => entrevista.comuna)
                .filter(Boolean),
            ),
          ]
            .sort()
            .map((comuna) => (
              <option key={comuna} value={comuna}>
                {comuna}
              </option>
            ))}
        </select>
      </div>
      {entrevistasFiltradas.length === 0 ? (
        <div className="mis-entrevistas-vacio">
          {entrevistas.length === 0
            ? "Todavía no has registrado entrevistas."
            : "No se encontraron entrevistas para esa comuna."}
        </div>
      ) : (
        <>
          <div className="mis-entrevistas-lista">
            {entrevistasPaginadas.map((entrevista) => (
              <article id={`interview-${entrevista.id}`} className="entrevista-card" key={entrevista.id}>
                <div className="entrevista-card-cabecera">
                  <div>
                    <h3>{entrevista.comuna || "Comuna no disponible"}</h3>
                    <span>Entrevista #{entrevista.id}</span>
                  </div>

                  <strong className="entrevista-ica">
                    {entrevista.icaScore == null
                      ? "Sin ICA"
                      : Number(entrevista.icaScore).toFixed(2)}
                  </strong>
                </div>

                <div className="entrevista-card-datos">
                  <p>
                    <strong>Fecha:</strong>{" "}
                    {entrevista.surveyedAt
                      ? new Date(entrevista.surveyedAt).toLocaleDateString(
                          "es-BO",
                        )
                      : "No disponible"}
                  </p>

                  <p>
                    <strong>Edad:</strong> {entrevista.age ?? "—"}
                  </p>

                  <p>
                    <strong>Género:</strong> {entrevista.gender || "—"}
                  </p>

                  <p>
                    <strong>Resultado:</strong> {entrevista.result || "—"}
                  </p>

                  <p>
                    <strong>Trimestre:</strong> {entrevista.quarter || "—"}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {totalPaginas > 1 && (
            <div className="paginacion-entrevistas">
              <button
                type="button"
                disabled={paginaActual === 1}
                onClick={() => setPaginaActual(paginaActual - 1)}
              >
                Anterior
              </button>

              <span>
                Página {paginaActual} de {totalPaginas}
              </span>

              <button
                type="button"
                disabled={paginaActual === totalPaginas}
                onClick={() => setPaginaActual(paginaActual + 1)}
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default MyInterviews;
