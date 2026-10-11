import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import ProfilePanel from "../../components/userComponents/ProfilePanel";
import UserManagementForm from "../../components/userComponents/UserManagementForm";
import UserManagementTable from "../../components/userComponents/UserManagementTable";
import StatCard from "../../components/userComponents/StatCard";
import New_interview from "../../components/userComponents/New_interview";
import MyInterviews from "../../components/userComponents/MyInterviews";

import {
    getUsers,
    getCurrentUser,
    getSurveyors
} from "../../services/userService";

import { getBranches } from "../../services/branchService";

import {
    getEvents,
    createEvent,
    updateEvent,
    deleteEvent
} from "../../services/eventService";

import Header from "../../components/Header";
import Footer from "../../components/Footer";
import ImportarICA from "./ImportarICA";
import PrivateSectorUpload from "../PrivateSectorUpload/PrivateSectorUpload";
import EventForm from "../../components/EventsComponents/EventForm";
import EventTable from "../../components/EventsComponents/EventTable";

import "./dashboard.css";
import "../../components/userComponents/userManagement.css";

function isActiveStatus(status) {
    return String(status) === "1";
}

function UserDashboard() {
    const navigate = useNavigate();

    const [currentUser, setCurrentUser] = useState(null);
    const [sessionLoading, setSessionLoading] = useState(true);

    const [users, setUsers] = useState([]);
    const [branches, setBranches] = useState([]);
    const [surveyors, setSurveyors] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [showUserForm, setShowUserForm] = useState(false);
    const [refreshData, setRefreshData] = useState(0);

    const [events, setEvents] = useState([]);
    const [eventsLoading, setEventsLoading] = useState(false);
    const [editingEvent, setEditingEvent] = useState(null);

    const [activeTab, setActiveTab] = useState("inicio");
    const [adminRoleTab, setAdminRoleTab] = useState("SUPERVISOR");

    const role = String(currentUser?.role || "").toUpperCase();

    const isAdmin = role === "ADMIN";
    const isSupervisor = role === "SUPERVISOR";
    const isSurveyor = role === "SURVEYOR";
    const hasBranch = Boolean(currentUser?.branchId);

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

                if (!mounted) return;

                localStorage.setItem("user", JSON.stringify(user));
                setCurrentUser(user);

                const currentRole = String(user.role || "").toUpperCase();

                if (currentRole === "ADMIN") {
                    setActiveTab("usuarios");
                } else if (currentRole === "SUPERVISOR") {
                    setActiveTab(user.branchId ? "encuestadores" : "inicio");
                } else if (currentRole === "SURVEYOR") {
                    setActiveTab(user.branchId ? "entrevistas" : "inicio");
                }
            } catch (requestError) {
                console.error("Error validando usuario:", requestError);

                const message = requestError.message || "No se pudo validar la sesión.";

                if (
                    /token requerido|token inválido|token expirado|usuario no encontrado|cuenta no está activa|usuario está inactivo|usuario está inactiva/i.test(message)
                ) {
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    navigate("/login", { replace: true });
                } else if (mounted) {
                    setError(message);
                }
            } finally {
                if (mounted) setSessionLoading(false);
            }
        }

        loadCurrentUser();

        async function refreshCurrentUser() {
            try {
                const user = await getCurrentUser();

                if (!mounted) return;

                const cached = localStorage.getItem("user");
                const cachedUser = cached ? JSON.parse(cached) : null;

                if (
                    !cachedUser ||
                    Number(cachedUser.id) !== Number(user.id) ||
                    cachedUser.role !== user.role ||
                    cachedUser.branchId !== user.branchId ||
                    cachedUser.names !== user.names ||
                    cachedUser.surnames !== user.surnames ||
                    cachedUser.email !== user.email
                ) {
                    localStorage.setItem("user", JSON.stringify(user));
                    setCurrentUser(user);
                }
            } catch (requestError) {
                console.error("Error actualizando sesión:", requestError);

                if (
                    /token requerido|token inválido|token expirado|usuario no encontrado|cuenta no está activa|usuario está inactivo|usuario está inactiva/i.test(requestError.message || "")
                ) {
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    navigate("/login", { replace: true });
                }
            }
        }

        window.addEventListener("focus", refreshCurrentUser);

        return () => {
            mounted = false;
            window.removeEventListener("focus", refreshCurrentUser);
        };
    }, [navigate]);

    useEffect(() => {
        if (!currentUser || !isAdmin) return undefined;

        let mounted = true;

        async function loadAdminData() {
            try {
                setLoading(true);
                setError("");

                const [usersData, branchesData] = await Promise.all([
                    getUsers(),
                    getBranches()
                ]);

                if (!mounted) return;

                setUsers(Array.isArray(usersData) ? usersData : []);
                setBranches(Array.isArray(branchesData) ? branchesData : []);
            } catch (requestError) {
                console.error("Error cargando datos del administrador:", requestError);

                const message =
                    requestError.message ||
                    "No se pudieron cargar los datos del administrador.";

                if (
                    /token requerido|token inválido|token expirado|no autorizado/i.test(message)
                ) {
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    navigate("/login", { replace: true });
                    return;
                }

                if (mounted) setError(message);
            } finally {
                if (mounted) setLoading(false);
            }
        }

        loadAdminData();

        return () => {
            mounted = false;
        };
    }, [currentUser, isAdmin, navigate, refreshData]);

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
            return undefined;
        }

        let mounted = true;

        async function loadEvents() {
            try {
                setEventsLoading(true);

                const data = await getEvents();

                if (mounted) {
                    setEvents(Array.isArray(data) ? data : []);
                }
            } catch (requestError) {
                console.error("Error cargando eventos:", requestError);
            } finally {
                if (mounted) setEventsLoading(false);
            }
        }

        loadEvents();

        return () => {
            mounted = false;
        };
    }, [isAdmin, isSupervisor, hasBranch, refreshData]);

    const filteredAdminUsers = useMemo(
        () => users.filter(
            user => String(user.role || "").toUpperCase() === adminRoleTab
        ),
        [users, adminRoleTab]
    );

    const activeAdminUsers = filteredAdminUsers.filter(
        user => isActiveStatus(user.status)
    ).length;

    const inactiveAdminUsers =
        filteredAdminUsers.filter(user => String(user.status) === "0").length;

    const coveredBranches = filteredAdminUsers.filter(
        user =>
            adminRoleTab === "SUPERVISOR" &&
            user.branchId !== null &&
            user.branchId !== undefined
    ).length;

    function refreshUserData() {
        setShowUserForm(false);
        setRefreshData(previous => previous + 1);
    }

    async function handleEventCreated(eventData) {
        try {
            const newEvent = await createEvent(eventData);
            setEvents(current => [...current, newEvent]);
        } catch (requestError) {
            console.error("Error creando evento:", requestError);
            window.alert(requestError.message || "No se pudo crear el evento.");
        }
    }

    async function handleEventDelete(id) {
        if (!window.confirm("¿Estás seguro de eliminar este evento?")) return;

        try {
            await deleteEvent(id);

            setEvents(current =>
                current.filter(event => Number(event.id) !== Number(id))
            );
        } catch (requestError) {
            console.error("Error eliminando evento:", requestError);
            window.alert(requestError.message || "No se pudo eliminar el evento.");
        }
    }

    function handleEventEdit(event) {
        setEditingEvent(event);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    async function handleEventUpdated(id, eventData) {
        try {
            const updatedEvent = await updateEvent(id, eventData);

            setEvents(current =>
                current.map(event =>
                    Number(event.id) === Number(id) ? updatedEvent : event
                )
            );

            setEditingEvent(null);
        } catch (requestError) {
            console.error("Error actualizando evento:", requestError);
            window.alert(requestError.message || "No se pudo actualizar el evento.");
        }
    }

    function handleLogout() {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login", { replace: true });
    }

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
                        <p className="dashboard-loading">
                            Cargando información...
                        </p>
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
                                                    ? `PANEL SUPERVISOR · ${currentUser.branchName || "Sede asignada"}`
                                                    : "PANEL SUPERVISOR"
                                                : hasBranch
                                                    ? `ENCUESTADOR · ${currentUser.branchName || "Sede asignada"}`
                                                    : "ENCUESTADOR"}
                                    </span>

                                    <h1>
                                        {isAdmin
                                            ? "Panel del administrador"
                                            : isSupervisor
                                                ? "Panel del supervisor"
                                                : "Panel del encuestador"}
                                    </h1>

                                    <p>
                                        {isAdmin
                                            ? "Gestiona las cuentas de usuario, las sedes y los módulos del sistema."
                                            : isSupervisor
                                                ? "Gestiona los encuestadores de tu sede y consulta los módulos disponibles."
                                                : "Consulta tus entrevistas y administra tu perfil."}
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
                                        Mi perfil
                                    </button>
                                </div>
                            </section>

                            <div className="dashboard-tabs">
                                {isAdmin && (
                                    <button
                                        className={`dashboard-tab ${activeTab === "usuarios" ? "active" : ""}`}
                                        type="button"
                                        onClick={() => setActiveTab("usuarios")}
                                    >
                                        Gestión de usuarios
                                    </button>
                                )}

                                {(isAdmin || (isSupervisor && hasBranch)) && (
                                    <button
                                        className={`dashboard-tab ${activeTab === "eventos" ? "active" : ""}`}
                                        type="button"
                                        onClick={() => setActiveTab("eventos")}
                                    >
                                        Eventos
                                    </button>
                                )}

                                {(isAdmin || (isSupervisor && hasBranch)) && (
                                    <button
                                        className={`dashboard-tab ${activeTab === "ica" ? "active" : ""}`}
                                        type="button"
                                        onClick={() => setActiveTab("ica")}
                                    >
                                        Cargar datos ICA
                                    </button>
                                )}

                                {isAdmin && (
                                    <button
                                        className={`dashboard-tab ${activeTab === "private-sector" ? "active" : ""}`}
                                        type="button"
                                        onClick={() => setActiveTab("private-sector")}
                                    >
                                        Cargar datos Sector Privado
                                    </button>
                                )}

                                {isSupervisor && hasBranch && (
                                    <button
                                        className={`dashboard-tab ${activeTab === "encuestadores" ? "active" : ""}`}
                                        type="button"
                                        onClick={() => setActiveTab("encuestadores")}
                                    >
                                        Mis encuestadores
                                    </button>
                                )}

                                {isSurveyor && hasBranch && (
                                    <>
                                        <button
                                            className={`dashboard-tab ${activeTab === "entrevistas" ? "active" : ""}`}
                                            type="button"
                                            onClick={() => setActiveTab("entrevistas")}
                                        >
                                            Mis entrevistas
                                        </button>

                                        <button
                                            className={`dashboard-tab ${activeTab === "nueva-entrevista" ? "active" : ""}`}
                                            type="button"
                                            onClick={() => setActiveTab("nueva-entrevista")}
                                        >
                                            Nueva entrevista
                                        </button>
                                    </>
                                )}

                                <button
                                    className={`dashboard-tab ${activeTab === "perfil" ? "active" : ""}`}
                                    type="button"
                                    onClick={() => setActiveTab("perfil")}
                                >
                                    Mi perfil
                                </button>
                            </div>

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
                                                            user =>
                                                                user.branchId !== null &&
                                                                user.branchId !== undefined
                                                        ).length
                                            }
                                            variant="cyan"
                                        />
                                    </section>

                                    <div className="admin-actions">
                                        <button
                                            className="new-admin-button"
                                            type="button"
                                            onClick={() => setShowUserForm(shown => !shown)}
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
                                            setRefreshData(previous => previous + 1)
                                        }
                                    />
                                </section>
                            )}

                            {isSupervisor && !hasBranch && (
                                <section className="supervisor-welcome">
                                    <div className="supervisor-welcome-card">
                                        <span className="dashboard-eyebrow">
                                            ACCESO SUPERVISOR
                                        </span>

                                        <h2>Bienvenido, {currentUser.names}</h2>

                                        <p>No tienes asignada ninguna sede.</p>

                                        <p>
                                            El administrador debe asignarte una sede antes
                                            de habilitar los módulos de encuestadores,
                                            eventos y carga ICA.
                                        </p>
                                    </div>
                                </section>
                            )}

                            {isSupervisor && hasBranch && activeTab !== "eventos" && (
                                <section className="supervisor-welcome">
                                    <div className="supervisor-welcome-card">
                                        <span className="dashboard-eyebrow">
                                            ACCESO SUPERVISOR
                                        </span>

                                        <h2>Bienvenido, {currentUser.names}</h2>

                                        <p>
                                            Gestiona los encuestadores y consulta los módulos
                                            disponibles para tu sede.
                                        </p>
                                    </div>
                                </section>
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
                                                user => isActiveStatus(user.status)
                                            ).length}
                                            variant="green"
                                        />

                                        <StatCard
                                            title="INACTIVOS"
                                            value={surveyors.filter(
                                                user => String(user.status) === "0"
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
                                            onClick={() => setShowUserForm(shown => !shown)}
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
                                            setRefreshData(previous => previous + 1)
                                        }
                                    />
                                </section>
                            )}

                            {isAdmin && activeTab === "private-sector" && (
                                <PrivateSectorUpload />
                            )}

                            {(isAdmin || (isSupervisor && hasBranch)) &&
                                activeTab === "ica" && <ImportarICA />}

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
                                                    onCancelEdit={() => setEditingEvent(null)}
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

                            {isSurveyor && !hasBranch && (
                                <section className="supervisor-welcome">
                                    <div className="supervisor-welcome-card">
                                        <span className="dashboard-eyebrow">
                                            ACCESO ENCUESTADOR
                                        </span>

                                        <h2>Bienvenido, {currentUser.names}</h2>

                                        <p>No tienes asignada ninguna sede.</p>

                                        <p>
                                            Contacta con el administrador para que tu
                                            cuenta pueda acceder a las entrevistas.
                                        </p>
                                    </div>
                                </section>
                            )}

                            {isSurveyor && hasBranch && activeTab === "entrevistas" && (
                                <MyInterviews />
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