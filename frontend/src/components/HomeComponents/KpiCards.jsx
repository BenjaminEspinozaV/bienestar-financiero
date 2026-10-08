import { useEffect, useState } from 'react';

import {
  getICAHomeProfile,
  getICAHomeGenderGap
} from '../../services/icaHomeService';

import {
  getPrivateSectorDashboard
} from '../../services/privateSectorService';

function KpiCards() {
  const [active, setActive] = useState('ica');

  const [icaData, setIcaData] = useState([]);
  const [loadingICA, setLoadingICA] = useState(true);
  const [errorICA, setErrorICA] = useState('');

  const [sectorData, setSectorData] = useState([]);
  const [loadingSector, setLoadingSector] = useState(false);
  const [errorSector, setErrorSector] = useState('');

  useEffect(() => {
    async function loadICA() {
      try {
        setLoadingICA(true);
        setErrorICA('');

        const [profile, gender] = await Promise.all([
          getICAHomeProfile(),
          getICAHomeGenderGap()
        ]);

        const conocimiento = Number(profile.conocimiento);
        const uso = Number(profile.uso);
        const educacion = Number(profile.educacion);
        const prevision = Number(profile.prevision);

        const icaGeneral =
          (conocimiento + uso + educacion + prevision) / 4;

        const hombres =
          gender.reduce(
            (sum, item) => sum + Number(item.icaMen),
            0
          ) / gender.length;

        const mujeres =
          gender.reduce(
            (sum, item) => sum + Number(item.icaWomen),
            0
          ) / gender.length;

        setIcaData([
          {
            label: 'ICA GENERAL COCHABAMBA',
            value: icaGeneral.toFixed(2),
            unit: 'pts'
          },
          {
            label: 'DIMENSIÓN USO',
            value: uso.toFixed(2),
            unit: 'pts'
          },
          {
            label: 'DIMENSIÓN EDUCACIÓN',
            value: educacion.toFixed(2),
            unit: 'pts'
          },
          {
            label: 'ICA HOMBRES (PROMEDIO)',
            value: hombres.toFixed(2),
            unit: 'pts'
          },
          {
            label: 'ICA MUJERES (PROMEDIO)',
            value: mujeres.toFixed(2),
            unit: 'pts'
          }
        ]);

      } catch (error) {
        console.error('Error al cargar ICA:', error);
        setErrorICA(error.message);

      } finally {
        setLoadingICA(false);
      }
    }

    loadICA();
  }, []);

  useEffect(() => {
    if (active !== 'sector') return;

    async function loadSector() {
      try {
        setLoadingSector(true);
        setErrorSector('');

        const data = await getPrivateSectorDashboard();


        const summary = data.summary;
        const investment = data.investment;
        const barriers = data.barriers;

        const investmentYes =
          investment.find(
            item => item.name === 'Sí'
          );

        const mainBarrier = barriers[0];

        setSectorData([
          {
            label: 'ICE — ÍNDICE DE CONFIANZA',
            value: Number(summary.ice).toFixed(1),
            unit: 'pts',
            extra: summary.semester
          },

          {
            label: 'PROPENSIÓN A INVERTIR',
            value: Number(
              summary.investmentPercentage
            ).toFixed(1),
            unit: '%',
            extra: `${investmentYes?.count ?? 0} de ${summary.companyCount} empresas`
          },

          {
            label: 'BARRERA MÁS CITADA',
            value: Number(
              mainBarrier?.percentage ?? 0
            ).toFixed(1),
            unit: '%',
            extra: mainBarrier?.name ?? ''
          },

          {
            label: 'MUESTRA SEMESTRE',
            value: summary.companyCount,
            unit: 'emp.',
            extra: summary.semester
          },

          {
            label: 'SECTOR PRIVADO',
            value: summary.semester,
            unit: '',
            extra: 'Semestre actual'
          }
        ]);

      } catch (error) {
        console.error(
          'Error al cargar Sector Privado:',
          error
        );

        setErrorSector(error.message);

      } finally {
        setLoadingSector(false);
      }
    }

    loadSector();

  }, [active]);


  const data =
    active === 'ica'
      ? icaData
      : sectorData;

  return (
    <section className="kpi-section">

      <div className="kpi-switch">

        <button
          className={
            active === 'ica'
              ? 'active'
              : ''
          }
          onClick={() => setActive('ica')}
        >
          ICA
        </button>

        <button
          className={
            active === 'sector'
              ? 'active'
              : ''
          }
          onClick={() => setActive('sector')}
        >
          Sector Privado
        </button>

      </div>

      {active === 'ica' &&
        loadingICA && (
          <div className="kpi-message">
            Cargando indicadores del ICA...
          </div>
        )}

      {active === 'ica' &&
        errorICA && (
          <div className="kpi-message">
            No se pudieron cargar los
            indicadores del ICA.
          </div>
        )}


      {active === 'sector' &&
        loadingSector && (
          <div className="kpi-message">
            Cargando indicadores del
            sector privado...
          </div>
        )}

      {active === 'sector' &&
        errorSector && (
          <div className="kpi-message">
            No se pudieron cargar los
            indicadores del sector privado.
          </div>
        )}

      {(
        active === 'ica'
          ? !loadingICA && !errorICA
          : !loadingSector && !errorSector
      ) && (

        <div className="kpi-grid-5">

          {data.map((item, index) => (

            <div
              className="kpi-card"
              key={index}
            >

              <span className="kpi-label">
                {item.label}
              </span>

              <div className="kpi-value">

                {item.value}

                {item.unit && (
                  <span className="kpi-unit">
                    {item.unit}
                  </span>
                )}

              </div>

              {item.extra && (
                <span className="kpi-extra">
                  {item.extra}
                </span>
              )}

            </div>

          ))}

        </div>

      )}

    </section>
  );
}

export default KpiCards;