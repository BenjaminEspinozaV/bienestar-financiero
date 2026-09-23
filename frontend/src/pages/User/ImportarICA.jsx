import "./ImportarICA.css";
import Swal from "sweetalert2";
import { useState } from "react";

function ImportarICA() {
  const [archivo, setArchivo] = useState(null);
  //const [historial, setHistorial] = useState([]);

  // useEffect(() => {
  //   obtenerHistorial();
  // }, []);

  // const obtenerHistorial = async () => {
  //   try {
  //     const response = await fetch(
  //       "http://localhost:3000/pulsoApi/ica/historial",
  //     );

  //     const data = await response.json();

  //     setHistorial(data);
  //   } catch (error) {
  //     console.error(error);
  //   }
  // };

  const subirArchivo = async () => {
    if (!archivo) {
      Swal.fire({
        icon: "warning",
        title: "Archivo requerido",
        text: "Debe elegir un archivo Excel antes de continuar",
        background: "#050c1c",
        color: "#f8fafc",
        confirmButtonText: "Aceptar",
        confirmButtonColor: "#22d3ee",
        customClass: {
          popup: "ica-swal-popup",
          title: "ica-swal-title",
          confirmButton: "ica-swal-button",
        },
      });

      return;
    }

    const formData = new FormData();

    formData.append("archivo", archivo);

    try {
      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/importar",
        {
          method: "POST",
          body: formData,
        },
      );

      const data = await response.json();

      if (response.ok) {
        Swal.fire({
          icon: "success",
          title: "Importación exitosa",
          text: data.message,
          background: "#050c1c",
          color: "#f8fafc",
          confirmButtonText: "Aceptar",
          confirmButtonColor: "#22d3ee",
          customClass: {
            popup: "ica-swal-popup",
            title: "ica-swal-title",
            confirmButton: "ica-swal-button",
          },
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: data.message,
          background: "#050c1c",
          color: "#f8fafc",
          confirmButtonText: "Aceptar",
          confirmButtonColor: "#22d3ee",
          customClass: {
            popup: "ica-swal-popup",
            title: "ica-swal-title",
            confirmButton: "ica-swal-button",
          },
        });
      }
    } catch (error) {
      console.error(error);

      Swal.fire({
        icon: "error",
        title: "Error de conexión",
        text: "No se pudo conectar con el servidor",
        background: "#050c1c",
        color: "#f8fafc",
        confirmButtonText: "Aceptar",
        confirmButtonColor: "#22d3ee",
        customClass: {
          popup: "ica-swal-popup",
          title: "ica-swal-title",
          confirmButton: "ica-swal-button",
        },
      });
    }
  };

  return (
    <>
      <div className="ica-upload">
        <div className="upload-tabs">
          <button className="tab-btn active">Cargar Excel</button>

          <button className="tab-btn">Agregar manualmente</button>
        </div>

        <div className="upload-header">
          <h2>Cargar planilla ICA</h2>

          <p>
            Subí el Excel oficial con los indicadores por comuna. Los datos se
            agregan automáticamente a los dashboards.
          </p>
        </div>

        <div className="upload-field">
          <label>SEDE A LA QUE CORRESPONDE EL ARCHIVO</label>

          <select>
            <option>Cochabamba</option>
          </select>
        </div>

        <label className="dropzone">
          <input
            type="file"
            accept=".xlsx,.xls"
            hidden
            onChange={(e) => setArchivo(e.target.files[0])}
          />

          <div className="dropzone-content">
            <div className="dropzone-icon">📄</div>

            <h3>Arrastrá el archivo aquí o hacé clic para seleccionar</h3>

            <p>Plantilla ICA.xlsx · .xls · .csv</p>

            {archivo && <span className="selected-file">{archivo.name}</span>}
          </div>
        </label>

        <div className="upload-actions">
          <button type="button" className="btn-secondary">
            📄 Descargar plantilla oficial (Excel)
          </button>

          <button type="button" className="btn-primary" onClick={subirArchivo}>
            ⬆ Subir y procesar
          </button>
        </div>
      </div>
      <div className="historial-section">
        <h2>Historial de cargas</h2>

        <span className="historial-count">0 recientes</span>

        <div className="historial-empty">
          Aún no existen cargas registradas.
        </div>
      </div>
      {/* <div className="historial-section">
        <h2>Historial de cargas</h2>

        <span className="historial-count">{historial.length} recientes</span>

        <div className="historial-list">
          {historial.map((item) => (
            <div key={item.id} className="historial-card">
              <div className="historial-info">
                <div className="historial-top">
                  <span className="historial-sede">{item.sede}</span>

                  <span className="historial-date">
                    · {new Date(item.fecha_carga).toLocaleDateString("es-ES")}
                  </span>
                </div>

                <p className="historial-file">{item.nombre_archivo}</p>

                <p className="historial-user">
                  Por {item.usuario} · {item.cantidad_filas} filas
                </p>
              </div>

              <div className="historial-actions-card">
                <span className="historial-ok">OK</span>

                <button className="historial-link">Ver detalles</button>
              </div>
            </div>
          ))}
        </div>
      </div> */}
    </>
  );
}

export default ImportarICA;
