
import {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import { useNavigate } from "react-router-dom";

import {
    getUsers
} from "../services/userService";

import StatCard
    from "../components/dashboard/StatCard";

import AdminTable
    from "../components/dashboard/AdminTable";

// Ajusta esta ruta a la ubicación real de tu componente.
import UserManagementForm
    from "../components/users/UserManagementForm";

import "../styles/dashboard.css";


function AdminDashboard() {

    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showCreateForm, setShowCreateForm] = useState(false);


    // Cargar usuarios

    const loadUsers = useCallback(async () => {

        try {

            setLoading(true);
            setError("");

            const data = await getUsers();

            setUsers(data);

        } catch (error) {

            console.error(error);

            setError(
                "No se pudieron cargar los usuarios."
            );

        } finally {

            setLoading(false);
        }

    }, []);


    useEffect(() => {

        loadUsers();

    }, [loadUsers]);


    // Obtener supervisores

    const supervisors = useMemo(() => {

        return users.filter(
            user =>
                String(user.role).toUpperCase() === "SUPERVISOR"
        );

    }, [users]);


    // Estadísticas

    const total = supervisors.length;

    const active = supervisors.filter(
        user => String(user.status) === "1"
    ).length;

    const inactive = total - active;

    const coveredBranches = new Set(
        supervisors
            .map(user => user.branchId)
            .filter(
                id =>
                    id !== null &&
                    id !== undefined &&
                    id !== ""
            )
    ).size;


    // Guardar y actualizar después de crear

    async function handleCreateSuccess() {

        await loadUsers();

        setShowCreateForm(false);
    }


    if (loading) {

        return (

            <main
                id="admin-dashboard-loading"
                className="dashboard-page"
            >

                <div className="dashboard-container">

                    <p className="dashboard-loading">
                        Cargando supervisores...
                    </p>

                </div>

            </main>
        );
    }


    if (error) {

        return (

            <main
                id="admin-dashboard-error"
                className="dashboard-page"
            >

                <div className="dashboard-container">

                    <div
                        className="dashboard-error"
                        role="alert"
                    >
                        {error}
                    </div>

                    <button
                        id="reload-users-button"
                        name="reload-users-button"
                        type="button"
                        onClick={loadUsers}
                    >
                        Reintentar
                    </button>

                </div>

            </main>
        );
    }


    return (

        <main
            id="admin-dashboard"
            className="dashboard-page"
        >

            <div className="dashboard-container">

                {/* CABECERA */}

                <section
                    id="dashboard-header"
                    className="dashboard-header"
                >

                    <div>

                        <span className="dashboard-eyebrow">
                            PANEL ADMINISTRADOR
                        </span>

                        <h1>
                            Panel del Admin
                        </h1>

                        <p>
                            Gestiona los supervisores
                            del sistema y la información
                            correspondiente a las sedes.
                        </p>

                    </div>


                    <button
                        id="open-data-button"
                        name="open-data-button"
                        className="open-data-button"
                        type="button"
                        onClick={() => navigate("/datos-abiertos")}
                    >
                        Ver módulo Datos Abiertos ↗
                    </button>

                </section>


                {/* TABS */}

                <div
                    id="dashboard-tabs"
                    className="dashboard-tabs"
                >

                    <button
                        id="supervisors-tab"
                        name="supervisors-tab"
                        className="dashboard-tab active"
                        type="button"
                    >
                        ♙ Supervisores de sede
                    </button>


                    <button
                        id="events-tab"
                        name="events-tab"
                        className="dashboard-tab"
                        type="button"
                    >
                        □ Eventos
                    </button>


                    <button
                        id="ica-tab"
                        name="ica-tab"
                        className="dashboard-tab"
                        type="button"
                    >
                        ▤ Cargar datos ICA
                    </button>


                    <button
                        id="private-sector-tab"
                        name="private-sector-tab"
                        className="dashboard-tab"
                        type="button"
                    >
                        ║ Cargar datos Sector Privado
                    </button>

                </div>


                {/* ESTADISTICAS */}

                <section
                    id="supervisor-statistics"
                    className="stats-grid"
                >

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


                {/* BOTON CREAR */}

                <div
                    id="supervisor-actions"
                    className="admin-actions"
                >

                    <button
                        id="new-supervisor-button"
                        name="new-supervisor-button"
                        data-testid="new-supervisor-button"
                        className="new-admin-button"
                        type="button"
                        onClick={() => setShowCreateForm(true)}
                    >
                        + Nuevo supervisor
                    </button>

                </div>


                {/* FORMULARIO */}

                {showCreateForm && (

                    <section
                        id="supervisor-create-panel"
                    >

                        <UserManagementForm
                            defaultRole="SUPERVISOR"
                            branches={[]}
                            onSuccess={handleCreateSuccess}
                            onCancel={() => setShowCreateForm(false)}
                        />

                    </section>

                )}


                {/* TABLA */}

                <div id="supervisors-table">

                    <AdminTable
                        supervisors={supervisors}
                        onStatusChange={loadUsers}
                    />

                </div>

            </div>

        </main>
    );
}


export default AdminDashboard;
