import React from 'react';

function IcaDimensions() {
  return (
    <div className="meth-section-block">
      <span className="meth-sub-overline">
        LAS 4 DIMENSIONES DEL ICA
      </span>

      <div className="meth-comp-grid ica-comps">
        <div className="meth-comp-card horizontal">
          <div className="comp-left">
            <span className="comp-perc color-cyan">25%</span>
            <h4>Conocimiento</h4>
          </div>
          <div className="comp-right">
            <p>
              Comprensión de productos y conceptos financieros básicos.
            </p>
          </div>
          <div className="comp-bar bg-cyan"></div>
        </div>

        <div className="meth-comp-card horizontal">
          <div className="comp-left">
            <span className="comp-perc color-purple">25%</span>
            <h4>Uso</h4>
          </div>
          <div className="comp-right">
            <p>
              Utilización efectiva de cuentas, transferencias y medios digitales.
            </p>
          </div>
          <div className="comp-bar bg-purple"></div>
        </div>

        <div className="meth-comp-card horizontal">
          <div className="comp-left">
            <span className="comp-perc color-green">25%</span>
            <h4>Educación</h4>
          </div>
          <div className="comp-right">
            <p>
              Formación recibida en manejo de dinero, presupuesto y ahorro.
            </p>
          </div>
          <div className="comp-bar bg-green"></div>
        </div>

        <div className="meth-comp-card horizontal">
          <div className="comp-left">
            <span className="comp-perc color-yellow">25%</span>
            <h4>Previsión</h4>
          </div>
          <div className="comp-right">
            <p>
              Capacidad de planificar gastos y ahorrar para contingencias.
            </p>
          </div>
          <div className="comp-bar bg-yellow"></div>
        </div>
      </div>

      <div className="meth-formula-box">
        <h3 className="font-serif">Fórmula del ICA</h3>
        <div className="formula-inner-box">
          <code>ICA = (Conocimiento + Uso + Educación + Previsión) / 4</code>
        </div>
        <p className="formula-caption">
          Cada dimensión tiene un peso igual del 25% en el puntaje final del índice.
        </p>
      </div>

    </div>
  );
}

export default IcaDimensions;