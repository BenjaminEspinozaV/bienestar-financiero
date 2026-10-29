import { useCallback, useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import CreateSupervisorForm from "../../components/userComponents/CreateSupervisorForm";
import CreateSurveyorForm from "../../components/userComponents/CreateSurveyorForm";
import ProfilePanel from "../../components/userComponents/ProfilePanel";
import StatCard from "../../components/userComponents/StatCard";
import AdminTable from "../../components/userComponents/AdminTable";
import New_interview from "../../components/userComponents/New_interview";
import MyInterviews from "../../components/userComponents/MyInterviews";
import ClosingStatus from "../../components/userComponents/ClosingStatus";
import ClosingRequests from "../../components/userComponents/ClosingRequests";
import {
  Users,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  Plus,
  Building2,
} from "lucide-react";
import {
  getUsers,
  getCurrentUser,
  getSurveyors,
} from "../../services/userService";
import { getBranches } from "../../services/branchService";
import EventForm from "../../components/EventsComponents/EventForm";
import EventTable from "../../components/EventsComponents/EventTable";
import {
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from "../../services/eventService";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import ImportarICA from "./ImportarICA";
import PrivateSectorUpload from "../PrivateSectorUpload/PrivateSectorUpload";
import PrivateSectorSurveyUpload from "../../components/userComponents/PrivateSectorSurveyUpload";
import PrivateSectorSurveySemesterAdmin from "../../components/userComponents/PrivateSectorSurveySemesterAdmin";
import { getPrivateSectorSurveyResults } from "../../services/privateSectorSurveyResultsService";
import { getPrivateSectorSurveyImportHistory } from "../../services/privateSectorSurveyImportHistoryService";
import { getPrivateSectorSurveySemesterStatus } from "../../services/privateSectorSurveySemesterService";

import "./dashboard.css";

function isActiveStatus(status) {
  return String(status) === "1";
}

function UserDashboard() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showCreateSurveyorForm, setShowCreateSurveyorForm] = useState(false);
  const [surveyors, setSurveyors] = useState([]);
  const [refreshData, setRefreshData] = useState(0);
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [surveyorSection, setSurveyorSection] = useState("ica");
  const [surveyorSpeResults, setSurveyorSpeResults] = useState(null);
  const [surveyorSpeSemester, setSurveyorSpeSemester] = useState("");
  const [surveyorSpeLoading, setSurveyorSpeLoading] = useState(false);
  const [surveyorSpeError, setSurveyorSpeError] = useState("");
  const [surveyorSpeImportHistory, setSurveyorSpeImportHistory] = useState([]);
  const [surveyorSpeHistoryLoading, setSurveyorSpeHistoryLoading] = useState(false);
  const [surveyorSpeHistoryError, setSurveyorSpeHistoryError] = useState("");
  const [surveyorSpeSemesterStatus, setSurveyorSpeSemesterStatus] = useState(null);
  const role = String(currentUser?.role || "").toUpperCase();
  const isAdmin = role === "ADMIN";
  const isSupervisor = role === "SUPERVISOR";
  const isSurveyor = role === "SURVEYOR";
  const hasBranch = Boolean(currentUser?.branchId);
  const esSedeICA = Number(currentUser?.branchId) === 1;
  const [activeTab, setActiveTab] = useState("inicio");
  const loadSurveyorSpeImportHistory = useCallback(async (semester) => {
    if (!semester) {
      setSurveyorSpeImportHistory([]);
      return;
    }

    setSurveyorSpeHistoryLoading(true);
    setSurveyorSpeHistoryError("");
    setSurveyorSpeImportHistory([]);

    try {
      const imports = await getPrivateSectorSurveyImportHistory(semester);
      setSurveyorSpeImportHistory(imports);
    } catch (loadError) {
      console.error("Error cargando el historial de importaciones SPE:", loadError);
      setSurveyorSpeHistoryError(
        loadError.message || "No se pudo cargar el historial de encuestas SPE.",
      );
    } finally {
      setSurveyorSpeHistoryLoading(false);
    }
  }, []);
  const loadSurveyorSpeResults = useCallback(async (semester = "") => {
    setSurveyorSpeLoading(true);
    setSurveyorSpeError("");

    try {
      const results = await getPrivateSectorSurveyResults(semester);
      const selectedSemester = results.semester || semester;
      setSurveyorSpeResults(results);
      setSurveyorSpeSemester(selectedSemester);
      if (selectedSemester) {
        try {
          const status = await getPrivateSectorSurveySemesterStatus(selectedSemester);
          setSurveyorSpeSemesterStatus(status);
        } catch (statusError) {
          console.error("Error consultando el estado del semestre SPE:", statusError);
          setSurveyorSpeSemesterStatus(null);
        }
      } else {
        setSurveyorSpeSemesterStatus(null);
      }
      await loadSurveyorSpeImportHistory(selectedSemester);
    } catch (loadError) {
      console.error("Error cargando el resumen de encuestas SPE:", loadError);
      setSurveyorSpeError(
        loadError.message || "No se pudo cargar el resumen de encuestas SPE.",
      );
    } finally {
      setSurveyorSpeLoading(false);
    }
  }, [loadSurveyorSpeImportHistory]);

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
    async function refreshCurrentUser() {
      try {
        const user = await getCurrentUser();

        if (!mounted) {
          return;
        }

        const usuarioActual = JSON.parse(localStorage.getItem("user"));

        if (
          !usuarioActual ||
          usuarioActual.id !== user.id ||
          usuarioActual.branchId !== user.branchId ||
          usuarioActual.role !== user.role
        ) {
          localStorage.setItem("user", JSON.stringify(user));
          setCurrentUser(user);
        }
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
  const supervisors = useMemo(() => {
    return users.filter(
      (user) => String(user.role).toUpperCase() === "SUPERVISOR",
    );
  }, [users]);
  const supervisorsWithBranches = useMemo(() => {
    return supervisors.map((supervisor) => {
      const assignedBranches = branches.filter(
        (branch) => Number(branch.managedBy) === Number(supervisor.id),
      );

      return {
        ...supervisor,
        branches: assignedBranches,
      };
    });
  }, [supervisors, branches]);
  const totalSupervisors = supervisors.length;

  const activeSupervisors = supervisors.filter((user) =>
    isActiveStatus(user.status),
  ).length;

  const inactiveSupervisors = totalSupervisors - activeSupervisors;

  const coveredBranches = supervisors.filter(
    (supervisor) =>
      supervisor.branchId !== null && supervisor.branchId !== undefined,
  ).length;
  const handleSupervisorCreated = () => {
    setShowCreateForm(false);
    setRefreshData((previous) => previous + 1);
  };

  const handleSurveyorCreated = () => {
    setShowCreateSurveyorForm(false);
    setRefreshData((previous) => previous + 1);
  };

  const handleAdminDataChange = () => {
    setRefreshData((previous) => previous + 1);
  };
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

  useEffect(() => {
    if (!currentUser || !isSurveyor || !hasBranch) return;

    setSurveyorSection(esSedeICA ? "ica" : "spe");
  }, [currentUser, isSurveyor, hasBranch, esSedeICA]);

  useEffect(() => {
    if (
      !currentUser ||
      !isSurveyor ||
      !hasBranch ||
      esSedeICA ||
      activeTab !== "entrevistas" ||
      surveyorSection !== "spe"
    ) {
      return;
    }

    if (!surveyorSpeResults) {
      loadSurveyorSpeResults();
    }
  }, [
    currentUser,
    isSurveyor,
    hasBranch,
    esSedeICA,
    activeTab,
    surveyorSection,
    surveyorSpeResults,
    loadSurveyorSpeResults,
  ]);
  useEffect(() => {
    if (
      !currentUser ||
      !isSurveyor ||
      !hasBranch ||
      activeTab !== "entrevistas" ||
      surveyorSection !== "spe" ||
      !surveyorSpeResults ||
      !surveyorSpeSemester
    ) {
      return;
    }

    loadSurveyorSpeImportHistory(surveyorSpeSemester);
  }, [
    currentUser,
    isSurveyor,
    hasBranch,
    activeTab,
    surveyorSection,
    surveyorSpeResults,
    surveyorSpeSemester,
    loadSurveyorSpeImportHistory,
  ]);
  const handleEventCreated = async (eventData) => {
    try {
      const newEvent = await createEvent(eventData);

      setEvents((currentEvents) => [...currentEvents, newEvent]);
    } catch (error) {
      console.error("Error creando evento:", error);
      alert(error.message);
    }
  };
  const handleEventDelete = async (id) => {
    const confirmed = window.confirm("¿Estás seguro de eliminar este evento?");

    if (!confirmed) {
      return;
    }

    try {
      await deleteEvent(id);

      setEvents((currentEvents) =>
        currentEvents.filter((event) => event.id !== id),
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
        currentEvents.map((event) => (event.id === id ? updatedEvent : event)),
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
                    className={`dashboard-tab ${activeTab === "supervisores" ? "active" : ""
                      }`}
                    type="button"
                    onClick={() => setActiveTab("supervisores")}
                  >
                    <Users size={18} />
                    <span>Supervisores de sede</span>
                  </button>
                )}

                {(isAdmin || (isSupervisor && hasBranch)) && (
                  <button
                    className={`dashboard-tab ${activeTab === "eventos" ? "active" : ""
                      }`}
                    type="button"
                    onClick={() => setActiveTab("eventos")}
                  >
                    <CalendarDays size={18} />
                    <span>Eventos</span>
                  </button>
                )}


                {(isAdmin || (isSupervisor && esSedeICA)) && (
                  <button
                    className={`dashboard-tab ${activeTab === "ica" ? "active" : ""
                      }`}
                    type="button"
                    onClick={() => setActiveTab("ica")}
                  >
                    <ChartNoAxesCombined size={18} />
                    <span>Cargar datos ICA</span>
                  </button>
                )}




                {isSurveyor && hasBranch && (
                  <>
                    <button
                      className={`dashboard-tab ${activeTab === "entrevistas" ? "active" : ""
                        }`}
                      type="button"
                      onClick={() => setActiveTab("entrevistas")}
                    >
                      <ClipboardList size={18} />
                      <span>Mis entrevistas</span>
                    </button>

                    {esSedeICA && (
                      <button
                        className={`dashboard-tab ${activeTab === "nueva-entrevista" ? "active" : ""
                          }`}
                        type="button"
                        onClick={() => setActiveTab("nueva-entrevista")}
                      >
                        <Plus size={18} />
                        <span>Nueva entrevista ICA</span>
                      </button>
                    )}
                  </>
                )}



                {!isAdmin && (isSupervisor || isSurveyor) && (
                  <button
                    className={`dashboard-tab ${activeTab === "nueva-entrevista-spe" ? "active" : ""
                      }`}
                    type="button"
                    onClick={() => setActiveTab("nueva-entrevista-spe")}
                  >
                    <Building2 size={18} />
                    <span>Nueva entrevista SPE</span>
                  </button>
                )}

                {isAdmin && (
                  <button
                    className={`dashboard-tab ${activeTab === "private-sector" ? "active" : ""
                      }`}
                    type="button"
                    onClick={() => setActiveTab("private-sector")}
                  >
                    <Building2 size={18} />
                    <span>Cargar datos Sector Privado</span>
                  </button>
                )}

                {isAdmin && (
                  <button
                    className={`dashboard-tab ${activeTab === "spe-semesters" ? "active" : ""
                      }`}
                    type="button"
                    onClick={() => setActiveTab("spe-semesters")}
                  >
                    <Building2 size={18} />
                    <span>Control de semestres SPE</span>
                  </button>
                )}
              </div>

              {isAdmin && activeTab === "private-sector" && (
                <PrivateSectorUpload />
              )}

              {isAdmin && activeTab === "spe-semesters" && (
                <PrivateSectorSurveySemesterAdmin />
              )}

              {(isAdmin || isSupervisor || isSurveyor)
                && activeTab === "nueva-entrevista-spe" && (
                  <PrivateSectorSurveyUpload />
                )}

              {/* =========================
    SUPERVISOR SIN SEDE
========================= */}

              {isSupervisor && !hasBranch && (
                <section className="supervisor-welcome">
                  <div className="supervisor-welcome-card">
                    <span className="dashboard-eyebrow">ACCESO SUPERVISOR</span>

                    <h2>Bienvenido, {currentUser?.names}</h2>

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
                    <span className="dashboard-eyebrow">ACCESO SUPERVISOR</span>

                    <h2>Bienvenido, {currentUser?.names}</h2>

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

              {(isAdmin || (isSupervisor && hasBranch)) &&
                activeTab === "ica" && (
                  <>
                    <ImportarICA />

                    {isSupervisor && hasBranch && <ClosingRequests />}
                  </>
                )}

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
                          isActiveStatus(surveyor.status),
                        ).length
                      }
                      variant="green"
                    />

                    <StatCard
                      title="INACTIVOS"
                      value={
                        surveyors.filter(
                          (surveyor) => !isActiveStatus(surveyor.status),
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
                                {surveyor.branchName || "Sin sede"}
                              </td>

                              <td>
                                {surveyor.creationDate
                                  ? new Date(
                                    surveyor.creationDate,
                                  ).toLocaleDateString("es-BO")
                                  : "—"}
                              </td>

                              <td>
                                <span
                                  className={`status-badge ${isActiveStatus(surveyor.status)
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

                        <p>Administra la agenda de eventos del observatorio.</p>
                      </div>
                    </div>

                    {eventsLoading ? (
                      <p className="dashboard-loading">Cargando eventos...</p>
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

              {isSurveyor && hasBranch && activeTab === "entrevistas" && (
                <section className="surveyor-tracking">
                  <div
                    className="surveyor-data-tabs"
                    role="tablist"
                    aria-label="Seguimiento de entrevistas"
                  >
                    {esSedeICA && (
                      <button
                        className={`dashboard-tab ${surveyorSection === "ica" ? "active" : ""
                          }`}
                        type="button"
                        role="tab"
                        aria-selected={surveyorSection === "ica"}
                        onClick={() => setSurveyorSection("ica")}
                      >
                        ICA
                      </button>
                    )}

                    <button
                      className={`dashboard-tab ${surveyorSection === "spe" ? "active" : ""
                        }`}
                      type="button"
                      role="tab"
                      aria-selected={surveyorSection === "spe"}
                      onClick={() => setSurveyorSection("spe")}
                    >
                      SPE
                    </button>
                  </div>

                  {esSedeICA && surveyorSection === "ica" ? (
                    <>
                      <ClosingStatus />
                      <MyInterviews />
                    </>
                  ) : (

                    <section
                      className="surveyor-spe-summary"
                      aria-label="Resumen de encuestas SPE"
                    >
                      <div className="surveyor-spe-summary-heading">
                        <div>
                          <span className="dashboard-eyebrow">
                            SECTOR PRIVADO EXPORTADOR
                          </span>

                          <h2>Seguimiento de encuestas SPE</h2>

                          <p>
                            Resumen agregado del semestre. No incluye respuestas individuales.
                          </p>
                        </div>

                        {surveyorSpeResults?.semesters?.length > 0 && (
                          <label className="surveyor-spe-semester">
                            <span>SEMESTRE</span>

                            <select
                              value={surveyorSpeSemester}
                              onChange={(event) => {
                                loadSurveyorSpeResults(event.target.value);
                              }}
                              disabled={surveyorSpeLoading}
                            >
                              {surveyorSpeResults.semesters.map(({ semester }) => (
                                <option key={semester} value={semester}>
                                  {semester}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                      </div>
                      {surveyorSpeError && (
                        <div className="dashboard-error" role="alert">
                          {surveyorSpeError}

                          <button
                            type="button"
                            className="open-data-button"
                            onClick={() =>
                              loadSurveyorSpeResults(surveyorSpeSemester)
                            }
                          >
                            Reintentar
                          </button>
                        </div>
                      )}

                      {surveyorSpeLoading ? (
                        <p className="dashboard-loading" role="status">
                          Cargando resumen SPE...
                        </p>
                      ) : surveyorSpeResults ? (
                        <>
                          <div className="stats-grid">
                            <StatCard
                              title="ENCUESTAS DEL SEMESTRE"
                              value={surveyorSpeResults.summary.surveyCount}
                              variant="cyan"
                            />

                            <StatCard
                              title="RESPUESTAS SPE"
                              value={surveyorSpeResults.summary.answerCount}
                              variant="green"
                            />

                            <StatCard
                              title="SEMESTRE"
                              value={surveyorSpeResults.semester || "Sin datos"}
                              variant="purple"
                            />
                          </div>

                          <p className="surveyor-spe-note">
                            Estado de carga:{" "}
                            {surveyorSpeSemesterStatus
                              ? surveyorSpeSemesterStatus.status === "CLOSED"
                                ? "Semestre cerrado; no se admiten nuevas cargas."
                                : "Semestre abierto."
                              : "Estado temporalmente no disponible."}
                          </p>

                          <p className="surveyor-spe-note">
                            Resultados descriptivos; el total de respuestas puede incluir
                            preguntas múltiples. No necesariamente representan a todas las
                            empresas exportadoras.
                          </p>
                        </>
                      ) : null}

                      {/* HISTORIAL DE IMPORTACIONES SPE */}
                      <section
                        className="surveyor-spe-history"
                        aria-labelledby="surveyor-spe-history-title"
                      >
                        <div className="surveyor-spe-history-heading">
                          <div>
                            <h3 id="surveyor-spe-history-title">
                              Historial de encuestas SPE
                            </h3>

                            <p>
                              Importaciones SPE registradas en el semestre.
                            </p>
                          </div>

                          <span className="surveyor-spe-history-count">
                            {surveyorSpeImportHistory.length}{" "}
                            {surveyorSpeImportHistory.length === 1
                              ? "archivo"
                              : "archivos"}
                          </span>
                        </div>

                        {/* ERROR AL CARGAR HISTORIAL */}
                        {surveyorSpeHistoryError && (
                          <div className="dashboard-error" role="alert">
                            {surveyorSpeHistoryError}

                            <button
                              type="button"
                              className="open-data-button"
                              onClick={() =>
                                loadSurveyorSpeImportHistory(surveyorSpeSemester)
                              }
                            >
                              Reintentar
                            </button>
                          </div>
                        )}

                        {/* TABLA DEL HISTORIAL */}
                        {surveyorSpeHistoryLoading ? (
                          <p className="dashboard-loading" role="status">
                            Cargando historial de encuestas SPE...
                          </p>
                        ) : surveyorSpeImportHistory.length === 0 ? (
                          <p className="surveyor-spe-history-empty">
                            No hay archivos de encuestas SPE registrados para este semestre.
                          </p>
                        ) : (
                          <div className="surveyor-spe-history-table-wrap">
                            <table className="surveyor-spe-history-table">
                              <thead>
                                <tr>
                                  <th>Archivo</th>
                                  <th>Fecha</th>
                                  <th>Semestre</th>
                                  <th>Encuestas</th>
                                  <th>Respuestas</th>
                                  <th>Estado</th>
                                </tr>
                              </thead>

                              <tbody>
                                {surveyorSpeImportHistory.map((record) => (
                                  <tr
                                    key={`${record.semester}-${record.fileName}-${record.createdAt}`}
                                  >
                                    <td data-label="Archivo">
                                      {record.fileName}
                                    </td>

                                    <td data-label="Fecha">
                                      {record.createdAt
                                        ? new Date(record.createdAt).toLocaleString("es-BO")
                                        : "No disponible"}
                                    </td>

                                    <td data-label="Semestre">
                                      {record.semester}
                                    </td>

                                    <td data-label="Encuestas">
                                      {Number(record.surveyCount).toLocaleString("es-BO")}
                                    </td>

                                    <td data-label="Respuestas">
                                      {Number(record.answerCount).toLocaleString("es-BO")}
                                    </td>

                                    <td data-label="Estado">
                                      <span className="surveyor-spe-history-status">
                                        {record.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </section>

                      <button
                        type="button"
                        className="open-data-button surveyor-spe-action"
                        onClick={() => setActiveTab("nueva-entrevista-spe")}
                      >
                        Nueva entrevista SPE
                      </button>
                    </section>
                  )}
                </section>
              )}



              {isSurveyor && hasBranch && activeTab === "nueva-entrevista" && (
                <New_interview />
              )}

              {activeTab === "perfil" && <ProfilePanel />}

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
