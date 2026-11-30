function Hero() {
  return (
    <section className="hero">
      <div className="hero-badge">
        <span>✦</span>
        ÍNDICE ICA — GESTIÓN 2026
      </div>

      <h1 className="font-serif">
        El pulso financiero
        <br />
        <span className="text-cyan">de Bolivia</span> en tiempo
        <br />
        real
      </h1>

      <p>
        Observatorio financiero de la Universidad Privada del Valle, dedicado
        <br />
        al monitoreo del pulso financiero boliviano.
      </p>

      <div className="hero-buttons">
        <a href="/private-sector" className="btn btn-primary">
          <span>
            Explorar gráficos del Sector
            <br />
            Privado
          </span>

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

        <a href="/ica" className="btn btn-secondary">
          <span>
            Explorar gráficos del
            <br />
            ICA
          </span>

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
        <a href="/methodology" className="btn btn-tertiary">
          <span>
            Ver
            <br />
            metodología
          </span>
        </a>
      </div>
    </section>
  );
}

export default Hero;
