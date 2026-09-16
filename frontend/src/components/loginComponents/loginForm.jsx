import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { login } from "../../services/authService";


function LoginForm() {

    const navigate = useNavigate();


    const [form, setForm] = useState({
        email: "",
        password: ""
    });


    const [error, setError] = useState("");

    const [loading, setLoading] =
        useState(false);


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
            !form.email ||
            !form.password
        ) {

            setError(
                "Completa todos los campos."
            );

            return;
        }


        try {

            setLoading(true);


            const data =
                await login(
                    form.email,
                    form.password
                );


            localStorage.setItem(
                "token",
                data.token
            );


            localStorage.setItem(
                "user",
                JSON.stringify(data.user)
            );


            if (
                data.user.role === "ADMIN"
            ) {

                navigate("/admin");

            } else if (
                data.user.role === "SUPERVISOR"
            ) {

                navigate("/supervisor");

            }

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);
        }
    }


    return (

        <form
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
                />

            </div>


            <div className="login-forgot">

                <button
                    type="button"
                >
                    ¿Olvidaste tu contraseña?
                </button>

            </div>


            {error && (

                <div className="login-error">
                    {error}
                </div>

            )}


            <button
                className="login-submit"
                type="submit"
                disabled={loading}
            >

                {loading
                    ? "Iniciando sesión..."
                    : "Iniciar sesión"}

            </button>

        </form>
    );
}


export default LoginForm;