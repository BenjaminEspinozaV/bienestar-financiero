
import {
    useState
} from "react";

import {
    useNavigate
} from "react-router-dom";

import {
    login
} from "../../services/authService";


function LoginForm() {

    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);


    function handleChange(e) {

        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    }


    async function handleSubmit(e) {

        e.preventDefault();

        setError("");

        if (
            !form.email.trim() ||
            !form.password
        ) {

            setError(
                "Completa todos los campos."
            );

            return;
        }

        try {

            setLoading(true);

            const data = await login(
                form.email.trim(),
                form.password
            );

            if (
                !data.token ||
                !data.user
            ) {

                throw new Error(
                    "La respuesta del servidor no contiene una sesión válida."
                );
            }

            const role = String(
                data.user.role || ""
            ).toUpperCase();

            if (
                ![
                    "ADMIN",
                    "SUPERVISOR",
                    "SURVEYOR"
                ].includes(role)
            ) {

                throw new Error(
                    "El rol del usuario no es válido."
                );
            }

            localStorage.setItem(
                "token",
                data.token
            );

            localStorage.setItem(
                "user",
                JSON.stringify(data.user)
            );

            navigate(
                "/user-dashboard",
                {
                    replace: true
                }
            );

        } catch (error) {

            console.error(error);

            localStorage.removeItem("token");
            localStorage.removeItem("user");

            setError(
                error.message ||
                "No se pudo iniciar sesión."
            );

        } finally {

            setLoading(false);
        }
    }


    return (

        <form
            id="login-form"
            name="login-form"
            data-testid="login-form"
            className="login-form"
            onSubmit={handleSubmit}
        >

            <div className="login-field">

                <label htmlFor="email">
                    Correo electrónico
                </label>

                <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="correo@ejemplo.com"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    disabled={loading}
                />

            </div>


            <div className="login-field">

                <label htmlFor="password">
                    Contraseña
                </label>

                <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    disabled={loading}
                />

            </div>


            <div className="login-forgot">

                <button
                    id="forgot-password"
                    name="forgot-password"
                    type="button"
                    onClick={() =>
                        navigate("/forgot-password")
                    }
                >
                    ¿Olvidaste tu contraseña?
                </button>

            </div>


            {error && (

                <div
                    id="login-error"
                    className="login-error"
                    role="alert"
                >
                    {error}
                </div>

            )}


            <button
                id="login-submit"
                name="login-submit"
                data-testid="login-submit"
                className="login-submit"
                type="submit"
                disabled={loading}
            >

                {loading
                    ? "Iniciando sesión..."
                    : "Iniciar sesión"
                }

            </button>

        </form>
    );
}


export default LoginForm;
