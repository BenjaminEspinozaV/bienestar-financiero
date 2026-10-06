const jwt = require("jsonwebtoken");
const userModel = require("../models/user");

/*
 * =========================================
 * VERIFICAR JWT + USUARIO ACTUAL
 * =========================================
 *
 * El JWT solamente identifica al usuario.
 *
 * Los datos importantes como:
 *
 * - role
 * - status
 * - branchId
 *
 * se obtienen nuevamente desde la base de datos.
 *
 * Esto evita que un JWT antiguo conserve
 * información vieja del usuario.
 *
 * =========================================
 */

async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    /*
     * =====================================
     * TOKEN OBLIGATORIO
     * =====================================
     */
    if (!authHeader) {
      return res.status(401).json({
        message: "Token requerido",
      });
    }

    /*
     * =====================================
     * FORMATO BEARER
     * =====================================
     */
    const parts = authHeader.split(" ");
    const type = parts[0];
    const token = parts[1];

    if (type !== "Bearer" || !token) {
      return res.status(401).json({
        message: "Formato de token inválido",
      });
    }

    /*
     * =====================================
     * JWT_SECRET
     * =====================================
     */
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET no está configurado.");

      return res.status(500).json({
        message: "Error de configuración del servidor",
      });
    }

    /*
     * =====================================
     * VERIFICAR JWT
     * =====================================
     */
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    /*
     * =====================================
     * VALIDAR ID DEL JWT
     * =====================================
     */
    if (!decoded || !decoded.id) {
      return res.status(401).json({
        message: "Sesión inválida",
      });
    }

    /*
     * =====================================
     * BUSCAR USUARIO ACTUAL
     *
     * IMPORTANTE:
     *
     * NO usamos decoded.role.
     *
     * Consultamos nuevamente MySQL.
     * =====================================
     */
    const user = await userModel.getUserById(decoded.id);

    /*
     * =====================================
     * USUARIO YA NO EXISTE
     * =====================================
     */
    if (!user) {
      return res.status(401).json({
        message: "La sesión ya no es válida",
      });
    }

    /*
     * =====================================
     * USUARIO INACTIVO
     * =====================================
     */
    if (String(user.status) !== "1") {
      return res.status(403).json({
        message: "El usuario está inactivo",
      });
    }

    /*
     * =====================================
     * NORMALIZAR ROL ACTUAL
     * =====================================
     */
    const role = String(user.role || "").toUpperCase();

    /*
     * =====================================
     * RECONSTRUIR req.user
     *
     * Estos datos son los actuales
     * de la base de datos.
     * =====================================
     */
    req.user = {
      id: user.id,
      names: user.names,
      surnames: user.surnames,
      role: role,
      email: user.email,
      status: user.status,
      branchId: user.branchId ?? null,
      branchName: user.branchName ?? null,
      branchCampus: user.branchCampus ?? null,
    };

    /*
     * =====================================
     * CONTINUAR
     * =====================================
     */
    next();
  } catch (error) {
    console.error("Error autenticando token:", error.name);

    /*
     * JWT EXPIRADO
     */
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Token expirado",
      });
    }

    /*
     * JWT INVÁLIDO
     */
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        message: "Token inválido o expirado",
      });
    }

    /*
     * ERROR DE BASE DE DATOS
     */
    return res.status(500).json({
      message: "No se pudo validar la sesión",
    });
  }
}

/*
 * =========================================
 * VERIFICAR ROL
 * =========================================
 *
 * Aquí req.user.role ya viene de MySQL,
 * no del JWT.
 *
 * =========================================
 */

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Usuario no autenticado",
      });
    }

    const userRole = String(req.user.role || "").toUpperCase();

    const normalizedAllowedRoles = allowedRoles.map((role) =>
      String(role).toUpperCase()
    );

    const allowed = normalizedAllowedRoles.includes(userRole);

    if (!allowed) {
      return res.status(403).json({
        message: "No tienes permisos para realizar esta acción",
      });
    }

    next();
  };
}

module.exports = {
  authenticateToken,
  requireRole,
};