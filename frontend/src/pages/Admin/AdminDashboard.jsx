 
import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    getUsers
} from "../../services/userService";

import StatCard
    from "../../components/userComponents/StatCard";

import AdminTable
    from "../../components/userComponents/AdminTable";

import Header from "../../components/Header";
import Footer from "../../components/Footer";

import "./dashboard.css";


function AdminDashboard() {

    const [users, setUsers] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");


    useEffect(() => {

        async function loadUsers() {

            try {

                setLoading(true);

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
        }

        loadUsers();

    }, []);


    const administrators = useMemo(() => {

        return users.filter(
            user =>
                String(user.role)
                    .toUpperCase() === "ADMIN"
        );

    }, [users]);


    const total = administrators.length;


    const active = administrators.filter(
        user => Boolean(user.status)
    ).length;


    const inactive = total - active;


    const coveredBranches = new Set(
        administrators
            .map(
                user => user.managedBranch
            )
            .filter(Boolean)
    ).size;


    return (
        <>
            <Header />

            <main className="dashboard-page">

                <div className="dashboard-container">

                    {loading && (
                        <p className="dashboard-loading">
                            Cargando administradores...
                        </p>
                    )}


                    {!loading && error && (
                        <div className="dashboard-error">
                            {error}
                        </div>
                    )}


                    {!loading && !error && (
                        <>
                            {/* CABECERA */}

                            <section className="dashboard-header">

                                <div>

                                    <span className="dashboard-eyebrow">
                                        PANEL ADMINISTRADOR
                                    </span>

                                    <h1>
                                        Panel del Admin
                                    </h1>

                                    <p>
                                        Gestiona los administradores
                                        del sistema y la información
                                        correspondiente a las sedes.
                                    </p>

                                </div>


                                <button
                                    className="open-data-button"
                                    type="button"
                                >
                                    Ver módulo Datos Abiertos ↗
                                </button>

                            </section>


                            {/* TABS */}

                            <div className="dashboard-tabs">

                                <button
                                    className="dashboard-tab active"
                                    type="button"
                                >
                                    ♙ Administradores de sede
                                </button>


                                <button
                                    className="dashboard-tab"
                                    type="button"
                                >
                                    □ Eventos
                                </button>


                                <button
                                    className="dashboard-tab"
                                    type="button"
                                >
                                    ▤ Cargar datos ICA
                                </button>


                                <button
                                    className="dashboard-tab"
                                    type="button"
                                >
                                    ║ Cargar datos Sector Privado
                                </button>

                            </div>


                            {/* ESTADISTICAS */}

                            <section className="stats-grid">

                                <StatCard
                                    title="TOTAL ADMINS"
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


                            {/* BOTON */}

                            <div className="admin-actions">

                                <button
                                    className="new-admin-button"
                                    type="button"
                                >
                                    + Nuevo administrador
                                </button>

                            </div>


                            {/* TABLA */}

                            <AdminTable
                                administrators={administrators}
                            />

                        </>
                    )}

                </div>

            </main>

            <Footer />
        </>
    );
}


export default AdminDashboard;
 