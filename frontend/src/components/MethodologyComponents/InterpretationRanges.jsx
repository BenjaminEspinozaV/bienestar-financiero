import { useEffect, useState } from 'react';

import {
  getPrivateSectorDashboard
} from '../../services/privateSectorService';

function InterpretationRanges({ type }) {

  const [sectorData, setSectorData] = useState(null);
  const [loadingSector, setLoadingSector] = useState(false);

  useEffect(() => {

    if (type !== 'ice') return;

    async function loadSectorData() {

      try {

        setLoadingSector(true);

        const data =
          await getPrivateSectorDashboard();

        setSectorData(data.summary);

      } catch (error) {

        console.error(
          'Error al cargar interpretación del ICE:',
          error
        );

      } finally {

        setLoadingSector(false);

      }

    }

    loadSectorData();

  }, [type]);

  if (type === 'ice') {

    const ice =
      sectorData
        ? Number(sectorData.ice)
        : null;

    const semester =
      sectorData?.semester || '';


    let interpretation = '';
    let interpretationClass = '';


    if (ice !== null) {

      if (ice < 40) {

        interpretation = 'Pesimista';
        interpretationClass = 'color-red';

      } else if (ice < 60) {

        interpretation = 'Neutral';
        interpretationClass = 'color-yellow';

      } else {

        interpretation = 'Optimista';
        interpretationClass = 'color-green';

      }

    }


    return (

      <div className="meth-section-block">

        <span className="meth-sub-overline">
          RANGOS DE INTERPRETACIÓN DEL ICE
        </span>


        <div className="meth-ranges-box">

          <div className="ranges-bar">

            <div
              className="range-segment bg-red"
              style={{ flex: 40 }}
            ></div>

            <div
              className="range-segment bg-yellow"
              style={{ flex: 20 }}
            ></div>

            <div
              className="range-segment bg-green"
              style={{ flex: 40 }}
            ></div>

          </div>


          <div className="ranges-labels ice-labels">

            <div className="range-label">

              <span className="dot dot-red"></span>

              <strong>
                Pesimista
              </strong>

              <span>
                0 - 40 pts
              </span>

            </div>


            <div className="range-label center">

              <span className="dot dot-yellow"></span>

              <strong>
                Neutral
              </strong>

              <span>
                40 - 60 pts
              </span>

            </div>


            <div className="range-label right">

              <span className="dot dot-green"></span>

              <strong>
                Optimista
              </strong>

              <span>
                60 - 100 pts
              </span>

            </div>

          </div>

        </div>

        <div className="meth-reading-box">
          {loadingSector && (
            <div className="reading-loading">
              <span className="reading-label">LECTURA ACTUAL</span>
              <span>Cargando información del ICE...</span>
            </div>
          )}

          {!loadingSector && sectorData && (
            <>
              <div className="reading-header">
                <span className="reading-label">LECTURA ACTUAL</span>
                <span className="reading-period">
                  {semester}
                </span>
              </div>

              <div className="reading-main">
                <div className="reading-score">
                  <strong className={interpretationClass}>
                    {ice.toFixed(1)}
                  </strong>
                  <span>pts</span>
                </div>

                <div className={`reading-status ${interpretationClass}`}>
                  {interpretation}
                </div>
              </div>

              <div className="reading-description">
                <p>
                  El ICE se encuentra dentro del rango{' '}
                  <strong className={interpretationClass}>
                    {interpretation.toLowerCase()}
                  </strong>
                  , reflejando la percepción del sector privado
                  frente al entorno económico del semestre.
                </p>
              </div>
            </>
          )}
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

          <div
            className="range-segment bg-red"
            style={{ flex: 40 }}
          ></div>

          <div
            className="range-segment bg-yellow"
            style={{ flex: 20 }}
          ></div>

          <div
            className="range-segment bg-cyan"
            style={{ flex: 15 }}
          ></div>

          <div
            className="range-segment bg-green"
            style={{ flex: 25 }}
          ></div>

        </div>


        <div className="ranges-labels ica-labels">

          <div className="range-label">

            <span className="dot dot-red"></span>

            <strong>
              Bajo
            </strong>

            <span>
              0 - 40 pts
            </span>

          </div>


          <div className="range-label">

            <span className="dot dot-yellow"></span>

            <strong>
              Medio
            </strong>

            <span>
              40 - 60 pts
            </span>

          </div>


          <div className="range-label">

            <span className="dot dot-cyan"></span>

            <strong>
              Alto
            </strong>

            <span>
              60 - 75 pts
            </span>

          </div>


          <div className="range-label right">

            <span className="dot dot-green"></span>

            <strong>
              Óptimo
            </strong>

            <span>
              75 - 100 pts
            </span>

          </div>

        </div>

      </div>

    </div>

  );

}

export default InterpretationRanges;