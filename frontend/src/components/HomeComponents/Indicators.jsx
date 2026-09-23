import { useEffect, useState } from 'react';

function Indicators() {
  const [indicators, setIndicators] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      fetch('http://localhost:3000/api/indicators')
          .then((response) => response.json())
          .then((data) => {
              setIndicators(data);
              setLoading(false);
          })
          .catch((error) => {
              console.error('Error al obtener los indicadores:', error);
              setLoading(false);
          });
  }, []);

  return (
    <section>
      <div className="section-header">

        <span className="section-overline">
          MONITOREO OBSERVATORIO UNIVALLE
        </span>

        <h2 className="section-title font-serif">
          Indicadores Financieros de Referencia
        </h2>

        <div className="section-subtitle-row">
          <span className="section-subtitle">
            Bolivia / Internacional
          </span>

          <div className="live-badge">
            <span className="live-dot"></span>
            EN VIVO
          </div>
        </div>

      </div>

      <div className="ind-grid">

        <div className="ind-card">
          <div className="ind-header">
            <span className="kpi-label">
              TIPO DE CAMBIO OFICIAL
            </span>

            <span className="ind-source source-bcb">
              BCB
            </span>
          </div>

          <div className="kpi-value ind-val-bcb">
            {loading ? '...' : indicators?.tipoCambio?.valor?.toFixed(2)}
            <span className="kpi-unit">Bs/USD</span>
          </div>
        </div>

        <div className="ind-card">
          <div className="ind-header">
            <span className="kpi-label">
              INFLACIÓN INTERANUAL
            </span>

            <span className="ind-source source-ine">
              INE
            </span>
          </div>

          <div className="kpi-value ind-val-ine">
              {loading ? '...' : indicators?.inflacion?.anual_pct?.toFixed(2)}
              <span className="kpi-unit">%</span>
          </div>
        </div>

        <div className="ind-card">
          <div className="ind-header">
            <span className="kpi-label">TASA DE INTERÉS ACTIVA</span>

            <span className="ind-source source-asfi">
              BM
            </span>
          </div>

          <div className="kpi-value ind-val-asfi">
              {loading ? '...' : indicators?.tasaActiva?.value?.toFixed(2)}
              <span className="kpi-unit">%</span>
          </div>
        </div>

        <div className="ind-card">
          <div className="ind-header">
            <span className="kpi-label">
              GLOBAL FINDEX INCLUSIÓN
            </span>

            <span className="ind-source source-bm">
              BM
            </span>
          </div>

          <div className="kpi-value ind-val-bm">
              {loading ? '...' : indicators?.findex?.value?.toFixed(2)}
              <span className="kpi-unit">%</span>
          </div>
        </div>

      </div>
    </section>
  );
}

export default Indicators;