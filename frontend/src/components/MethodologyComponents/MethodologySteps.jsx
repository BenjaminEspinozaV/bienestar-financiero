function MethodologySteps({ type }) {
  return (
    <div className="meth-section-block">
      <span className="meth-sub-overline">CÓMO LO CONSTRUIMOS</span>

      <div className="meth-steps-grid">

        <div className="meth-step-card">
          <span className="step-num">PASO 1</span>
          <h4>Recolectar</h4>

          <p>
            {type === 'ice'
              ? 'Encuesta semestral a 41 empresas exportadoras bolivianas registradas en el observatorio.'
              : 'Encuestadores en las 6 comunas de Cochabamba levantan datos sobre cultura del ahorro.'}
          </p>
        </div>

        <div className="meth-step-card">
          <span className="step-num">PASO 2</span>
          <h4>Procesar</h4>

          <p>
            {type === 'ice'
              ? 'Depuración por rubro, filtrado de outliers y estandarización de escalas Likert.'
              : 'Depuración, imputación de valores faltantes y ponderación por muestra comunal.'}
          </p>
        </div>

        <div className="meth-step-card">
          <span className="step-num">PASO 3</span>
          <h4>Calcular</h4>

          <p>
            {type === 'ice'
              ? 'Cálculo del ICE (Índice de Confianza Exportadora) ponderando propensión, expectativas y barreras.'
              : 'Cálculo del ICA por comuna a partir de las 4 dimensiones estructurales.'}
          </p>
        </div>

        <div className="meth-step-card">
          <span className="step-num">PASO 4</span>
          <h4>Publicar</h4>

          <p>
            {type === 'ice'
              ? 'Publicación semestral en dashboards abiertos con desagregación por dimensión.'
              : 'Agregación por comuna y publicación en dashboards abiertos con brecha por género.'}
          </p>
        </div>

      </div>
    </div>
  );
}

export default MethodologySteps;