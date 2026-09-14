import React, { useState } from 'react';
import './Methodology.css';

import Header from '../../components/Header';
import Footer from '../../components/Footer';

function Methodology() {
  const [activeTab, setActiveTab] = useState('ice');
  return (
    <>
      <Header />

      <main className="container">
        <section className="methodology-section">
          <div className="meth-header">
            <span className="meth-overline">METODOLOGÍA</span>
            <h2 className="meth-title font-serif">Cómo construimos nuestro observatorio</h2>
            <p className="meth-subtitle">Metodologías publicadas de forma abierta y replicable.</p>
          </div>

          <div className="meth-tabs">
            <button 
              className={`meth-tab ${activeTab === 'ice' ? 'active' : ''}`}
              onClick={() => setActiveTab('ice')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect>
                <path d="M9 22v-4h6v4"></path>
                <path d="M8 6h.01"></path>
                <path d="M16 6h.01"></path>
                <path d="M12 6h.01"></path>
                <path d="M12 10h.01"></path>
                <path d="M12 14h.01"></path>
                <path d="M16 10h.01"></path>
                <path d="M16 14h.01"></path>
                <path d="M8 10h.01"></path>
                <path d="M8 14h.01"></path>
              </svg>
              Sector Privado Exportador
            </button>
            <button 
              className={`meth-tab ${activeTab === 'ica' ? 'active' : ''}`}
              onClick={() => setActiveTab('ica')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              Índice de Cultura del Ahorro (ICA)
            </button>
          </div>

          {activeTab === 'ice' && (
            <div className="meth-content animate-fade-in">
              <div className="meth-intro-box">
                <h3 className="font-serif">Índice de Confianza Exportadora (ICE)</h3>
                <p>Termómetro semestral del sentimiento del sector exportador boliviano. Se calcula sobre empresas encuestadas y produce un puntaje sintético de 0 a 100 puntos que refleja el nivel de optimismo empresarial.</p>
              </div>

              <div className="meth-section-block">
                <span className="meth-sub-overline">CÓMO LO CONSTRUIMOS</span>
                <div className="meth-steps-grid">
                  <div className="meth-step-card">
                    <span className="step-num">PASO 1</span>
                    <h4>Recolectar</h4>
                    <p>Encuesta semestral a 41 empresas exportadoras bolivianas registradas en el observatorio.</p>
                  </div>
                  <div className="meth-step-card">
                    <span className="step-num">PASO 2</span>
                    <h4>Procesar</h4>
                    <p>Depuración por rubro, filtrado de outliers y estandarización de escalas Likert.</p>
                  </div>
                  <div className="meth-step-card">
                    <span className="step-num">PASO 3</span>
                    <h4>Calcular</h4>
                    <p>Cálculo del ICE (Índice de Confianza Exportadora) ponderando propensión, expectativas y barreras.</p>
                  </div>
                  <div className="meth-step-card">
                    <span className="step-num">PASO 4</span>
                    <h4>Publicar</h4>
                    <p>Publicación semestral en dashboards abiertos con desagregación por dimensión.</p>
                  </div>
                </div>
              </div>

              <div className="meth-section-block">
                <span className="meth-sub-overline">LOS 3 COMPONENTES DEL ICE</span>
                <div className="meth-comp-grid ice-comps">
                  <div className="meth-comp-card">
                    <span className="comp-perc color-cyan">35%</span>
                    <h4>Propensión a invertir</h4>
                    <p>% de empresas que planea aumentar su inversión en el próximo semestre.</p>
                    <div className="comp-bar bg-cyan"></div>
                  </div>
                  <div className="meth-comp-card">
                    <span className="comp-perc color-purple">40%</span>
                    <h4>Expectativas macroeconómicas</h4>
                    <p>Nivel de optimismo sobre PIB, inflación y tipo de cambio del semestre entrante.</p>
                    <div className="comp-bar bg-purple"></div>
                  </div>
                  <div className="meth-comp-card">
                    <span className="comp-perc color-pink">25%</span>
                    <h4>Percepción de barreras</h4>
                    <p>Intensidad de las barreras al comercio exterior (financiamiento, aduanas, logística).</p>
                    <div className="comp-bar bg-pink"></div>
                  </div>
                </div>
                <span className="meth-note">* Ponderaciones preliminares. Se ajustarán con el cliente cuando se defina el modelo final.</span>
              </div>

              <div className="meth-section-block">
                <span className="meth-sub-overline">RANGOS DE INTERPRETACIÓN DEL ICE</span>
                <div className="meth-ranges-box">
                  <div className="ranges-bar">
                    <div className="range-segment bg-red" style={{ flex: 40 }}></div>
                    <div className="range-segment bg-yellow" style={{ flex: 20 }}></div>
                    <div className="range-segment bg-green" style={{ flex: 40 }}></div>
                  </div>
                  <div className="ranges-labels ice-labels">
                    <div className="range-label">
                      <span className="dot dot-red"></span>
                      <strong>Pesimista</strong>
                      <span>0 - 40 pts</span>
                    </div>
                    <div className="range-label center">
                      <span className="dot dot-yellow"></span>
                      <strong>Neutral</strong>
                      <span>40 - 60 pts</span>
                    </div>
                    <div className="range-label right">
                      <span className="dot dot-green"></span>
                      <strong>Optimista</strong>
                      <span>60 - 100 pts</span>
                    </div>
                  </div>
                </div>
                <div className="meth-reading-box">
                  <p><span className="reading-label">LECTURA ACTUAL:</span> el ICE del S1 2026 marca <strong className="color-red">32.3 pts</strong>, dentro del rango <strong className="color-red">Pesimista</strong>. Refleja la cautela del sector frente al entorno macro del semestre.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ica' && (
            <div className="meth-content animate-fade-in">
              <div className="meth-intro-box">
                <span className="meth-intro-overline">INVESTIGACIÓN</span>
                <h3 className="font-serif">Índice de Cultura del Ahorro (ICA)</h3>
                <p>Puntaje sintético de 0 a 100 puntos que integra Conocimiento, Uso, Educación y Previsión.<br/>Metodología abierta, replicable y ajustable por sede.</p>
              </div>

              <div className="meth-section-block">
                <span className="meth-sub-overline">CÓMO LO CONSTRUIMOS</span>
                <div className="meth-steps-grid">
                  <div className="meth-step-card">
                    <span className="step-num">PASO 1</span>
                    <h4>Recolectar</h4>
                    <p>Encuestadores en las 6 comunas de Cochabamba levantan datos sobre cultura del ahorro.</p>
                  </div>
                  <div className="meth-step-card">
                    <span className="step-num">PASO 2</span>
                    <h4>Procesar</h4>
                    <p>Depuración, imputación de valores faltantes y ponderación por muestra comunal.</p>
                  </div>
                  <div className="meth-step-card">
                    <span className="step-num">PASO 3</span>
                    <h4>Calcular</h4>
                    <p>Cálculo del ICA por comuna a partir de las 4 dimensiones estructurales.</p>
                  </div>
                  <div className="meth-step-card">
                    <span className="step-num">PASO 4</span>
                    <h4>Publicar</h4>
                    <p>Agregación por comuna y publicación en dashboards abiertos con brecha por género.</p>
                  </div>
                </div>
              </div>

              <div className="meth-section-block">
                <span className="meth-sub-overline">LAS 4 DIMENSIONES DEL ICA</span>
                <div className="meth-comp-grid ica-comps">
                  <div className="meth-comp-card horizontal">
                    <div className="comp-left">
                      <span className="comp-perc color-cyan">25%</span>
                      <h4>Conocimiento</h4>
                    </div>
                    <div className="comp-right">
                      <p>Comprensión de productos y conceptos financieros básicos.</p>
                    </div>
                    <div className="comp-bar bg-cyan"></div>
                  </div>
                  <div className="meth-comp-card horizontal">
                    <div className="comp-left">
                      <span className="comp-perc color-purple">25%</span>
                      <h4>Uso</h4>
                    </div>
                    <div className="comp-right">
                      <p>Utilización efectiva de cuentas, transferencias y medios digitales.</p>
                    </div>
                    <div className="comp-bar bg-purple"></div>
                  </div>
                  <div className="meth-comp-card horizontal">
                    <div className="comp-left">
                      <span className="comp-perc color-green">25%</span>
                      <h4>Educación</h4>
                    </div>
                    <div className="comp-right">
                      <p>Formación recibida en manejo de dinero, presupuesto y ahorro.</p>
                    </div>
                    <div className="comp-bar bg-green"></div>
                  </div>
                  <div className="meth-comp-card horizontal">
                    <div className="comp-left">
                      <span className="comp-perc color-yellow">25%</span>
                      <h4>Previsión</h4>
                    </div>
                    <div className="comp-right">
                      <p>Capacidad de planificar gastos y ahorrar para contingencias.</p>
                    </div>
                    <div className="comp-bar bg-yellow"></div>
                  </div>
                </div>
              </div>

              <div className="meth-section-block">
                <span className="meth-sub-overline">RANGOS DE INTERPRETACIÓN</span>
                <div className="meth-ranges-box">
                  <div className="ranges-bar">
                    <div className="range-segment bg-red" style={{ flex: 40 }}></div>
                    <div className="range-segment bg-yellow" style={{ flex: 20 }}></div>
                    <div className="range-segment bg-cyan" style={{ flex: 15 }}></div>
                    <div className="range-segment bg-green" style={{ flex: 25 }}></div>
                  </div>
                  <div className="ranges-labels ica-labels">
                    <div className="range-label">
                      <span className="dot dot-red"></span>
                      <strong>Bajo</strong>
                      <span>0 - 40 pts</span>
                    </div>
                    <div className="range-label">
                      <span className="dot dot-yellow"></span>
                      <strong>Medio</strong>
                      <span>40 - 60 pts</span>
                    </div>
                    <div className="range-label">
                      <span className="dot dot-cyan"></span>
                      <strong>Alto</strong>
                      <span>60 - 75 pts</span>
                    </div>
                    <div className="range-label right">
                      <span className="dot dot-green"></span>
                      <strong>Óptimo</strong>
                      <span>75 - 100 pts</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="meth-footer-note">
            Ambos observatorios publican su metodología completa. Los datasets crudos están disponibles en la sección Datos Abiertos.
          </div>
        </section>
      </main>

      <Footer />
    </>


  );
}

export default Methodology;