import { useEffect, useMemo, useState } from "react";

import {
    createSurveyor,
    createUser,
    updateUser
} from "../../services/userService";

import "./userManagement.css";

const validarNombre = (valor) => {
    const nombre = valor.trim();

    const regex = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:[ '\u2019-][A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*$/;

    return regex.test(nombre);
};
function UserManagementForm({
    user = null,
    branches = [],
    defaultRole = "SUPERVISOR",
    supervisorScope = false,
    onSuccess,
    onCancel
}) {
    const editing = Boolean(user);

    const [form, setForm] = useState({
        names: user?.names || "",
        surnames: user?.surnames || "",
        email: user?.email || "",
        role: supervisorScope
            ? "SURVEYOR"
            : user?.role || defaultRole,
        branchId: user?.branchId == null
            ? ""
            : String(user.branchId)
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        setForm({
            names: user?.names || "",
            surnames: user?.surnames || "",
            email: user?.email || "",
            role: supervisorScope
                ? "SURVEYOR"
                : user?.role || defaultRole,
            branchId: user?.branchId == null
                ? ""
                : String(user.branchId)
        });

        setError("");
    }, [user, defaultRole, supervisorScope]);

    const role = supervisorScope
        ? "SURVEYOR"
        : String(form.role).toUpperCase();

    const availableBranches = useMemo(
        () => branches.filter(branch =>
            String(branch.status) === "1" ||
            Number(branch.id) === Number(user?.branchId)
        ),
        [branches, user]
    );

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value,

            ...(name === "role" && value === "ADMIN"
                ? { branchId: "" }
                : {})
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        const payload = {
            names: form.names.trim(),
            surnames: form.surnames.trim(),
            email: form.email.trim(),
            role,
            branchId:
                role === "ADMIN"
                    ? null
                    : supervisorScope
                        ? null
                        : form.branchId
                            ? Number(form.branchId)
                            : null
        };

        // Validar campos obligatorios
        if (
            !payload.names ||
            !payload.surnames ||
            !payload.email
        ) {
            setError(
                "Completa nombres, apellidos y correo electrónico."
            );
            return;
        }

        // Validar formato de nombres
        if (!validarNombre(payload.names)) {
            setError(
                "El nombre contiene caracteres no permitidos. Utiliza únicamente letras, espacios, guiones o apóstrofes."
            );
            return;
        }

        // Validar formato de apellidos
        if (!validarNombre(payload.surnames)) {
            setError(
                "Los apellidos contienen caracteres no permitidos. Utiliza únicamente letras, espacios, guiones o apóstrofes."
            );
            return;
        }

        // Validar asignación de sede
        if (
            role === "SURVEYOR" &&
            !supervisorScope &&
            !payload.branchId
        ) {
            setError(
                "Debes asignar una sede al encuestador."
            );
            return;
        }

        try {
            setLoading(true);

            if (editing) {
                await updateUser(
                    user.id,
                    payload,
                    supervisorScope
                );
            } else if (supervisorScope) {
                await createSurveyor(payload);
            } else {
                await createUser(payload);
            }

            if (onSuccess) {
                await onSuccess();
            }

        } catch (requestError) {
            setError(
                requestError.message ||
                "No se pudo guardar el usuario."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="user-management-form-panel">
            <div className="user-management-form-heading">
                <div>
                    <span className="dashboard-eyebrow">
                        {editing
                            ? "EDITAR CUENTA"
                            : "NUEVA CUENTA"}
                    </span>

                    <h2>
                        {editing
                            ? "Editar usuario"
                            : supervisorScope
                                ? "Crear encuestador"
                                : "Crear usuario"}
                    </h2>

                    <p>
                        {editing
                            ? "Actualiza los datos y el rol de la cuenta."
                            : "Las credenciales iniciales se enviarán al correo registrado."}
                    </p>
                </div>

                {onCancel && (
                    <button
                        className="user-management-close"
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        aria-label="Cerrar formulario"
                    >
                        ×
                    </button>
                )}
            </div>

            <form
                className="user-management-form"
                onSubmit={handleSubmit}
            >
                {!supervisorScope && (
                    <div className="create-field">
                        <label htmlFor="managed-user-role">
                            Rol de usuario
                        </label>

                        <select
                            id="managed-user-role"
                            name="role"
                            value={form.role}
                            onChange={handleChange}
                            disabled={loading}
                        >
                            <option value="ADMIN">
                                Administrador
                            </option>

                            <option value="SUPERVISOR">
                                Supervisor
                            </option>

                            <option value="SURVEYOR">
                                Encuestador
                            </option>
                        </select>
                    </div>
                )}

                {editing && !supervisorScope && (
                    <div className="user-management-role-note">
                        Puedes cambiar el rol de la cuenta.
                        La sede disponible dependerá del rol seleccionado.
                    </div>
                )}

                <div className="user-management-fields">
                    <div className="create-field">
                        <label htmlFor="managed-user-names">
                            Nombres
                        </label>

                        <input
                            id="managed-user-names"
                            name="names"
                            type="text"
                            value={form.names}
                            onChange={handleChange}
                            autoComplete="given-name"
                            disabled={loading}
                            required
                            maxLength={60}
                            pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+([ '\u2019-][A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*"
                            title="Ingresa únicamente letras, espacios, guiones o apóstrofes."
                            placeholder="Ej. María José"
                        />
                    </div>

                    <div className="create-field">
                        <label htmlFor="managed-user-surnames">
                            Apellidos
                        </label>

                        <input
                            id="managed-user-surnames"
                            name="surnames"
                            type="text"
                            value={form.surnames}
                            onChange={handleChange}
                            autoComplete="family-name"
                            disabled={loading}
                            required
                            maxLength={60}
                            pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+([ '\u2019-][A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*"
                            title="Ingresa únicamente letras, espacios, guiones o apóstrofes."
                            placeholder="Ej. Muñoz Pérez"
                        />
                    </div>

                    <div className="create-field user-management-full-width">
                        <label htmlFor="managed-user-email">
                            Correo electrónico
                        </label>

                        <input
                            id="managed-user-email"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
                            autoComplete="email"
                            disabled={loading}
                            required
                        />
                    </div>

                    {!supervisorScope && role !== "ADMIN" && (
                        <div className="create-field user-management-full-width">
                            <label htmlFor="managed-user-branch">
                                Sede {role === "SURVEYOR"
                                    ? "(obligatoria)"
                                    : "(opcional)"}
                            </label>

                            <select
                                id="managed-user-branch"
                                name="branchId"
                                value={form.branchId}
                                onChange={handleChange}
                                disabled={loading}
                                required={role === "SURVEYOR"}
                            >
                                {role === "SUPERVISOR" && (
                                    <option value="">
                                        Sin sede asignada
                                    </option>
                                )}

                                {availableBranches.map(branch => (
                                    <option
                                        key={branch.id}
                                        value={branch.id}
                                    >
                                        {branch.name} — {branch.campus}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {supervisorScope && (
                    <div className="user-management-role-note">
                        El encuestador se asociará automáticamente
                        a la sede que administra tu cuenta.
                    </div>
                )}

                {role === "ADMIN" && (
                    <div className="user-management-role-note">
                        Los administradores no necesitan una sede asignada.
                    </div>
                )}

                {error && (
                    <div className="create-error" role="alert">
                        {error}
                    </div>
                )}

                <div className="create-actions">
                    {onCancel && (
                        <button
                            type="button"
                            className="create-cancel"
                            onClick={onCancel}
                            disabled={loading}
                        >
                            Cancelar
                        </button>
                    )}

                    <button
                        type="submit"
                        className="create-submit"
                        disabled={loading}
                    >
                        {loading
                            ? "Guardando..."
                            : editing
                                ? "Guardar cambios"
                                : "Crear cuenta"}
                    </button>
                </div>
            </form>
        </section>
    );
}

export default UserManagementForm;