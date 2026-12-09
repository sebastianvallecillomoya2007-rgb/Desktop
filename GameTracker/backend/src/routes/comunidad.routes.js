const express = require("express");
const pool = require("../config/db");
const { authenticate, authorize } = require("../middleware/auth.middleware");

const router = express.Router();

const TIPOS_REACCION = [
    "me_gusta",
    "me_encanta",
    "divertido",
    "impresionante"
];
const TIPOS_REPORTE = ["usuario", "publicacion", "comentario", "grupo"];
const MOTIVOS_REPORTE = [
    "spam",
    "acoso",
    "contenido_inapropiado",
    "suplantacion",
    "otro"
];
const PRIVACIDADES = ["publica", "amigos", "privada"];

function enteroPositivo(valor) {
    return /^\d+$/.test(String(valor)) && Number(valor) > 0;
}

function texto(valor, maximo) {
    return typeof valor === "string" && valor.trim().length > 0 &&
        valor.trim().length <= maximo;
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

async function notificar(conexion, usuarioId, tipo, mensaje, referenciaId) {
    await conexion.execute(
        `INSERT INTO notificaciones
         (usuario_id, tipo, mensaje, referencia_id)
         VALUES (?, ?, ?, ?)`,
        [usuarioId, tipo, mensaje.slice(0, 500), referenciaId || null]
    );
}

async function estaBloqueado(conexion, usuarioA, usuarioB) {
    const [filas] = await conexion.execute(
        `SELECT 1 FROM bloqueos_usuarios
         WHERE (usuario_id = ? AND usuario_bloqueado_id = ?)
            OR (usuario_id = ? AND usuario_bloqueado_id = ?)
         LIMIT 1`,
        [usuarioA, usuarioB, usuarioB, usuarioA]
    );
    return filas.length > 0;
}

async function esAmigo(conexion, usuarioA, usuarioB) {
    const [filas] = await conexion.execute(
        `SELECT 1 FROM amistades
         WHERE estado = 'aceptada'
           AND ((usuario_id = ? AND amigo_id = ?)
             OR (usuario_id = ? AND amigo_id = ?))
         LIMIT 1`,
        [usuarioA, usuarioB, usuarioB, usuarioA]
    );
    return filas.length > 0;
}

async function esMiembroGrupo(conexion, grupoId, usuarioId) {
    const [filas] = await conexion.execute(
        `SELECT rol FROM grupo_usuarios
         WHERE grupo_id = ? AND usuario_id = ?`,
        [grupoId, usuarioId]
    );
    return filas[0] || null;
}

async function puedeVerPublicacion(conexion, publicacionId, usuarioId) {
    const [filas] = await conexion.execute(
        `SELECT p.id
         FROM publicaciones p
         LEFT JOIN grupo_publicaciones_links pg ON pg.publicacion_id = p.id
         LEFT JOIN grupos g ON g.id = pg.grupo_id
         WHERE p.id = ? AND (
             p.usuario_id = ?
             OR (pg.grupo_id IS NULL AND p.privacidad = 'publica')
             OR (pg.grupo_id IS NULL AND p.privacidad = 'amigos'
                 AND EXISTS (
                     SELECT 1 FROM amistades a
                     WHERE a.estado = 'aceptada'
                       AND ((a.usuario_id = p.usuario_id AND a.amigo_id = ?)
                         OR (a.usuario_id = ? AND a.amigo_id = p.usuario_id))
                 ))
             OR (pg.grupo_id IS NOT NULL AND (
                 g.privacidad = 'publico'
                 OR EXISTS (
                     SELECT 1 FROM grupo_usuarios gu
                     WHERE gu.grupo_id = pg.grupo_id AND gu.usuario_id = ?
                 )
             ))
         )
         AND NOT EXISTS (
             SELECT 1 FROM bloqueos_usuarios b
             WHERE (b.usuario_id = ? AND b.usuario_bloqueado_id = p.usuario_id)
                OR (b.usuario_id = p.usuario_id AND b.usuario_bloqueado_id = ?)
         )`,
        [
            publicacionId,
            usuarioId,
            usuarioId,
            usuarioId,
            usuarioId,
            usuarioId,
            usuarioId
        ]
    );
    return filas.length > 0;
}

router.use(authenticate);

router.get("/amistades", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT u.id, u.nombre, u.nombre_usuario, u.foto_perfil,
                    a.fecha_respuesta AS fecha_amistad
             FROM amistades a
             JOIN usuarios u ON u.id = CASE
                WHEN a.usuario_id = ? THEN a.amigo_id
                ELSE a.usuario_id
             END
             WHERE a.estado = 'aceptada'
               AND (a.usuario_id = ? OR a.amigo_id = ?)
             ORDER BY u.nombre_usuario`,
            [req.usuario.id, req.usuario.id, req.usuario.id]
        );
        res.json({ total: filas.length, amistades: filas });
    } catch (error) {
        console.error("Error al consultar amistades:", error.message);
        res.status(500).json({ error: "No se pudieron consultar las amistades" });
    }
});

router.get("/solicitudes", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT a.id, a.usuario_id AS remitente_id,
                    u.nombre_usuario AS remitente, u.nombre,
                    u.foto_perfil, a.fecha_solicitud
             FROM amistades a
             JOIN usuarios u ON u.id = a.usuario_id
             WHERE a.amigo_id = ? AND a.estado = 'pendiente'
             ORDER BY a.fecha_solicitud DESC`,
            [req.usuario.id]
        );
        res.json({ total: filas.length, solicitudes: filas });
    } catch (error) {
        console.error("Error al consultar solicitudes:", error.message);
        res.status(500).json({ error: "No se pudieron consultar las solicitudes" });
    }
});

router.post("/solicitudes", async (req, res) => {
    const receptorId = Number(req.body.usuario_id);
    if (!enteroPositivo(receptorId) || receptorId === req.usuario.id) {
        return res.status(400).json({ error: "El usuario destinatario no es válido" });
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();

        if (await estaBloqueado(conexion, req.usuario.id, receptorId)) {
            await conexion.rollback();
            return res.status(403).json({ error: "No se puede enviar la solicitud" });
        }

        const [destinatario] = await conexion.execute(
            "SELECT id FROM usuarios WHERE id = ? AND estado = 'activo'",
            [receptorId]
        );
        if (destinatario.length === 0) {
            await conexion.rollback();
            return res.status(404).json({ error: "Usuario no encontrado" });
        }

        const [existente] = await conexion.execute(
            `SELECT id, estado, usuario_id, amigo_id
             FROM amistades
             WHERE (usuario_id = ? AND amigo_id = ?)
                OR (usuario_id = ? AND amigo_id = ?)
             LIMIT 1`,
            [req.usuario.id, receptorId, receptorId, req.usuario.id]
        );

        if (existente.length > 0) {
            await conexion.rollback();
            return res.status(409).json({
                error: existente[0].estado === "aceptada"
                    ? "Ya son amigos"
                    : "Ya existe una solicitud entre estos usuarios"
            });
        }

        const [resultado] = await conexion.execute(
            `INSERT INTO amistades (usuario_id, amigo_id, estado)
             VALUES (?, ?, 'pendiente')`,
            [req.usuario.id, receptorId]
        );
        await notificar(
            conexion,
            receptorId,
            "amistad",
            `${req.usuario.nombre_usuario} te envió una solicitud de amistad`,
            resultado.insertId
        );
        await conexion.commit();

        res.status(201).json({
            mensaje: "Solicitud de amistad enviada",
            solicitud_id: resultado.insertId
        });
    } catch (error) {
        if (conexion) await conexion.rollback();
        console.error("Error al enviar solicitud:", error.message);
        res.status(500).json({ error: "No se pudo enviar la solicitud" });
    } finally {
        if (conexion) conexion.release();
    }
});

router.patch("/solicitudes/:id/:accion", async (req, res) => {
    if (!enteroPositivo(req.params.id) ||
        !["aceptar", "rechazar"].includes(req.params.accion)) {
        return res.status(400).json({ error: "Solicitud o acción no válida" });
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();
        const [solicitudes] = await conexion.execute(
            `SELECT id, usuario_id
             FROM amistades
             WHERE id = ? AND amigo_id = ? AND estado = 'pendiente'`,
            [req.params.id, req.usuario.id]
        );
        if (solicitudes.length === 0) {
            await conexion.rollback();
            return res.status(404).json({ error: "Solicitud no encontrada" });
        }

        const nuevoEstado = req.params.accion === "aceptar"
            ? "aceptada"
            : "rechazada";
        await conexion.execute(
            `UPDATE amistades SET estado = ?, fecha_respuesta = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [nuevoEstado, req.params.id]
        );
        if (nuevoEstado === "aceptada") {
            await notificar(
                conexion,
                solicitudes[0].usuario_id,
                "amistad",
                `${req.usuario.nombre_usuario} aceptó tu solicitud de amistad`,
                Number(req.params.id)
            );
        }
        await conexion.commit();
        res.json({ mensaje: `Solicitud ${nuevoEstado}` });
    } catch (error) {
        if (conexion) await conexion.rollback();
        console.error("Error al responder solicitud:", error.message);
        res.status(500).json({ error: "No se pudo responder la solicitud" });
    } finally {
        if (conexion) conexion.release();
    }
});

router.delete("/amistades/:usuarioId", async (req, res) => {
    if (!enteroPositivo(req.params.usuarioId)) {
        return res.status(400).json({ error: "El ID de usuario no es válido" });
    }
    try {
        const [resultado] = await pool.execute(
            `DELETE FROM amistades
             WHERE estado = 'aceptada'
               AND ((usuario_id = ? AND amigo_id = ?)
                 OR (usuario_id = ? AND amigo_id = ?))`,
            [req.usuario.id, req.params.usuarioId, req.params.usuarioId, req.usuario.id]
        );
        if (!resultado.affectedRows) {
            return res.status(404).json({ error: "Amistad no encontrada" });
        }
        res.json({ mensaje: "Amistad eliminada" });
    } catch (error) {
        console.error("Error al eliminar amistad:", error.message);
        res.status(500).json({ error: "No se pudo eliminar la amistad" });
    }
});

router.get("/bloqueos", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT u.id, u.nombre_usuario, u.nombre, u.foto_perfil,
                    b.fecha_bloqueo
             FROM bloqueos_usuarios b
             JOIN usuarios u ON u.id = b.usuario_bloqueado_id
             WHERE b.usuario_id = ?
             ORDER BY b.fecha_bloqueo DESC`,
            [req.usuario.id]
        );
        res.json({ total: filas.length, bloqueos: filas });
    } catch (error) {
        console.error("Error al consultar bloqueos:", error.message);
        res.status(500).json({ error: "No se pudieron consultar los bloqueos" });
    }
});

router.post("/bloqueos/:usuarioId", async (req, res) => {
    const usuarioId = Number(req.params.usuarioId);
    if (!enteroPositivo(usuarioId) || usuarioId === req.usuario.id) {
        return res.status(400).json({ error: "El usuario a bloquear no es válido" });
    }
    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();
        const [usuarios] = await conexion.execute(
            "SELECT id FROM usuarios WHERE id = ?",
            [usuarioId]
        );
        if (usuarios.length === 0) {
            await conexion.rollback();
            return res.status(404).json({ error: "Usuario no encontrado" });
        }

        await conexion.execute(
            `INSERT IGNORE INTO bloqueos_usuarios
             (usuario_id, usuario_bloqueado_id) VALUES (?, ?)`,
            [req.usuario.id, usuarioId]
        );
        await conexion.execute(
            `DELETE FROM amistades
             WHERE (usuario_id = ? AND amigo_id = ?)
                OR (usuario_id = ? AND amigo_id = ?)`,
            [req.usuario.id, usuarioId, usuarioId, req.usuario.id]
        );
        await conexion.commit();
        res.status(201).json({ mensaje: "Usuario bloqueado" });
    } catch (error) {
        if (conexion) await conexion.rollback();
        console.error("Error al bloquear usuario:", error.message);
        res.status(500).json({ error: "No se pudo bloquear al usuario" });
    } finally {
        if (conexion) conexion.release();
    }
});

router.delete("/bloqueos/:usuarioId", async (req, res) => {
    if (!enteroPositivo(req.params.usuarioId)) {
        return res.status(400).json({ error: "El ID de usuario no es válido" });
    }
    try {
        const [resultado] = await pool.execute(
            `DELETE FROM bloqueos_usuarios
             WHERE usuario_id = ? AND usuario_bloqueado_id = ?`,
            [req.usuario.id, req.params.usuarioId]
        );
        if (!resultado.affectedRows) {
            return res.status(404).json({ error: "Bloqueo no encontrado" });
        }
        res.json({ mensaje: "Usuario desbloqueado" });
    } catch (error) {
        console.error("Error al desbloquear usuario:", error.message);
        res.status(500).json({ error: "No se pudo desbloquear al usuario" });
    }
});

router.get("/publicaciones", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT p.id, p.usuario_id, p.contenido, p.imagen_url,
                    p.privacidad, p.fecha_publicacion, p.fecha_edicion,
                    u.nombre_usuario, u.nombre, u.foto_perfil,
                    pg.grupo_id, g.nombre AS grupo,
                    (SELECT COUNT(*) FROM comentarios c
                     WHERE c.publicacion_id = p.id) AS total_comentarios,
                    (SELECT COUNT(*) FROM reacciones r
                     WHERE r.publicacion_id = p.id) AS total_reacciones,
                    (SELECT r.tipo FROM reacciones r
                     WHERE r.publicacion_id = p.id
                       AND r.usuario_id = ?) AS mi_reaccion
             FROM publicaciones p
             JOIN usuarios u ON u.id = p.usuario_id
             LEFT JOIN grupo_publicaciones_links pg ON pg.publicacion_id = p.id
             LEFT JOIN grupos g ON g.id = pg.grupo_id
             WHERE (
                 p.usuario_id = ?
                 OR (pg.grupo_id IS NULL AND p.privacidad = 'publica')
                 OR (pg.grupo_id IS NULL AND p.privacidad = 'amigos'
                     AND EXISTS (
                         SELECT 1 FROM amistades a
                         WHERE a.estado = 'aceptada'
                           AND ((a.usuario_id = p.usuario_id AND a.amigo_id = ?)
                             OR (a.usuario_id = ? AND a.amigo_id = p.usuario_id))
                     ))
                 OR (pg.grupo_id IS NOT NULL AND (
                     g.privacidad = 'publico'
                     OR EXISTS (
                         SELECT 1 FROM grupo_usuarios gu
                         WHERE gu.grupo_id = pg.grupo_id
                           AND gu.usuario_id = ?
                     )
                 ))
             )
             AND NOT EXISTS (
                 SELECT 1 FROM bloqueos_usuarios b
                 WHERE (b.usuario_id = ? AND b.usuario_bloqueado_id = p.usuario_id)
                    OR (b.usuario_id = p.usuario_id AND b.usuario_bloqueado_id = ?)
             )
             ORDER BY p.fecha_publicacion DESC
             LIMIT 100`,
            [
                req.usuario.id,
                req.usuario.id,
                req.usuario.id,
                req.usuario.id,
                req.usuario.id,
                req.usuario.id,
                req.usuario.id
            ]
        );
        res.json({ total: filas.length, publicaciones: filas });
    } catch (error) {
        console.error("Error al consultar publicaciones:", error.message);
        res.status(500).json({ error: "No se pudieron consultar publicaciones" });
    }
});

router.post("/publicaciones", async (req, res) => {
    if (!texto(req.body.contenido, 10000)) {
        return res.status(400).json({ error: "El contenido es obligatorio" });
    }
    const privacidad = req.body.privacidad || "publica";
    if (!PRIVACIDADES.includes(privacidad)) {
        return res.status(400).json({ error: "Privacidad no válida" });
    }
    if (req.body.imagen_url !== undefined &&
        (typeof req.body.imagen_url !== "string" ||
         req.body.imagen_url.length > 500 ||
         !validarUrlWeb(req.body.imagen_url))) {
        return res.status(400).json({ error: "imagen_url no es válida" });
    }

    const grupoId = req.body.grupo_id === undefined
        ? null
        : Number(req.body.grupo_id);
    if (grupoId !== null && !enteroPositivo(grupoId)) {
        return res.status(400).json({ error: "El ID del grupo no es válido" });
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();
        if (grupoId !== null) {
            const miembro = await esMiembroGrupo(conexion, grupoId, req.usuario.id);
            if (!miembro) {
                await conexion.rollback();
                return res.status(403).json({ error: "Debes pertenecer al grupo" });
            }
        }

        const [resultado] = await conexion.execute(
            `INSERT INTO publicaciones
             (usuario_id, contenido, imagen_url, privacidad)
             VALUES (?, ?, ?, ?)`,
            [
                req.usuario.id,
                req.body.contenido.trim(),
                req.body.imagen_url || null,
                grupoId === null ? privacidad : "privada"
            ]
        );
        if (grupoId !== null) {
            await conexion.execute(
                `INSERT INTO grupo_publicaciones_links (grupo_id, publicacion_id)
                 VALUES (?, ?)`,
                [grupoId, resultado.insertId]
            );
        }
        await conexion.commit();
        res.status(201).json({
            mensaje: "Publicación creada",
            publicacion_id: resultado.insertId
        });
    } catch (error) {
        if (conexion) await conexion.rollback();
        console.error("Error al crear publicación:", error.message);
        res.status(500).json({ error: "No se pudo crear la publicación" });
    } finally {
        if (conexion) conexion.release();
    }
});

router.delete("/publicaciones/:id", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({ error: "ID de publicación no válido" });
    }
    try {
        const [resultado] = await pool.execute(
            `DELETE FROM publicaciones
             WHERE id = ? AND (usuario_id = ? OR ? = 'administrador')`,
            [req.params.id, req.usuario.id, req.usuario.rol]
        );
        if (!resultado.affectedRows) {
            return res.status(404).json({ error: "Publicación no encontrada" });
        }
        res.json({ mensaje: "Publicación eliminada" });
    } catch (error) {
        console.error("Error al eliminar publicación:", error.message);
        res.status(500).json({ error: "No se pudo eliminar la publicación" });
    }
});

router.get("/publicaciones/:id/comentarios", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({ error: "ID de publicación no válido" });
    }
    try {
        const [visibilidad] = await pool.execute(
            `SELECT p.id
             FROM publicaciones p
             LEFT JOIN grupo_publicaciones_links pg ON pg.publicacion_id = p.id
             LEFT JOIN grupos g ON g.id = pg.grupo_id
             WHERE p.id = ? AND (
                 p.usuario_id = ? OR p.privacidad = 'publica'
                 OR (p.privacidad = 'amigos' AND EXISTS (
                     SELECT 1 FROM amistades a WHERE a.estado='aceptada'
                       AND ((a.usuario_id=p.usuario_id AND a.amigo_id=?)
                         OR (a.usuario_id=? AND a.amigo_id=p.usuario_id))
                 ))
                 OR (pg.grupo_id IS NOT NULL AND (
                     g.privacidad='publico' OR EXISTS (
                         SELECT 1 FROM grupo_usuarios gu
                         WHERE gu.grupo_id=pg.grupo_id AND gu.usuario_id=?
                     )
                 ))
             )
             AND NOT EXISTS (
                 SELECT 1 FROM bloqueos_usuarios b
                 WHERE (b.usuario_id=? AND b.usuario_bloqueado_id=p.usuario_id)
                    OR (b.usuario_id=p.usuario_id AND b.usuario_bloqueado_id=?)
             )`,
            [
                req.params.id,
                req.usuario.id,
                req.usuario.id,
                req.usuario.id,
                req.usuario.id,
                req.usuario.id,
                req.usuario.id
            ]
        );
        if (visibilidad.length === 0) {
            return res.status(404).json({ error: "Publicación no encontrada" });
        }

        const [comentarios] = await pool.execute(
            `SELECT c.id, c.usuario_id, c.contenido, c.fecha_comentario,
                    u.nombre_usuario, u.nombre, u.foto_perfil
             FROM comentarios c
             JOIN usuarios u ON u.id = c.usuario_id
             WHERE c.publicacion_id = ?
             ORDER BY c.fecha_comentario ASC`,
            [req.params.id]
        );
        res.json({ total: comentarios.length, comentarios });
    } catch (error) {
        console.error("Error al consultar comentarios:", error.message);
        res.status(500).json({ error: "No se pudieron consultar comentarios" });
    }
});

router.post("/publicaciones/:id/comentarios", async (req, res) => {
    if (!enteroPositivo(req.params.id) || !texto(req.body.contenido, 5000)) {
        return res.status(400).json({ error: "Publicación o contenido no válido" });
    }
    try {
        const [publicaciones] = await pool.execute(
            "SELECT id, usuario_id FROM publicaciones WHERE id = ?",
            [req.params.id]
        );
        if (
            publicaciones.length === 0 ||
            !(await puedeVerPublicacion(pool, req.params.id, req.usuario.id))
        ) {
            return res.status(404).json({ error: "Publicación no encontrada" });
        }

        const [resultado] = await pool.execute(
            `INSERT INTO comentarios (publicacion_id, usuario_id, contenido)
             VALUES (?, ?, ?)`,
            [req.params.id, req.usuario.id, req.body.contenido.trim()]
        );
        if (publicaciones[0].usuario_id !== req.usuario.id) {
            await pool.execute(
                `INSERT INTO notificaciones
                 (usuario_id, tipo, mensaje, referencia_id)
                 VALUES (?, 'comentario', ?, ?)`,
                [
                    publicaciones[0].usuario_id,
                    `${req.usuario.nombre_usuario} comentó tu publicación`.slice(0, 500),
                    resultado.insertId
                ]
            );
        }
        res.status(201).json({
            mensaje: "Comentario publicado",
            comentario_id: resultado.insertId
        });
    } catch (error) {
        console.error("Error al crear comentario:", error.message);
        res.status(500).json({ error: "No se pudo publicar el comentario" });
    }
});

router.delete("/comentarios/:id", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({ error: "ID de comentario no válido" });
    }
    try {
        const [resultado] = await pool.execute(
            `DELETE FROM comentarios
             WHERE id = ? AND (usuario_id = ? OR ? = 'administrador')`,
            [req.params.id, req.usuario.id, req.usuario.rol]
        );
        if (!resultado.affectedRows) {
            return res.status(404).json({ error: "Comentario no encontrado" });
        }
        res.json({ mensaje: "Comentario eliminado" });
    } catch (error) {
        console.error("Error al eliminar comentario:", error.message);
        res.status(500).json({ error: "No se pudo eliminar el comentario" });
    }
});

router.put("/publicaciones/:id/reaccion", async (req, res) => {
    if (!enteroPositivo(req.params.id) || !TIPOS_REACCION.includes(req.body.tipo)) {
        return res.status(400).json({ error: "Publicación o reacción no válida" });
    }
    try {
        if (!(await puedeVerPublicacion(pool, req.params.id, req.usuario.id))) {
            return res.status(404).json({ error: "Publicación no encontrada" });
        }
        const [resultado] = await pool.execute(
            `INSERT INTO reacciones (publicacion_id, usuario_id, tipo)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE tipo = VALUES(tipo)`,
            [req.params.id, req.usuario.id, req.body.tipo]
        );
        res.json({ mensaje: "Reacción guardada", tipo: req.body.tipo });
    } catch (error) {
        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(404).json({ error: "Publicación no encontrada" });
        }
        console.error("Error al reaccionar:", error.message);
        res.status(500).json({ error: "No se pudo guardar la reacción" });
    }
});

router.delete("/publicaciones/:id/reaccion", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({ error: "ID de publicación no válido" });
    }
    try {
        await pool.execute(
            "DELETE FROM reacciones WHERE publicacion_id = ? AND usuario_id = ?",
            [req.params.id, req.usuario.id]
        );
        res.json({ mensaje: "Reacción eliminada" });
    } catch (error) {
        console.error("Error al eliminar reacción:", error.message);
        res.status(500).json({ error: "No se pudo eliminar la reacción" });
    }
});

router.get("/grupos", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT g.id, g.nombre, g.descripcion, g.imagen_url,
                    g.privacidad, g.fecha_creacion, g.creador_id,
                    COUNT(gu.usuario_id) AS miembros,
                    MAX(CASE WHEN gu.usuario_id = ? THEN 1 ELSE 0 END) AS soy_miembro
             FROM grupos g
             LEFT JOIN grupo_usuarios gu ON gu.grupo_id = g.id
             WHERE g.privacidad = 'publico'
                OR g.creador_id = ?
                OR EXISTS (SELECT 1 FROM grupo_usuarios m
                           WHERE m.grupo_id = g.id AND m.usuario_id = ?)
             GROUP BY g.id
             ORDER BY g.fecha_creacion DESC`,
            [req.usuario.id, req.usuario.id, req.usuario.id]
        );
        res.json({ total: filas.length, grupos: filas });
    } catch (error) {
        console.error("Error al consultar grupos:", error.message);
        res.status(500).json({ error: "No se pudieron consultar los grupos" });
    }
});

router.post("/grupos", async (req, res) => {
    if (!texto(req.body.nombre, 120)) {
        return res.status(400).json({ error: "El nombre del grupo es obligatorio" });
    }
    const privacidad = req.body.privacidad || "publico";
    if (!["publico", "privado"].includes(privacidad)) {
        return res.status(400).json({ error: "Privacidad no válida" });
    }
    if (req.body.imagen_url !== undefined &&
        (typeof req.body.imagen_url !== "string" ||
         req.body.imagen_url.length > 500 ||
         !validarUrlWeb(req.body.imagen_url))) {
        return res.status(400).json({ error: "imagen_url no es válida" });
    }
    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();
        const [grupo] = await conexion.execute(
            `INSERT INTO grupos (creador_id, nombre, descripcion, imagen_url, privacidad)
             VALUES (?, ?, ?, ?, ?)`,
            [
                req.usuario.id,
                req.body.nombre.trim(),
                typeof req.body.descripcion === "string" ? req.body.descripcion : null,
                typeof req.body.imagen_url === "string" ? req.body.imagen_url : null,
                privacidad
            ]
        );
        await conexion.execute(
            `INSERT INTO grupo_usuarios (grupo_id, usuario_id, rol)
             VALUES (?, ?, 'administrador')`,
            [grupo.insertId, req.usuario.id]
        );
        await conexion.commit();
        res.status(201).json({ mensaje: "Grupo creado", grupo_id: grupo.insertId });
    } catch (error) {
        if (conexion) await conexion.rollback();
        console.error("Error al crear grupo:", error.message);
        res.status(500).json({ error: "No se pudo crear el grupo" });
    } finally {
        if (conexion) conexion.release();
    }
});

router.post("/grupos/:id/unirse", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({ error: "ID de grupo no válido" });
    }
    try {
        const [grupos] = await pool.execute(
            "SELECT id, privacidad FROM grupos WHERE id = ?",
            [req.params.id]
        );
        if (grupos.length === 0) {
            return res.status(404).json({ error: "Grupo no encontrado" });
        }
        if (grupos[0].privacidad !== "publico") {
            return res.status(403).json({ error: "El grupo es privado" });
        }
        await pool.execute(
            `INSERT IGNORE INTO grupo_usuarios (grupo_id, usuario_id)
             VALUES (?, ?)`,
            [req.params.id, req.usuario.id]
        );
        res.status(201).json({ mensaje: "Te uniste al grupo" });
    } catch (error) {
        console.error("Error al unirse al grupo:", error.message);
        res.status(500).json({ error: "No se pudo unir al grupo" });
    }
});

router.get("/grupos/:id/miembros", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({ error: "ID de grupo no válido" });
    }
    try {
        const [grupos] = await pool.execute(
            "SELECT privacidad FROM grupos WHERE id = ?",
            [req.params.id]
        );
        if (grupos.length === 0) {
            return res.status(404).json({ error: "Grupo no encontrado" });
        }
        if (
            grupos[0].privacidad === "privado" &&
            !(await esMiembroGrupo(pool, req.params.id, req.usuario.id))
        ) {
            return res.status(404).json({ error: "Grupo no encontrado" });
        }

        const [miembros] = await pool.execute(
            `SELECT u.id, u.nombre_usuario, u.nombre, u.foto_perfil,
                    gu.rol, gu.fecha_union
             FROM grupo_usuarios gu
             JOIN usuarios u ON u.id = gu.usuario_id
             WHERE gu.grupo_id = ?
             ORDER BY FIELD(gu.rol, 'administrador', 'moderador', 'miembro'),
                      gu.fecha_union`,
            [req.params.id]
        );
        res.json({ total: miembros.length, miembros });
    } catch (error) {
        console.error("Error al consultar miembros:", error.message);
        res.status(500).json({ error: "No se pudieron consultar miembros" });
    }
});

router.patch("/grupos/:id/miembros/:usuarioId/rol", async (req, res) => {
    if (!enteroPositivo(req.params.id) ||
        !enteroPositivo(req.params.usuarioId) ||
        !["administrador", "moderador", "miembro"].includes(req.body.rol)) {
        return res.status(400).json({ error: "Datos de membresía no válidos" });
    }
    try {
        const [grupos] = await pool.execute(
            "SELECT creador_id FROM grupos WHERE id = ?",
            [req.params.id]
        );
        if (grupos.length === 0) {
            return res.status(404).json({ error: "Grupo no encontrado" });
        }
        if (grupos[0].creador_id !== req.usuario.id) {
            return res.status(403).json({
                error: "Solo el creador puede cambiar roles de miembros"
            });
        }

        const [resultado] = await pool.execute(
            `UPDATE grupo_usuarios SET rol = ?
             WHERE grupo_id = ? AND usuario_id = ?`,
            [req.body.rol, req.params.id, req.params.usuarioId]
        );
        if (!resultado.affectedRows) {
            return res.status(404).json({ error: "Miembro no encontrado" });
        }
        res.json({ mensaje: "Rol del miembro actualizado" });
    } catch (error) {
        console.error("Error al cambiar rol de miembro:", error.message);
        res.status(500).json({ error: "No se pudo actualizar el rol" });
    }
});

router.delete("/grupos/:id/miembros/:usuarioId", async (req, res) => {
    if (!enteroPositivo(req.params.id) || !enteroPositivo(req.params.usuarioId)) {
        return res.status(400).json({ error: "Datos de membresía no válidos" });
    }
    try {
        const [grupos] = await pool.execute(
            "SELECT creador_id FROM grupos WHERE id = ?",
            [req.params.id]
        );
        if (grupos.length === 0) {
            return res.status(404).json({ error: "Grupo no encontrado" });
        }
        const miembroSolicitante = await esMiembroGrupo(
            pool,
            req.params.id,
            req.usuario.id
        );
        if (!miembroSolicitante ||
            (req.usuario.id !== grupos[0].creador_id &&
             miembroSolicitante.rol !== "moderador" &&
             miembroSolicitante.rol !== "administrador")) {
            return res.status(403).json({
                error: "No tienes permiso para gestionar miembros"
            });
        }

        const miembroObjetivo = await esMiembroGrupo(
            pool,
            req.params.id,
            req.params.usuarioId
        );
        if (!miembroObjetivo) {
            return res.status(404).json({ error: "Miembro no encontrado" });
        }
        if (
            Number(req.params.usuarioId) === grupos[0].creador_id ||
            (miembroObjetivo.rol === "administrador" &&
             req.usuario.id !== grupos[0].creador_id)
        ) {
            return res.status(403).json({
                error: "No puedes eliminar a este administrador"
            });
        }

        await pool.execute(
            `DELETE FROM grupo_usuarios
             WHERE grupo_id = ? AND usuario_id = ?`,
            [req.params.id, req.params.usuarioId]
        );
        res.json({ mensaje: "Miembro eliminado del grupo" });
    } catch (error) {
        console.error("Error al eliminar miembro:", error.message);
        res.status(500).json({ error: "No se pudo eliminar al miembro" });
    }
});

router.delete("/grupos/:id/salir", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({ error: "ID de grupo no válido" });
    }
    try {
        const [miembros] = await pool.execute(
            `SELECT rol FROM grupo_usuarios
             WHERE grupo_id = ? AND usuario_id = ?`,
            [req.params.id, req.usuario.id]
        );
        if (miembros.length === 0) {
            return res.status(404).json({ error: "No eres miembro del grupo" });
        }
        if (miembros[0].rol === "administrador") {
            return res.status(409).json({
                error: "El administrador debe transferir el rol o eliminar el grupo"
            });
        }
        await pool.execute(
            "DELETE FROM grupo_usuarios WHERE grupo_id = ? AND usuario_id = ?",
            [req.params.id, req.usuario.id]
        );
        res.json({ mensaje: "Saliste del grupo" });
    } catch (error) {
        console.error("Error al salir del grupo:", error.message);
        res.status(500).json({ error: "No se pudo salir del grupo" });
    }
});

router.delete("/grupos/:id", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({ error: "ID de grupo no válido" });
    }
    try {
        const [resultado] = await pool.execute(
            "DELETE FROM grupos WHERE id = ? AND creador_id = ?",
            [req.params.id, req.usuario.id]
        );
        if (!resultado.affectedRows) {
            return res.status(404).json({ error: "Grupo no encontrado" });
        }
        res.json({ mensaje: "Grupo eliminado" });
    } catch (error) {
        console.error("Error al eliminar grupo:", error.message);
        res.status(500).json({ error: "No se pudo eliminar el grupo" });
    }
});

router.get("/notificaciones", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT id, tipo, mensaje, referencia_id, leida, fecha_creacion
             FROM notificaciones WHERE usuario_id = ?
             ORDER BY fecha_creacion DESC LIMIT 100`,
            [req.usuario.id]
        );
        res.json({ total: filas.length, notificaciones: filas });
    } catch (error) {
        console.error("Error al consultar notificaciones:", error.message);
        res.status(500).json({ error: "No se pudieron consultar notificaciones" });
    }
});

router.patch("/notificaciones/:id/leida", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({ error: "ID de notificación no válido" });
    }
    try {
        const [resultado] = await pool.execute(
            "UPDATE notificaciones SET leida = 1 WHERE id = ? AND usuario_id = ?",
            [req.params.id, req.usuario.id]
        );
        if (!resultado.affectedRows) {
            return res.status(404).json({ error: "Notificación no encontrada" });
        }
        res.json({ mensaje: "Notificación marcada como leída" });
    } catch (error) {
        console.error("Error al actualizar notificación:", error.message);
        res.status(500).json({ error: "No se pudo actualizar la notificación" });
    }
});

router.delete("/notificaciones/:id", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({ error: "ID de notificación no válido" });
    }
    try {
        const [resultado] = await pool.execute(
            "DELETE FROM notificaciones WHERE id = ? AND usuario_id = ?",
            [req.params.id, req.usuario.id]
        );
        if (!resultado.affectedRows) {
            return res.status(404).json({ error: "Notificación no encontrada" });
        }
        res.json({ mensaje: "Notificación eliminada" });
    } catch (error) {
        console.error("Error al eliminar notificación:", error.message);
        res.status(500).json({ error: "No se pudo eliminar la notificación" });
    }
});

router.post("/reportes", async (req, res) => {
    const tipo = req.body.tipo_contenido;
    const contenidoId = Number(req.body.contenido_id);
    const motivo = typeof req.body.motivo === "string"
        ? req.body.motivo.trim()
        : "";
    if (!TIPOS_REPORTE.includes(tipo) ||
        !enteroPositivo(contenidoId) ||
        !MOTIVOS_REPORTE.includes(motivo)) {
        return res.status(400).json({ error: "Datos del reporte no válidos" });
    }
    if (req.body.descripcion !== undefined &&
        typeof req.body.descripcion !== "string") {
        return res.status(400).json({ error: "La descripción debe ser texto" });
    }
    try {
        const tablasContenido = {
            usuario: "usuarios",
            publicacion: "publicaciones",
            comentario: "comentarios",
            grupo: "grupos"
        };
        const tablaContenido = tablasContenido[tipo];
        const [contenido] = await pool.execute(
            `SELECT id FROM ${tablaContenido} WHERE id = ?`,
            [contenidoId]
        );
        if (contenido.length === 0) {
            return res.status(404).json({ error: "El contenido reportado no existe" });
        }

        const [resultado] = await pool.execute(
            `INSERT INTO reportes
             (usuario_reporta_id, usuario_reportado_id, tipo_contenido,
              contenido_id, motivo, descripcion)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.usuario.id,
                tipo === "usuario" ? contenidoId : null,
                tipo,
                contenidoId,
                motivo,
                req.body.descripcion || null
            ]
        );
        res.status(201).json({
            mensaje: "Reporte enviado",
            reporte_id: resultado.insertId
        });
    } catch (error) {
        console.error("Error al crear reporte:", error.message);
        res.status(500).json({ error: "No se pudo enviar el reporte" });
    }
});

router.get("/reportes", authorize("administrador"), async (req, res) => {
    const estadosValidos = ["pendiente", "en_revision", "resuelto", "rechazado"];
    if (req.query.estado && !estadosValidos.includes(req.query.estado)) {
        return res.status(400).json({ error: "Estado de reporte no válido" });
    }
    try {
        const estado = req.query.estado;
        const [filas] = await pool.execute(
            `SELECT r.*, u.nombre_usuario AS reportante
             FROM reportes r
             JOIN usuarios u ON u.id = r.usuario_reporta_id
             WHERE (? IS NULL OR r.estado = ?)
             ORDER BY r.fecha_reporte DESC LIMIT 200`,
            [estado || null, estado || null]
        );
        res.json({ total: filas.length, reportes: filas });
    } catch (error) {
        console.error("Error al consultar reportes:", error.message);
        res.status(500).json({ error: "No se pudieron consultar reportes" });
    }
});

router.patch("/reportes/:id", authorize("administrador"), async (req, res) => {
    if (!enteroPositivo(req.params.id) ||
        !["en_revision", "resuelto", "rechazado"].includes(req.body.estado)) {
        return res.status(400).json({ error: "Estado o ID de reporte no válido" });
    }
    try {
        const [resultado] = await pool.execute(
            `UPDATE reportes
             SET estado = ?, administrador_id = ?, resolucion = ?,
                 fecha_resolucion = CASE
                    WHEN ? IN ('resuelto', 'rechazado') THEN CURRENT_TIMESTAMP
                    ELSE NULL
                 END
             WHERE id = ?`,
            [
                req.body.estado,
                req.usuario.id,
                typeof req.body.resolucion === "string" ? req.body.resolucion : null,
                req.body.estado,
                req.params.id
            ]
        );
        if (!resultado.affectedRows) {
            return res.status(404).json({ error: "Reporte no encontrado" });
        }
        res.json({ mensaje: "Reporte actualizado" });
    } catch (error) {
        console.error("Error al moderar reporte:", error.message);
        res.status(500).json({ error: "No se pudo actualizar el reporte" });
    }
});

module.exports = router;
