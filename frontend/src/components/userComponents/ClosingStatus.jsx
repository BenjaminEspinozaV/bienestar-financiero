
import { useEffect, useState } from "react";
import "./ClosingStatus.css";

function ClosingStatus() {
  const [estado, setEstado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [solicitando, setSolicitando] = useState(false);
  const [error, setError] = useState("");

  const obtenerEstado = async () => {
    try {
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
        throw new Error(data.message || "No se pudo consultar el progreso.");
      }

      setEstado(data);
      setError("");
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    obtenerEstado();
  }, []);

  const solicitarCierre = async () => {
    if (
      !window.confirm(
        "¿Deseas solicitar al administrador el cierre del trimestre?"
      )
    ) {
      return;
    }

    setSolicitando(true);
    setError("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/solicitar-cierre",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "No se pudo solicitar el cierre.");
      }

      await obtenerEstado();
      window.alert(data.message);
    } catch (error) {
      setError(error.message);
    } finally {
      setSolicitando(false);
    }
  };

  if (cargando) {
    return (
      <section className="estado-cierre estado-cierre-loading">
        <span className="estado-cierre-spinner" />
        <p>Consultando el progreso de entrevistas...</p>
      </section>
    );
  }

  if (error && !estado) {
    return (
      <section className="estado-cierre estado-cierre-error">
        <h2>No se pudo cargar el progreso</h2>
        <p>{error}</p>
        <button type="button" onClick={obtenerEstado}>
          Reintentar
        </button>
      </section>
    );
  }

  if (!estado) return null;

  const total = Number(estado.totalEntrevistas || 0);
  const meta = Number(estado.meta || 100);

  const porcentaje =
    meta > 0 ? Math.min((total / meta) * 100, 100) : 0;

  let tituloEstado = "Trimestre abierto";
  let mensajeEstado =
    "Continúa registrando entrevistas para alcanzar la meta.";
  let claseEstado = "abierto";

  if (estado.estadoCierre === "SOLICITADO") {
    tituloEstado = "Solicitud pendiente";
    mensajeEstado =
      "El administrador debe revisar la solicitud de cierre.";
    claseEstado = "solicitado";
  } else if (estado.estadoCierre === "RECHAZADO") {
    tituloEstado = "Solicitud rechazada";
    mensajeEstado =
      "Puedes continuar realizando entrevistas este trimestre.";
    claseEstado = "rechazado";
  } else if (estado.estadoCierre === "CERRADO") {
    tituloEstado = "Trimestre cerrado";
    mensajeEstado =
      "No se admiten nuevas entrevistas en este trimestre.";
    claseEstado = "cerrado";
  }

  return (
    <section className="estado-cierre">
      <div className="estado-cierre-header">
        <div>
          <h2>Progreso de entrevistas</h2>
          <p>Seguimiento de la meta compartida de tu sede.</p>
        </div>

        <div className="estado-cierre-periodo">
          Trimestre <strong>{estado.quarter}</strong>
        </div>
      </div>

      <div className="estado-cierre-resumen">
        <div className="estado-cierre-resumen-info">
          <span>Entrevistas registradas en la sede</span>

          <strong>
            {total} <span>/ {meta}</span>
          </strong>
        </div>

        <div className="progreso-entrevista">
          <div className="progreso-info">
            <span>Progreso de entrevistas</span>
            <strong>{porcentaje.toFixed(0)}%</strong>
          </div>

          <div
            className="progreso-barra"
            role="progressbar"
            aria-valuenow={porcentaje}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progreso de entrevistas de la sede"
          >
            <div
              className="progreso-barra-fill"
              style={{ width: `${porcentaje}%` }}
            />
          </div>

          <p className="progreso-detalle">
            {total >= meta
              ? "La meta de entrevistas se ha completado."
              : `Faltan ${meta - total} entrevistas para alcanzar la meta.`}
          </p>
        </div>
      </div>

      <div className="estado-cierre-footer">
        <div className="estado-cierre-mensaje">
          <span className={`estado-cierre-indicador ${claseEstado}`} />

          <div>
            <strong>{tituloEstado}</strong>
            <p>{mensajeEstado}</p>
          </div>
        </div>

        <div className="estado-cierre-acciones">
          <span className={`estado-cierre-badge ${claseEstado}`}>
            {estado.estadoCierre}
          </span>

          {estado.estadoCierre !== "CERRADO" && (
            <button
              type="button"
              className="btn-solicitar-cierre"
              onClick={solicitarCierre}
              disabled={!estado.puedeSolicitar || solicitando}
            >
              {solicitando
                ? "Enviando solicitud..."
                : "Solicitar cierre"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="estado-cierre-aviso-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

export default ClosingStatus;
