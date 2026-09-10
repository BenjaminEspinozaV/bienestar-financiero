import { useState } from 'react';

function KpiCards() {
  const [active, setActive] = useState('ica');

  const icaData = [
    {
      label: 'ICA GENERAL COCHABAMBA',
      value: '62.68',
      unit: 'pts'
    },
    {
      label: 'DIMENSIÓN USO',
      value: '73.58',
      unit: 'pts'
    },
    {
      label: 'DIMENSIÓN EDUCACIÓN',
      value: '53.68',
      unit: 'pts'
    },
    {
      label: 'ICA HOMBRES (PROMEDIO)',
      value: '63.51',
      unit: 'pts'
    },
    {
      label: 'ICA MUJERES (PROMEDIO)',
      value: '61.83',
      unit: 'pts'
    }
  ];

  const sectorData = [
    {
      label: 'ICE — ÍNDICE DE CONFIANZA',
      value: '32.3',
      unit: 'pts',
      extra: 'Pesimista'
    },
    {
      label: 'PROPENSIÓN A INVERTIR',
      value: '80',
      unit: '%',
      extra: '33 de 41 empresas'
    },
    {
      label: 'BARRERA MÁS CITADA',
      value: '80',
      unit: '%',
      extra: 'Financiamiento'
    },
    {
      label: 'MUESTRA SEMESTRE',
      value: '41',
      unit: 'emp.',
      extra: 'S1 2026'
    },
    {
      label: 'SECTOR PRIVADO',
      value: 'S1',
      unit: '2026',
      extra: 'Semestre actual'
    }
  ];

  const data = active === 'ica' ? icaData : sectorData;

  return (
    <section className="kpi-section">

      <div className="kpi-switch">
        <button
          className={active === 'ica' ? 'active' : ''}
          onClick={() => setActive('ica')}
        >
          ICA
        </button>

        <button
          className={active === 'sector' ? 'active' : ''}
          onClick={() => setActive('sector')}
        >
          Sector Privado
        </button>
      </div>

      <div className="kpi-grid-5">

        {data.map((item, index) => (
          <div className="kpi-card" key={index}>

            <span className="kpi-label">
              {item.label}
            </span>

            <div className="kpi-value">
              {item.value}
              <span className="kpi-unit">
                {item.unit}
              </span>
            </div>

            {item.extra && (
              <span className="kpi-extra">
                {item.extra}
              </span>
            )}

          </div>
        ))}

      </div>

    </section>
  );
}

export default KpiCards;