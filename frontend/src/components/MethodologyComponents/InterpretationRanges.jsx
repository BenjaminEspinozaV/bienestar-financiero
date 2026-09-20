function InterpretationRanges({ type }) {
  if (type === 'ice') {
    return (
      <div className="meth-section-block">

        <span className="meth-sub-overline">
          RANGOS DE INTERPRETACIÓN DEL ICE
        </span>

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
          <p>
            <span className="reading-label">LECTURA ACTUAL:</span>
            {' '}el ICE del S1 2026 marca{' '}
            <strong className="color-red">32.3 pts</strong>, dentro del rango{' '}
            <strong className="color-red">Pesimista</strong>. Refleja la cautela
            del sector frente al entorno macro del semestre.
          </p>
        </div>

      </div>
    );
  }

  return (
    <div className="meth-section-block">

      <span className="meth-sub-overline">
        RANGOS DE INTERPRETACIÓN
      </span>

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
  );
}

export default InterpretationRanges;