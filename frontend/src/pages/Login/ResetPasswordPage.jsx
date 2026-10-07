import {
    useState
} from "react";

import {
    useNavigate,
    useSearchParams
} from "react-router-dom";

import Header from "../../components/Header";
import Footer from "../../components/Footer";

import {
    resetPassword
} from "../../services/authService";

import "./Login.css";


function ResetPasswordPage() {

    const navigate =
        useNavigate();

    const [searchParams] =
        useSearchParams();

    const token =
        searchParams.get("token");

    const [password, setPassword] =
        useState("");

    const [confirmPassword, setConfirmPassword] =
        useState("");

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");


    async function handleSubmit(e) {

        e.preventDefault();

        setError("");
        setSuccess("");


        if (!token) {

            setError(
                "El enlace de recuperación no es válido."
            );

            return;
        }


        if (
            password.length < 8
        ) {

            setError(
                "La contraseña debe tener al menos 8 caracteres."
            );

            return;
        }


        if (
            password !== confirmPassword
        ) {

            setError(
                "Las contraseñas no coinciden."
            );

            return;
        }


        try {

            setLoading(true);

            const result =
                await resetPassword(
                    token,
                    password
                );

            setSuccess(
                result.message
            );

        } catch (error) {

            setError(
                error.message
            );

        } finally {

            setLoading(false);

        }

    }


    return (
        <>
            <Header />

            <main className="login-page">

                <section className="login-card">

                    <div className="login-brand">
                        <div className="login-logo-icon">
                            $
                        </div>

                        <span>Pulso.</span>
                    </div>

                    <div className="login-heading">

                        <span className="login-eyebrow">
                            SEGURIDAD
                        </span>

                        <h1>
                            Nueva contraseña
                        </h1>

                        <p>
                            Define una nueva contraseña
                            para tu cuenta.
                        </p>

                    </div>


                    <form
                        className="login-form"
                        onSubmit={handleSubmit}
                    >

                        <div className="login-field">

                            <label>
                                Nueva contraseña
                            </label>

                            <input
                                type="password"
                                value={password}
                                onChange={(e) =>
                                    setPassword(
                                        e.target.value
                                    )
                                }
                            />

                        </div>


                        <div className="login-field">

                            <label>
                                Confirmar contraseña
                            </label>

                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(
                                        e.target.value
                                    )
                                }
                            />

                        </div>


                        {error && (
                            <div className="login-error">
                                {error}
                            </div>
                        )}


                        {success && (
                            <div className="create-success">
                                {success}
                            </div>
                        )}


                        <button
                            type="submit"
                            className="login-submit"
                            disabled={loading}
                        >
                            {loading
                                ? "Guardando..."
                                : "Cambiar contraseña"
                            }
                        </button>


                        {success && (

                            <button
                                type="button"
                                className="login-forgot-button"
                                onClick={() =>
                                    navigate("/login")
                                }
                            >
                                Ir al inicio de sesión
                            </button>

                        )}

                    </form>

                </section>

            </main>

            <Footer />
        </>
    );

}


export default ResetPasswordPage;