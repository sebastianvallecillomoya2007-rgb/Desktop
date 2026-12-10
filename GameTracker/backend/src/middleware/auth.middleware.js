const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { getJwtSecret, hashTokenId } = require("../utils/jwt");

function getBearerToken(req) {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
        return null;
    }

    return authorization.slice(7).trim();
}

async function authenticate(req, res, next) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({
            error: "Se requiere autenticación"
        });
    }

    let secret;
    try {
        secret = getJwtSecret();
    } catch (error) {
        return res.status(500).json({
            error: "Configuración de autenticación incompleta"
        });
    }

    try {
        const payload = jwt.verify(token, secret, {
            issuer: "gametracker",
            audience: "gametracker-api",
            algorithms: ["HS256"]
        });
        if (
            !payload.jti ||
            !Number.isSafeInteger(Number(payload.sub)) ||
            Number(payload.sub) <= 0 ||
            !Number.isSafeInteger(payload.exp)
        ) {
            return res.status(401).json({
                error: "Token inválido o expirado"
            });
        }

        const [revocados] = await pool.execute(
            `SELECT 1 FROM tokens_revocados
             WHERE token_hash = ? AND expira_en > CURRENT_TIMESTAMP`,
            [hashTokenId(payload.jti)]
        );
        if (revocados.length > 0) {
            return res.status(401).json({
                error: "Token revocado"
            });
        }

        const [usuarios] = await pool.execute(
            `SELECT u.id, u.rol_id, u.nombre, u.nombre_usuario, u.correo,
                    u.foto_perfil, u.banner_perfil, u.biografia,
                    u.estado, r.nombre AS rol
             FROM usuarios u
             JOIN roles r ON r.id = u.rol_id
             WHERE u.id = ?`,
            [payload.sub]
        );

        if (usuarios.length === 0) {
            return res.status(401).json({
                error: "Usuario no válido"
            });
        }

        if (usuarios[0].estado !== "activo") {
            return res.status(403).json({
                error: "La cuenta no está activa"
            });
        }

        req.usuario = usuarios[0];
        req.tokenId = payload.jti;
        req.tokenExp = payload.exp;
        next();
    } catch (error) {
        if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
            return res.status(401).json({
                error: "Token inválido o expirado"
            });
        }

        console.error("Error al autenticar:", error.message);
        return res.status(500).json({
            error: "No se pudo autenticar al usuario"
        });
    }
}

function authorize(...rolesPermitidos) {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({
                error: "Se requiere autenticación"
            });
        }

        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({
                error: "No tiene permisos para realizar esta acción"
            });
        }

        next();
    };
}

function authorizePermission(permiso) {
    return async (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({
                error: "Se requiere autenticación"
            });
        }

        try {
            const [permisos] = await pool.execute(
                `SELECT 1
                 FROM rol_permisos rp
                 JOIN permisos p ON p.id = rp.permiso_id
                 JOIN usuarios u ON u.rol_id = rp.rol_id
                 WHERE u.id = ? AND p.nombre = ?
                 LIMIT 1`,
                [req.usuario.id, permiso]
            );

            if (permisos.length === 0) {
                return res.status(403).json({
                    error: "No tiene el permiso requerido"
                });
            }

            next();
        } catch (error) {
            console.error("Error al verificar permiso:", error.message);
            return res.status(500).json({
                error: "No se pudo verificar el permiso"
            });
        }
    };
}

module.exports = {
    authenticate,
    authorize,
    authorizePermission
};
