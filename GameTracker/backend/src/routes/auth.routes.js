const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { randomUUID } = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const pool = require("../config/db");
const { authenticate } = require("../middleware/auth.middleware");
const { getJwtSecret, hashTokenId } = require("../utils/jwt");

const router = express.Router();
const registroLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Demasiados intentos de registro. Intenta más tarde." }
});
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    // A successful sign-in should not consume the failed-attempt allowance.
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Demasiados intentos de inicio de sesión. Intenta más tarde." }
});

function validarCorreo(correo) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

function validarUrlWeb(valor) {
    try {
        const url = new URL(valor);
        return ["http:", "https:"].includes(url.protocol) &&
            !url.username &&
            !url.password;
    } catch (error) {
        return false;
    }
}

function obtenerConfiguracionJWT() {
    const expiresIn = process.env.JWT_EXPIRES_IN || "2h";
    const coincidencia = /^([1-9]\d*)(s|m|h|d)$/.exec(expiresIn);
    if (!coincidencia) {
        throw new Error("JWT_EXPIRES_IN no tiene un formato permitido");
    }

    const unidades = { s: 1, m: 60, h: 3600, d: 86400 };
    const segundos = Number(coincidencia[1]) * unidades[coincidencia[2]];
    if (!Number.isSafeInteger(segundos) || segundos > 86400) {
        throw new Error("JWT_EXPIRES_IN no puede superar 24 horas");
    }

    return {
        secret: getJwtSecret(),
        expiresIn
    };
}

function crearToken(usuario, configuracion) {
    return jwt.sign(
        {
            sub: usuario.id,
            rol: usuario.rol
        },
        configuracion.secret,
        {
            algorithm: "HS256",
            jwtid: randomUUID(),
            expiresIn: configuracion.expiresIn,
            issuer: "gametracker",
            audience: "gametracker-api"
        }
    );
}

async function revocarToken(req, conexion = pool) {
    await conexion.execute(
        "DELETE FROM tokens_revocados WHERE expira_en <= CURRENT_TIMESTAMP"
    );
    await conexion.execute(
        `INSERT INTO tokens_revocados (token_hash, usuario_id, expira_en)
         VALUES (?, ?, FROM_UNIXTIME(?))
         ON DUPLICATE KEY UPDATE expira_en = VALUES(expira_en)`,
        [hashTokenId(req.tokenId), req.usuario.id, req.tokenExp]
    );
}

function publicarUsuario(usuario) {
    return {
        id: usuario.id,
        nombre: usuario.nombre,
        nombre_usuario: usuario.nombre_usuario,
        correo: usuario.correo,
        foto_perfil: usuario.foto_perfil,
        banner_perfil: usuario.banner_perfil,
        biografia: usuario.biografia,
        rol: usuario.rol,
        estado: usuario.estado
    };
}

router.post("/registro", registroLimiter, async (req, res) => {
    const nombre = typeof req.body.nombre === "string" ? req.body.nombre.trim() : "";
    const nombreUsuario = typeof req.body.nombre_usuario === "string"
        ? req.body.nombre_usuario.trim()
        : "";
    const correo = typeof req.body.correo === "string"
        ? req.body.correo.trim().toLowerCase()
        : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!nombre || nombre.length > 100) {
        return res.status(400).json({
            error: "El nombre es obligatorio y debe tener como máximo 100 caracteres"
        });
    }

    if (!/^[a-zA-Z0-9_.-]{3,50}$/.test(nombreUsuario)) {
        return res.status(400).json({
            error: "El nombre de usuario debe tener entre 3 y 50 caracteres alfanuméricos"
        });
    }

    if (!validarCorreo(correo) || correo.length > 150) {
        return res.status(400).json({
            error: "El correo no tiene un formato válido"
        });
    }

    if (password.length < 8 || password.length > 72) {
        return res.status(400).json({
            error: "La contraseña debe tener entre 8 y 72 caracteres"
        });
    }

    let configuracionJWT;
    try {
        configuracionJWT = obtenerConfiguracionJWT();
    } catch (error) {
        return res.status(500).json({
            error: "Configuración de autenticación incompleta"
        });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 12);
        const [resultado] = await pool.execute(
            `INSERT INTO usuarios
             (rol_id, nombre, nombre_usuario, correo, password_hash)
             VALUES (?, ?, ?, ?, ?)`,
            [1, nombre, nombreUsuario, correo, passwordHash]
        );

        const [usuarios] = await pool.execute(
            `SELECT u.id, u.nombre, u.nombre_usuario, u.correo,
                    u.foto_perfil, u.banner_perfil, u.biografia,
                    u.estado, r.nombre AS rol
             FROM usuarios u
             JOIN roles r ON r.id = u.rol_id
             WHERE u.id = ?`,
            [resultado.insertId]
        );

        const usuario = usuarios[0];
        const token = crearToken(usuario, configuracionJWT);

        res.status(201).json({
            mensaje: "Usuario registrado correctamente",
            usuario: publicarUsuario(usuario),
            token
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                error: "El nombre de usuario o correo ya está registrado"
            });
        }

        console.error("Error al registrar usuario:", error.message);
        res.status(500).json({
            error: "No se pudo registrar el usuario"
        });
    }
});

router.post("/login", loginLimiter, async (req, res) => {
    const identificador = typeof req.body.identificador === "string"
        ? req.body.identificador.trim().toLowerCase()
        : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!identificador || !password) {
        return res.status(400).json({
            error: "Identificador y contraseña son obligatorios"
        });
    }

    let configuracionJWT;
    try {
        configuracionJWT = obtenerConfiguracionJWT();
    } catch (error) {
        return res.status(500).json({
            error: "Configuración de autenticación incompleta"
        });
    }

    try {
        const [usuarios] = await pool.execute(
            `SELECT u.id, u.nombre, u.nombre_usuario, u.correo,
                    u.password_hash, u.foto_perfil, u.banner_perfil, u.biografia,
                    u.estado, r.nombre AS rol
             FROM usuarios u
             JOIN roles r ON r.id = u.rol_id
             WHERE u.nombre_usuario = ? OR u.correo = ?
             LIMIT 1`,
            [identificador, identificador]
        );

        if (
            usuarios.length === 0 ||
            !(await bcrypt.compare(password, usuarios[0].password_hash))
        ) {
            return res.status(401).json({
                error: "Credenciales inválidas"
            });
        }

        if (usuarios[0].estado !== "activo") {
            return res.status(403).json({
                error: "La cuenta no está activa"
            });
        }

        await pool.execute(
            "UPDATE usuarios SET ultimo_acceso = CURRENT_TIMESTAMP WHERE id = ?",
            [usuarios[0].id]
        );

        const token = crearToken(usuarios[0], configuracionJWT);

        res.json({
            mensaje: "Inicio de sesión correcto",
            usuario: publicarUsuario(usuarios[0]),
            token
        });
    } catch (error) {
        console.error("Error al iniciar sesión:", error.message);
        res.status(500).json({
            error: "No se pudo iniciar sesión"
        });
    }
});

router.post("/logout", authenticate, async (req, res) => {
    try {
        await revocarToken(req);
        res.json({ mensaje: "Cierre de sesión realizado" });
    } catch (error) {
        console.error("Error al cerrar sesión:", error.message);
        res.status(500).json({ error: "No se pudo cerrar la sesión" });
    }
});

router.get("/perfil", authenticate, (req, res) => {
    res.json({
        usuario: publicarUsuario(req.usuario)
    });
});

router.patch("/perfil", authenticate, async (req, res) => {
    const nombre = typeof req.body.nombre === "string"
        ? req.body.nombre.trim()
        : undefined;
    const fotoPerfil = typeof req.body.foto_perfil === "string"
        ? req.body.foto_perfil.trim()
        : undefined;
    const bannerPerfil = typeof req.body.banner_perfil === "string"
        ? req.body.banner_perfil.trim()
        : undefined;
    const biografia = typeof req.body.biografia === "string"
        ? req.body.biografia.trim()
        : undefined;

    if (nombre !== undefined && (!nombre || nombre.length > 100)) {
        return res.status(400).json({
            error: "El nombre debe tener entre 1 y 100 caracteres"
        });
    }

    if (fotoPerfil !== undefined && fotoPerfil.length > 500) {
        return res.status(400).json({
            error: "La URL de foto de perfil no puede superar 500 caracteres"
        });
    }
    if (fotoPerfil && !validarUrlWeb(fotoPerfil)) {
        return res.status(400).json({
            error: "La foto de perfil debe usar una URL HTTP o HTTPS válida"
        });
    }
    if (bannerPerfil !== undefined && bannerPerfil.length > 500) {
        return res.status(400).json({ error: "La URL del banner no puede superar 500 caracteres" });
    }
    if (bannerPerfil && !validarUrlWeb(bannerPerfil)) {
        return res.status(400).json({ error: "El banner debe usar una URL HTTP o HTTPS válida" });
    }

    if (biografia !== undefined && biografia.length > 10000) {
        return res.status(400).json({
            error: "La biografía no puede superar 10000 caracteres"
        });
    }

    if (
        nombre === undefined &&
        fotoPerfil === undefined &&
        bannerPerfil === undefined &&
        biografia === undefined
    ) {
        return res.status(400).json({
            error: "No se proporcionaron cambios"
        });
    }

    try {
        await pool.execute(
            `UPDATE usuarios
             SET nombre = COALESCE(?, nombre),
                 foto_perfil = COALESCE(?, foto_perfil),
                 banner_perfil = COALESCE(?, banner_perfil),
                 biografia = COALESCE(?, biografia)
             WHERE id = ?`,
            [
                nombre ?? null,
                fotoPerfil ?? null,
                bannerPerfil ?? null,
                biografia ?? null,
                req.usuario.id
            ]
        );

        const [usuarios] = await pool.execute(
            `SELECT u.id, u.nombre, u.nombre_usuario, u.correo,
                    u.foto_perfil, u.banner_perfil, u.biografia,
                    u.estado, r.nombre AS rol
             FROM usuarios u
             JOIN roles r ON r.id = u.rol_id
             WHERE u.id = ?`,
            [req.usuario.id]
        );

        res.json({
            mensaje: "Perfil actualizado",
            usuario: publicarUsuario(usuarios[0])
        });
    } catch (error) {
        console.error("Error al actualizar perfil:", error.message);
        res.status(500).json({
            error: "No se pudo actualizar el perfil"
        });
    }
});

router.post(
    "/perfil/imagen/:tipo",
    authenticate,
    express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "5mb" }),
    async (req, res) => {
        const imageTypes = {
            "image/jpeg": { extension: "jpg", field: "foto_perfil" },
            "image/png": { extension: "png", field: "foto_perfil" },
            "image/webp": { extension: "webp", field: "foto_perfil" },
        };
        const type = req.params.tipo === "banner" ? "banner" : "foto";
        const contentType = req.get("Content-Type")?.split(";")[0].trim().toLowerCase();
        const imageType = imageTypes[contentType];
        const buffer = req.body;

        if (!Buffer.isBuffer(buffer) || buffer.length === 0 || buffer.length > 5 * 1024 * 1024 || !imageType) {
            return res.status(400).json({ error: "Selecciona una imagen JPG, PNG o WebP de hasta 5 MB" });
        }

        const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
        const isPng = buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
        const isWebp = buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
        if ((contentType === "image/jpeg" && !isJpeg) ||
            (contentType === "image/png" && !isPng) ||
            (contentType === "image/webp" && !isWebp)) {
            return res.status(400).json({ error: "El archivo no coincide con su tipo de imagen" });
        }

        const field = type === "banner" ? "banner_perfil" : imageType.field;
        const uploadDirectory = path.join(__dirname, "..", "..", "uploads", "profiles");
        const filename = `${req.usuario.id}-${randomUUID()}.${imageType.extension}`;
        const diskPath = path.join(uploadDirectory, filename);
        const publicPath = `/uploads/profile/${filename}`;

        try {
            await fs.mkdir(uploadDirectory, { recursive: true });
            await fs.writeFile(diskPath, buffer, { flag: "wx", mode: 0o644 });
            const [[previousImage]] = await pool.execute(
                `SELECT ${field} AS image_path FROM usuarios WHERE id = ?`,
                [req.usuario.id]
            );
            await pool.execute(`UPDATE usuarios SET ${field} = ? WHERE id = ?`, [publicPath, req.usuario.id]);
            if (previousImage?.image_path?.startsWith("/uploads/profile/")) {
                const previousDiskPath = path.join(uploadDirectory, path.basename(previousImage.image_path));
                if (path.dirname(previousDiskPath) === uploadDirectory) {
                    await fs.unlink(previousDiskPath).catch(() => {});
                }
            }
            const [usuarios] = await pool.execute(
                `SELECT u.id, u.nombre, u.nombre_usuario, u.correo,
                        u.foto_perfil, u.banner_perfil, u.biografia, u.estado,
                        r.nombre AS rol
                 FROM usuarios u JOIN roles r ON r.id = u.rol_id
                 WHERE u.id = ?`,
                [req.usuario.id]
            );
            res.json({ mensaje: "Imagen de perfil actualizada", usuario: publicarUsuario(usuarios[0]) });
        } catch (error) {
            await fs.unlink(diskPath).catch(() => {});
            console.error("Error al guardar imagen de perfil:", error.message);
            res.status(500).json({ error: "No se pudo guardar la imagen" });
        }
    }
);

router.patch("/cambiar-password", authenticate, async (req, res) => {
    const passwordActual = typeof req.body.password_actual === "string"
        ? req.body.password_actual
        : "";
    const passwordNueva = typeof req.body.password_nueva === "string"
        ? req.body.password_nueva
        : "";

    if (!passwordActual || passwordNueva.length < 8 || passwordNueva.length > 72) {
        return res.status(400).json({
            error: "La contraseña actual es obligatoria y la nueva debe tener entre 8 y 72 caracteres"
        });
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();
        const [usuarios] = await conexion.execute(
            "SELECT password_hash FROM usuarios WHERE id = ?",
            [req.usuario.id]
        );

        if (
            usuarios.length === 0 ||
            !(await bcrypt.compare(passwordActual, usuarios[0].password_hash))
        ) {
            await conexion.rollback();
            return res.status(401).json({
                error: "La contraseña actual no es correcta"
            });
        }

        const passwordHash = await bcrypt.hash(passwordNueva, 12);
        await conexion.execute(
            "UPDATE usuarios SET password_hash = ? WHERE id = ?",
            [passwordHash, req.usuario.id]
        );
        await revocarToken(req, conexion);
        await conexion.commit();

        res.json({
            mensaje: "Contraseña actualizada"
        });
    } catch (error) {
        if (conexion) {
            await conexion.rollback();
        }
        console.error("Error al cambiar contraseña:", error.message);
        res.status(500).json({
            error: "No se pudo cambiar la contraseña"
        });
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
});

module.exports = router;
