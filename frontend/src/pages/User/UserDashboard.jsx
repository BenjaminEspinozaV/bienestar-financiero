import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    useNavigate
} from "react-router-dom";

import CreateSupervisorForm
    from "../../components/userComponents/CreateSupervisorForm";

import {
    getUsers
} from "../../services/userService";

import {
    getBranches
} from "../../services/branchService";

import StatCard
    from "../../components/userComponents/StatCard";

import AdminTable
    from "../../components/userComponents/AdminTable";

import EventForm
    from "../../components/EventsComponents/EventForm";

import EventTable
    from "../../components/EventsComponents/EventTable";

import {
    getEvents,
    createEvent,
    updateEvent,
    deleteEvent
} from "../../services/eventService";

import Header from "../../components/Header";
import Footer from "../../components/Footer";

import "./dashboard.css";


function UserDashboard() {

    const navigate = useNavigate();


    const [users, setUsers] =
        useState([]);

    const [branches, setBranches] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [
        showCreateForm,
        setShowCreateForm
    ] = useState(false);

    const [
        refreshData,
        setRefreshData
    ] = useState(0);

    const [events, setEvents] = useState([]);
    const [eventsLoading, setEventsLoading] = useState(false);

    const [editingEvent, setEditingEvent] =
    useState(null);




    // =================================
    // USUARIO LOGEADO
    // =================================

    const [currentUser] =
        useState(() => {

            const storedUser =
                localStorage.getItem("user");


            if (!storedUser) {
                return null;
            }


            try {

                return JSON.parse(
                    storedUser
                );

            } catch (error) {

                console.error(
                    "Error leyendo usuario:",
                    error
                );

                return null;
            }

        });


    // =================================
    // ROL
    // =================================

    const role =
        String(
            currentUser?.role || ""
        ).toUpperCase();


    const isAdmin =
        role === "ADMIN";


    const isSupervisor =
        role === "SUPERVISOR";


    const [activeTab, setActiveTab] = useState(
        isAdmin ? "supervisores" : "eventos"
    );


    // =================================
    // CARGAR INFORMACIÓN ADMIN
    // =================================

    useEffect(() => {

        async function loadAdminData() {

            if (!isAdmin) {

                setLoading(false);

                return;
            }


            try {

                setLoading(true);

                setError("");


                const [
                    usersData,
                    branchesData
                ] = await Promise.all([

                    getUsers(),

                    getBranches()

                ]);


                setUsers(
                    usersData
                );


                setBranches(
                    branchesData
                );


            } catch (error) {

                console.error(error);

                setError(
                    "No se pudieron cargar los datos del administrador."
                );


            } finally {

                setLoading(false);

            }

        }


        loadAdminData();

    }, [
        isAdmin,
        refreshData
    ]);


    // =================================
    // SUPERVISORES
    // =================================

    const supervisors =
        useMemo(() => {

            return users.filter(
                user =>
                    String(user.role)
                        .toUpperCase() ===
                    "SUPERVISOR"
            );

        }, [users]);


    // =================================
    // SEDES DE CADA SUPERVISOR
    // =================================

    const supervisorsWithBranches =
        useMemo(() => {

            return supervisors.map(
                supervisor => {

                    const assignedBranches =
                        branches.filter(
                            branch =>
                                Number(
                                    branch.managedBy
                                ) ===
                                Number(
                                    supervisor.id
                                )
                        );


                    return {
                        ...supervisor,

                        branches:
                            assignedBranches
                    };

                }
            );

        }, [
            supervisors,
            branches
        ]);


    // =================================
    // ESTADÍSTICAS
    // =================================

    const total =
        supervisors.length;


    const active =
        supervisors.filter(
            user =>
                Boolean(user.status)
        ).length;


    const inactive =
        total - active;


    const coveredBranches =
        branches.filter(
            branch =>
                branch.managedBy !== null &&
                branch.managedBy !== undefined
        ).length;


    // =================================
    // CREAR SUPERVISOR
    // =================================

    const handleSupervisorCreated =
        () => {

            setShowCreateForm(false);

            setRefreshData(
                previous =>
                    previous + 1
            );

        };


    // =================================
    // CAMBIO DE ESTADO
    // =================================

    const handleStatusChange =
        () => {

            setRefreshData(
                previous =>
                    previous + 1
            );

        };


    // =================================
    // CERRAR SESIÓN
    // =================================

    const handleLogout =
        () => {

            localStorage.removeItem(
                "token"
            );

            localStorage.removeItem(
                "user"
            );

            navigate(
                "/login",
                {
                    replace: true
                }
            );

        };


    // =================================
    // Eventos
    // =================================

    useEffect(() => {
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
    }, []);

    const handleEventCreated = async (eventData) => {
        try {
            const newEvent = await createEvent(eventData);

            setEvents((currentEvents) => [
                ...currentEvents,
                newEvent
            ]);
        } catch (error) {
            console.error("Error creando evento:", error);
            alert(error.message);
        }
    };

    const handleEventDelete = async (id) => {
        const confirmDelete = window.confirm(
            "¿Estás seguro de eliminar este evento?"
        );

        if (!confirmDelete) {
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

    const handleEventEdit = (event) => {

        setEditingEvent(event);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    };


    const handleEventUpdated = async (
        id,
        eventData
    ) => {

        try {

            const updatedEvent =
                await updateEvent(
                    id,
                    eventData
                );


            setEvents((currentEvents) =>
                currentEvents.map((event) =>
                    event.id === id
                        ? updatedEvent
                        : event
                )
            );


            setEditingEvent(null);

        } catch (error) {

            console.error(
                "Error al actualizar evento:",
                error
            );

            alert(error.message);

        }

    };


    const handleCancelEdit = () => {

        setEditingEvent(null);

    };

    return (
        <>
            <Header />


            <main className="dashboard-page">

                <div className="dashboard-container">


                    {/* =========================
                        CARGANDO
                    ========================= */}

                    {loading &&
                        isAdmin && (

                            <p className="dashboard-loading">
                                Cargando información...
                            </p>

                        )}


                    {/* =========================
                        ERROR
                    ========================= */}

                    {!loading &&
                        error &&
                        isAdmin && (

                            <div className="dashboard-error">
                                {error}
                            </div>

                        )}


                    {/* =========================
                        CONTENIDO
                    ========================= */}

                    {(!isAdmin || !loading) &&
                        !error && (

                            <>


                                {/* =========================
                                    CABECERA
                                ========================= */}

                                <section className="dashboard-header">

                                    <div>

                                        <span className="dashboard-eyebrow">

                                            {isAdmin
                                                ? "PANEL ADMINISTRADOR"
                                                : "PANEL SUPERVISOR"}

                                        </span>


                                        <h1>

                                            {isAdmin
                                                ? "Panel del Admin"
                                                : "Panel del Supervisor"}

                                        </h1>


                                        <p>

                                            {isAdmin
                                                ? "Gestiona los supervisores y las sedes del sistema."
                                                : "Consulta y gestiona los módulos disponibles para tu rol."}

                                        </p>

                                    </div>


                                    <button
                                        className="open-data-button"
                                        type="button"
                                    >
                                        Ver módulo Datos Abiertos ↗
                                    </button>

                                </section>


                                {/* =========================
                                    TABS
                                ========================= */}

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
                                        className="dashboard-tab"
                                        type="button"
                                    >
                                        ▤ Cargar datos ICA
                                    </button>


                                    {isAdmin && (

                                        <button
                                            className="dashboard-tab"
                                            type="button"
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
                                                onClick={() =>
                                                    setShowCreateForm(
                                                        true
                                                    )
                                                }
                                            >
                                                + Nuevo supervisor
                                            </button>

                                        </div>


                                        {showCreateForm && (

                                            <CreateSupervisorForm

                                                onCancel={() =>
                                                    setShowCreateForm(
                                                        false
                                                    )
                                                }

                                                onSuccess={
                                                    handleSupervisorCreated
                                                }

                                            />

                                        )}


                                        <AdminTable
                                            supervisors={
                                                supervisorsWithBranches
                                            }
                                            onStatusChange={
                                                handleStatusChange
                                            }
                                        />

                                    </>

                                )}


                                {/* =========================
                                    SUPERVISOR
                                ========================= */}

                                {isSupervisor && activeTab !== "eventos" && (

                                    <section className="supervisor-welcome">

                                        <div className="supervisor-welcome-card">

                                            <span className="dashboard-eyebrow">
                                                ACCESO SUPERVISOR
                                            </span>


                                            <h2>
                                                Bienvenido,{" "}
                                                {currentUser?.names}
                                            </h2>


                                            <p>
                                                Desde este panel puedes
                                                acceder a los módulos
                                                disponibles para tu rol.
                                            </p>

                                        </div>

                                    </section>

                                )}

                                {activeTab === "eventos" && (

                                    <section className="events-section">

                                        <div className="events-header">

                                            <div>
                                                <span className="dashboard-eyebrow">
                                                    GESTIÓN DE EVENTOS
                                                </span>

                                                <h2>
                                                    Eventos
                                                </h2>

                                                <p>
                                                    Administra la agenda de eventos del observatorio.
                                                </p>
                                            </div>

                                        </div>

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

                                    </section>

                                )}


                                {/* =========================
                                    CERRAR SESIÓN
                                ========================= */}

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