import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";

/*
 * =========================================
 * COMPONENTES USUARIOS
 * =========================================
 */
import CreateSupervisorForm from "../../components/userComponents/CreateSupervisorForm";
import CreateSurveyorForm from "../../components/userComponents/CreateSurveyorForm";
import ProfilePanel from "../../components/userComponents/ProfilePanel";
import StatCard from "../../components/userComponents/StatCard";
import AdminTable from "../../components/userComponents/AdminTable";

/*
 * =========================================
 * SERVICIOS USUARIOS
 * =========================================
 */
import {
  getUsers,
  getCurrentUser,
  getSurveyors,
} from "../../services/userService";

import { getBranches } from "../../services/branchService";

/*
 * =========================================
 * EVENTOS
 * =========================================
 */
import EventForm from "../../components/EventsComponents/EventForm";
import EventTable from "../../components/EventsComponents/EventTable";

import {
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from "../../services/eventService";

/*
 * =========================================
 * GENERALES
 * =========================================
 */
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import ImportarICA from "./ImportarICA";
import PrivateSectorUpload from "../PrivateSectorUpload/PrivateSectorUpload";

import "./dashboard.css";

function isActiveStatus(status) {
  return String(status) === "1";
}

function UserDashboard() {
  const navigate = useNavigate();

  /*
   * =========================================
   * SESIÓN
   * =========================================
   */
  const [currentUser, setCurrentUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  /*
   * =========================================
   * ADMIN
   * =========================================
   */
  const [users, setUsers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /*
   * =========================================
   * CREAR SUPERVISOR
   * =========================================
   */
  const [showCreateForm, setShowCreateForm] = useState(false);

  /*
   * =========================================
   * SUPERVISOR / ENCUESTADORES
   * =========================================
   */
  const [showCreateSurveyorForm, setShowCreateSurveyorForm] = useState(false);
  const [surveyors, setSurveyors] = useState([]);

  /*
   * =========================================
   * REFRESH
   * =========================================
   */
  const [refreshData, setRefreshData] = useState(0);

  /*
   * =========================================
   * EVENTOS
   * =========================================
   */
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  /*
   * =========================================
   * ROL
   * =========================================
   */
  const role = String(currentUser?.role || "").toUpperCase();
  const isAdmin = role === "ADMIN";
  const isSupervisor = role === "SUPERVISOR";
  const isSurveyor = role === "SURVEYOR";

  const hasBranch = Boolean(currentUser?.branchId);

  /*
   * =========================================
   * PESTAÑA
   * =========================================
   */
  const [activeTab, setActiveTab] = useState("inicio");

  /*
   * =========================================
   * VALIDAR SESIÓN
   * =========================================
   */
  useEffect(() => {
    let mounted = true;

    async function loadCurrentUser() {
      const token = localStorage.getItem("token");

      if (!token) {
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      try {
        setSessionLoading(true);

        const user = await getCurrentUser();

        if (!mounted) {
          return;
        }

        localStorage.setItem("user", JSON.stringify(user));
        setCurrentUser(user);

        const userRole = String(user.role || "").toUpperCase();

        if (userRole === "ADMIN") {
          setActiveTab("supervisores");
        } else if (userRole === "SUPERVISOR") {
          setActiveTab(user.branchId ? "encuestadores" : "inicio");
        } else if (userRole === "SURVEYOR") {
          setActiveTab(user.branchId ? "entrevistas" : "inicio");
        }
      } catch (error) {
        console.error("Error validando usuario:", error);

        if (mounted) {
          setError(error.message || "No se pudo validar la sesión.");
        }
      } finally {
        if (mounted) {
          setSessionLoading(false);
        }
      }
    }

    loadCurrentUser();

    /*
     * Al volver a la pestaña,
     * volver a consultar el usuario.
     *
     * Esto ayuda a que un supervisor
     * detecte una sede que el ADMIN
     * acaba de asignarle.
     */
    async function refreshCurrentUser() {
      try {
        const user = await getCurrentUser();

        if (!mounted) {
          return;
        }

        localStorage.setItem("user", JSON.stringify(user));
        setCurrentUser(user);
      } catch (error) {
        console.error("Error actualizando sesión:", error);
      }
    }

    window.addEventListener("focus", refreshCurrentUser);

    return () => {
      mounted = false;
      window.removeEventListener("focus", refreshCurrentUser);
    };
  }, [navigate]);
  /*
   * =========================================
   * CARGAR DATOS ADMIN
   * =========================================
   */
  useEffect(() => {
    if (!currentUser || !isAdmin) {
      return;
    }

    async function loadAdminData() {
      try {
        setLoading(true);
        setError("");

        const [usersData, branchesData] = await Promise.all([
          getUsers(),
          getBranches(),
        ]);

        setUsers(usersData);
        setBranches(branchesData);
      } catch (error) {
        console.error(error);

        const message =
          error instanceof Error
            ? error.message
            : "No se pudieron cargar los datos del administrador.";

        if (/token requerido|token inválido|token expirado/i.test(message)) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login", { replace: true });
          return;
        }

        setError(message);
      } finally {
        setLoading(false);
      }
    }

    loadAdminData();
  }, [currentUser, isAdmin, navigate, refreshData]);

  /*
   * =========================================
   * SUPERVISORES
   * =========================================
   */
  const supervisors = useMemo(() => {
    return users.filter(
      (user) => String(user.role).toUpperCase() === "SUPERVISOR"
    );
  }, [users]);

  /*
   * =========================================
   * SEDES DE CADA SUPERVISOR
   * =========================================
   */
  const supervisorsWithBranches = useMemo(() => {
    return supervisors.map((supervisor) => {
      const assignedBranches = branches.filter(
        (branch) => Number(branch.managedBy) === Number(supervisor.id)
      );

      return {
        ...supervisor,
        branches: assignedBranches,
      };
    });
  }, [supervisors, branches]);

  // =================================
  // ESTADÍSTICAS
  // =================================
  }, [currentUser, isAdmin, refreshData]);

  /*
   * =========================================
   * SUPERVISORES
   * =========================================
   */
  const supervisors = users.filter(
    (user) => String(user.role).toUpperCase() === "SUPERVISOR"
  );

  /*
   * =========================================
   * ESTADÍSTICAS ADMIN
   * =========================================
   */
  const totalSupervisors = supervisors.length;

  const activeSupervisors = supervisors.filter((user) =>
    isActiveStatus(user.status)
  ).length;

  const inactiveSupervisors = totalSupervisors - activeSupervisors;

  const coveredBranches = supervisors.filter(
    (supervisor) =>
      supervisor.branchId !== null && supervisor.branchId !== undefined
  ).length;

  /*
   * =========================================
   * SUPERVISORES
   * =========================================
   */
  const handleSupervisorCreated = () => {
    setShowCreateForm(false);
    setRefreshData((previous) => previous + 1);
  };

  /*
   * =========================================
   * ENCUESTADOR CREADO
   * =========================================
   */
  const handleSurveyorCreated = () => {
    setShowCreateSurveyorForm(false);
    setRefreshData((previous) => previous + 1);
  };

  /*
   * =========================================
   * CAMBIO ADMIN
   * =========================================
   */
  const handleAdminDataChange = () => {
    setRefreshData((previous) => previous + 1);
  };

  /*
   * =========================================
   * CARGAR ENCUESTADORES
   * =========================================
   */
  useEffect(() => {
    if (!isSupervisor || !hasBranch) {
      setSurveyors([]);
      return;
    }

    async function loadSurveyors() {
      try {
        const data = await getSurveyors();
        setSurveyors(data);
      } catch (error) {
        console.error("Error cargando encuestadores:", error);
      }
    }

    loadSurveyors();
  }, [isSupervisor, hasBranch, refreshData]);

  /*
   * =========================================
   * CARGAR EVENTOS
   * =========================================
   *
   * ADMIN:
   *     sí
   *
   * SUPERVISOR:
   *     solo si tiene sede
   */
  useEffect(() => {
    const canLoadEvents = isAdmin || (isSupervisor && hasBranch);

    if (!canLoadEvents) {
      setEvents([]);
      return;
    }

    async function loadEvents() {
      try {
        setEventsLoading(true);

        const data = await getEvents();
        setEvents(data);
      } catch (error) {
        console.error("Error cargando eventos:", error);
      } finally {
        setEventsLoading(false);
      }
    }

    loadEvents();
  }, [isAdmin, isSupervisor, hasBranch]);

  /*
   * =========================================
   * CREAR EVENTO
   * =========================================
   */
  const handleEventCreated = async (eventData) => {
    try {
      const newEvent = await createEvent(eventData);

      setEvents((currentEvents) => [...currentEvents, newEvent]);
    } catch (error) {
      console.error("Error creando evento:", error);
      alert(error.message);
    }
  };

  /*
   * =========================================
   * ELIMINAR EVENTO
   * =========================================
   */
  const handleEventDelete = async (id) => {
    const confirmed = window.confirm(
      "¿Estás seguro de eliminar este evento?"
    );

    if (!confirmed) {
      return;
    }

    try {
      await deleteEvent(id);

      setEvents((currentEvents) =>
        currentEvents.filter((event) => event.id !== id)
      );
    } catch (error) {
      console.error("Error eliminando evento:", error);
      alert(error.message);
    }
  };

  /*
   * =========================================
   * EDITAR EVENTO
   * =========================================
   */
  const handleEventEdit = (event) => {
    setEditingEvent(event);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  /*
   * =========================================
   * ACTUALIZAR EVENTO
   * =========================================
   */
  const handleEventUpdated = async (id, eventData) => {
    try {
      const updatedEvent = await updateEvent(id, eventData);

      setEvents((currentEvents) =>
        currentEvents.map((event) =>
          event.id === id ? updatedEvent : event
        )
      );

      setEditingEvent(null);
    } catch (error) {
      console.error("Error al actualizar evento:", error);
      alert(error.message);
    }
  };

  /*
   * =========================================
   * CANCELAR EDICIÓN
   * =========================================
   */
  const handleCancelEdit = () => {
    setEditingEvent(null);
  };

  /*
   * =========================================
   * CERRAR SESIÓN
   * =========================================
   */
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  /*
   * =========================================
   * CARGANDO SESIÓN
   * =========================================
   */
  if (sessionLoading) {
    return (
      <>
        <Header />

        <main className="dashboard-page">
          <div className="dashboard-container">
            <p className="dashboard-loading">Verificando sesión...</p>
          </div>
        </main>

        <Footer />
      </>
    );
  }

  /*
   * =========================================
   * ERROR
   * =========================================
   */
  if (error && !currentUser) {
    return (
      <>
        <Header />

        <main className="dashboard-page">
          <div className="dashboard-container">
            <div className="dashboard-error">{error}</div>
          </div>
        </main>

        <Footer />
      </>
    );
  }

  /*
   * =========================================
   * RENDER
   * =========================================
   */
  return (
    <>
      <Header />

      <main className="dashboard-page">
        <div className="dashboard-container">
          {/* =====================================
              ADMIN CARGANDO
          ===================================== */}
          {loading && isAdmin && (
            <p className="dashboard-loading">Cargando información...</p>
          )}

          {/* =====================================
              ADMIN ERROR
          ===================================== */}
          {!loading && error && isAdmin && (
            <div className="dashboard-error">{error}</div>
          )}

          {(!isAdmin || !loading) && !error && currentUser && (
            <>
              {/* =================================
                  CABECERA
              ================================= */}
              <section className="dashboard-header">
                <div>
                  <span className="dashboard-eyebrow">
                    {isAdmin
                      ? "PANEL ADMINISTRADOR"
                      : isSupervisor
                      ? hasBranch
                        ? `PANEL SUPERVISOR · ${currentUser.branchName}`
                        : "PANEL SUPERVISOR"
                      : hasBranch
                      ? `ENCUESTADOR · ${currentUser.branchName}`
                      : "ENCUESTADOR"}
                  </span>

                  <h1>
                    {isAdmin
                      ? "Panel del Admin"
                      : isSupervisor
                      ? hasBranch
                        ? `Panel del Supervisor · ${currentUser.branchName}`
                        : "Panel del Supervisor"
                      : hasBranch
                      ? `Panel del Encuestador · ${currentUser.branchName}`
                      : "Panel del Encuestador"}
                  </h1>

                                    <p>
                    {isAdmin
                      ? "Gestiona los supervisores y las sedes del sistema."
                      : isSupervisor
                      ? "Gestiona los encuestadores y consulta los módulos disponibles para tu rol."
                      : "Carga y consulta las entrevistas asignadas a tu sede."}
                  </p>
                </div>

                <div className="dashboard-header-actions">
                  <button
                    className="open-data-button"
                    type="button"
                    onClick={() => navigate("/datos-abiertos")}
                  >
                    Ver módulo Datos Abiertos ↗
                  </button>

                  <button
                    className="open-data-button"
                    type="button"
                    onClick={() => setActiveTab("perfil")}
                  >
                    Perfil
                  </button>
                </div>
              </section>

              <div className="dashboard-tabs">
                {isAdmin && (
                  <button
                    className={`dashboard-tab ${
                      activeTab === "supervisores" ? "active" : ""
                    }`}
                    type="button"
                    onClick={() => setActiveTab("supervisores")}
                  >
                    ♙ Supervisores de sede
                  </button>
                )}

                <button
                  className={`dashboard-tab ${
                    activeTab === "eventos" ? "active" : ""
                  }`}
                  type="button"
                  onClick={() => setActiveTab("eventos")}
                >
                  □ Eventos
                </button>

                <button
                  className={`dashboard-tab ${
                    activeTab === "ica" ? "active" : ""
                  }`}
                  type="button"
                  onClick={() => setActiveTab("ica")}
                >
                  ▤ Cargar datos ICA
                </button>

                {isAdmin && (
                  <button
                    className={`dashboard-tab ${
                      activeTab === "private-sector" ? "active" : ""
                    }`}
                    type="button"
                    onClick={() => setActiveTab("private-sector")}
                  >
                    ║ Cargar datos Sector Privado
                  </button>
                )}
              </div>

              {/* =========================
                  ADMIN
              ========================= */}

              {isAdmin && activeTab === "supervisores" && (
                <>
                  <section className="stats-grid">
                    <StatCard
                      title="TOTAL SUPERVISORES"
                      value={total}
                    />

                    <StatCard
                      title="ACTIVOS"
                      value={active}
                      variant="green"
                    />

                    <StatCard
                      title="INACTIVOS"
                      value={inactive}
                      variant="yellow"
                    />

                    <StatCard
                      title="SEDES CUBIERTAS"
                      value={coveredBranches}
                      variant="cyan"
                    />
                  </section>

                  <div className="admin-actions">
                    <button
                      className="new-admin-button"
                      type="button"
                      onClick={() => setShowCreateForm(true)}
                    >
                      + Nuevo supervisor
                    </button>
                  </div>

                  {showCreateForm && (
                    <CreateSupervisorForm
                      onCancel={() => setShowCreateForm(false)}
                      onSuccess={handleSupervisorCreated}
                    />
                  )}

                  <AdminTable
                    supervisors={supervisorsWithBranches}
                    onStatusChange={handleStatusChange}
                  />
                </>
              )}

              {isAdmin && activeTab === "ica" && (
                <ImportarICA />
              )}

              {isAdmin && activeTab === "private-sector" && (
                <PrivateSectorUpload />
              )}

              {/* =========================
                  SUPERVISOR SIN SEDE
              ========================= */}

              {isSupervisor && !hasBranch && (
                <section className="supervisor-welcome">
                  <div className="supervisor-welcome-card">
                    <span className="dashboard-eyebrow">
                      ACCESO SUPERVISOR
                    </span>

                    <h2>
                      Bienvenido, {currentUser?.names}
                    </h2>

                    <p>No tienes asignada ninguna sede.</p>

                    <p>
                      El administrador debe asignarte una sede antes de
                      habilitar los módulos de encuestadores, eventos y carga
                      ICA.
                    </p>
                  </div>
                </section>
              )}

              {/* =========================
                  SUPERVISOR
              ========================= */}

              {isSupervisor && hasBranch && activeTab !== "eventos" && (
                <section className="supervisor-welcome">
                  <div className="supervisor-welcome-card">
                    <span className="dashboard-eyebrow">
                      ACCESO SUPERVISOR
                    </span>

                    <h2>
                      Bienvenido, {currentUser?.names}
                    </h2>

                    <p>
                      Gestiona los encuestadores y consulta los módulos
                      disponibles para tu sede.
                    </p>
                  </div>
                </section>
              )}

              {/* =================================
                  SURVEYOR SIN SEDE
              ================================= */}
              {isSurveyor && !hasBranch && (
                <section className="supervisor-welcome">
                  <div className="supervisor-welcome-card">
                    <span className="dashboard-eyebrow">
                      ACCESO ENCUESTADOR
                    </span>

                    <h2>Bienvenido, {currentUser.names}</h2>

                    <p>No tienes asignada ninguna sede.</p>
                  </div>
                </section>
              )}

              {/* =================================
                  TABS
              ================================= */}
              <div className="dashboard-tabs">
                {/* ADMIN */}
                {isAdmin && (
                  <button
                    className={`dashboard-tab ${
                      activeTab === "supervisores" ? "active" : ""
                    }`}
                    type="button"
                    onClick={() => setActiveTab("supervisores")}
                  >
                    ♙ Supervisores
                  </button>
                )}

                {/* SUPERVISOR CON SEDE */}
                {isSupervisor && hasBranch && (
                  <>
                    <button
                      className={`dashboard-tab ${
                        activeTab === "encuestadores" ? "active" : ""
                      }`}
                      type="button"
                      onClick={() => setActiveTab("encuestadores")}
                    >
                      ♙ Encuestadores
                    </button>

                    <button
                      className="dashboard-tab"
                      type="button"
                    >
                      ▤ Entrevistas
                    </button>
                  </>
                )}

                {/* EVENTOS */}
                {(isAdmin || (isSupervisor && hasBranch)) && (
                  <button
                    className={`dashboard-tab ${
                      activeTab === "eventos" ? "active" : ""
                    }`}
                    type="button"
                    onClick={() => setActiveTab("eventos")}
                  >
                    □ Eventos
                  </button>
                )}

                {/* ICA */}
                {(isAdmin || (isSupervisor && hasBranch)) && (
                  <button
                    className={`dashboard-tab ${
                      activeTab === "ica" ? "active" : ""
                    }`}
                    type="button"
                    onClick={() => setActiveTab("ica")}
                  >
                    ▤ Cargar datos ICA
                  </button>
                )}

                {/* SECTOR PRIVADO */}
                {isAdmin && (
                  <button
                    className="dashboard-tab"
                    type="button"
                    onClick={() => navigate("/private-sector-upload")}
                  >
                    ║ Cargar datos Sector Privado
                  </button>
                )}

                {/* SURVEYOR */}
                {isSurveyor && hasBranch && (
                  <>
                    <button
                      className={`dashboard-tab ${
                        activeTab === "entrevistas" ? "active" : ""
                      }`}
                      type="button"
                      onClick={() => setActiveTab("entrevistas")}
                    >
                      ▤ Mis entrevistas
                    </button>

                    <button
                      className="dashboard-tab"
                      type="button"
                    >
                      + Nueva entrevista
                    </button>
                  </>
                )}
              </div>

              {/* =================================
                  ADMIN → SUPERVISORES
              ================================= */}
              {isAdmin && activeTab === "supervisores" && (
                <>
                  <section className="stats-grid">
                    <StatCard
                      title="TOTAL SUPERVISORES"
                      value={totalSupervisors}
                    />

                    <StatCard
                      title="ACTIVOS"
                      value={activeSupervisors}
                      variant="green"
                    />

                    <StatCard
                      title="INACTIVOS"
                      value={inactiveSupervisors}
                      variant="yellow"
                    />

                    <StatCard
                      title="SEDES CUBIERTAS"
                      value={coveredBranches}
                      variant="cyan"
                    />
                  </section>

                  <div className="admin-actions">
                    <button
                      className="new-admin-button"
                      type="button"
                      onClick={() => setShowCreateForm(true)}
                    >
                      + Nuevo supervisor
                    </button>
                  </div>

                  {showCreateForm && (
                    <CreateSupervisorForm
                      branches={branches}
                      onCancel={() => setShowCreateForm(false)}
                      onSuccess={handleSupervisorCreated}
                    />
                  )}

                  <AdminTable
                    supervisors={supervisors}
                    branches={branches}
                    onStatusChange={handleAdminDataChange}
                  />
                </>
              )}

              {/* =================================
                  ICA
              ================================= */}
              {(isAdmin || (isSupervisor && hasBranch)) &&
                activeTab === "ica" && <ImportarICA />}

              {/* =================================
                  SUPERVISOR → ENCUESTADORES
              ================================= */}
              {isSupervisor && hasBranch && activeTab === "encuestadores" && (
                <>
                  <section className="stats-grid">
                    <StatCard
                      title="TOTAL ENCUESTADORES"
                      value={surveyors.length}
                    />

                    <StatCard
                      title="ACTIVOS"
                      value={
                        surveyors.filter((surveyor) =>
                          isActiveStatus(surveyor.status)
                        ).length
                      }
                      variant="green"
                    />

                    <StatCard
                      title="INACTIVOS"
                      value={
                        surveyors.filter(
                          (surveyor) => !isActiveStatus(surveyor.status)
                        ).length
                      }
                      variant="yellow"
                    />

                    <StatCard
                      title="SEDE"
                      value={currentUser.branchName || "Sin sede"}
                      variant="cyan"
                    />
                  </section>

                  <div className="admin-actions">
                    <button
                      className="new-admin-button"
                      type="button"
                      onClick={() => setShowCreateSurveyorForm(true)}
                    >
                      + Nuevo encuestador
                    </button>
                  </div>

                  {showCreateSurveyorForm && (
                    <CreateSurveyorForm
                      onCancel={() => setShowCreateSurveyorForm(false)}
                      onSuccess={handleSurveyorCreated}
                    />
                  )}

                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>ENCUESTADOR</th>
                          <th>EMAIL</th>
                          <th>SEDE</th>
                          <th>CREACIÓN</th>
                          <th>ESTADO</th>
                        </tr>
                      </thead>

                      <tbody>
                        {surveyors.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="empty-table">
                              No hay encuestadores registrados.
                            </td>
                          </tr>
                        ) : (
                          surveyors.map((surveyor) => (
                            <tr key={surveyor.id}>
                              <td>
                                EN-
                                {String(surveyor.id).padStart(3, "0")}
                              </td>

                              <td className="admin-name">
                                {surveyor.names} {surveyor.surnames}
                              </td>

                              <td>{surveyor.email}</td>

                              <td>
                                {surveyor.branchName ||
                                  currentUser.branchName ||
                                  "Sin sede"}
                              </td>

                              <td>
                                {surveyor.creationDate
                                  ? new Date(
                                      surveyor.creationDate
                                    ).toLocaleDateString("es-BO")
                                  : "—"}
                              </td>

                              <td>
                                <span
                                  className={`status-badge ${
                                    isActiveStatus(surveyor.status)
                                      ? "status-active"
                                      : "status-inactive"
                                  }`}
                                >
                                  {isActiveStatus(surveyor.status)
                                    ? "Activo"
                                    : "Inactivo"}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* =================================
                  EVENTOS
              ================================= */}
              {(isAdmin || (isSupervisor && hasBranch)) &&
                activeTab === "eventos" && (
                  <section className="events-section">
                    <div className="events-header">
                      <div>
                        <span className="dashboard-eyebrow">
                          GESTIÓN DE EVENTOS
                        </span>

                        <h2>Eventos</h2>

                        <p>
                          Administra la agenda de eventos del observatorio.
                        </p>
                      </div>
                    </div>

                    {eventsLoading ? (
                      <p className="dashboard-loading">
                        Cargando eventos...
                      </p>
                    ) : (
                      <>
                        <EventForm
                          onEventCreated={handleEventCreated}
                          onEventUpdated={handleEventUpdated}
                          editingEvent={editingEvent}
                          onCancelEdit={handleCancelEdit}
                        />

                        <EventTable
                          events={events}
                          onDelete={handleEventDelete}
                          onEdit={handleEventEdit}
                        />
                      </>
                    )}
                  </section>
                )}

              {/* =================================
                  SURVEYOR
              ================================= */}
              {isSurveyor && hasBranch && activeTab === "entrevistas" && (
                <section className="surveyor-home">
                  <span className="dashboard-eyebrow">
                    ENCUESTADOR ·{" "}
                    {currentUser.branchName ||
                      currentUser.branchCampus ||
                      "Sin sede"}
                  </span>

                  <h2>Hola, {currentUser.names}</h2>

                  <p>
                    Estás cargando entrevistas para la gestión{" "}
                    <strong>2026-II</strong>.
                  </p>
                </section>
              )}

              {/* =================================
                  PERFIL
              ================================= */}
              {activeTab === "perfil" && <ProfilePanel />}

              {/* =================================
                  CERRAR SESIÓN
              ================================= */}
              <div className="dashboard-logout">
                <button
                  type="button"
                  className="dashboard-logout-button"
                  onClick={handleLogout}
                >
                  Cerrar sesión
                </button>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

export default UserDashboard;