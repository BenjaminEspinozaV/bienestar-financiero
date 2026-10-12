import { useEffect, useState } from "react";

const API = "http://localhost:3000/pulsoApi/ica";

export default function ClosingRequests() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  const cargarSolicitudes = async () => {
    try {
      setCargando(true);

      const token = localStorage.getItem("token");

      const respuesta = await fetch(`${API}/solicitudes-cierre`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          datos.message || "No se pudieron cargar las solicitudes.",
        );
      }

      setSolicitudes(datos.solicitudes || []);
      setMensaje("");
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarSolicitudes();
  }, []);

  const resolverSolicitud = async (decision) => {
    const confirmacion = window.confirm(
      decision === "APROBAR"
        ? "¿Confirmas el cierre del trimestre? Ya no se podrán registrar nuevas entrevistas en tu sede."
        : "¿Rechazas la solicitud? Los encuestadores podrán continuar trabajando.",
    );

    if (!confirmacion) return;

    try {
      setProcesando(true);
      setMensaje("");

      const token = localStorage.getItem("token");

      const respuesta = await fetch(`${API}/resolver-cierre`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ decision }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.message || "No se pudo resolver la solicitud.");
      }

      setMensaje(datos.message);
      await cargarSolicitudes();
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <section className="solicitudes-cierre">
      <div className="solicitudes-cierre-cabecera">
        <div>
          <h2>Solicitudes de cierre trimestral</h2>
          <p>Solicitudes pendientes de tu sede.</p>
        </div>

        <button
          type="button"
          onClick={cargarSolicitudes}
          disabled={cargando || procesando}
        >
          Actualizar
        </button>
      </div>

      {mensaje ? (
        <p className="solicitudes-cierre-mensaje">{mensaje}</p>
      ) : cargando ? (
        <p>Cargando solicitudes...</p>
      ) : solicitudes.length === 0 ? (
        <p>No hay solicitudes de cierre pendientes para tu sede.</p>
      ) : (
        solicitudes.map((solicitud) => (
          <article
            className="solicitud-cierre-card"
            key={`${solicitud.branchId}-${solicitud.quarter}`}
          >
            <div>
              <h3>Trimestre {solicitud.quarter}</h3>
              <p>
                <strong>Sede:</strong> {solicitud.branchId}
              </p>
              <p>
                <strong>Solicitado por:</strong>{" "}
                {solicitud.solicitadoPor || "Encuestador"}
              </p>
              <p>
                <strong>Fecha:</strong>{" "}
                {solicitud.fechaSolicitud
                  ? new Date(solicitud.fechaSolicitud).toLocaleString()
                  : "No disponible"}
              </p>
              <p>
                <strong>Comunas incluidas:</strong> {solicitud.totalComunas}
              </p>
            </div>

            <div className="solicitud-cierre-acciones">
              <button
                type="button"
                disabled={procesando}
                onClick={() => resolverSolicitud("APROBAR")}
              >
                Aprobar cierre
              </button>

              <button
                type="button"
                disabled={procesando}
                onClick={() => resolverSolicitud("RECHAZAR")}
              >
                Rechazar
              </button>
            </div>
          </article>
        ))
      )}
    </section>
  );
}
