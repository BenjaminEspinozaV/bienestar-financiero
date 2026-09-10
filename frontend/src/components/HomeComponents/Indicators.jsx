function Indicators() {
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
            6.96 <span className="kpi-unit">Bs/USD</span>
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
            4.12 <span className="kpi-unit">%</span>
          </div>
        </div>

        <div className="ind-card">
          <div className="ind-header">
            <span className="kpi-label">
              TASA ACTIVA PROMEDIO
            </span>

            <span className="ind-source source-asfi">
              ASFI
            </span>
          </div>

          <div className="kpi-value ind-val-asfi">
            11.85 <span className="kpi-unit">%</span>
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
            68.4 <span className="kpi-unit">pts</span>
          </div>
        </div>

      </div>
    </section>
  );
}

export default Indicators;