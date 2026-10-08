import React, {
    useState
} from "react";

import API_URL from "../../services/api";



function ContactSection() {

    const [contactForm, setContactForm] =
        useState({

            nombre: "",
            correo: "",
            institucion: "",
            mensaje: ""

        });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {

        const {
            name,
            value
        } = e.target;

        setContactForm({

            ...contactForm,

            [name]: value

        });
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        setMessage("");
        setError("");

        if (
            !contactForm.nombre.trim() ||
            !contactForm.correo.trim() ||
            !contactForm.mensaje.trim()
        ) {

            setError(
                "Completa todos los campos obligatorios."
            );

            return;

        }

        setLoading(true);

        try {

            const response = await fetch(
                `${API_URL}/contact`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify(
                            contactForm
                        )
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "No se pudo enviar la consulta"
                );
            }

            setMessage(
                "Consulta enviada correctamente. Nos pondremos en contacto contigo."
            );

            setContactForm({
                nombre: "",
                correo: "",
                institucion: "",
                mensaje: ""
            });

        } catch (error) {
            console.error(
                "Error al enviar consulta:",
                error
            );

            setError(
                "No se pudo enviar la consulta. Intenta nuevamente."
            );

        } finally {
            setLoading(false);
        }

    };

    return (
        <section className="about-section">

            <h2 className="font-serif section-title">
                Contacto
            </h2>

            <div className="contact-grid">

                <div className="about-card contact-form-wrapper">

                    <div className="contact-info-list">

                        <div className="contact-item">

                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >

                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />

                                <circle
                                    cx="12"
                                    cy="10"
                                    r="3"
                                />

                            </svg>

                            <span>
                                Av. América Oeste #123,
                                Campus Tiquipaya
                                Cochabamba
                            </span>

                        </div>

                        <div className="contact-item">

                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >

                                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />

                                <polyline points="22,6 12,13 2,6" />

                            </svg>

                            <span>
                                observatorio.pulso@univalle.edu
                            </span>

                        </div>

                        <div className="contact-item">

                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >

                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 1 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 1 2.81.7A2 2 0 0 1 22 16.92z" />

                            </svg>

                            <span>
                                +591 (4) 4313000 · Ext. 2480
                            </span>

                        </div>

                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="contact-form"
                    >

                        <div className="form-group-about">

                            <label>

                                NOMBRE COMPLETO

                                <span className="req">
                                    *
                                </span>

                            </label>

                            <input
                                type="text"
                                name="nombre"
                                value={
                                    contactForm.nombre
                                }
                                onChange={
                                    handleChange
                                }
                                placeholder="Tu nombre"
                                maxLength={100}
                                required
                            />

                        </div>

                        <div className="form-group-about">

                            <label>

                                CORREO ELECTRÓNICO

                                <span className="req">
                                    *
                                </span>

                            </label>

                            <input
                                type="email"
                                name="correo"
                                value={
                                    contactForm.correo
                                }
                                onChange={
                                    handleChange
                                }
                                placeholder="tu@email.com"
                                maxLength={150}
                                required
                            />

                        </div>

                        <div className="form-group-about">

                            <label>
                                INSTITUCIÓN
                            </label>



                            <input
                                type="text"
                                name="institucion"
                                value={
                                    contactForm.institucion
                                }
                                onChange={
                                    handleChange
                                }
                                placeholder="Opcional"
                                maxLength={150}
                            />

                        </div>

                        <div className="form-group-about">

                            <label>
                                MENSAJE

                                <span className="req">
                                    *
                                </span>

                            </label>

                            <textarea
                                name="mensaje"
                                value={
                                    contactForm.mensaje
                                }
                                onChange={
                                    handleChange
                                }
                                placeholder="¿En qué podemos ayudarte?"
                                rows="4"
                                maxLength={1000}
                                required
                            />

                        </div>

                        <button
                            type="submit"
                            className="btn-cyan"
                            disabled={loading}
                        >

                            {loading
                                ? "Enviando..."
                                : "Enviar consulta"}

                        </button>

                        {message && (

                            <p className="contact-success">
                                {message}
                            </p>

                        )}

                        {error && (

                            <p className="contact-error">
                                {error}
                            </p>

                        )}

                    </form>

                </div>

                <div className="about-card alliances-wrapper">

                    <h4 className="cyan-label">
                        ALIANZAS ESTRATÉGICAS
                    </h4>

                    <p className="alliances-desc">

                        Trabajamos con organismos
                        multilaterales, banca nacional
                        y centros de investigación
                        internacionales. Escribinos si
                        querés proponer una colaboración.

                    </p>

                    <div className="alliances-links-grid">

                        <a
                            href="https://www.asfi.gob.bo/"
                            className="alliance-link"
                        >
                            ASFI
                        </a>

                        <a
                            href="https://www.bcb.gob.bo/"
                            className="alliance-link"
                        >
                            BCB
                        </a>

                        <a
                            href="https://www.ine.gob.bo/"
                            className="alliance-link"
                        >
                            INE
                        </a>

                        <a
                            href="https://datos.bancomundial.org/pais/bolivia"
                            className="alliance-link"
                        >
                            Banco Mundial
                        </a>

                        <a
                            href="https://www.univalle.edu/"
                            className="alliance-link"
                        >
                            Univalle
                        </a>

                        <a
                            href="https://www.cepal.org/es"
                            className="alliance-link"
                        >
                            CEPAL
                        </a>

                    </div>
                </div>

            </div>

        </section>

    );

}



export default ContactSection;

