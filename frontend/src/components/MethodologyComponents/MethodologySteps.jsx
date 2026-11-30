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
              : 'Se recopilan datos del ICA mediante planillas Excel y entrevistas realizadas en las comunas.'}
          </p>
        </div>

        <div className="meth-step-card">
          <span className="step-num">PASO 2</span>
          <h4>Procesar</h4>

          <p>
            {type === 'ice'
              ? 'Depuración por rubro, filtrado de outliers y estandarización de escalas Likert.'
              : 'Se organizan los registros por comuna y periodo, y se calculan los promedios de las encuestas válidas.'}
          </p>
        </div>

        <div className="meth-step-card">
          <span className="step-num">PASO 3</span>
          <h4>Combinar y calcular</h4>

          <p>
            {type === 'ice'
              ? 'Cálculo del ICE (Índice de Confianza Exportadora) ponderando propensión, expectativas y barreras.'
              : 'Se combinan los valores del Excel y las encuestas con el mismo peso. Después, se calcula el ICA con cinco dimensiones ponderadas.'}
          </p>
        </div>

        <div className="meth-step-card">
          <span className="step-num">PASO 4</span>
          <h4>Publicar</h4>

          <p>
            {type === 'ice'
              ? 'Publicación semestral en dashboards abiertos con desagregación por dimensión.'
              : 'Los resultados se presentan en dashboards por comuna, con indicadores por dimensión y brecha de género.'}
          </p>
        </div>

      </div>
    </div>
  );
}

export default MethodologySteps;