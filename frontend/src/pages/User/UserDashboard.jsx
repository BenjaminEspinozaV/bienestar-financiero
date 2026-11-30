

import { useCallback, useEffect, useState, useMemo } from "react";

import { useNavigate } from "react-router-dom";

import ProfilePanel from "../../components/userComponents/ProfilePanel";
import UserManagementForm from "../../components/userComponents/UserManagementForm";
import UserManagementTable from "../../components/userComponents/UserManagementTable";

import StatCard from "../../components/userComponents/StatCard";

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

  CalendarRange,

  CalendarClock,


} from "lucide-react";

import {

  getUsers,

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
import "../../components/userComponents/userManagement.css";

function isActiveStatus(status) {

  return String(status) === "1";

}

function UserDashboard() {

  const navigate = useNavigate();

  // 1. Obtener el usuario que ProtectedRoute ya validó

  const [currentUser, setCurrentUser] = useState(() => {

    try {

      return JSON.parse(localStorage.getItem("user")) || null;

    } catch {

      return null;

    }

  });

  // No se vuelve a verificar la sesión aquí

  const [sessionLoading] = useState(false);

  const [users, setUsers] = useState([]);

  const [branches, setBranches] = useState([]);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [showUserForm, setShowUserForm] = useState(false);

  const [adminRoleTab, setAdminRoleTab] = useState("SUPERVISOR");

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

  // 2. Identificar el rol del usuario

  const role = String(currentUser?.role || "").toUpperCase();

  const isAdmin = role === "ADMIN";

  const isSupervisor = role === "SUPERVISOR";

  const isSurveyor = role === "SURVEYOR";

  const hasBranch = Boolean(currentUser?.branchId);

  const esSedeICA = Number(currentUser?.branchId) === 1;

  // 3. Seleccionar pestaña inicial según el rol

  const [activeTab, setActiveTab] = useState(() => {

    const userRole = String(currentUser?.role || "").toUpperCase();

    if (userRole === "ADMIN") {

      return "usuarios";

    }

    if (userRole === "SUPERVISOR") {

      return currentUser?.branchId ? "encuestadores" : "inicio";

    }

    if (userRole === "SURVEYOR") {

      return currentUser?.branchId ? "entrevistas" : "inicio";

    }

    return "inicio";

  });

  // 4. Cargar historial de importaciones SPE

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

      console.error(

        "Error cargando el historial de importaciones SPE:",

        loadError

      );

      setSurveyorSpeHistoryError(

        loadError.message || "No se pudo cargar el historial de encuestas SPE."

      );

    } finally {

      setSurveyorSpeHistoryLoading(false);

    }

  }, []);

  // 5. Cargar resultados SPE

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

          const status =

            await getPrivateSectorSurveySemesterStatus(selectedSemester);

          setSurveyorSpeSemesterStatus(status);

        } catch (statusError) {

          console.error(

            "Error consultando el estado del semestre SPE:",

            statusError

          );

          setSurveyorSpeSemesterStatus(null);

        }

      } else {

        setSurveyorSpeSemesterStatus(null);

      }

      await loadSurveyorSpeImportHistory(selectedSemester);

    } catch (loadError) {

      console.error("Error cargando el resumen de encuestas SPE:", loadError);

      setSurveyorSpeError(

        loadError.message || "No se pudo cargar el resumen de encuestas SPE."

      );

    } finally {

      setSurveyorSpeLoading(false);

    }

  }, [loadSurveyorSpeImportHistory]);

  // 6. Cargar usuarios y sucursales para el administrador

  useEffect(() => {

    if (!currentUser || !isAdmin) {

      return;

    }

    let mounted = true;

    async function loadAdminData() {

      try {

        setLoading(true);

        setError("");

        const [usersData, branchesData] = await Promise.all([

          getUsers(),

          getBranches(),

        ]);

        if (!mounted) return;

        setUsers(Array.isArray(usersData) ? usersData : []);

        setBranches(Array.isArray(branchesData) ? branchesData : []);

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

        if (mounted) {

          setError(message);

        }

      } finally {

        if (mounted) {

          setLoading(false);

        }

      }

    }

    loadAdminData();

    return () => {

      mounted = false;

    };

  }, [currentUser, isAdmin, navigate, refreshData]);

  // Filtrar las cuentas del administrador según el rol seleccionado.
  const filteredAdminUsers = useMemo(
    () => users.filter(
      (user) => String(user.role || "").toUpperCase() === adminRoleTab
    ),
    [users, adminRoleTab]
  );

  const activeAdminUsers = filteredAdminUsers.filter(
    (user) => isActiveStatus(user.status)
  ).length;

  const inactiveAdminUsers = filteredAdminUsers.filter(
    (user) => String(user.status) === "0"
  ).length;

  const coveredBranches = filteredAdminUsers.filter(
    (user) =>
      adminRoleTab === "SUPERVISOR" &&
      user.branchId !== null &&
      user.branchId !== undefined
  ).length;

  function refreshUserData() {
    setShowUserForm(false);
    setRefreshData((previous) => previous + 1);
  }

  useEffect(() => {
    if (!currentUser || !isSupervisor || !hasBranch) {
      setSurveyors([]);
      return undefined;
    }

    let mounted = true;

    async function loadSurveyors() {
      try {
        const data = await getSurveyors();
        if (mounted) {
          setSurveyors(Array.isArray(data) ? data : []);
        }
      } catch (requestError) {
        console.error("Error cargando encuestadores:", requestError);
      }
    }

    loadSurveyors();

    return () => {
      mounted = false;
    };
  }, [currentUser, isSupervisor, hasBranch, refreshData]);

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

  const handleEventEdit = (event) => {

    setEditingEvent(event);

    window.scrollTo({

      top: 0,

      behavior: "smooth",

    });

  };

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

  const handleCancelEdit = () => {

    setEditingEvent(null);

  };

  const handleLogout = () => {

    localStorage.removeItem("token");

    localStorage.removeItem("user");

    navigate("/login", { replace: true });

  };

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

  return (

    <>

      <Header />

      <main className="dashboard-page">

        <div className="dashboard-container">

          {loading && isAdmin && (

            <p className="dashboard-loading">Cargando información...</p>

          )}

          {!loading && error && isAdmin && (

            <div className="dashboard-error">{error}</div>

          )}

          {(!isAdmin || !loading) && !error && currentUser && (

            <>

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

                      ? "Gestiona las cuentas de usuario, las sedes y los módulos del sistema."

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
                    id="users-management-tab"

                    className={`dashboard-tab ${activeTab === "usuarios" ? "active" : ""

                      }`}

                    type="button"

                    onClick={() => setActiveTab("usuarios")}

                  >

                    <Users size={18} />

                    <span>Gestión de usuarios</span>

                  </button>

                )}

                {isSupervisor && hasBranch && (
                  <button
                    id="surveyors-management-tab"
                    className={`dashboard-tab ${activeTab === "encuestadores" ? "active" : ""}`}
                    type="button"
                    onClick={() => setActiveTab("encuestadores")}
                  >
                    <Users size={18} />
                    <span>Gestión de encuestadores</span>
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

                      id="my-interviews-tab"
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

                        id="new-ica-interview-tab"
                        onClick={() => setActiveTab("nueva-entrevista")}

                      >

                        <Plus size={18} />

                        <span>Nueva entrevista ICA</span>

                      </button>

                    )}

                  </>

                )}

                {!isAdmin && (isSurveyor) && (

                  <button

                    className={`dashboard-tab ${activeTab === "nueva-entrevista-spe" ? "active" : ""

                      }`}

                    type="button"

                    id="new-spe-interview-tab"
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

                    id="spe-semesters-tab"
                    onClick={() => setActiveTab("spe-semesters")}

                  >

                    <CalendarRange size={18} />

                    <span>Control de semestres SPE</span>

                  </button>

                )}

                {isAdmin && (

                  <button

                    className={`dashboard-tab ${activeTab === "ica-quarters" ? "active" : ""

                      }`}

                    type="button"

                    id="ica-quarters-tab"
                    onClick={() => setActiveTab("ica-quarters")}

                  >

                    <CalendarClock size={18} />

                    <span>Control de trimestre ICA</span>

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

              {isAdmin && activeTab === "ica-quarters" && (

                <ClosingRequests />

              )}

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

              {isAdmin && activeTab === "usuarios" && (
                <section className="user-management-dashboard-section">
                  <div
                    className="user-management-role-tabs"
                    role="tablist"
                    aria-label="Filtrar usuarios por rol"
                  >
                    {[
                      ["ADMIN", "Administradores"],
                      ["SUPERVISOR", "Supervisores"],
                      ["SURVEYOR", "Encuestadores"]
                    ].map(([value, label]) => (
                      <button
                        key={value}
                        id={`role-tab-${value.toLowerCase()}`}
                        type="button"
                        role="tab"
                        aria-selected={adminRoleTab === value}
                        className={`user-management-role-tab ${adminRoleTab === value ? "active" : ""}`}
                        onClick={() => {
                          setAdminRoleTab(value);
                          setShowUserForm(false);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <section className="stats-grid">
                    <StatCard
                      title="TOTAL DE CUENTAS"
                      value={filteredAdminUsers.length}
                    />

                    <StatCard
                      title="ACTIVOS"
                      value={activeAdminUsers}
                      variant="green"
                    />

                    <StatCard
                      title="INACTIVOS"
                      value={inactiveAdminUsers}
                      variant="yellow"
                    />

                    <StatCard
                      title={
                        adminRoleTab === "ADMIN"
                          ? "SEDE NO REQUERIDA"
                          : adminRoleTab === "SUPERVISOR"
                            ? "SEDES ASIGNADAS"
                            : "ENCUESTADORES CON SEDE"
                      }
                      value={
                        adminRoleTab === "ADMIN"
                          ? "—"
                          : adminRoleTab === "SUPERVISOR"
                            ? coveredBranches
                            : filteredAdminUsers.filter(
                              (user) =>
                                user.branchId !== null &&
                                user.branchId !== undefined
                            ).length
                      }
                      variant="cyan"
                    />
                  </section>

                  <div className="admin-actions">
                    <button
                      id="new-admin-button"
                      className="new-admin-button"
                      type="button"
                      onClick={() => setShowUserForm((shown) => !shown)}
                    >
                      {showUserForm
                        ? "Cancelar creación"
                        : `+ Nuevo ${adminRoleTab === "ADMIN"
                          ? "administrador"
                          : adminRoleTab === "SUPERVISOR"
                            ? "supervisor"
                            : "encuestador"}`}
                    </button>
                  </div>

                  {showUserForm && (
                    <UserManagementForm
                      key={`create-${adminRoleTab}`}
                      defaultRole={adminRoleTab}
                      branches={branches}
                      onCancel={() => setShowUserForm(false)}
                      onSuccess={refreshUserData}
                    />
                  )}

                  <UserManagementTable
                    users={filteredAdminUsers}
                    branches={branches}
                    currentUserId={currentUser.id}
                    onChanged={() =>
                      setRefreshData((previous) => previous + 1)
                    }
                  />
                </section>
              )}

              {(isAdmin || (isSupervisor && hasBranch)) &&

                activeTab === "ica" && (

                  <>

                    <ImportarICA />

                  </>

                )}

              {isSupervisor && hasBranch && activeTab === "encuestadores" && (
                <section className="user-management-dashboard-section">
                  <section className="stats-grid">
                    <StatCard
                      title="TOTAL ENCUESTADORES"
                      value={surveyors.length}
                    />

                    <StatCard
                      title="ACTIVOS"
                      value={surveyors.filter(
                        (surveyor) => isActiveStatus(surveyor.status)
                      ).length}
                      variant="green"
                    />

                    <StatCard
                      title="INACTIVOS"
                      value={surveyors.filter(
                        (surveyor) => String(surveyor.status) === "0"
                      ).length}
                      variant="yellow"
                    />

                    <StatCard
                      title="SEDE"
                      value={currentUser.branchName || "Sede asignada"}
                      variant="cyan"
                    />
                  </section>

                  <div className="admin-actions">
                    <button
                      className="new-admin-button"
                      type="button"
                      onClick={() => setShowUserForm((shown) => !shown)}
                    >
                      {showUserForm
                        ? "Cancelar creación"
                        : "+ Nuevo encuestador"}
                    </button>
                  </div>

                  {showUserForm && (
                    <UserManagementForm
                      key="create-surveyor"
                      supervisorScope
                      onCancel={() => setShowUserForm(false)}
                      onSuccess={refreshUserData}
                    />
                  )}

                  <UserManagementTable
                    users={surveyors}
                    supervisorScope
                    currentUserId={currentUser.id}
                    onChanged={() =>
                      setRefreshData((previous) => previous + 1)
                    }
                  />
                </section>
              )}              {(isAdmin || (isSupervisor && hasBranch)) &&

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
