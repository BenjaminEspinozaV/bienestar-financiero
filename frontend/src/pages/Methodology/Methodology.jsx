import React, { useState } from 'react';
import './Methodology.css';

import Header from '../../components/Header';
import Footer from '../../components/Footer';

import MethodologyTabs from '../../components/MethodologyComponents/MethodologyTabs';
import MethodologySteps from '../../components/MethodologyComponents/MethodologySteps';
import IceComponents from '../../components/MethodologyComponents/IceComponents';
import IcaDimensions from '../../components/MethodologyComponents/IcaDimensions';
import InterpretationRanges from '../../components/MethodologyComponents/InterpretationRanges';

function Methodology() {
  const [activeTab, setActiveTab] = useState('ice');

  return (
    <>
      <Header />

      <main className="container">
        <section className="methodology-section">

          <div className="meth-header">
            <span className="meth-overline">
              METODOLOGÍA
            </span>

            <h2 className="meth-title font-serif">
              Cómo construimos nuestro observatorio
            </h2>

            <p className="meth-subtitle">
              Metodologías publicadas de forma abierta y replicable.
            </p>
          </div>

          <MethodologyTabs
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />

          {activeTab === 'ice' && (
            <div className="meth-content animate-fade-in">

              <div className="meth-intro-box">
                <h3 className="font-serif">
                  Índice de Confianza Exportadora (ICE)
                </h3>

                <p>
                  Termómetro semestral del sentimiento del sector exportador
                  boliviano. Se calcula sobre empresas encuestadas y produce
                  un puntaje sintético de 0 a 100 puntos que refleja el nivel
                  de optimismo empresarial.
                </p>
              </div>

              <MethodologySteps type="ice" />

              <IceComponents />

              <InterpretationRanges type="ice" />

            </div>
          )}

          {activeTab === 'ica' && (
            <div className="meth-content animate-fade-in">

              <div className="meth-intro-box">
                <span className="meth-intro-overline">
                  INVESTIGACIÓN
                </span>

                <h3 className="font-serif">
                  Índice de Cultura del Ahorro (ICA)
                </h3>

                <p>
                  Indicador sintético de 0 a 100 puntos que evalúa la cultura
                  del ahorro y la protección mediante cinco dimensiones:
                  Conocimiento (25%), Uso (20%), Educación (15%),
                  Previsión (20%) y Predisposición (20%).
                  <br />
                  <br />
                  Su cálculo combina la información registrada mediante
                  planillas Excel con los resultados de las entrevistas
                  realizadas en las comunas, considerando ambas fuentes
                  con el mismo peso cuando existen datos de las dos.
                  <br />
                  <br />
                  La información se organiza por comuna y periodo para
                  facilitar la comparación de resultados y el seguimiento
                  de los indicadores.
                </p>
              </div>

              <MethodologySteps type="ica" />

              <IcaDimensions />

              <InterpretationRanges type="ica" />

            </div>
          )}

          {/* <div className="meth-footer-note">
            Ambos observatorios publican su metodología completa. Los datasets
            crudos están disponibles en la sección Datos Abiertos.
          </div> */}

        </section>
      </main>

      <Footer />
    </>
  );
}

export default Methodology;
