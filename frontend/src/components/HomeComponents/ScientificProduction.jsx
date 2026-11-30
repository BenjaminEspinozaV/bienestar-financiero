function ScientificProduction() {
  return (
    <section className="scientific-section">
      <div className="section-header">
        <span className="section-overline">
          PROYECTOS E INVESTIGACIONES
        </span>
        <h2 className="section-title font-serif">
          Producción científica
        </h2>
      </div>

      <div className="prod-card">
        <div className="prod-icon">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </div>

        <div className="prod-content">
          <span className="prod-label">
            REPOSITORIO INSTITUCIONAL
          </span>
          <h3 className="font-serif">
            Explorá todos los proyectos, tesis y publicaciones en el repositorio DSpace-CRIS de Univalle
          </h3>
          <p>
            Acceso completo al repositorio abierto institucional con producción científica, comunidades, colecciones e investigadores.
          </p>

          <a href="https://dspace.univalle.edu/home" className="link-cyan">
            Ir a DSpace
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}

export default ScientificProduction;