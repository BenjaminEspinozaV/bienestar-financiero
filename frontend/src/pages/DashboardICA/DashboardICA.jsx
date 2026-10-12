import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { useState, useEffect } from "react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";

import "./DashboardICA.css";

function DashboardICA() {
  const subirArchivo = async () => {
    if (!archivo) {
      alert("Seleccione un archivo");
      return;
    }

    const extensionesPermitidas = [".xlsx", ".xls"];

    const nombre = archivo.name.toLowerCase();

    const esExcel = extensionesPermitidas.some((ext) => nombre.endsWith(ext));

    if (!esExcel) {
      alert("Solo se permiten archivos Excel (.xlsx o .xls)");
      return;
    }

    const formData = new FormData();

    formData.append("archivo", archivo);

    try {
      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/importar",
        {
          method: "POST",
          body: formData,
        },
      );

      const data = await response.json();

      alert(data.message);
    } catch (error) {
      console.error(error);

      alert("Error al subir archivo");
    }
  };
  const [ranking, setRanking] = useState([]);
  const [activeTab, setActiveTab] = useState("ranking");
  const [perfil, setPerfil] = useState(null);
  const [perfilesComuna, setPerfilesComuna] = useState([]);
  const [comunaSeleccionada, setComunaSeleccionada] = useState(null);
  const [brecha, setBrecha] = useState([]);
  const lider = ranking[0];
  useEffect(() => {
    obtenerRanking();
    obtenerPerfilesComuna();
    obtenerBrecha();
  }, []);

  const obtenerRanking = async () => {
    try {
      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/ranking",
      );

      const data = await response.json();

      console.log("RANKING:", data);

      setRanking(data);
    } catch (error) {
      console.error(error);
    }
  };

  const obtenerPerfil = async () => {
    try {
      const response = await fetch("http://localhost:3000/pulsoApi/ica/perfil");

      const data = await response.json();

      setPerfil(data);
    } catch (error) {
      console.error(error);
    }
  };

  const obtenerBrecha = async () => {
    try {
      const response = await fetch("http://localhost:3000/pulsoApi/ica/brecha");

      const data = await response.json();

      console.log("BRECHA:", data);

      setBrecha(data);
    } catch (error) {
      console.error(error);
    }
  };
  const obtenerPerfilesComuna = async () => {
    try {
      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/perfil-comunas",
      );

      const data = await response.json();

      setPerfilesComuna(data);

      if (data.length > 0) {
        setComunaSeleccionada(data[0]);
      }
    } catch (error) {
      console.error(error);
    }
  };
  const datosBrecha = brecha.map((item) => ({
    name: item.name,
    hombres: Number(item.icaMen),
    mujeres: Number(item.icaWomen),
    diferencia: Number(item.icaMen) - Number(item.icaWomen),
  }));

  const promedioConocimiento =
    perfilesComuna.length > 0
      ? perfilesComuna.reduce(
          (acc, item) => acc + Number(item.knowledge || 0),
          0,
        ) / perfilesComuna.length
      : 0;

  const promedioUso =
    perfilesComuna.length > 0
      ? perfilesComuna.reduce(
          (acc, item) => acc + Number(item.icaUsage || 0),
          0,
        ) / perfilesComuna.length
      : 0;
  const promedioEducacion =
    perfilesComuna.length > 0
      ? perfilesComuna.reduce(
          (acc, item) => acc + Number(item.education || 0),
          0,
        ) / perfilesComuna.length
      : 0;

  const promedioPrevision =
    perfilesComuna.length > 0
      ? perfilesComuna.reduce(
          (acc, item) => acc + Number(item.foresight || 0),
          0,
        ) / perfilesComuna.length
      : 0;

  const promedioPredisposicion =
    perfilesComuna.length > 0
      ? perfilesComuna.reduce(
          (acc, item) => acc + Number(item.predisposition || 0),
          0,
        ) / perfilesComuna.length
      : 0;

  const dimensiones = [
    {
      nombre: "Conocimiento Técnico",
      valor: promedioConocimiento,
    },
    {
      nombre: "Comportamiento Seguro de Vida",
      valor: promedioUso,
    },
    {
      nombre: "Educación Asegurada",
      valor: promedioEducacion,
    },
    {
      nombre: "Actitud de Previsión",
      valor: promedioPrevision,
    },
    {
      nombre: "Predisposición y Confianza",
      valor: promedioPredisposicion,
    },
  ];

  const comunaEquilibrada = perfilesComuna
    .map((item) => {
      const valores = [
        Number(item.knowledge),
        Number(item.icaUsage),
        Number(item.education),
        Number(item.foresight),
        Number(item.predisposition),
      ];

      if (valores.some((valor) => !Number.isFinite(valor))) {
        return null;
      }

      const maximo = Math.max(...valores);
      const minimo = Math.min(...valores);

      return {
        ...item,
        diferencia: maximo - minimo,
      };
    })
    .filter((item) => item !== null)
    .sort((a, b) => a.diferencia - b.diferencia)[0];
  const mayorBrecha = [...datosBrecha]
    .map((item) => ({
      ...item,
      diferencia: Math.abs(item.hombres - item.mujeres),
    }))
    .sort((a, b) => b.diferencia - a.diferencia)[0];
  const dimensionDebil = [...dimensiones].sort((a, b) => a.valor - b.valor)[0];
  const dimensionFuerte = [...dimensiones].sort((a, b) => b.valor - a.valor)[0];

  const radarData = comunaSeleccionada
    ? [
        {
          dimension: "Conocimiento Técnico",
          valor: Number(comunaSeleccionada.knowledge || 0),
        },
        {
          dimension: "Comportamiento Seguro de Vida",
          valor: Number(comunaSeleccionada.icaUsage || 0),
        },
        {
          dimension: "Educación Asegurada",
          valor: Number(comunaSeleccionada.education || 0),
        },
        {
          dimension: "Actitud de Previsión",
          valor: Number(comunaSeleccionada.foresight || 0),
        },
        {
          dimension: "Predisposición y Confianza",
          valor: Number(comunaSeleccionada.predisposition || 0),
        },
      ]
    : [];

  return (
    <>
      <Header />

      <main className="ica-dashboard">
        <div className="ica-header">
          <span className="ica-badge">ANÁLISIS DEL ICA</span>

          <h1>Dashboards del Índice de Cultura del Ahorro</h1>

          <p>
            Visualización interactiva del ICA por comuna, sus 5 dimensiones:
            Conocimiento, Uso, Educación, Previsión y Predisposición, y la
            brecha por género.
          </p>
        </div>

        <section className="ica-card">
          <div className="ica-tabs">
            <button
              className={activeTab === "ranking" ? "active" : ""}
              onClick={() => setActiveTab("ranking")}
            >
              Ranking por Comuna
            </button>

            <button
              className={activeTab === "perfil" ? "active" : ""}
              onClick={() => setActiveTab("perfil")}
            >
              Perfil Multidimensional
            </button>

            <button
              className={activeTab === "brecha" ? "active" : ""}
              onClick={() => setActiveTab("brecha")}
            >
              Brecha de Género
            </button>
          </div>

          <div className="ica-content">
            {activeTab === "ranking" && (
              <>
                <h2>Ranking ICA por Comuna</h2>

                <div className="ranking-chart">
                  {ranking.map((item, index) => (
                    <div key={index} className="chart-row">
                      <span className="label">{item.name}</span>

                      <div className="bar-container">
                        <div
                          className={index === 0 ? "bar active" : "bar"}
                          style={{
                            width: `${item.ica}%`,
                          }}
                        >
                          {item.ica}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="axis">
                  <span>0</span>
                  <span>25</span>
                  <span>50</span>
                  <span>75</span>
                  <span>100</span>
                </div>

                <p className="methodology">
                  Metodología: promedio simple de dimensiones — escala 0–100 pts
                </p>
              </>
            )}

            {activeTab === "perfil" && comunaSeleccionada && (
              <>
                <div className="perfil-header">
                  <h2>Perfil Multidimensional</h2>

                  <select
                    className="perfil-select"
                    value={comunaSeleccionada.id}
                    onChange={(e) => {
                      const comuna = perfilesComuna.find(
                        (c) => c.id === Number(e.target.value),
                      );

                      setComunaSeleccionada(comuna);
                    }}
                  >
                    {perfilesComuna.map((comuna) => (
                      <option key={comuna.id} value={comuna.id}>
                        {comuna.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="perfil-layout">
                  <div className="perfil-radar">
                    <ResponsiveContainer width="100%" height={420}>
                      <RadarChart data={radarData}>
                        <PolarGrid stroke="#1E3A5F" />

                        <PolarAngleAxis
                          dataKey="dimension"
                          tick={{
                            fill: "#9CC4FF",
                            fontSize: 14,
                          }}
                        />

                        <PolarRadiusAxis
                          angle={90}
                          domain={[0, 100]}
                          tick={{
                            fill: "#A0AEC0",
                            fontSize: 12,
                          }}
                        />

                        <Radar
                          dataKey="valor"
                          stroke="#22D3EE"
                          fill="#22D3EE"
                          fillOpacity={0.25}
                          strokeWidth={2}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="perfil-cards">
                    <div className="perfil-card">
                      <span>CONOCIMIENTO</span>
                      <h3>{comunaSeleccionada.knowledge}</h3>

                      <div className="mini-bar">
                        <div
                          className="mini-bar-fill"
                          style={{
                            width: `${comunaSeleccionada.knowledge}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="perfil-card">
                      <span>SEGURO DE VIDA</span>

                      <h3>
                        {Number(comunaSeleccionada.icaUsage || 0).toFixed(2)}
                      </h3>

                      <div className="mini-bar">
                        <div
                          className="mini-bar-fill"
                          style={{
                            width: `${Number(comunaSeleccionada.icaUsage || 0)}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="perfil-card">
                      <span>EDUCACIÓN</span>
                      <h3>{comunaSeleccionada.education}</h3>

                      <div className="mini-bar">
                        <div
                          className="mini-bar-fill"
                          style={{
                            width: `${comunaSeleccionada.education}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="perfil-card">
                      <span>PREVISIÓN</span>
                      <h3>{comunaSeleccionada.foresight}</h3>

                      <div className="mini-bar">
                        <div
                          className="mini-bar-fill"
                          style={{
                            width: `${comunaSeleccionada.foresight}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="perfil-card">
                      <span>PREDISPOSICIÓN</span>

                      <h3>{comunaSeleccionada.predisposition ?? 0}</h3>

                      <div className="mini-bar">
                        <div
                          className="mini-bar-fill"
                          style={{
                            width: `${Number(comunaSeleccionada.predisposition || 0)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === "brecha" && (
              <>
                <h2>Brecha de Género por Comuna</h2>

                <div className="brecha-container">
                  <div className="brecha-chart">
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={datosBrecha}>
                        <CartesianGrid stroke="#1E293B" vertical={false} />

                        <XAxis
                          dataKey="name"
                          tick={{
                            fill: "#94A3B8",
                            fontSize: 12,
                          }}
                          axisLine={false}
                          tickLine={false}
                        />

                        <YAxis
                          tick={{
                            fill: "#94A3B8",
                            fontSize: 12,
                          }}
                          axisLine={false}
                          tickLine={false}
                        />

                        <Tooltip
                          contentStyle={{
                            background: "#020817",
                            border: "1px solid #1E293B",
                            color: "#F8FAFC",
                          }}
                        />

                        <Legend
                          wrapperStyle={{
                            color: "#94A3B8",
                          }}
                        />

                        <Bar
                          dataKey="hombres"
                          fill="#22D3EE"
                          radius={[3, 3, 0, 0]}
                        />

                        <Bar
                          dataKey="mujeres"
                          fill="#A78BFA"
                          radius={[3, 3, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <table className="brecha-table">
                    <thead>
                      <tr>
                        <th>Comuna</th>
                        <th>ICA Hombres</th>
                        <th>ICA Mujeres</th>
                        <th>Brecha</th>
                      </tr>
                    </thead>

                    <tbody>
                      {datosBrecha.map((item) => (
                        <tr key={item.name}>
                          <td>{item.name}</td>

                          <td>{item.hombres.toFixed(2)}</td>

                          <td>{item.mujeres.toFixed(2)}</td>

                          <td
                            style={{
                              color:
                                item.diferencia > 0 ? "#22D3EE" : "#A78BFA",
                              fontWeight: 600,
                            }}
                          >
                            {item.diferencia > 0
                              ? `+${item.diferencia.toFixed(2)} ♂`
                              : `${item.diferencia.toFixed(2)} ♀`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>

        <section className="insights">
          <h2>Insights destacados</h2>

          <p>
            Hallazgos calculados a partir de los datos registrados del ICA,
            considerando sus cinco dimensiones.
          </p>

          <div className="insights-cards">
            {/* COMUNA LÍDER */}
            <div className="insight-card">
              <span className="insight-label cyan">⦿ COMUNA LÍDER</span>

              <p>
                {lider
                  ? `${lider.name} tiene un ICA de ${Number(lider.ica).toFixed(2)} puntos.`
                  : "No hay datos de ranking disponibles."}
              </p>
            </div>

            {/* DIMENSIÓN MÁS FUERTE */}
            <div className="insight-card">
              <span className="insight-label green">
                ↗ DIMENSIÓN MÁS FUERTE
              </span>

              <p>
                {dimensionFuerte
                  ? `${dimensionFuerte.nombre}: promedio de ${Number(dimensionFuerte.valor).toFixed(2)} puntos.`
                  : "No hay datos de dimensiones disponibles."}
              </p>
            </div>

            {/* ÁREA DE OPORTUNIDAD */}
            <div className="insight-card">
              <span className="insight-label yellow">
                ⚠ ÁREA DE OPORTUNIDAD
              </span>

              <p>
                {dimensionDebil
                  ? `${dimensionDebil.nombre}: promedio de ${Number(dimensionDebil.valor).toFixed(2)} puntos.`
                  : "No hay datos de dimensiones disponibles."}
              </p>
            </div>

            {/* BRECHA DE GÉNERO */}
            <div className="insight-card">
              <span className="insight-label purple">⌬ BRECHA DE GÉNERO</span>

              <p>
                {mayorBrecha
                  ? `${mayorBrecha.name}: diferencia de ${Number(mayorBrecha.diferencia).toFixed(2)} puntos entre hombres y mujeres.`
                  : "No hay datos de brecha de género disponibles."}
              </p>
            </div>

            {/* COMUNA MÁS EQUILIBRADA */}
            <div className="insight-card">
              <span className="insight-label cyan">
                ⚖ COMUNA MÁS EQUILIBRADA
              </span>

              <p>
                {comunaEquilibrada
                  ? `${comunaEquilibrada.name} presenta la menor diferencia entre sus cinco dimensiones. `
                  : "No hay datos suficientes para calcular la comuna más equilibrada."}
              </p>
            </div>
          </div>

          {/* VERIFICACIÓN DE LAS CINCO DIMENSIONES */}
          <div className="insights-dimensiones">
            <h3>Promedios por dimensión</h3>

            {dimensiones.map((dimension) => (
              <div className="insight-dimension-row" key={dimension.nombre}>
                <span>{dimension.nombre}</span>

                <strong>
                  {Number.isFinite(Number(dimension.valor))
                    ? Number(dimension.valor).toFixed(2)
                    : "Sin datos"}
                </strong>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default DashboardICA;
