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
  const [comunasInactivas, setComunasInactivas] = useState([]);
  const [cargandoInactivas, setCargandoInactivas] = useState(false);
  const [detalleExpandido, setDetalleExpandido] = useState(null);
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
        predisposition: "",
        hombres: "",
        mujeres: "",
      },
    ]);
  };

  const restaurarComuna = async (comuna) => {
    try {
      const response = await fetch(
        `http://localhost:3000/pulsoApi/communes/${comuna.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: comuna.name,
            status: "ACTIVO",
            Branch_id: comuna.Branch_id || 1,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "No se pudo restaurar la comuna");
      }

      await obtenerDatosManuales();
      await obtenerComunasInactivas();

      Swal.fire({
        icon: "success",
        title: "Comuna restaurada",
        text: `${comuna.name} está activa nuevamente.`,
        background: "#050c1c",
        color: "#f8fafc",
        confirmButtonColor: "#22d3ee",
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message,
        background: "#050c1c",
        color: "#f8fafc",
        confirmButtonColor: "#22d3ee",
      });
    }
  };
  const obtenerComunasInactivas = async () => {
    try {
      setCargandoInactivas(true);

      const response = await fetch(
        "http://localhost:3000/pulsoApi/communes/branch/1",
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "No se pudieron cargar las comunas");
      }

      setComunasInactivas(
        data.filter((comuna) => comuna.status === "INACTIVO"),
      );
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message,
        background: "#050c1c",
        color: "#f8fafc",
        confirmButtonColor: "#22d3ee",
      });
    } finally {
      setCargandoInactivas(false);
    }
  };
  const eliminarComuna = async (index) => {
    const comuna = comunas[index];

    // Si es una comuna nueva que todavía no está guardada
    if (!comuna.id) {
      setComunas(comunas.filter((_, i) => i !== index));
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:3000/pulsoApi/communes/${comuna.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: comuna.name,
            status: "INACTIVO",
            Branch_id: comuna.Branch_id || 1,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "No se pudo desactivar la comuna");
      }

      setComunas(comunas.filter((_, i) => i !== index));

      Swal.fire({
        icon: "success",
        title: "Comuna desactivada",
        text: "La comuna se desactivó correctamente.",
        background: "#050c1c",
        color: "#f8fafc",
        confirmButtonColor: "#22d3ee",
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message,
        background: "#050c1c",
        color: "#f8fafc",
        confirmButtonColor: "#22d3ee",
      });
    }
  };

  const calcularPromedio = (comuna) => {
    const valores = [
      Number(comuna.knowledge),
      Number(comuna.icaUsage),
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
    // 1. Validar que exista una fecha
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

    // 2. Validar que no sea una fecha futura
    const hoy = new Date().toLocaleDateString("en-CA");

    if (fechaMedicion > hoy) {
      Swal.fire({
        icon: "warning",
        title: "Fecha no válida",
        text: "No puedes registrar mediciones con fechas futuras. Selecciona una fecha actual o pasada.",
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

    // 3. Mostrar carga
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
            Carga Manual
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
              <a
                href="/Plantilla_ICA.xlsx"
                download="Plantilla_ICA.xlsx"
                className="btn-secondary"
              >
                📄 Descargar plantilla oficial (Excel)
              </a>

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
                  <label>FECHA DE MEDICIÓN</label>

                  <input
                    type="date"
                    value={fechaMedicion}
                    max={new Date().toLocaleDateString("en-CA")}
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
                    <span>COMPORTAMIENTO SEGURO DE VIDA</span>
                    <span>EDUCACIÓN</span>
                    <span>PREVISIÓN</span>
                    <span>PREDISPOSICIÓN</span>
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
                        required
                        placeholder="Nombre de comuna"
                        className={
                          !comuna.name || !comuna.name.trim()
                            ? "campo-invalido"
                            : ""
                        }
                      />

                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        value={comuna.knowledge ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "knowledge", e.target.value)
                        }
                        onBlur={(e) => {
                          const valor = e.target.value;
                          if (
                            valor !== "" &&
                            (Number(valor) < 0 || Number(valor) > 100)
                          ) {
                            e.target.setCustomValidity(
                              "Ingresa un valor entre 0 y 100",
                            );
                          } else {
                            e.target.setCustomValidity("");
                          }
                        }}
                        onInput={(e) => e.target.setCustomValidity("")}
                      />

                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        value={comuna.icaUsage ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "icaUsage", e.target.value)
                        }
                        onBlur={(e) => {
                          const valor = e.target.value;

                          if (
                            valor !== "" &&
                            (Number(valor) < 0 || Number(valor) > 100)
                          ) {
                            e.target.setCustomValidity(
                              "Ingresa un valor entre 0 y 100"
                            );
                          } else {
                            e.target.setCustomValidity("");
                          }
                        }}
                        onInput={(e) => e.target.setCustomValidity("")}
                      />

                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        value={comuna.education ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "education", e.target.value)
                        }
                        onBlur={(e) => {
                          const valor = e.target.value;
                          if (
                            valor !== "" &&
                            (Number(valor) < 0 || Number(valor) > 100)
                          ) {
                            e.target.setCustomValidity(
                              "Ingresa un valor entre 0 y 100",
                            );
                          } else {
                            e.target.setCustomValidity("");
                          }
                        }}
                        onInput={(e) => e.target.setCustomValidity("")}
                      />

                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        value={comuna.foresight ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "foresight", e.target.value)
                        }
                        onBlur={(e) => {
                          const valor = e.target.value;
                          if (
                            valor !== "" &&
                            (Number(valor) < 0 || Number(valor) > 100)
                          ) {
                            e.target.setCustomValidity(
                              "Ingresa un valor entre 0 y 100",
                            );
                          } else {
                            e.target.setCustomValidity("");
                          }
                        }}
                        onInput={(e) => e.target.setCustomValidity("")}
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        value={comuna.predisposition ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "predisposition", e.target.value)
                        }
                        onBlur={(e) => {
                          const valor = e.target.value;

                          if (
                            valor !== "" &&
                            (Number(valor) < 0 || Number(valor) > 100)
                          ) {
                            e.target.setCustomValidity(
                              "Ingresa un valor entre 0 y 100"
                            );
                          } else {
                            e.target.setCustomValidity("");
                          }
                        }}
                        onInput={(e) => e.target.setCustomValidity("")}
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        value={comuna.icaMen ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "icaMen", e.target.value)
                        }
                        onBlur={(e) => {
                          const valor = e.target.value;
                          if (
                            valor !== "" &&
                            (Number(valor) < 0 || Number(valor) > 100)
                          ) {
                            e.target.setCustomValidity(
                              "Ingresa un valor entre 0 y 100",
                            );
                          } else {
                            e.target.setCustomValidity("");
                          }
                        }}
                        onInput={(e) => e.target.setCustomValidity("")}
                      />

                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        value={comuna.icaWomen ?? ""}
                        onChange={(e) =>
                          cambiarComuna(index, "icaWomen", e.target.value)
                        }
                        onBlur={(e) => {
                          const valor = e.target.value;
                          if (
                            valor !== "" &&
                            (Number(valor) < 0 || Number(valor) > 100)
                          ) {
                            e.target.setCustomValidity(
                              "Ingresa un valor entre 0 y 100",
                            );
                          } else {
                            e.target.setCustomValidity("");
                          }
                        }}
                        onInput={(e) => e.target.setCustomValidity("")}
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

                  <div className="restaurar-comunas">
                    <h4>COMUNAS INACTIVAS</h4>

                    <p className="restaurar-descripcion">
                      Selecciona una comuna para volver a habilitarla.
                    </p>

                    <button
                      type="button"
                      className="btn-restaurar-abrir"
                      onClick={obtenerComunasInactivas}
                    >
                      + Consultar comunas inactivas
                    </button>

                    {cargandoInactivas ? (
                      <div className="restaurar-cargando">
                        Cargando comunas...
                      </div>
                    ) : (
                      <div className="restaurar-lista">
                        <div className="restaurar-header">
                          <span>COMUNA</span>
                          <span>ESTADO</span>
                          <span>ACCIÓN</span>
                        </div>

                        {comunasInactivas.length === 0 ? (
                          <div className="restaurar-vacio">
                            Consulta las comunas inactivas para mostrarlas aquí.
                          </div>
                        ) : (
                          comunasInactivas.map((comuna) => (
                            <div className="restaurar-item" key={comuna.id}>
                              <span className="restaurar-nombre">
                                {comuna.name}
                              </span>

                              <span className="restaurar-estado">INACTIVA</span>

                              <button
                                type="button"
                                className="btn-restaurar"
                                onClick={() => restaurarComuna(comuna)}
                              >
                                Restaurar
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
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
                  {/* INFORMACIÓN PRINCIPAL */}
                  <div className="historial-info">
                    <div className="historial-top">
                      <span className="historial-sede">Cochabamba</span>

                      <span className="historial-separator">·</span>

                      <span className="historial-date">
                        {item.uploadedDate
                          ? new Date(item.uploadedDate).toLocaleDateString(
                            "es-ES",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            },
                          )
                          : "Fecha no disponible"}
                      </span>
                    </div>

                    <p className="historial-file">
                      {item.name || "Archivo no registrado"}
                    </p>

                    <p className="historial-user">
                      Por {item.usuario || "Usuario no disponible"}
                    </p>
                  </div>

                  {/* BOTÓN Y ESTADO */}
                  <div className="historial-actions-card">
                    <span className="historial-ok">{item.status || "OK"}</span>

                    <button
                      type="button"
                      className="historial-link"
                      onClick={() =>
                        setDetalleExpandido(
                          detalleExpandido === item.id ? null : item.id,
                        )
                      }
                    >
                      {detalleExpandido === item.id
                        ? "Ocultar detalles"
                        : "Ver detalles"}
                    </button>
                  </div>

                  {/* DETALLES DESPLEGABLES ABAJO */}
                  {detalleExpandido === item.id && (
                    <section className="ica-history-details">
                      <h3>Detalles de la carga</h3>

                      <dl>
                        <div>
                          <dt>Sede</dt>
                          <dd>{item.sede || "Cochabamba"}</dd>
                        </div>

                        <div>
                          <dt>Fecha de carga</dt>
                          <dd>
                            {item.uploadedDate
                              ? new Date(item.uploadedDate).toLocaleString(
                                "es-BO",
                              )
                              : "No registrada"}
                          </dd>
                        </div>

                        <div>
                          <dt>Tipo de carga</dt>
                          <dd>
                            {item.name
                              ? /\.(xlsx?|xlsm)$/i.test(item.name)
                                ? "Excel"
                                : "Archivo"
                              : "No registrado"}
                          </dd>
                        </div>

                        <div>
                          <dt>Archivo</dt>
                          <dd>{item.name || "No registrado"}</dd>
                        </div>

                        <div>
                          <dt>Responsable</dt>
                          <dd>{item.usuario || "Usuario no disponible"}</dd>
                        </div>

                        <div>
                          <dt>Estado</dt>
                          <dd>{item.status || "Registrado"}</dd>
                        </div>

                        <div>
                          <dt>Registros procesados</dt>
                          <dd>
                            {item.cantidad_filas ??
                              item.cantidadFilas ??
                              "No disponible"}
                          </dd>
                        </div>
                      </dl>
                    </section>
                  )}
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
