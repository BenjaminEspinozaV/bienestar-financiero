import {
    useState
} from "react";

import {
    useNavigate
} from "react-router-dom";

import Header from "../../components/Header";
import Footer from "../../components/Footer";

import {
    forgotPassword
} from "../../services/authService";

import "./Login.css";


function ForgotPasswordPage() {

    const navigate =
        useNavigate();

    const [email, setEmail] =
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

        if (!email.trim()) {

            setError(
                "Ingresa tu correo electrónico."
            );

            return;
        }

        try {

            setLoading(true);

            const result =
                await forgotPassword(
                    email.trim()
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
                            RECUPERACIÓN DE CUENTA
                        </span>

                        <h1>
                            Recuperar contraseña
                        </h1>

                        <p>
                            Introduce tu correo y
                            te enviaremos un enlace
                            para cambiar tu contraseña.
                        </p>

                    </div>


                    <form
                        className="login-form"
                        onSubmit={handleSubmit}
                    >

                        <div className="login-field">

                            <label>
                                Correo electrónico
                            </label>

                            <input
                                type="email"
                                value={email}
                                onChange={(e) =>
                                    setEmail(
                                        e.target.value
                                    )
                                }
                                placeholder="correo@ejemplo.com"
                                disabled={loading}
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
                                ? "Enviando..."
                                : "Enviar enlace"
                            }
                        </button>


                        <button
                            type="button"
                            className="login-forgot-button"
                            onClick={() =>
                                navigate("/login")
                            }
                        >
                            Volver al inicio de sesión
                        </button>

                    </form>

                </section>

            </main>

            <Footer />
        </>
    );

}


export default ForgotPasswordPage;