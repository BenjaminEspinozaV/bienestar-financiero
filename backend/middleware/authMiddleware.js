const jwt = require("jsonwebtoken");


/*
    Verificar JWT
*/

function authenticateToken(req, res, next) {

    try {

        const authHeader =
            req.headers.authorization;


        if (!authHeader) {

            return res.status(401).json({
                message:
                    "Token requerido"
            });

        }


        const [type, token] =
            authHeader.split(" ");


        if (
            type !== "Bearer" ||
            !token
        ) {

            return res.status(401).json({
                message:
                    "Formato de token inválido"
            });

        }


        const decoded =
            jwt.verify(
                token,
                process.env.JWT_SECRET
            );


        req.user =
            decoded;


        next();

    } catch (error) {

        return res.status(401).json({
            message:
                "Token inválido o expirado"
        });

    }
}


/*
    Verificar rol
*/

function requireRole(
    ...allowedRoles
) {

    return (req, res, next) => {

        if (!req.user) {

            return res.status(401).json({
                message:
                    "Usuario no autenticado"
            });

        }


        const userRole =
            String(req.user.role)
                .toUpperCase();


        const allowed =
            allowedRoles
                .map(
                    role =>
                        String(role)
                            .toUpperCase()
                )
                .includes(userRole);


        if (!allowed) {

            return res.status(403).json({
                message:
                    "No tienes permisos para realizar esta acción"
            });

        }


        next();

    };
}


/*
    Exportar ambos
*/

module.exports = {
    authenticateToken,
    requireRole
};