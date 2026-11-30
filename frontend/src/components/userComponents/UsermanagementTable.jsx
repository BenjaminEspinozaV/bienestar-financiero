import { useMemo, useState } from "react";

import {
    removeUser,
    updateUserStatus
} from "../../services/userService";

import UserManagementForm from "./UserManagementForm";

import "./userManagement.css";

function isActive(status) {
    return String(status) === "1";
}

function roleName(role) {
    const normalized = String(role || "").toUpperCase();

    if (normalized === "ADMIN") return "Administrador";
    if (normalized === "SUPERVISOR") return "Supervisor";
    if (normalized === "SURVEYOR") return "Encuestador";

    return normalized || "Sin rol";
}

function userCode(user) {
    const prefix = {
        ADMIN: "AD",
        SUPERVISOR: "SU",
        SURVEYOR: "EN"
    }[String(user.role).toUpperCase()] || "US";

    return `${prefix}-${String(user.id).padStart(3, "0")}`;
}

function UserManagementTable({
    users = [],
    branches = [],
    currentUserId,
    supervisorScope = false,
    onChanged
}) {
    const [editingUser, setEditingUser] = useState(null);
    const [updatingId, setUpdatingId] = useState(null);
    const [removingId, setRemovingId] = useState(null);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const visibleUsers = useMemo(() => {
        const term = search.trim().toLowerCase();

        if (!term) return users;

        return users.filter(user =>
            [
                user.names,
                user.surnames,
                user.email,
                user.role,
                user.branchName
            ].some(value =>
                String(value || "").toLowerCase().includes(term)
            )
        );
    }, [users, search]);

    async function handleToggleStatus(user) {
        const active = isActive(user.status);
        const nextStatus = active ? "0" : "1";
        const verb = active ? "desactivar" : "activar";

        if (!window.confirm(
            `¿Deseas ${verb} la cuenta de ${user.names} ${user.surnames}?`
        )) {
            return;
        }

        try {
            setError("");
            setUpdatingId(user.id);

            await updateUserStatus(
                user.id,
                nextStatus,
                supervisorScope
            );

            if (onChanged) await onChanged();
        } catch (requestError) {
            setError(
                requestError.message ||
                "No se pudo actualizar el estado."
            );
        } finally {
            setUpdatingId(null);
        }
    }

    async function handleRemove(user) {
        const confirmed = window.confirm(
            `La cuenta de ${user.names} ${user.surnames} se marcará como eliminada y no podrá iniciar sesión. Los datos históricos se conservarán. ¿Continuar?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setRemovingId(user.id);

            await removeUser(user.id, supervisorScope);

            if (onChanged) await onChanged();
        } catch (requestError) {
            setError(
                requestError.message ||
                "No se pudo eliminar la cuenta."
            );
        } finally {
            setRemovingId(null);
        }
    }

    async function handleEditSuccess() {
        setEditingUser(null);

        if (onChanged) await onChanged();
    }

    return (
        <div className="user-management-section">
            {editingUser && (
                <UserManagementForm
                    key={`${editingUser.id}-${editingUser.branchId ?? "none"}`}
                    user={editingUser}
                    branches={branches}
                    supervisorScope={supervisorScope}
                    onCancel={() => setEditingUser(null)}
                    onSuccess={handleEditSuccess}
                />
            )}

            {error && (
                <div className="dashboard-error" role="alert">
                    {error}
                </div>
            )}

            <div className="user-management-table-toolbar">
                <div>
                    <h2>
                        {supervisorScope
                            ? "Encuestadores de mi sede"
                            : "Cuentas registradas"}
                    </h2>

                    <p>{visibleUsers.length} cuenta(s)</p>
                </div>

                <input
                    id="user-management-search"
                    type="search"
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Buscar por nombre, correo o sede"
                    aria-label="Buscar usuarios"
                />
            </div>

            <div className="admin-table-container">
                <table id="user-management-table" className="admin-table user-management-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>USUARIO</th>
                            {!supervisorScope && <th>ROL</th>}
                            <th>CORREO</th>
                            <th>SEDE</th>
                            <th>CREACIÓN</th>
                            <th>ESTADO</th>
                            <th>ACCIONES</th>
                        </tr>
                    </thead>

                    <tbody>
                        {visibleUsers.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={supervisorScope ? 7 : 8}
                                    className="empty-table"
                                >
                                    No hay cuentas para mostrar.
                                </td>
                            </tr>
                        ) : (
                            visibleUsers.map(user => {
                                const isSelf =
                                    Number(user.id) === Number(currentUserId);

                                const active = isActive(user.status);

                                const statusLabel = active
                                    ? "Activo"
                                    : String(user.status) === "0"
                                        ? "Inactivo"
                                        : "Eliminado";

                                return (
                                    <tr key={user.id} data-user-email={user.email}>
                                        <td>{userCode(user)}</td>

                                        <td className="admin-name">
                                            {user.names} {user.surnames}
                                        </td>

                                        {!supervisorScope && (
                                            <td>{roleName(user.role)}</td>
                                        )}

                                        <td>{user.email}</td>

                                        <td>
                                            {user.branchName
                                                ? `${user.branchName}${user.branchCampus
                                                    ? ` — ${user.branchCampus}`
                                                    : ""}`
                                                : "Sin sede"}
                                        </td>

                                        <td>
                                            {user.creationDate
                                                ? new Date(
                                                    user.creationDate
                                                ).toLocaleDateString("es-BO")
                                                : "—"}
                                        </td>

                                        <td>
                                            <span
                                                className={`status-badge ${
                                                    active
                                                        ? "status-active"
                                                        : "status-inactive"
                                                }`}
                                            >
                                                {statusLabel}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="user-management-row-actions">
                                                {!isSelf && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            className="user-action-edit"
                                                            onClick={() => {
                                                                setError("");
                                                                setEditingUser({ ...user });
                                                            }}
                                                        >
                                                            Editar
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className={
                                                                active
                                                                    ? "action-deactivate"
                                                                    : "action-activate"
                                                            }
                                                            disabled={
                                                                updatingId === user.id ||
                                                                removingId === user.id
                                                            }
                                                            onClick={() =>
                                                                handleToggleStatus(user)
                                                            }
                                                        >
                                                            {updatingId === user.id
                                                                ? "Actualizando..."
                                                                : active
                                                                    ? "Desactivar"
                                                                    : "Activar"}
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="user-action-delete"
                                                            disabled={
                                                                removingId === user.id ||
                                                                updatingId === user.id
                                                            }
                                                            onClick={() =>
                                                                handleRemove(user)
                                                            }
                                                        >
                                                            {removingId === user.id
                                                                ? "Eliminando..."
                                                                : "Eliminar"}
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default UserManagementTable;
