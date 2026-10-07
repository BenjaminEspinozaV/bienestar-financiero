import "./ImportarICA.css";
import Swal from "sweetalert2";
import { useEffect, useState } from "react";

function ImportarICA() {
  const [archivo, setArchivo] = useState(null);

  const [historial, setHistorial] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [modo, setModo] = useState("excel");
  const [comunas, setComunas] = useState([]);
  const [gestion, setGestion] = useState("2026");
  const [fechaMedicion, setFechaMedicion] = useState("");
  const [cargandoComunas, setCargandoComunas] = useState(false);
  const obtenerDatosManuales = async () => {
    try {
      setCargandoComunas(true);

      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/perfil-comunas",
      );

      const data = await response.json();

      if (response.ok) {
        setComunas(data);
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: data.message || "No se pudieron obtener las comunas",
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
        text: "No se pudieron cargar los datos de las comunas",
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
    } finally {
      setCargandoComunas(false);
    }
  };

  useEffect(() => {
    if (modo === "manual") {
      obtenerDatosManuales();
    }

    if (modo === "excel") {
      obtenerHistorial();
    }
  }, [modo]);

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

    const token = localStorage.getItem("token");
    Swal.fire({
      title: "Procesando archivo...",
      text: "Por favor espera mientras se importan los datos.",
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      background: "#050c1c",
      color: "#f8fafc",
      customClass: {
        popup: "ica-swal-popup",
        title: "ica-swal-title",
      },
      didOpen: () => {
        Swal.showLoading();
      },
    });
    try {
      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/importar",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        },
      );

      const data = await response.json();

      if (response.ok) {
        await obtenerHistorial();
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
        let mensaje = data.message || "No se pudo importar el archivo";

        if (data.comunasFaltantes) {
          mensaje +=
            "\n\nComunas faltantes:\n- " + data.comunasFaltantes.join("\n- ");
        }

        if (data.comunasNoRegistradas) {
          mensaje +=
            "\n\nComunas no registradas:\n- " +
            data.comunasNoRegistradas.join("\n- ");
        }

        Swal.fire({
          icon: "error",
          title: "Excel incompleto",
          text: mensaje,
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

  const cambiarComuna = (index, campo, valor) => {
    const nuevasComunas = [...comunas];

    nuevasComunas[index] = {
      ...nuevasComunas[index],
      [campo]: valor,
    };

    setComunas(nuevasComunas);
  };
  const agregarComuna = () => {
    setComunas([
      ...comunas,
      {
        id: null,
        comuna: "",
        conocimiento: "",
        uso: "",
        educacion: "",
        prevision: "",
        hombres: "",
        mujeres: "",
      },
    ]);
  };
  const eliminarComuna = (index) => {
    const nuevasComunas = comunas.filter((_, i) => i !== index);

    setComunas(nuevasComunas);
  };
  const calcularPromedio = (comuna) => {
    const valores = [
      Number(comuna.knowledge),
      Number(comuna.usage),
      Number(comuna.education),
      Number(comuna.foresight),
    ];

    const validos = valores.filter((valor) => !isNaN(valor));

    if (validos.length === 0) {
      return 0;
    }

    const suma = validos.reduce((total, valor) => total + valor, 0);

    return suma / validos.length;
  };

  let sumaICA = 0;
  let cantidadICA = 0;

  comunas.forEach((comuna) => {
    const promedio = calcularPromedio(comuna);

    if (promedio > 0) {
      sumaICA += promedio;
      cantidadICA++;
    }
  });

  const icaPromedio =
    cantidadICA > 0 ? (sumaICA / cantidadICA).toFixed(2) : "0.00";

  const guardarDatosManuales = async () => {
    if (!fechaMedicion) {
      Swal.fire({
        icon: "warning",
        title: "Fecha requerida",
        text: "Debe seleccionar la fecha de medición",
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

    Swal.fire({
      title: "Guardando datos...",
      text: "Por favor espera mientras se guardan los datos ICA.",
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      background: "#050c1c",
      color: "#f8fafc",
      customClass: {
        popup: "ica-swal-popup",
        title: "ica-swal-title",
      },
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/manual",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fechaMedicion: fechaMedicion,
            comunas: comunas,
          }),
        },
      );

      const data = await response.json();

      if (response.ok) {
        await obtenerDatosManuales();

        Swal.fire({
          icon: "success",
          title: "Datos guardados",
          text: data.message || "Los datos ICA fueron guardados correctamente",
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
          text: data.message || "No se pudieron guardar los datos",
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
  const obtenerHistorial = async () => {
    try {
      setCargandoHistorial(true);

      const response = await fetch(
        "http://localhost:3000/pulsoApi/ica/historial",
      );

      const data = await response.json();

      if (response.ok) {
        setHistorial(data.slice(0, 4));
      } else {
        console.error("Error al obtener historial:", data);
      }
    } catch (error) {
      console.error("Error al obtener historial:", error);
    } finally {
      setCargandoHistorial(false);
    }
  };
  return (
    <>
      <div className="ica-upload">
        <div className="upload-tabs">
          <button
            className={`tab-btn ${modo === "excel" ? "active" : ""}`}
            onClick={() => setModo("excel")}
          >
            Cargar Excel
          </button>

          <button
            className={`tab-btn ${modo === "manual" ? "active" : ""}`}
            onClick={() => setModo("manual")}
          >
            Agregar manualmente
          </button>
        </div>
        {modo === "excel" && (
          <>
            <div className="upload-header">
              <h2>Cargar planilla ICA</h2>

              <p>
                Subí el Excel oficial con los indicadores por comuna. Los datos
                se agregan automáticamente a los dashboards.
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

                {archivo && (
                  <span className="selected-file">{archivo.name}</span>
                )}
              </div>
            </label>

            <div className="upload-actions">
              <button type="button" className="btn-secondary">
                📄 Descargar plantilla oficial (Excel)
              </button>

              <button
                type="button"
                className="btn-primary"
                onClick={subirArchivo}
              >
                ⬆ Subir y procesar
              </button>
            </div>
          </>
        )}

        {modo === "manual" && (
          <>
            <div className="upload-header">
              <h2>Registro manual de datos ICA</h2>

              <p>
                Ingresá manualmente los indicadores de una sede. Los datos se
                incorporarán al dashboard después de guardar.
              </p>
            </div>

            <div className="manual-card">
              <h3>Datos generales</h3>

              <div className="manual-general">
                <div className="upload-field">
                  <label>SEDE</label>

                  <select>
                    <option>Cochabamba</option>
                  </select>
                </div>

                <div className="upload-field">
                  <label>GESTIÓN</label>

                  <input
                    type="number"
                    value={gestion}
                    onChange={(e) => setGestion(e.target.value)}
                  />
                </div>

                <div className="upload-field">
                  <label>FECHA DE MEDICIÓN</label>

                  <input
                    type="date"
                    value={fechaMedicion}
                    onChange={(e) => setFechaMedicion(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="manual-card">
              <h3>Información por comuna</h3>

              {cargandoComunas ? (
                <div className="manual-loading">
                  Cargando información de las comunas...
                </div>
              ) : (
                <div className="comunas-table">
                  <div className="comunas-header">
                    <span>COMUNA</span>

                    <span>CONOCIMIENTO</span>

                    <span>USO</span>

                    <span>EDUCACIÓN</span>

                    <span>PREVISIÓN</span>

                    <span>ICA HOMBRES</span>

                    <span>ICA MUJERES</span>

                    <span>ACC.</span>
                  </div>

                  {comunas.map((comuna, index) => (
                    <div
                      className="comuna-row"
                      key={
                        comuna.id !== null && comuna.id !== undefined
                          ? comuna.id
                          : index
                      }
                    >
                      <input
                        value={comuna.name || ""}
                        onChange={(e) =>
                          cambiarComuna(index, "name", e.target.value)
                        }
                      />

                      <input
                        type="number"
                        step="0.01"
                        value={comuna.knowledge ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "knowledge", e.target.value)
                        }
                      />

                      <input
                        type="number"
                        step="0.01"
                        value={comuna.usage ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "usage", e.target.value)
                        }
                      />

                      <input
                        type="number"
                        step="0.01"
                        value={comuna.education ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "education", e.target.value)
                        }
                      />

                      <input
                        type="number"
                        step="0.01"
                        value={comuna.foresight ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "foresight", e.target.value)
                        }
                      />

                      <input
                        type="number"
                        step="0.01"
                        value={comuna.icaMen ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "icaMen", e.target.value)
                        }
                      />

                      <input
                        type="number"
                        step="0.01"
                        value={comuna.icaWomen ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "icaWomen", e.target.value)
                        }
                      />

                      <button
                        type="button"
                        className="delete-comuna"
                        onClick={() => eliminarComuna(index)}
                      >
                        🗑
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="add-comuna"
                    onClick={agregarComuna}
                  >
                    + Agregar comuna
                  </button>
                </div>
              )}
            </div>
            <div className="manual-card preview-card">
              <h3>Vista previa de datos</h3>

              <div className="preview-grid">
                <div>
                  <span>Registros</span>

                  <strong>{comunas.length}</strong>
                </div>

                <div>
                  <span>ICA promedio</span>

                  <strong className="preview-blue">{icaPromedio}</strong>
                </div>

                <div>
                  <span>Errores</span>

                  <strong className="preview-green">0</strong>
                </div>

                <div>
                  <span>Advertencias</span>

                  <strong className="preview-yellow">0</strong>
                </div>
              </div>
            </div>

            <div className="manual-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setModo("excel")}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="btn-primary"
                onClick={guardarDatosManuales}
              >
                Guardar datos ICA
              </button>
            </div>
          </>
        )}
      </div>
      {modo === "excel" && (
        <div className="historial-section">
          <div className="historial-header">
            <h2>Historial de cargas</h2>

            <span className="historial-count">
              {historial.length} recientes
            </span>
          </div>

          {cargandoHistorial ? (
            <div className="historial-empty">Cargando historial...</div>
          ) : historial.length === 0 ? (
            <div className="historial-empty">
              Aún no existen cargas registradas.
            </div>
          ) : (
            <div className="historial-list">
              {historial.map((item) => (
                <div key={item.id} className="historial-card">
                  <div className="historial-info">
                    <div className="historial-top">
                      <span className="historial-sede">Cochabamba</span>

                      <span className="historial-separator">·</span>

                      <span className="historial-date">
                        {new Date(item.uploadedDate).toLocaleDateString(
                          "es-ES",
                          {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                      </span>
                    </div>

                    <p className="historial-file">{item.name}</p>

                    <p className="historial-user">
                      Por {item.usuario || "Usuario no disponible"}
                    </p>
                  </div>

                  <div className="historial-actions-card">
                    <span className="historial-ok">OK</span>

                    <button className="historial-link">Ver detalles</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default ImportarICA;
