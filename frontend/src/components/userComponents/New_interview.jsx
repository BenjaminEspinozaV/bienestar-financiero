import { useEffect, useState } from "react";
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

  const [guardando, setGuardando] = useState(false);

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
          },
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
          },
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
  function seleccionarRespuesta(preguntaId, respuesta) {
    setRespuestas({
      ...respuestas,
      [preguntaId]: respuesta,
    });
  }

  async function guardarEntrevista() {
    if (!edad || !genero || !comuna) {
      alert("Completa la edad, el género y la comuna.");
      return;
    }

    const preguntasObligatorias = preguntas.filter((pregunta) => {
      // Las preguntas 26 a 30 solo son obligatorias
      // si la persona tiene seguro de vida.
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
        },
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
      alert(error.message);
    } finally {
      setGuardando(false);
    }
  }
  const preguntasVisibles = preguntas.filter((pregunta) => {
    if (pregunta.id >= 26 && pregunta.id <= 30) {
      return respuestas[18] === "Sí";
    }

    return true;
  });

  const respondidas = preguntasVisibles.filter(
    (pregunta) => respuestas[pregunta.id] !== undefined,
  ).length;

  const totalPreguntas = preguntasVisibles.length;

  const progreso =
    totalPreguntas > 0 ? Math.round((respondidas / totalPreguntas) * 100) : 0;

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
    <section className="nueva-entrevista">
      <div className="entrevista-header">
        <div>
          <span className="dashboard-eyebrow">NUEVA ENTREVISTA</span>

          <h2>Cuestionario ICA</h2>

          <p>
            Registra las respuestas del entrevistado para generar posteriormente
            su evaluación de cultura aseguradora.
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
              type="number"
              min="1"
              max="120"
              placeholder="Ej. 25"
              value={edad}
              onChange={(e) => setEdad(e.target.value)}
            />
          </div>

          <div className="campo-entrevistado">
            <label htmlFor="genero">Género</label>
            <select
              id="genero"
              value={genero}
              onChange={(e) => setGenero(e.target.value)}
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
              value={comuna}
              onChange={(e) => setComuna(e.target.value)}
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
              className={`pregunta-ica ${
                respuestas[pregunta.id] ? "pregunta-respondida" : ""
              }`}
              key={pregunta.id}
            >
              <div className="pregunta-top">
                <span className="numero-pregunta">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span className="dimension-pregunta">{pregunta.dimension}</span>
              </div>

              <h3>{pregunta.question}</h3>

              <div className="respuestas-ica">
                {pregunta.answers.map((respuesta, respuestaIndex) => (
                  <label
                    className={`respuesta-ica ${
                      respuestas[pregunta.id] === respuesta
                        ? "respuesta-seleccionada"
                        : ""
                    }`}
                    key={respuestaIndex}
                  >
                    <input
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
              : `Faltan ${
                  totalPreguntas - respondidas
                } preguntas por responder.`}
          </p>
        </div>

        <button
          className="btn-guardar-entrevista"
          type="button"
          disabled={
            respondidas !== totalPreguntas || totalPreguntas === 0 || guardando
          }
          onClick={guardarEntrevista}
        >
          {guardando ? "Guardando..." : "Guardar entrevista"}
        </button>
      </div>
    </section>
  );
}

export default NuevaEntrevista;
