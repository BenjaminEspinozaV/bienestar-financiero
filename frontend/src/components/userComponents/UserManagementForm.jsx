
import {
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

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
    const panelRef = useRef(null);
    const namesRef = useRef(null);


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
        namesRef.current?.focus({ preventScroll: true });
        panelRef.current?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            block: "start"
        });
    }, [user, defaultRole, supervisorScope]);


    // ACTUALIZAR FORMULARIO AL CAMBIAR DE USUARIO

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

    }, [
        user,
        defaultRole,
        supervisorScope
    ]);


    const role = supervisorScope
        ? "SURVEYOR"
        : String(form.role).toUpperCase();


    // SEDES DISPONIBLES

    const availableBranches = useMemo(

        () => branches.filter(branch =>
            String(branch.status) === "1" ||
            Number(branch.id) === Number(user?.branchId)
        ),

        [branches, user]
    );


    // CAMBIOS EN LOS CAMPOS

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


    // GUARDAR USUARIO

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

        // TC 56: VALIDAR CAMPOS OBLIGATORIOS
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

        // TC 57: VALIDAR FORMATO DEL CORREO

        const emailRegex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(payload.email)) {

            setError(
                "Ingresa un correo electrónico válido."
            );

            return;
        }


        // VALIDAR SEDE OBLIGATORIA PARA ENCUESTADORES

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

            console.error(requestError);

            setError(
                requestError.message ||
                "No se pudo guardar el usuario."
            );

        } finally {

            setLoading(false);
        }
    }


    return (

        <section
            ref={panelRef}
            id="user-management-panel"
            className="user-management-form-panel"
        >

            {/* ENCABEZADO */}

            <div className="user-management-form-heading">

                <div>

                    <span className="dashboard-eyebrow">

                        {editing
                            ? "EDITAR CUENTA"
                            : "NUEVA CUENTA"
                        }

                    </span>


                    <h2 id="user-management-heading">

                        {editing
                            ? "Editar usuario"
                            : supervisorScope
                                ? "Crear encuestador"
                                : "Crear usuario"
                        }

                    </h2>


                    <p>

                        {editing
                            ? "Actualiza los datos y el rol de la cuenta."
                            : "Las credenciales iniciales se enviarán al correo registrado."
                        }

                    </p>

                </div>


                {onCancel && (

                    <button
                        id="user-management-close"
                        name="user-management-close"
                        type="button"
                        className="user-management-close"
                        onClick={onCancel}
                        disabled={loading}
                        aria-label="Cerrar formulario"
                    >
                        ×
                    </button>

                )}

            </div>


            {/* FORMULARIO */}

            <form
                id="user-management-form"
                name="user-management-form"
                data-testid="user-management-form"
                className="user-management-form"
                onSubmit={handleSubmit}
                noValidate
            >


                {/* ROL */}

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


                    {/* NOMBRES */}

                    <div className="create-field">

                        <label htmlFor="managed-user-names">
                            Nombres
                        </label>


                        <input
                            ref={namesRef}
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


                    {/* APELLIDOS */}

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


                    {/* CORREO ELECTRÓNICO */}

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
                            placeholder="correo@ejemplo.com"
                            disabled={loading}
                            required
                        />

                    </div>


                    {/* SEDE */}

                    {!supervisorScope && role !== "ADMIN" && (

                        <div className="create-field user-management-full-width">

                            <label htmlFor="managed-user-branch">

                                Sede {role === "SURVEYOR"
                                    ? "(obligatoria)"
                                    : "(opcional)"
                                }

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


                {/* INFORMACIÓN DEL ENCUESTADOR */}

                {supervisorScope && (

                    <div className="user-management-role-note">

                        El encuestador se asociará automáticamente
                        a la sede que administra tu cuenta.

                    </div>

                )}


                {/* INFORMACIÓN DEL ADMINISTRADOR */}

                {role === "ADMIN" && (

                    <div className="user-management-role-note">

                        Los administradores no necesitan una sede asignada.

                    </div>

                )}


                {/* MENSAJE DE ERROR */}

                {error && (

                    <div
                        id="user-management-error"
                        data-testid="user-management-error"
                        className="create-error"
                        role="alert"
                    >
                        {error}
                    </div>

                )}


                {/* BOTONES */}

                <div className="create-actions">

                    {onCancel && (

                        <button
                            id="user-management-cancel"
                            name="user-management-cancel"
                            type="button"
                            className="create-cancel"
                            onClick={onCancel}
                            disabled={loading}
                        >
                            Cancelar
                        </button>

                    )}


                    <button
                        id="user-management-submit"
                        name="user-management-submit"
                        data-testid="user-management-submit"
                        type="submit"
                        className="create-submit"
                        disabled={loading}
                    >

                        {loading
                            ? "Guardando..."
                            : editing
                                ? "Guardar cambios"
                                : "Crear cuenta"
                        }

                    </button>

                </div>

            </form>

        </section>
    );
}


export default UserManagementForm;
