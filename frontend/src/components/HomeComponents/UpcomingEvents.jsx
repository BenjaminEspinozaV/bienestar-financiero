
function UpcomingEvents() {
  return (
    <section className="events-section">
      <div className="events-header">
        <h2 className="section-title font-serif">
          Próximos eventos
        </h2>
        
        <a href="#" className="events-link">
          Ver todos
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
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </a>
      </div>

      <div className="events-grid">
        <article className="event-card">
          <div className="event-date">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            15 Sep 2026 • 09:00
          </div>

          <h3 className="event-title font-serif">
            Foro Nacional de Inclusión Financiera 2026
          </h3>

          <p className="event-desc">
            Encuentro anual entre ASFI, banca nacional y comunidad académica para revisar avances en bancarización y adopción de banca digital.
          </p>

          <div className="event-loc">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            Auditorio Central Univalle · Cochabamba
          </div>
        </article>

        <article className="event-card">
          <div className="event-date">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            28 Ago 2026 • 18:00
          </div>

          <h3 className="event-title font-serif">
            Webinar: Metodología del ICA
          </h3>

          <p className="event-desc">
            Presentación técnica de la fórmula del ICA, ponderación por dimensiones y ejemplos de interpretación para investigadores.
          </p>

          <div className="event-loc">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            Transmisión en línea (Zoom)
          </div>
        </article>

        <article className="event-card">
          <div className="event-date">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            05 Sep 2026 • 14:30
          </div>

          <h3 className="event-title font-serif">
            Taller de Educación Financiera para Jóvenes
          </h3>

          <p className="event-desc">
            Actividad práctica para estudiantes universitarios sobre presupuesto personal, manejo de crédito y prevención de sobreendeudamiento.
          </p>

          <div className="event-loc">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            Sede Cochabamba · Aula Magna
          </div>
        </article>
      </div>
    </section>
  );
}

export default UpcomingEvents;