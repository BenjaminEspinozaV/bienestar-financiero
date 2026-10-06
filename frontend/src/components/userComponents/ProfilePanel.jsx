import {
    useEffect,
    useState
} from "react";

import {
    getCurrentUser,
    changePassword
} from "../../services/userService";


function ProfilePanel() {

    const [user, setUser] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");

    const [passwords, setPasswords] =
        useState({

            currentPassword: "",
            newPassword: "",
            confirmPassword: ""

        });


    useEffect(() => {

        async function loadProfile() {

            try {

                const data =
                    await getCurrentUser();

                setUser(data);

                localStorage.setItem(
                    "user",
                    JSON.stringify(data)
                );

            } catch (error) {

                setError(
                    error.message ||
                    "No se pudo cargar el perfil."
                );

            } finally {

                setLoading(false);

            }

        }

        loadProfile();

    }, []);


    function handlePasswordChange(e) {

        setPasswords({

            ...passwords,

            [e.target.name]:
                e.target.value

        });

    }


    async function handleSubmit(e) {

        e.preventDefault();

        setError("");
        setSuccess("");

        if (
            !passwords.currentPassword ||
            !passwords.newPassword ||
            !passwords.confirmPassword
        ) {

            setError(
                "Completa todos los campos."
            );

            return;
        }


        if (
            passwords.newPassword.length < 8
        ) {

            setError(
                "La nueva contraseña debe tener al menos 8 caracteres."
            );

            return;
        }


        if (
            passwords.newPassword !==
            passwords.confirmPassword
        ) {

            setError(
                "Las nuevas contraseñas no coinciden."
            );

            return;
        }


        try {

            await changePassword(
                passwords.currentPassword,
                passwords.newPassword
            );

            setSuccess(
                "Contraseña actualizada correctamente."
            );

            setPasswords({

                currentPassword: "",
                newPassword: "",
                confirmPassword: ""

            });

        } catch (error) {

            setError(
                error.message ||
                "No se pudo cambiar la contraseña."
            );

        }

    }


    if (loading) {

        return (
            <section className="profile-section">
                <p className="dashboard-loading">
                    Cargando perfil...
                </p>
            </section>
        );

    }


    return (

        <section className="profile-section">

            <span className="dashboard-eyebrow">
                MI CUENTA
            </span>

            <h2>
                Mi perfil
            </h2>

            <p className="profile-description">
                Consulta tus datos personales
                y modifica tu contraseña.
            </p>


            {error && (
                <div className="dashboard-error">
                    {error}
                </div>
            )}


            {success && (
                <div className="create-success">
                    {success}
                </div>
            )}


            {user && (

                <div className="profile-grid">

                    <div className="profile-card">

                        <span className="profile-label">
                            NOMBRES
                        </span>

                        <strong>
                            {user.names}
                        </strong>

                    </div>


                    <div className="profile-card">

                        <span className="profile-label">
                            APELLIDOS
                        </span>

                        <strong>
                            {user.surnames}
                        </strong>

                    </div>


                    <div className="profile-card">

                        <span className="profile-label">
                            CORREO
                        </span>

                        <strong>
                            {user.email}
                        </strong>

                    </div>


                    <div className="profile-card">

                        <span className="profile-label">
                            ROL
                        </span>

                        <strong>
                            {user.role}
                        </strong>

                    </div>


                    <div className="profile-card">

                        <span className="profile-label">
                            ESTADO
                        </span>

                        <strong>
                            {String(user.status) === "1"
                                ? "Activo"
                                : "Inactivo"
                            }
                        </strong>

                    </div>


                    {user.branchName && (

                        <div className="profile-card">

                            <span className="profile-label">
                                SEDE
                            </span>

                            <strong>
                                {user.branchName}
                            </strong>

                        </div>

                    )}

                </div>

            )}


            <div className="profile-password">

                <span className="dashboard-eyebrow">
                    SEGURIDAD
                </span>

                <h3>
                    Cambiar contraseña
                </h3>

                <form
                    onSubmit={handleSubmit}
                    className="profile-password-form"
                >

                    <div className="create-field">

                        <label>
                            Contraseña actual
                        </label>

                        <input
                            type="password"
                            name="currentPassword"
                            value={
                                passwords.currentPassword
                            }
                            onChange={
                                handlePasswordChange
                            }
                        />

                    </div>


                    <div className="create-field">

                        <label>
                            Nueva contraseña
                        </label>

                        <input
                            type="password"
                            name="newPassword"
                            value={
                                passwords.newPassword
                            }
                            onChange={
                                handlePasswordChange
                            }
                        />

                    </div>


                    <div className="create-field">

                        <label>
                            Confirmar nueva contraseña
                        </label>

                        <input
                            type="password"
                            name="confirmPassword"
                            value={
                                passwords.confirmPassword
                            }
                            onChange={
                                handlePasswordChange
                            }
                        />

                    </div>


                    <button
                        type="submit"
                        className="create-submit"
                    >
                        Cambiar contraseña
                    </button>

                </form>

            </div>

        </section>

    );

}


export default ProfilePanel;