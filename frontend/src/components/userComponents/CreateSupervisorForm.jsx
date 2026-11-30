import {
    useState
} from "react";

import {
    createSupervisor
} from "../../services/userService";


function isActiveBranch(branch) {
    return String(branch.status) === "1";
}


function CreateSupervisorForm({
    branches = [],
    onSuccess,
    onCancel
}) {

    const [form, setForm] =
        useState({
            names: "",
            surnames: "",
            email: "",
            branchId: ""
        });


    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");


    const availableBranches =
        branches.filter(
            branch =>
                isActiveBranch(branch)
        );


    function handleChange(e) {

        setForm({
            ...form,
            [e.target.name]:
                e.target.value
        });
    }


    async function handleSubmit(e) {

        e.preventDefault();

        setError("");
        setSuccess("");


        if (
            !form.names.trim() ||
            !form.surnames.trim() ||
            !form.email.trim()
        ) {

            setError(
                "Completa todos los campos."
            );

            return;
        }


        try {

            setLoading(true);


            const response =
                await createSupervisor({

                    names:
                        form.names.trim(),

                    surnames:
                        form.surnames.trim(),

                    email:
                        form.email.trim(),

                    branchId:
                        form.branchId
                            ? Number(form.branchId)
                            : null

                });


            setSuccess(
                response.message
            );


            setForm({
                names: "",
                surnames: "",
                email: "",
                branchId: ""
            });


            if (onSuccess) {
                onSuccess();
            }

        } catch (error) {

            console.error(error);

            setError(
                error.message ||
                "No se pudo crear el supervisor."
            );

        } finally {

            setLoading(false);
        }
    }


    return (

        <section className="create-supervisor">

            <div className="create-supervisor-header">

                <div>

                    <span className="create-supervisor-eyebrow">
                        NUEVO USUARIO
                    </span>

                    <h2>
                        Crear supervisor
                    </h2>

                    <p>
                        Se generará una contraseña
                        automáticamente y será enviada
                        al correo electrónico.
                    </p>

                </div>


                <button
                    type="button"
                    className="create-supervisor-close"
                    onClick={onCancel}
                    disabled={loading}
                >
                    ×
                </button>

            </div>


            <form
                className="create-supervisor-form"
                onSubmit={handleSubmit}
            >

                <div className="create-field">

                    <label htmlFor="names">
                        Nombres
                    </label>

                    <input
                        id="names"
                        name="names"
                        type="text"
                        value={form.names}
                        onChange={handleChange}
                        placeholder="Juan Carlos"
                        disabled={loading}
                    />

                </div>


                <div className="create-field">

                    <label htmlFor="surnames">
                        Apellidos
                    </label>

                    <input
                        id="surnames"
                        name="surnames"
                        type="text"
                        value={form.surnames}
                        onChange={handleChange}
                        placeholder="Pérez López"
                        disabled={loading}
                    />

                </div>


                <div className="create-field">

                    <label htmlFor="email">
                        Correo electrónico
                    </label>

                    <input
                        id="email"
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="correo@ejemplo.com"
                        disabled={loading}
                    />

                </div>


                <div className="create-field">

                    <label htmlFor="branchId">
                        Sede
                    </label>

                    <select
                        id="branchId"
                        name="branchId"
                        value={form.branchId}
                        onChange={handleChange}
                        disabled={loading}
                    >

                        <option value="">
                            Sin sede
                        </option>

                        {availableBranches.map(
                            branch => (
                                <option
                                    key={branch.id}
                                    value={branch.id}
                                >
                                    {branch.name} — {branch.campus}
                                </option>
                            )
                        )}

                    </select>

                </div>


                <div className="create-info">
                    La sede se guarda directamente
                    en branchId del supervisor.
                    Puedes cambiarla posteriormente.
                </div>


                {error && (
                    <div className="create-error">
                        {error}
                    </div>
                )}


                {success && (
                    <div className="create-success">
                        {success}
                    </div>
                )}


                <div className="create-actions">

                    <button
                        type="button"
                        className="create-cancel"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Cancelar
                    </button>


                    <button
                        type="submit"
                        className="create-submit"
                        disabled={loading}
                    >
                        {loading
                            ? "Creando..."
                            : "Crear supervisor"
                        }
                    </button>

                </div>

            </form>

        </section>
    );
}


export default CreateSupervisorForm;