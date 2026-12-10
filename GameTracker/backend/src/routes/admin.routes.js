const express = require("express");
const pool = require("../config/db");
const {
    authenticate,
    authorizePermission,
    authorize
} = require("../middleware/auth.middleware");

const router = express.Router();

function enteroPositivo(valor) {
    return /^\d+$/.test(String(valor)) && Number(valor) > 0;
}

async function registrarActividad(conexion, usuarioId, accion, descripcion, ip) {
    await conexion.execute(
        `INSERT INTO historial_actividad
         (usuario_id, accion, descripcion, direccion_ip)
         VALUES (?, ?, ?, ?)`,
        [usuarioId, accion, descripcion, ip || null]
    );
}

router.use(authenticate, authorize("administrador"));

router.get(
    "/resumen",
    authorizePermission("gestionar_usuarios"),
    async (req, res) => {
        try {
            const [[usuarios]] = await pool.execute(
                `SELECT COUNT(*) AS total_usuarios,
                        COALESCE(SUM(estado = 'activo'), 0) AS usuarios_activos
                 FROM usuarios`
            );
            const [[reportes]] = await pool.execute(
                "SELECT COUNT(*) AS reportes_pendientes FROM reportes WHERE estado = 'pendiente'"
            );
            const [[juegos]] = await pool.execute(
                "SELECT COUNT(*) AS total_juegos FROM videojuegos"
            );
            res.json({
                total_usuarios: Number(usuarios.total_usuarios),
                usuarios_activos: Number(usuarios.usuarios_activos),
                reportes_pendientes: Number(reportes.reportes_pendientes),
                total_juegos: Number(juegos.total_juegos)
            });
        } catch (error) {
            console.error("Error al consultar el resumen administrativo:", error.message);
            res.status(500).json({ error: "No se pudo cargar el resumen administrativo" });
        }
    }
);

router.get(
    "/usuarios",
    authorizePermission("gestionar_usuarios"),
    async (req, res) => {
        const pagina = enteroPositivo(req.query.pagina)
            ? Number(req.query.pagina)
            : 1;
        const limite = Math.min(
            enteroPositivo(req.query.limite) ? Number(req.query.limite) : 25,
            100
        );
        const condiciones = [];
        const parametros = [];

        if (typeof req.query.buscar === "string" && req.query.buscar.trim()) {
            const buscar = `%${req.query.buscar.trim()}%`;
            condiciones.push(
                "(u.nombre LIKE ? OR u.nombre_usuario LIKE ? OR u.correo LIKE ?)"
            );
            parametros.push(buscar, buscar, buscar);
        }
        if (["activo", "inactivo", "bloqueado"].includes(req.query.estado)) {
            condiciones.push("u.estado = ?");
            parametros.push(req.query.estado);
        }
        if (enteroPositivo(req.query.rol_id)) {
            condiciones.push("u.rol_id = ?");
            parametros.push(Number(req.query.rol_id));
        }

        const where = condiciones.length
            ? `WHERE ${condiciones.join(" AND ")}`
            : "";
        try {
            const [total] = await pool.execute(
                `SELECT COUNT(*) AS total
                 FROM usuarios u ${where}`,
                parametros
            );
            const [usuarios] = await pool.execute(
                `SELECT u.id, u.nombre, u.nombre_usuario, u.correo,
                        u.foto_perfil, u.biografia, u.estado,
                        u.fecha_registro, u.ultimo_acceso,
                        u.rol_id, r.nombre AS rol
                 FROM usuarios u
                 JOIN roles r ON r.id = u.rol_id
                 ${where}
                 ORDER BY u.fecha_registro DESC, u.id DESC
                 LIMIT ? OFFSET ?`,
                [...parametros, limite, (pagina - 1) * limite]
            );
            res.json({
                pagina,
                limite,
                total: total[0].total,
                paginas: Math.ceil(total[0].total / limite),
                usuarios
            });
        } catch (error) {
            console.error("Error al consultar usuarios:", error.message);
            res.status(500).json({ error: "No se pudieron consultar usuarios" });
        }
    }
);

router.get(
    "/usuarios/:id",
    authorizePermission("gestionar_usuarios"),
    async (req, res) => {
        if (!enteroPositivo(req.params.id)) {
            return res.status(400).json({ error: "ID de usuario no válido" });
        }
        try {
            const [usuarios] = await pool.execute(
                `SELECT u.id, u.nombre, u.nombre_usuario, u.correo,
                        u.foto_perfil, u.biografia, u.estado,
                        u.fecha_registro, u.ultimo_acceso, u.rol_id,
                        r.nombre AS rol
                 FROM usuarios u
                 JOIN roles r ON r.id = u.rol_id
                 WHERE u.id = ?`,
                [req.params.id]
            );
            if (usuarios.length === 0) {
                return res.status(404).json({ error: "Usuario no encontrado" });
            }
            res.json({ usuario: usuarios[0] });
        } catch (error) {
            console.error("Error al consultar usuario:", error.message);
            res.status(500).json({ error: "No se pudo consultar el usuario" });
        }
    }
);

router.patch(
    "/usuarios/:id/estado",
    authorizePermission("gestionar_usuarios"),
    async (req, res) => {
        if (!enteroPositivo(req.params.id) ||
            !["activo", "inactivo", "bloqueado"].includes(req.body.estado)) {
            return res.status(400).json({
                error: "ID o estado de usuario no válido"
            });
        }
        const usuarioId = Number(req.params.id);
        if (usuarioId === req.usuario.id && req.body.estado !== "activo") {
            return res.status(409).json({
                error: "No puedes desactivar o bloquear tu propia cuenta"
            });
        }

        let conexion;
        try {
            conexion = await pool.getConnection();
            await conexion.beginTransaction();
            await conexion.query("SELECT id FROM roles FOR UPDATE");
            const [usuarios] = await conexion.execute(
                `SELECT u.id, u.estado, r.nombre AS rol
                 FROM usuarios u
                 JOIN roles r ON r.id = u.rol_id
                 WHERE u.id = ? FOR UPDATE`,
                [usuarioId]
            );
            if (usuarios.length === 0) {
                await conexion.rollback();
                return res.status(404).json({ error: "Usuario no encontrado" });
            }

            if (
                usuarios[0].rol === "administrador" &&
                req.body.estado !== "activo"
            ) {
                const [administradores] = await conexion.execute(
                    `SELECT COUNT(*) AS total
                     FROM usuarios u
                     JOIN roles r ON r.id = u.rol_id
                     WHERE r.nombre = 'administrador'
                       AND u.estado = 'activo' AND u.id <> ?`,
                    [usuarioId]
                );
                if (administradores[0].total === 0) {
                    await conexion.rollback();
                    return res.status(409).json({
                        error: "No se puede desactivar al último administrador activo"
                    });
                }
            }

            await conexion.execute(
                "UPDATE usuarios SET estado = ? WHERE id = ?",
                [req.body.estado, usuarioId]
            );
            await registrarActividad(
                conexion,
                req.usuario.id,
                "cambio_estado_usuario",
                `Se cambió el estado del usuario ${usuarioId} a ${req.body.estado}`,
                req.ip
            );
            await conexion.commit();
            res.json({ mensaje: "Estado de usuario actualizado" });
        } catch (error) {
            if (conexion) await conexion.rollback();
            console.error("Error al cambiar estado:", error.message);
            res.status(500).json({ error: "No se pudo actualizar el estado" });
        } finally {
            if (conexion) conexion.release();
        }
    }
);

router.patch(
    "/usuarios/:id/rol",
    authorizePermission("gestionar_roles"),
    async (req, res) => {
        if (!enteroPositivo(req.params.id) ||
            !enteroPositivo(req.body.rol_id)) {
            return res.status(400).json({ error: "ID de usuario o rol no válido" });
        }
        const usuarioId = Number(req.params.id);
        const rolId = Number(req.body.rol_id);
        if (usuarioId === req.usuario.id && rolId !== req.usuario.rol_id) {
            return res.status(409).json({
                error: "No puedes cambiar tu propio rol"
            });
        }

        let conexion;
        try {
            conexion = await pool.getConnection();
            await conexion.beginTransaction();
            await conexion.query("SELECT id FROM roles FOR UPDATE");
            const [roles] = await conexion.execute(
                "SELECT id, nombre FROM roles WHERE id = ?",
                [rolId]
            );
            const [usuarios] = await conexion.execute(
                `SELECT u.id, u.rol_id, u.estado, r.nombre AS rol
                 FROM usuarios u
                 JOIN roles r ON r.id = u.rol_id
                 WHERE u.id = ? FOR UPDATE`,
                [usuarioId]
            );
            if (roles.length === 0 || usuarios.length === 0) {
                await conexion.rollback();
                return res.status(404).json({
                    error: roles.length === 0
                        ? "Rol no encontrado"
                        : "Usuario no encontrado"
                });
            }

            if (
                usuarios[0].rol === "administrador" &&
                roles[0].nombre !== "administrador" &&
                usuarios[0].estado === "activo"
            ) {
                const [administradores] = await conexion.execute(
                    `SELECT COUNT(*) AS total
                     FROM usuarios u
                     JOIN roles r ON r.id = u.rol_id
                     WHERE r.nombre = 'administrador'
                       AND u.estado = 'activo' AND u.id <> ?`,
                    [usuarioId]
                );
                if (administradores[0].total === 0) {
                    await conexion.rollback();
                    return res.status(409).json({
                        error: "No se puede quitar el rol al último administrador activo"
                    });
                }
            }

            await conexion.execute(
                "UPDATE usuarios SET rol_id = ? WHERE id = ?",
                [rolId, usuarioId]
            );
            await registrarActividad(
                conexion,
                req.usuario.id,
                "cambio_rol_usuario",
                `Se cambió el rol del usuario ${usuarioId} a ${roles[0].nombre}`,
                req.ip
            );
            await conexion.commit();
            res.json({ mensaje: "Rol de usuario actualizado" });
        } catch (error) {
            if (conexion) await conexion.rollback();
            console.error("Error al cambiar rol:", error.message);
            res.status(500).json({ error: "No se pudo actualizar el rol" });
        } finally {
            if (conexion) conexion.release();
        }
    }
);

router.get(
    "/roles",
    authorizePermission("gestionar_roles"),
    async (req, res) => {
        try {
            const [roles] = await pool.execute(
                `SELECT r.id, r.nombre, r.descripcion,
                        COUNT(DISTINCT u.id) AS usuarios
                 FROM roles r
                 LEFT JOIN usuarios u ON u.rol_id = r.id
                 GROUP BY r.id
                 ORDER BY r.id`
            );
            res.json({ total: roles.length, roles });
        } catch (error) {
            console.error("Error al consultar roles:", error.message);
            res.status(500).json({ error: "No se pudieron consultar los roles" });
        }
    }
);

router.get(
    "/permisos",
    authorizePermission("gestionar_roles"),
    async (req, res) => {
        try {
            const [permisos] = await pool.execute(
                `SELECT id, nombre, descripcion, modulo
                 FROM permisos
                 ORDER BY modulo, nombre`
            );
            res.json({ total: permisos.length, permisos });
        } catch (error) {
            console.error("Error al consultar permisos:", error.message);
            res.status(500).json({ error: "No se pudieron consultar los permisos" });
        }
    }
);

router.get(
    "/roles/:id/permisos",
    authorizePermission("gestionar_roles"),
    async (req, res) => {
        if (!enteroPositivo(req.params.id)) {
            return res.status(400).json({ error: "ID de rol no válido" });
        }
        try {
            const [roles] = await pool.execute(
                "SELECT id, nombre FROM roles WHERE id = ?",
                [req.params.id]
            );
            if (roles.length === 0) {
                return res.status(404).json({ error: "Rol no encontrado" });
            }
            const [permisos] = await pool.execute(
                `SELECT p.id, p.nombre, p.descripcion, p.modulo
                 FROM rol_permisos rp
                 JOIN permisos p ON p.id = rp.permiso_id
                 WHERE rp.rol_id = ?
                 ORDER BY p.modulo, p.nombre`,
                [req.params.id]
            );
            res.json({ rol: roles[0], permisos });
        } catch (error) {
            console.error("Error al consultar permisos:", error.message);
            res.status(500).json({ error: "No se pudieron consultar permisos" });
        }
    }
);

router.put(
    "/roles/:id/permisos",
    authorizePermission("gestionar_roles"),
    async (req, res) => {
        if (!enteroPositivo(req.params.id) ||
            !Array.isArray(req.body.permisos) ||
            req.body.permisos.some(id => !enteroPositivo(id))) {
            return res.status(400).json({
                error: "Se requiere un arreglo válido de IDs de permisos"
            });
        }
        const permissionIds = [...new Set(req.body.permisos.map(Number))];
        let conexion;
        try {
            conexion = await pool.getConnection();
            await conexion.beginTransaction();
            const [roles] = await conexion.execute(
                "SELECT id, nombre FROM roles WHERE id = ? FOR UPDATE",
                [req.params.id]
            );
            if (roles.length === 0) {
                await conexion.rollback();
                return res.status(404).json({ error: "Rol no encontrado" });
            }
            if (roles[0].nombre === "administrador") {
                const [managementPermission] = await conexion.execute(
                    "SELECT id FROM permisos WHERE nombre = 'gestionar_roles'"
                );
                if (
                    managementPermission.length > 0 &&
                    !permissionIds.includes(managementPermission[0].id)
                ) {
                    await conexion.rollback();
                    return res.status(409).json({
                        error: "El rol administrador debe conservar gestionar_roles"
                    });
                }
            }

            if (permissionIds.length > 0) {
                const placeholders = permissionIds.map(() => "?").join(",");
                const [existentes] = await conexion.execute(
                    `SELECT id FROM permisos WHERE id IN (${placeholders})`,
                    permissionIds
                );
                if (existentes.length !== permissionIds.length) {
                    await conexion.rollback();
                    return res.status(400).json({
                        error: "Uno o más permisos no existen"
                    });
                }
            }

            await conexion.execute(
                "DELETE FROM rol_permisos WHERE rol_id = ?",
                [req.params.id]
            );
            for (const permisoId of permissionIds) {
                await conexion.execute(
                    `INSERT INTO rol_permisos (rol_id, permiso_id)
                     VALUES (?, ?)`,
                    [req.params.id, permisoId]
                );
            }
            await registrarActividad(
                conexion,
                req.usuario.id,
                "cambio_permisos_rol",
                `Se actualizaron los permisos del rol ${roles[0].nombre}`,
                req.ip
            );
            await conexion.commit();
            res.json({ mensaje: "Permisos del rol actualizados" });
        } catch (error) {
            if (conexion) await conexion.rollback();
            console.error("Error al actualizar permisos:", error.message);
            res.status(500).json({
                error: "No se pudieron actualizar los permisos"
            });
        } finally {
            if (conexion) conexion.release();
        }
    }
);

router.get(
    "/grupos",
    authorizePermission("gestionar_usuarios"),
    async (req, res) => {
        try {
            const [grupos] = await pool.execute(
                `SELECT g.id, g.nombre, g.privacidad, g.fecha_creacion,
                        g.creador_id, u.nombre_usuario AS creador,
                        COUNT(gu.usuario_id) AS miembros
                 FROM grupos g
                 JOIN usuarios u ON u.id = g.creador_id
                 LEFT JOIN grupo_usuarios gu ON gu.grupo_id = g.id
                 GROUP BY g.id
                 ORDER BY g.fecha_creacion DESC
                 LIMIT 200`
            );
            res.json({ total: grupos.length, grupos });
        } catch (error) {
            console.error("Error al consultar grupos:", error.message);
            res.status(500).json({ error: "No se pudieron consultar los grupos" });
        }
    }
);

router.delete(
    "/grupos/:id",
    authorizePermission("gestionar_usuarios"),
    async (req, res) => {
        if (!enteroPositivo(req.params.id)) {
            return res.status(400).json({ error: "ID de grupo no válido" });
        }
        let conexion;
        try {
            conexion = await pool.getConnection();
            await conexion.beginTransaction();
            const [grupos] = await conexion.execute(
                "SELECT nombre FROM grupos WHERE id = ? FOR UPDATE",
                [req.params.id]
            );
            if (grupos.length === 0) {
                await conexion.rollback();
                return res.status(404).json({ error: "Grupo no encontrado" });
            }
            await conexion.execute(
                "DELETE FROM grupos WHERE id = ?",
                [req.params.id]
            );
            await registrarActividad(
                conexion,
                req.usuario.id,
                "moderacion_grupo",
                `Se eliminó el grupo ${grupos[0].nombre} (${req.params.id})`,
                req.ip
            );
            await conexion.commit();
            res.json({ mensaje: "Grupo eliminado por administración" });
        } catch (error) {
            if (conexion) await conexion.rollback();
            console.error("Error al moderar grupo:", error.message);
            res.status(500).json({ error: "No se pudo eliminar el grupo" });
        } finally {
            if (conexion) conexion.release();
        }
    }
);

router.delete(
    "/publicaciones/:id",
    authorizePermission("gestionar_usuarios"),
    async (req, res) => {
        if (!enteroPositivo(req.params.id)) {
            return res.status(400).json({ error: "ID de publicación no válido" });
        }
        let conexion;
        try {
            conexion = await pool.getConnection();
            await conexion.beginTransaction();
            const [publicaciones] = await conexion.execute(
                "SELECT id, usuario_id FROM publicaciones WHERE id = ? FOR UPDATE",
                [req.params.id]
            );
            if (publicaciones.length === 0) {
                await conexion.rollback();
                return res.status(404).json({ error: "Publicación no encontrada" });
            }
            await conexion.execute(
                "DELETE FROM publicaciones WHERE id = ?",
                [req.params.id]
            );
            await registrarActividad(
                conexion,
                req.usuario.id,
                "moderacion_publicacion",
                `Se eliminó la publicación ${req.params.id} del usuario ${publicaciones[0].usuario_id}`,
                req.ip
            );
            await conexion.commit();
            res.json({ mensaje: "Publicación eliminada por administración" });
        } catch (error) {
            if (conexion) await conexion.rollback();
            console.error("Error al moderar publicación:", error.message);
            res.status(500).json({ error: "No se pudo eliminar la publicación" });
        } finally {
            if (conexion) conexion.release();
        }
    }
);

router.delete(
    "/comentarios/:id",
    authorizePermission("gestionar_usuarios"),
    async (req, res) => {
        if (!enteroPositivo(req.params.id)) {
            return res.status(400).json({ error: "ID de comentario no válido" });
        }
        let conexion;
        try {
            conexion = await pool.getConnection();
            await conexion.beginTransaction();
            const [comentarios] = await conexion.execute(
                "SELECT id, usuario_id FROM comentarios WHERE id = ? FOR UPDATE",
                [req.params.id]
            );
            if (comentarios.length === 0) {
                await conexion.rollback();
                return res.status(404).json({ error: "Comentario no encontrado" });
            }
            await conexion.execute(
                "DELETE FROM comentarios WHERE id = ?",
                [req.params.id]
            );
            await registrarActividad(
                conexion,
                req.usuario.id,
                "moderacion_comentario",
                `Se eliminó el comentario ${req.params.id} del usuario ${comentarios[0].usuario_id}`,
                req.ip
            );
            await conexion.commit();
            res.json({ mensaje: "Comentario eliminado por administración" });
        } catch (error) {
            if (conexion) await conexion.rollback();
            console.error("Error al moderar comentario:", error.message);
            res.status(500).json({ error: "No se pudo eliminar el comentario" });
        } finally {
            if (conexion) conexion.release();
        }
    }
);

router.get(
    "/actividad",
    authorizePermission("gestionar_usuarios"),
    async (req, res) => {
        const pagina = enteroPositivo(req.query.pagina)
            ? Number(req.query.pagina)
            : 1;
        const limite = Math.min(
            enteroPositivo(req.query.limite) ? Number(req.query.limite) : 50,
            200
        );
        const condiciones = [];
        const parametros = [];
        if (enteroPositivo(req.query.usuario_id)) {
            condiciones.push("h.usuario_id = ?");
            parametros.push(Number(req.query.usuario_id));
        }
        if (typeof req.query.accion === "string" && req.query.accion.trim()) {
            condiciones.push("h.accion = ?");
            parametros.push(req.query.accion.trim());
        }
        const where = condiciones.length
            ? `WHERE ${condiciones.join(" AND ")}`
            : "";
        try {
            const [total] = await pool.execute(
                `SELECT COUNT(*) AS total FROM historial_actividad h ${where}`,
                parametros
            );
            const [actividad] = await pool.execute(
                `SELECT h.id, h.usuario_id, u.nombre_usuario,
                        h.accion, h.descripcion, h.direccion_ip,
                        h.fecha_actividad
                 FROM historial_actividad h
                 JOIN usuarios u ON u.id = h.usuario_id
                 ${where}
                 ORDER BY h.fecha_actividad DESC, h.id DESC
                 LIMIT ? OFFSET ?`,
                [...parametros, limite, (pagina - 1) * limite]
            );
            res.json({
                pagina,
                limite,
                total: total[0].total,
                actividad
            });
        } catch (error) {
            console.error("Error al consultar actividad:", error.message);
            res.status(500).json({
                error: "No se pudo consultar el historial de actividad"
            });
        }
    }
);

module.exports = router;
