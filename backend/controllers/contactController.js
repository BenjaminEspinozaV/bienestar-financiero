const transporter =
    require("../config/mailer");


async function sendContactMessage(req, res) {

    try {

        const {
            nombre,
            correo,
            institucion,
            mensaje
        } = req.body;


        if (
            !nombre ||
            !correo ||
            !mensaje
        ) {

            return res.status(400).json({
                message:
                    "Nombre, correo y mensaje son obligatorios"
            });
        }


        const cleanNombre =
            String(nombre).trim();

        const cleanCorreo =
            String(correo)
                .trim()
                .toLowerCase();

        const cleanInstitucion =
            institucion
                ? String(institucion).trim()
                : "No especificada";

        const cleanMensaje =
            String(mensaje).trim();


        await transporter.sendMail({
            from: process.env.SMTP_FROM,

            to: "observatorio.pulso@univalle.edu",

            replyTo: cleanCorreo,

            subject: "Nueva consulta - Observatorio de Bienestar Financiero",

            text: `
                    Nueva consulta recibida desde el sitio web.

                    Nombre:
                    ${cleanNombre}

                    Correo:
                    ${cleanCorreo}

                    Institución:
                    ${cleanInstitucion}

                    Mensaje:
                    ${cleanMensaje}

                    --------------------------------
                    Observatorio de Bienestar Financiero
            `
        });


        return res.status(200).json({

            message:
                "Consulta enviada correctamente"

        });


    } catch (error) {

        console.error(
            "Error al enviar consulta de contacto:",
            error
        );


        return res.status(500).json({

            message:
                "No se pudo enviar la consulta"

        });

    }

}


module.exports = {
    sendContactMessage
};