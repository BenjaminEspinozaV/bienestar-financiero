function requireRole(...allowedRoles) {

    return (req, res, next) => {

        if (!req.user) {

            return res.status(401).json({
                message: "Usuario no autenticado"
            });

        }


        const userRole =
            String(req.user.role).toUpperCase();


        const allowed =
            allowedRoles
                .map(
                    role =>
                        String(role).toUpperCase()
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


module.exports = {
    requireRole
};