import {
    useState
} from "react";

import {
    updateUserStatus,
    updateUserBranch
} from "../../services/userService";


function isActiveStatus(status) {
    return String(status) === "1";
}


function isActiveBranch(branch) {
    return String(branch.status) === "1";
}


function AdminTable({
    supervisors = [],
    branches = [],
    onStatusChange
}) {

    const [updatingId, setUpdatingId] =
        useState(null);

    const [updatingBranchId, setUpdatingBranchId] =
        useState(null);

    const [error, setError] =
        useState("");


    async function handleStatusChange(
        supervisor
    ) {

        const currentActive =
            isActiveStatus(
                supervisor.status
            );


        const newStatus =
            currentActive
                ? "0"
                : "1";


        const action =
            newStatus === "1"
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
                "No se pudo actualizar el estado."
            );

        } finally {

            setUpdatingId(null);
        }
    }


    async function handleBranchChange(
        supervisor,
        value
    ) {

        const newBranchId =
            value === ""
                ? null
                : Number(value);


        try {

            setError("");

            setUpdatingBranchId(
                supervisor.id
            );


            await updateUserBranch(
                supervisor.id,
                newBranchId
            );


            if (onStatusChange) {
                onStatusChange();
            }

        } catch (error) {

            console.error(error);

            setError(
                error.message ||
                "No se pudo actualizar la sede."
            );

        } finally {

            setUpdatingBranchId(null);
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
                            supervisor => {

                                const availableBranches =
                                    branches.filter(
                                        branch =>
                                            isActiveBranch(
                                                branch
                                            ) ||
                                            Number(branch.id) ===
                                                Number(
                                                    supervisor.branchId
                                                )
                                    );


                                return (

                                    <tr
                                        key={
                                            supervisor.id
                                        }
                                    >

                                        <td>
                                            AS-
                                            {String(
                                                supervisor.id
                                            ).padStart(
                                                3,
                                                "0"
                                            )}
                                        </td>


                                        <td className="admin-name">

                                            {supervisor.names}{" "}
                                            {supervisor.surnames}

                                        </td>


                                        <td>
                                            {supervisor.email}
                                        </td>


                                        <td>

                                            <select
                                                value={
                                                    supervisor.branchId ??
                                                    ""
                                                }
                                                onChange={(e) =>
                                                    handleBranchChange(
                                                        supervisor,
                                                        e.target.value
                                                    )
                                                }
                                                disabled={
                                                    updatingBranchId ===
                                                    supervisor.id
                                                }
                                            >

                                                <option value="">
                                                    Sin sede
                                                </option>

                                                {availableBranches.map(
                                                    branch => (
                                                        <option
                                                            key={
                                                                branch.id
                                                            }
                                                            value={
                                                                branch.id
                                                            }
                                                        >
                                                            {
                                                                branch.name
                                                            }
                                                            {" — "}
                                                            {
                                                                branch.campus
                                                            }
                                                        </option>
                                                    )
                                                )}

                                            </select>

                                        </td>


                                        <td>
                                            {supervisor.creationDate
                                                ? new Date(
                                                    supervisor.creationDate
                                                ).toLocaleDateString(
                                                    "es-BO"
                                                )
                                                : "—"}
                                        </td>


                                        <td>

                                            <span
                                                className={
                                                    `status-badge ${
                                                        isActiveStatus(
                                                            supervisor.status
                                                        )
                                                            ? "status-active"
                                                            : "status-inactive"
                                                    }`
                                                }
                                            >

                                                {isActiveStatus(
                                                    supervisor.status
                                                )
                                                    ? "Activo"
                                                    : "Inactivo"}

                                            </span>

                                        </td>


                                        <td>

                                            <div className="table-actions">

                                                <button
                                                    className={
                                                        isActiveStatus(
                                                            supervisor.status
                                                        )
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
                                                        : isActiveStatus(
                                                            supervisor.status
                                                        )
                                                            ? "Desactivar"
                                                            : "Activar"}

                                                </button>

                                            </div>

                                        </td>

                                    </tr>
                                );
                            }
                        )
                    )}

                </tbody>

            </table>

        </div>
    );
}


export default AdminTable;