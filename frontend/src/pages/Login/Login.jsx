 
import LoginForm from "../../components/loginComponents/loginForm.jsx";
import "./Login.css";

import Header from "../../components/Header";
import Footer from "../../components/Footer";

function LoginPage() {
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
                            OBSERVATORIO DE BIENESTAR FINANCIERO
                        </span>

                        <h1>Bienvenido</h1>

                        <p>
                            Inicia sesión para acceder al sistema.
                        </p>
                    </div>

                    <LoginForm />

                </section>
            </main>

            <Footer />
        </>
    );
}

export default LoginPage;
 