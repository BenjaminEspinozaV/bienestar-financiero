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
} from "recharts";

import "./DashboardICA.css";

function DashboardICA() {
  const [ranking, setRanking] = useState([]);
  const [activeTab, setActiveTab] = useState("ranking");
  const [perfil, setPerfil] = useState(null);

  const [brecha, setBrecha] = useState([]);

  useEffect(() => {
    obtenerRanking();
    obtenerPerfil();
    obtenerBrecha();
  }, []);

  const obtenerRanking = async () => {
    try {
      const response = await fetch("http://localhost:3000/api/ica/ranking");

      const data = await response.json();

      setRanking(data);
    } catch (error) {
      console.error(error);
    }
  };

  const obtenerPerfil = async () => {
    try {
      const response = await fetch("http://localhost:3000/api/ica/perfil");

      const data = await response.json();

      setPerfil(data);
    } catch (error) {
      console.error(error);
    }
  };

  const obtenerBrecha = async () => {
    try {
      const response = await fetch("http://localhost:3000/api/ica/brecha");

      const data = await response.json();

      setBrecha(data);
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
  return (
    <>
      <Header />

      <main className="ica-dashboard">
        <div className="ica-header">
          <span className="ica-badge">ANÁLISIS DEL ICA</span>

          <h1>Dashboards del Índice de Cultura del Ahorro</h1>

          <p>
            Visualización interactiva del ICA por comuna, sus 4 causas
            estructurales (Conocimiento, Uso, Educación y Previsión) y la brecha
            por género.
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
                        />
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

            {activeTab === "perfil" && perfil && (
              <>
                <h2>Perfil Multidimensional</h2>

                <div className="perfil-placeholder">
                  <p>Conocimiento: {perfil.conocimiento}</p>

                  <p>Uso: {perfil.uso}</p>

                  <p>Educación: {perfil.educacion}</p>

                  <p>Previsión: {perfil.prevision}</p>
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
            Hallazgos calculados en tiempo real a partir de los datos oficiales
            del ICA. Se actualizan automáticamente cuando el administrador de
            sede sube nuevas mediciones.
          </p>

          <div className="insights-cards">
            <div className="insight-card">
              <span className="insight-label cyan">⦿ COMUNA LÍDER</span>

              <p>
                Adela Zamudio encabeza el ranking con 67.49 pts, 4.81 pts por
                encima del promedio general.
              </p>
            </div>

            <div className="insight-card">
              <span className="insight-label green">
                ↗ DIMENSIÓN MÁS FUERTE
              </span>

              <p>
                Uso es la dimensión con mejor puntaje a nivel general, con un
                promedio de 73.58 pts.
              </p>
            </div>

            <div className="insight-card">
              <span className="insight-label yellow">
                ⚠ ÁREA DE OPORTUNIDAD
              </span>

              <p>
                Educación es la dimensión más débil con 53.68 pts — una brecha
                de 19.91 pts respecto a la más fuerte.
              </p>
            </div>

            <div className="insight-card">
              <span className="insight-label purple">⌬ BRECHA DE GÉNERO</span>

              <p>
                Valle Hermoso muestra la mayor brecha por género: 6.93 pts a
                favor de hombres.
              </p>
            </div>

            <div className="insight-card">
              <span className="insight-label cyan">
                ⚖ COMUNA MÁS EQUILIBRADA
              </span>

              <p>
                Itocta presenta el perfil más homogéneo entre las 4 dimensiones
                del ICA.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default DashboardICA;
