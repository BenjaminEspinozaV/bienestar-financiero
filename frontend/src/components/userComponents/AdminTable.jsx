import {
    useState
} from "react";

import {
    updateUserStatus
} from "../../services/userService";


function AdminTable({
    supervisors,
    onStatusChange
}) {

    const [updatingId, setUpdatingId] =
        useState(null);

    const [error, setError] =
        useState("");


    async function handleStatusChange(
        supervisor
    ) {

        const newStatus =
            !Boolean(
                supervisor.status
            );


        const action =
            newStatus
                ? "activar"
                : "desactivar";


        const confirmed =
            window.confirm(
                `¿Deseas ${action} al supervisor ${supervisor.names} ${supervisor.surnames}?`
            );


        if (!confirmed) {
            return;
        }


        try {

            setError("");

            setUpdatingId(
                supervisor.id
            );


            await updateUserStatus(
                supervisor.id,
                newStatus
            );


            if (onStatusChange) {

                onStatusChange();

            }


        } catch (error) {

            console.error(error);

            setError(
                error.message ||
                "No se pudo actualizar el estado del usuario."
            );

        } finally {

            setUpdatingId(null);

        }

    }


    return (

        <div className="admin-table-container">


            {error && (

                <div className="dashboard-error">
                    {error}
                </div>

            )}


            <table className="admin-table">

                <thead>

                    <tr>

                        <th>ID</th>

                        <th>SUPERVISOR</th>

                        <th>EMAIL</th>

                        <th>SEDE</th>

                        <th>CREACIÓN</th>

                        <th>ESTADO</th>

                        <th>ACCIONES</th>

                    </tr>

                </thead>


                <tbody>

                    {supervisors.length === 0 ? (

                        <tr>

                            <td
                                colSpan="7"
                                className="empty-table"
                            >
                                No hay supervisores
                                registrados.
                            </td>

                        </tr>

                    ) : (

                        supervisors.map(
                            supervisor => (

                                <tr
                                    key={
                                        supervisor.id
                                    }
                                >


                                    {/* ID */}

                                    <td>
                                        AS-
                                        {String(
                                            supervisor.id
                                        ).padStart(
                                            3,
                                            "0"
                                        )}
                                    </td>


                                    {/* NOMBRE */}

                                    <td className="admin-name">

                                        {supervisor.names}{" "}

                                        {
                                            supervisor.surnames
                                        }

                                    </td>


                                    {/* EMAIL */}

                                    <td>
                                        {
                                            supervisor.email
                                        }
                                    </td>


                                    {/* SEDE */}

                                    <td>

                                        {
                                            supervisor.branches &&
                                            supervisor.branches.length >
                                                0

                                                ? supervisor.branches
                                                    .map(
                                                        branch =>
                                                            branch.name
                                                    )
                                                    .join(", ")

                                                : "Sin sede"
                                        }

                                    </td>


                                    {/* CREACIÓN */}

                                    <td>

                                        {new Date(
                                            supervisor.creationDate
                                        ).toLocaleDateString(
                                            "es-BO"
                                        )}

                                    </td>


                                    {/* ESTADO */}

                                    <td>

                                        <span
                                            className={
                                                `status-badge ${
                                                    supervisor.status
                                                        ? "status-active"
                                                        : "status-inactive"
                                                }`
                                            }
                                        >

                                            {supervisor.status
                                                ? "Activo"
                                                : "Inactivo"}

                                        </span>

                                    </td>


                                    {/* ACCIONES */}

                                    <td>

                                        <div className="table-actions">


                                            <button
                                                className="action-edit"
                                                type="button"
                                            >
                                                Editar
                                            </button>


                                            <button
                                                className={
                                                    supervisor.status
                                                        ? "action-deactivate"
                                                        : "action-activate"
                                                }
                                                type="button"
                                                disabled={
                                                    updatingId ===
                                                    supervisor.id
                                                }
                                                onClick={() =>
                                                    handleStatusChange(
                                                        supervisor
                                                    )
                                                }
                                            >

                                                {updatingId ===
                                                supervisor.id

                                                    ? "Actualizando..."

                                                    : supervisor.status
                                                        ? "Desactivar"
                                                        : "Activar"
                                                }

                                            </button>


                                        </div>

                                    </td>

                                </tr>

                            )
                        )

                    )}

                </tbody>

            </table>

        </div>

    );

}


export default AdminTable;