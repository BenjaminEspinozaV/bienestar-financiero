function FinancialPortals() {
  return (
    <section className="portals-section">
      <div className="section-header">
        <span className="section-overline">
          RECURSOS EXTERNOS
        </span>
        <h2 className="section-title font-serif">
          Portales financieros
        </h2>
        <span className="section-subtitle">
          Fuentes de información económica y financiera de referencia.
        </span>
      </div>

      <div className="portals-grid">
        <a
          href="https://www.bcb.gob.bo/"
          target="_blank"
          rel="noopener noreferrer"
          className="portal-card"
        >
          <div className="portal-icon">$</div>
          <div className="portal-info">
            <h3>Banco Central de Bolivia</h3>
            <span>REGULADOR BOLIVIA</span>
            <span>Publicaciones de politica monetaria, reservas internacionales y tipo de cambio oficial.</span>
          </div>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 17L17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </a>

        <a href="https://www.asfi.gob.bo/" className="portal-card">
          <div className="portal-icon">A</div>
          <div className="portal-info">
            <h3>ASFI</h3>
            <span>REGULADOR BOLIVIA</span>
            <span>Autoridad de Supervisión del Sistema Financiero. Estadísticas de liquides, tasas y morosidad bancaria.</span>
          </div>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 17L17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </a>

        <a href="https://www.ine.gob.bo/" className="portal-card">
          <div className="portal-icon">I</div>
          <div className="portal-info">
            <h3>INE Bolivia</h3>
            <span>ESTADÍSTICA NACIONAL</span>
            <span>Portal oficial de datos censales, IPC, empleo, PIB y comercio exterior.</span>
          </div>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 17L17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </a>

        <a href="https://datos.bancomundial.org/pais/bolivia" className="portal-card">
          <div className="portal-icon">W</div>
          <div className="portal-info">
            <h3>Banco Mundial</h3>
            <span>ORGANISMO MULTILATERAL</span>
            <span>Indicadores de desarrollo, pobreza, inclusión financiera Global Findex y cuentas nacionales.</span>
          </div>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 17L17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </a>

        <a href="https://finance.yahoo.com/" className="portal-card">
          <div className="portal-icon">Y</div>
          <div className="portal-info">
            <h3>Yahoo Finance</h3>
            <span>MERCADOS GLOBALES</span>
            <span>Cotizacion de materias primas, monedas y monitorio de índices bursátiles.</span>
          </div>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 17L17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </a>

        <a href="https://www.bloomberg.com/markets" className="portal-card">
          <div className="portal-icon">B</div>
          <div className="portal-info">
            <h3>Bloomberg Markets</h3>
            <span>MERCADOS GLOBALES</span>
            <span>Información financiera internacional, riesgo país e indices de mercados emergentes.</span>
          </div>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 17L17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </a>
      </div>
    </section>
  );
}

export default FinancialPortals;