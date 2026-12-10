const express = require("express");
const pool = require("../config/db");
const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

function enteroPositivo(valor) {
    return /^\d+$/.test(String(valor)) && Number(valor) > 0;
}

function validarFecha(valor) {
    return valor === null || /^\d{4}-\d{2}-\d{2}$/.test(String(valor));
}

async function obtenerBibliotecaItem(conexion, usuarioId, videojuegoId) {
    const [filas] = await conexion.execute(
        `SELECT b.id, b.usuario_id, b.videojuego_id, b.estado_id,
                e.nombre AS estado, b.fecha_agregado, b.fecha_inicio,
                b.fecha_finalizacion, b.horas_totales, b.platinado,
                EXISTS (
                    SELECT 1 FROM favoritos f
                    WHERE f.usuario_id = b.usuario_id
                      AND f.videojuego_id = b.videojuego_id
                ) AS favorito,
                v.nombre AS videojuego, v.imagen_url
         FROM bibliotecas b
         JOIN estados_juego e ON e.id = b.estado_id
         JOIN videojuegos v ON v.id = b.videojuego_id
         WHERE b.usuario_id = ? AND b.videojuego_id = ?`,
        [usuarioId, videojuegoId]
    );

    return filas[0] || null;
}

router.use(authenticate);

router.get("/", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT b.id, b.videojuego_id, b.estado_id, e.nombre AS estado,
                    b.fecha_agregado, b.fecha_inicio, b.fecha_finalizacion,
                    b.horas_totales, b.platinado,
                    EXISTS (
                        SELECT 1 FROM favoritos f
                        WHERE f.usuario_id = b.usuario_id
                          AND f.videojuego_id = b.videojuego_id
                    ) AS favorito,
                    v.nombre AS videojuego,
                    v.imagen_url
             FROM bibliotecas b
             JOIN estados_juego e ON e.id = b.estado_id
             JOIN videojuegos v ON v.id = b.videojuego_id
             WHERE b.usuario_id = ?
             ORDER BY b.fecha_agregado DESC`,
            [req.usuario.id]
        );

        res.json({ total: filas.length, biblioteca: filas });
    } catch (error) {
        console.error("Error al consultar biblioteca:", error.message);
        res.status(500).json({
            error: "No se pudo consultar la biblioteca"
        });
    }
});

router.post("/", async (req, res) => {
    const videojuegoId = Number(req.body.videojuego_id);
    const estado = typeof req.body.estado === "string"
        ? req.body.estado.trim()
        : "Pendiente";

    if (!enteroPositivo(videojuegoId)) {
        return res.status(400).json({
            error: "El ID del videojuego no es válido"
        });
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();

        const [juegos] = await conexion.execute(
            "SELECT id FROM videojuegos WHERE id = ?",
            [videojuegoId]
        );

        if (juegos.length === 0) {
            await conexion.rollback();
            return res.status(404).json({
                error: "Videojuego no encontrado"
            });
        }

        const [estados] = await conexion.execute(
            "SELECT id FROM estados_juego WHERE id = ? OR nombre = ? LIMIT 1",
            [enteroPositivo(req.body.estado_id) ? Number(req.body.estado_id) : 0, estado]
        );

        if (estados.length === 0) {
            await conexion.rollback();
            return res.status(400).json({
                error: "El estado indicado no existe"
            });
        }

        const [resultado] = await conexion.execute(
            `INSERT INTO bibliotecas
             (usuario_id, videojuego_id, estado_id)
             VALUES (?, ?, ?)`,
            [req.usuario.id, videojuegoId, estados[0].id]
        );

        await conexion.commit();
        const item = await obtenerBibliotecaItem(pool, req.usuario.id, videojuegoId);

        res.status(201).json({
            mensaje: "Videojuego agregado a la biblioteca",
            item
        });
    } catch (error) {
        if (conexion) {
            await conexion.rollback();
        }

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                error: "El videojuego ya está en la biblioteca"
            });
        }

        console.error("Error al agregar a biblioteca:", error.message);
        res.status(500).json({
            error: "No se pudo agregar el videojuego"
        });
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
});

router.patch("/:videojuegoId", async (req, res) => {
    if (!enteroPositivo(req.params.videojuegoId)) {
        return res.status(400).json({
            error: "El ID del videojuego no es válido"
        });
    }

    if (req.body.fecha_inicio !== undefined &&
        !validarFecha(req.body.fecha_inicio)) {
        return res.status(400).json({
            error: "fecha_inicio debe tener formato YYYY-MM-DD"
        });
    }

    if (req.body.fecha_finalizacion !== undefined &&
        !validarFecha(req.body.fecha_finalizacion)) {
        return res.status(400).json({
            error: "fecha_finalizacion debe tener formato YYYY-MM-DD"
        });
    }

    if (req.body.platinado !== undefined &&
        ![true, false, 0, 1].includes(req.body.platinado)) {
        return res.status(400).json({ error: "platinado debe ser un valor booleano" });
    }

    const campos = [];
    const valores = [];

    if (req.body.estado_id !== undefined || req.body.estado !== undefined) {
        const [estados] = await pool.execute(
            `SELECT id FROM estados_juego
             WHERE id = ? OR nombre = ? LIMIT 1`,
            [
                enteroPositivo(req.body.estado_id) ? Number(req.body.estado_id) : 0,
                typeof req.body.estado === "string" ? req.body.estado.trim() : ""
            ]
        );

        if (estados.length === 0) {
            return res.status(400).json({
                error: "El estado indicado no existe"
            });
        }

        campos.push("estado_id = ?");
        valores.push(estados[0].id);
    }

    if (req.body.fecha_inicio !== undefined) {
        campos.push("fecha_inicio = ?");
        valores.push(req.body.fecha_inicio);
    }

    if (req.body.fecha_finalizacion !== undefined) {
        campos.push("fecha_finalizacion = ?");
        valores.push(req.body.fecha_finalizacion);
    }

    if (req.body.horas_totales !== undefined) {
        const horas = Number(req.body.horas_totales);
        if (!Number.isFinite(horas) || horas < 0 || horas > 999999.99) {
            return res.status(400).json({
                error: "horas_totales debe ser un número no negativo"
            });
        }
        campos.push("horas_totales = ?");
        valores.push(horas);
    }

    if (req.body.platinado !== undefined) {
        const platinumValue = req.body.platinado === true || req.body.platinado === 1;
        if (platinumValue) {
            const [items] = await pool.execute(
                `SELECT e.nombre AS estado
                 FROM bibliotecas b
                 JOIN estados_juego e ON e.id = b.estado_id
                 WHERE b.usuario_id = ? AND b.videojuego_id = ?`,
                [req.usuario.id, req.params.videojuegoId]
            );
            if (items.length === 0) {
                return res.status(404).json({ error: "Videojuego no encontrado en la biblioteca" });
            }
            if (items[0].estado.toLocaleLowerCase("es") !== "completado") {
                return res.status(409).json({ error: "Solo puedes marcar como platinado un juego completado" });
            }
        }
        campos.push("platinado = ?");
        valores.push(platinumValue ? 1 : 0);
    }

    if (campos.length === 0) {
        return res.status(400).json({
            error: "No se proporcionaron cambios"
        });
    }

    try {
        const [resultado] = await pool.execute(
            `UPDATE bibliotecas SET ${campos.join(", ")}
             WHERE usuario_id = ? AND videojuego_id = ?`,
            [...valores, req.usuario.id, req.params.videojuegoId]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                error: "Videojuego no encontrado en la biblioteca"
            });
        }

        const item = await obtenerBibliotecaItem(
            pool,
            req.usuario.id,
            Number(req.params.videojuegoId)
        );

        res.json({
            mensaje: "Biblioteca actualizada",
            item
        });
    } catch (error) {
        console.error("Error al actualizar biblioteca:", error.message);
        res.status(500).json({
            error: "No se pudo actualizar la biblioteca"
        });
    }
});

router.delete("/:videojuegoId", async (req, res) => {
    if (!enteroPositivo(req.params.videojuegoId)) {
        return res.status(400).json({
            error: "El ID del videojuego no es válido"
        });
    }

    try {
        const [resultado] = await pool.execute(
            `DELETE FROM bibliotecas
             WHERE usuario_id = ? AND videojuego_id = ?`,
            [req.usuario.id, req.params.videojuegoId]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                error: "Videojuego no encontrado en la biblioteca"
            });
        }

        res.json({
            mensaje: "Videojuego eliminado de la biblioteca"
        });
    } catch (error) {
        console.error("Error al eliminar de biblioteca:", error.message);
        res.status(500).json({
            error: "No se pudo eliminar el videojuego"
        });
    }
});

router.get("/favoritos/lista", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT f.videojuego_id, v.nombre, v.imagen_url,
                    f.fecha_registro AS fecha_agregado
             FROM favoritos f
             JOIN videojuegos v ON v.id = f.videojuego_id
             WHERE f.usuario_id = ?
             ORDER BY f.fecha_registro DESC`,
            [req.usuario.id]
        );

        res.json({ total: filas.length, favoritos: filas });
    } catch (error) {
        console.error("Error al consultar favoritos:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar los favoritos"
        });
    }
});

router.put("/favoritos/:videojuegoId", async (req, res) => {
    if (!enteroPositivo(req.params.videojuegoId)) {
        return res.status(400).json({
            error: "El ID del videojuego no es válido"
        });
    }

    try {
        const [biblioteca] = await pool.execute(
            `SELECT id FROM bibliotecas
             WHERE usuario_id = ? AND videojuego_id = ?`,
            [req.usuario.id, req.params.videojuegoId]
        );

        if (biblioteca.length === 0) {
            return res.status(404).json({
                error: "Videojuego no encontrado en la biblioteca"
            });
        }

        await pool.execute(
            `INSERT IGNORE INTO favoritos (usuario_id, videojuego_id)
             VALUES (?, ?)`,
            [req.usuario.id, req.params.videojuegoId]
        );

        res.json({ mensaje: "Videojuego marcado como favorito" });
    } catch (error) {
        console.error("Error al marcar favorito:", error.message);
        res.status(500).json({
            error: "No se pudo marcar el favorito"
        });
    }
});

router.delete("/favoritos/:videojuegoId", async (req, res) => {
    if (!enteroPositivo(req.params.videojuegoId)) {
        return res.status(400).json({
            error: "El ID del videojuego no es válido"
        });
    }

    try {
        await pool.execute(
            `DELETE FROM favoritos
             WHERE usuario_id = ? AND videojuego_id = ?`,
            [req.usuario.id, req.params.videojuegoId]
        );

        res.json({ mensaje: "Videojuego eliminado de favoritos" });
    } catch (error) {
        console.error("Error al eliminar favorito:", error.message);
        res.status(500).json({
            error: "No se pudo eliminar el favorito"
        });
    }
});

router.get("/sesiones", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT s.id, s.biblioteca_id, s.fecha_inicio, s.fecha_fin,
                    s.duracion_minutos, s.notas, s.fecha_registro,
                    b.videojuego_id, v.nombre AS videojuego
             FROM sesiones_juego s
             JOIN bibliotecas b ON b.id = s.biblioteca_id
             JOIN videojuegos v ON v.id = b.videojuego_id
             WHERE b.usuario_id = ?
             ORDER BY s.fecha_inicio DESC`,
            [req.usuario.id]
        );

        res.json({ total: filas.length, sesiones: filas });
    } catch (error) {
        console.error("Error al consultar sesiones:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar las sesiones"
        });
    }
});

router.post("/:videojuegoId/sesiones", async (req, res) => {
    if (!enteroPositivo(req.params.videojuegoId)) {
        return res.status(400).json({
            error: "El ID del videojuego no es válido"
        });
    }

    const fechaInicio = req.body.fecha_inicio || new Date();
    const fechaInicioDate = fechaInicio instanceof Date
        ? fechaInicio
        : new Date(fechaInicio);

    if (Number.isNaN(fechaInicioDate.getTime())) {
        return res.status(400).json({
            error: "fecha_inicio no es válida"
        });
    }

    try {
        const [bibliotecas] = await pool.execute(
            `SELECT id FROM bibliotecas
             WHERE usuario_id = ? AND videojuego_id = ?`,
            [req.usuario.id, req.params.videojuegoId]
        );

        if (bibliotecas.length === 0) {
            return res.status(404).json({
                error: "Videojuego no encontrado en la biblioteca"
            });
        }

        const [resultado] = await pool.execute(
            `INSERT INTO sesiones_juego
             (biblioteca_id, fecha_inicio, notas)
             VALUES (?, ?, ?)`,
            [
                bibliotecas[0].id,
                fechaInicioDate,
                typeof req.body.notas === "string" ? req.body.notas : null
            ]
        );

        res.status(201).json({
            mensaje: "Sesión iniciada",
            sesion_id: resultado.insertId
        });
    } catch (error) {
        console.error("Error al iniciar sesión:", error.message);
        res.status(500).json({
            error: "No se pudo iniciar la sesión"
        });
    }
});

router.patch("/sesiones/:sesionId/cerrar", async (req, res) => {
    if (!enteroPositivo(req.params.sesionId)) {
        return res.status(400).json({
            error: "El ID de la sesión no es válido"
        });
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();

        const [sesiones] = await conexion.execute(
            `SELECT s.*, b.usuario_id, b.id AS biblioteca_id
             FROM sesiones_juego s
             JOIN bibliotecas b ON b.id = s.biblioteca_id
             WHERE s.id = ? AND b.usuario_id = ?`,
            [req.params.sesionId, req.usuario.id]
        );

        if (sesiones.length === 0) {
            await conexion.rollback();
            return res.status(404).json({
                error: "Sesión no encontrada"
            });
        }

        const sesion = sesiones[0];
        if (sesion.fecha_fin !== null) {
            await conexion.rollback();
            return res.status(409).json({
                error: "La sesión ya está cerrada"
            });
        }

        const fechaFin = req.body.fecha_fin
            ? new Date(req.body.fecha_fin)
            : new Date();
        const fechaInicio = new Date(sesion.fecha_inicio);

        if (Number.isNaN(fechaFin.getTime()) || fechaFin < fechaInicio) {
            await conexion.rollback();
            return res.status(400).json({
                error: "fecha_fin debe ser posterior a fecha_inicio"
            });
        }

        const duracion = Math.max(
            1,
            Math.round((fechaFin.getTime() - fechaInicio.getTime()) / 60000)
        );

        await conexion.execute(
            `UPDATE sesiones_juego
             SET fecha_fin = ?, duracion_minutos = ?, notas = COALESCE(?, notas)
             WHERE id = ?`,
            [
                fechaFin,
                duracion,
                typeof req.body.notas === "string" ? req.body.notas : null,
                sesion.id
            ]
        );

        await conexion.execute(
            `UPDATE bibliotecas
             SET horas_totales = horas_totales + ?
             WHERE id = ?`,
            [duracion / 60, sesion.biblioteca_id]
        );

        await conexion.commit();
        res.json({
            mensaje: "Sesión cerrada",
            duracion_minutos: duracion
        });
    } catch (error) {
        if (conexion) {
            await conexion.rollback();
        }
        console.error("Error al cerrar sesión:", error.message);
        res.status(500).json({
            error: "No se pudo cerrar la sesión"
        });
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
});

router.get("/listas", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT l.id, l.nombre, l.descripcion, l.fecha_creacion,
                    COUNT(lv.videojuego_id) AS total_videojuegos
             FROM listas_personalizadas l
             LEFT JOIN listas_videojuegos lv ON lv.lista_id = l.id
             WHERE l.usuario_id = ?
             GROUP BY l.id
             ORDER BY l.fecha_creacion DESC`,
            [req.usuario.id]
        );
        res.json({ total: filas.length, listas: filas });
    } catch (error) {
        console.error("Error al consultar listas:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar las listas"
        });
    }
});

router.post("/listas", async (req, res) => {
    const nombre = typeof req.body.nombre === "string"
        ? req.body.nombre.trim()
        : "";
    const descripcion = typeof req.body.descripcion === "string"
        ? req.body.descripcion.trim()
        : null;

    if (!nombre || nombre.length > 100) {
        return res.status(400).json({
            error: "El nombre es obligatorio y debe tener máximo 100 caracteres"
        });
    }

    if (descripcion && descripcion.length > 255) {
        return res.status(400).json({
            error: "La descripción debe tener máximo 255 caracteres"
        });
    }

    try {
        const [resultado] = await pool.execute(
            `INSERT INTO listas_personalizadas
             (usuario_id, nombre, descripcion) VALUES (?, ?, ?)`,
            [req.usuario.id, nombre, descripcion]
        );
        res.status(201).json({
            mensaje: "Lista creada",
            lista_id: resultado.insertId
        });
    } catch (error) {
        console.error("Error al crear lista:", error.message);
        res.status(500).json({
            error: "No se pudo crear la lista"
        });
    }
});

router.delete("/listas/:listaId", async (req, res) => {
    if (!enteroPositivo(req.params.listaId)) {
        return res.status(400).json({
            error: "El ID de la lista no es válido"
        });
    }

    try {
        const [resultado] = await pool.execute(
            `DELETE FROM listas_personalizadas
             WHERE id = ? AND usuario_id = ?`,
            [req.params.listaId, req.usuario.id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                error: "Lista no encontrada"
            });
        }

        res.json({ mensaje: "Lista eliminada" });
    } catch (error) {
        console.error("Error al eliminar lista:", error.message);
        res.status(500).json({
            error: "No se pudo eliminar la lista"
        });
    }
});

router.post("/listas/:listaId/videojuegos", async (req, res) => {
    if (!enteroPositivo(req.params.listaId) ||
        !enteroPositivo(req.body.videojuego_id)) {
        return res.status(400).json({
            error: "Los IDs de lista y videojuego no son válidos"
        });
    }

    try {
        const [listas] = await pool.execute(
            "SELECT id FROM listas_personalizadas WHERE id = ? AND usuario_id = ?",
            [req.params.listaId, req.usuario.id]
        );
        if (listas.length === 0) {
            return res.status(404).json({ error: "Lista no encontrada" });
        }

        const [juegos] = await pool.execute(
            "SELECT id FROM videojuegos WHERE id = ?",
            [req.body.videojuego_id]
        );
        if (juegos.length === 0) {
            return res.status(404).json({ error: "Videojuego no encontrado" });
        }

        await pool.execute(
            `INSERT IGNORE INTO listas_videojuegos (lista_id, videojuego_id)
             VALUES (?, ?)`,
            [req.params.listaId, req.body.videojuego_id]
        );

        res.status(201).json({ mensaje: "Videojuego agregado a la lista" });
    } catch (error) {
        console.error("Error al agregar videojuego a lista:", error.message);
        res.status(500).json({
            error: "No se pudo agregar el videojuego a la lista"
        });
    }
});

router.delete("/listas/:listaId/videojuegos/:videojuegoId", async (req, res) => {
    if (!enteroPositivo(req.params.listaId) ||
        !enteroPositivo(req.params.videojuegoId)) {
        return res.status(400).json({
            error: "Los IDs de lista y videojuego no son válidos"
        });
    }

    try {
        const [resultado] = await pool.execute(
            `DELETE lv FROM listas_videojuegos lv
             JOIN listas_personalizadas l ON l.id = lv.lista_id
             WHERE l.usuario_id = ? AND lv.lista_id = ? AND lv.videojuego_id = ?`,
            [req.usuario.id, req.params.listaId, req.params.videojuegoId]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                error: "El videojuego no está en la lista"
            });
        }

        res.json({ mensaje: "Videojuego eliminado de la lista" });
    } catch (error) {
        console.error("Error al eliminar videojuego de lista:", error.message);
        res.status(500).json({
            error: "No se pudo eliminar el videojuego de la lista"
        });
    }
});

router.get("/estadisticas/personales", async (req, res) => {
    try {
        const [biblioteca] = await pool.execute(
            `SELECT COUNT(*) AS total_juegos,
                    COALESCE(SUM(horas_totales), 0) AS total_horas,
                    (SELECT COUNT(*) FROM favoritos f
                     WHERE f.usuario_id = ?) AS favoritos
             FROM bibliotecas
             WHERE usuario_id = ?`,
            [req.usuario.id, req.usuario.id]
        );

        const [porEstado] = await pool.execute(
            `SELECT e.nombre AS estado, COUNT(*) AS total
             FROM bibliotecas b
             JOIN estados_juego e ON e.id = b.estado_id
             WHERE b.usuario_id = ?
             GROUP BY e.nombre`,
            [req.usuario.id]
        );

        const [sesiones] = await pool.execute(
            `SELECT COUNT(*) AS total_sesiones
             FROM sesiones_juego s
             JOIN bibliotecas b ON b.id = s.biblioteca_id
             WHERE b.usuario_id = ?`,
            [req.usuario.id]
        );

        res.json({
            estadisticas: {
                ...biblioteca[0],
                ...sesiones[0],
                por_estado: porEstado
            }
        });
    } catch (error) {
        console.error("Error al consultar estadísticas:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar las estadísticas"
        });
    }
});

module.exports = router;
