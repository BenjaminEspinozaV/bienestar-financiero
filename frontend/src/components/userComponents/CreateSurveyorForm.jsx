import {
    useState
} from "react";

import {
    createSurveyor
} from "../../services/userService";


function CreateSurveyorForm({
    onSuccess,
    onCancel
}) {

    const [form, setForm] =
        useState({
            names: "",
            surnames: "",
            email: ""
        });

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");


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
                await createSurveyor({

                    names:
                        form.names.trim(),

                    surnames:
                        form.surnames.trim(),

                    email:
                        form.email.trim()

                });

            setSuccess(
                response.message
            );

            setForm({
                names: "",
                surnames: "",
                email: ""
            });

            if (onSuccess) {
                onSuccess();
            }

        } catch (error) {

            console.error(error);

            setError(
                error.message ||
                "No se pudo crear el encuestador."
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
                        Crear encuestador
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

                    <label>
                        Nombres
                    </label>

                    <input
                        name="names"
                        type="text"
                        value={form.names}
                        onChange={handleChange}
                        placeholder="Juan Carlos"
                        disabled={loading}
                    />

                </div>


                <div className="create-field">

                    <label>
                        Apellidos
                    </label>

                    <input
                        name="surnames"
                        type="text"
                        value={form.surnames}
                        onChange={handleChange}
                        placeholder="Pérez López"
                        disabled={loading}
                    />

                </div>


                <div className="create-field">

                    <label>
                        Correo electrónico
                    </label>

                    <input
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="correo@ejemplo.com"
                        disabled={loading}
                    />

                </div>


                <div className="create-info">

                    El encuestador será asociado
                    automáticamente a la sede que
                    administra este supervisor.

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
                            : "Crear encuestador"
                        }
                    </button>

                </div>

            </form>

        </section>

    );

}


export default CreateSurveyorForm;