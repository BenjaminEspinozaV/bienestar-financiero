import React from 'react';

function IcaDimensions() {
  return (
    <div className="meth-section-block">
      <span className="meth-sub-overline">
        LAS 5 DIMENSIONES DEL ICA
      </span>

      <div className="meth-comp-grid ica-comps">
        <div className="meth-comp-card horizontal">
          <div className="comp-left">
            <span className="comp-perc color-cyan">25%</span>
            <h4>Conocimiento</h4>
          </div>
          <div className="comp-right">
            <p>
              Evalúa el conocimiento técnico sobre conceptos y productos
              relacionados con los seguros.
            </p>
          </div>
          <div className="comp-bar bg-cyan"></div>
        </div>

        <div className="meth-comp-card horizontal">
          <div className="comp-left">
            <span className="comp-perc color-purple">20%</span>
            <h4>Uso</h4>
          </div>
          <div className="comp-right">
            <p>
              Evalúa el comportamiento relacionado con el uso de seguros
              y la protección mediante seguros de vida.
            </p>
          </div>
          <div className="comp-bar bg-purple"></div>
        </div>

        <div className="meth-comp-card horizontal">
          <div className="comp-left">
            <span className="comp-perc color-green">15%</span>
            <h4>Educación</h4>
          </div>
          <div className="comp-right">
            <p>
              Considera la educación y formación relacionada con los
              seguros y su utilización.
            </p>
          </div>
          <div className="comp-bar bg-green"></div>
        </div>

        <div className="meth-comp-card horizontal">
          <div className="comp-left">
            <span className="comp-perc color-yellow">20%</span>
            <h4>Previsión</h4>
          </div>
          <div className="comp-right">
            <p>
              Evalúa la actitud frente a la prevención y la planificación
              ante posibles riesgos.
            </p>
          </div>
          <div className="comp-bar bg-yellow"></div>
        </div>

        <div className="meth-comp-card horizontal predisposicion-center">
          <div className="comp-left">
            <span className="comp-perc color-cyan">20%</span>
            <h4>Predisposición</h4>
          </div>
          <div className="comp-right">
            <p>
              Considera la predisposición y confianza de las personas
              respecto a los seguros.
            </p>
          </div>
          <div className="comp-bar bg-cyan"></div>
        </div>
      </div>

      <div className="meth-formula-box">
        <h3 className="font-serif">Fórmula del ICA</h3>

        <div className="formula-inner-box">
          <code>
            ICA = (C × 0.25) + (U × 0.20) + (E × 0.15) +
            (P × 0.20) + (D × 0.20)
          </code>
        </div>

        <p className="formula-caption">
          C: Conocimiento · U: Uso · E: Educación ·
          P: Previsión · D: Predisposición.
          Cada dimensión aporta al resultado final según su ponderación.
        </p>
      </div>
    </div>
  );
}

export default IcaDimensions;
