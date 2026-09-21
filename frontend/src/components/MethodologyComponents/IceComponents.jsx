function IceComponents() {
  return (
    <div className="meth-section-block">

      <span className="meth-sub-overline">
        LOS 3 COMPONENTES DEL ICE
      </span>

      <div className="meth-comp-grid ice-comps">

        <div className="meth-comp-card">
          <span className="comp-perc color-cyan">35%</span>
          <h4>Propensión a invertir</h4>
          <p>
            % de empresas que planea aumentar su inversión en el próximo semestre.
          </p>
          <div className="comp-bar bg-cyan"></div>
        </div>

        <div className="meth-comp-card">
          <span className="comp-perc color-purple">40%</span>
          <h4>Expectativas macroeconómicas</h4>
          <p>
            Nivel de optimismo sobre PIB, inflación y tipo de cambio del semestre entrante.
          </p>
          <div className="comp-bar bg-purple"></div>
        </div>

        <div className="meth-comp-card">
          <span className="comp-perc color-pink">25%</span>
          <h4>Percepción de barreras</h4>
          <p>
            Intensidad de las barreras al comercio exterior (financiamiento, aduanas, logística).
          </p>
          <div className="comp-bar bg-pink"></div>
        </div>

      </div>

      <span className="meth-note">
        * Ponderaciones preliminares. Se ajustarán con el cliente cuando se defina el modelo final.
      </span>

    </div>
  );
}

export default IceComponents;