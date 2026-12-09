const express = require("express");
const pool = require("../config/db");
const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

const CRITERIOS = new Set([
    "horas_jugadas",
    "logros",
    "puntos",
    "juegos_completados"
]);

function enteroPositivo(valor) {
    return /^\d+$/.test(String(valor)) && Number(valor) > 0;
}

async function esAmigo(usuarioA, usuarioB) {
    const [filas] = await pool.execute(
        `SELECT 1 FROM amistades
         WHERE estado = 'aceptada'
           AND ((usuario_id = ? AND amigo_id = ?)
             OR (usuario_id = ? AND amigo_id = ?))
         LIMIT 1`,
        [usuarioA, usuarioB, usuarioB, usuarioA]
    );
    return filas.length > 0;
}

router.use(authenticate);

router.get("/estadisticas/mias", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT
                COUNT(DISTINCT b.id) AS total_juegos,
                COALESCE(SUM(b.horas_totales), 0) AS total_horas,
                COALESCE(SUM(e.nombre = 'Completado'), 0) AS juegos_completados,
                COALESCE(SUM(e.nombre = 'Abandonado'), 0) AS juegos_abandonados,
                (SELECT COUNT(*) FROM sesiones_juego s
                 JOIN bibliotecas sb ON sb.id = s.biblioteca_id
                 WHERE sb.usuario_id = ?) AS total_sesiones,
                (SELECT COALESCE(SUM(s.duracion_minutos), 0)
                 FROM sesiones_juego s
                 JOIN bibliotecas sb ON sb.id = s.biblioteca_id
                 WHERE sb.usuario_id = ?) AS minutos_sesion,
                (SELECT COUNT(*) FROM usuario_logros ul
                 WHERE ul.usuario_id = ?) AS logros_desbloqueados,
                (SELECT COALESCE(SUM(ul.puntos_obtenidos), 0)
                 FROM usuario_logros ul
                 WHERE ul.usuario_id = ?) AS puntos_logros,
                (SELECT COUNT(*) FROM objetivos o
                 JOIN bibliotecas ob ON ob.id = o.biblioteca_id
                 WHERE ob.usuario_id = ?) AS objetivos,
                (SELECT COUNT(*) FROM objetivos o
                 JOIN bibliotecas ob ON ob.id = o.biblioteca_id
                 WHERE ob.usuario_id = ? AND o.estado = 'completado')
                    AS objetivos_completados
             FROM bibliotecas b
             JOIN estados_juego e ON e.id = b.estado_id
             WHERE b.usuario_id = ?`,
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
        const [estados] = await pool.execute(
            `SELECT e.nombre AS estado, COUNT(*) AS total
             FROM bibliotecas b
             JOIN estados_juego e ON e.id = b.estado_id
             WHERE b.usuario_id = ?
             GROUP BY e.id, e.nombre
             ORDER BY e.id`,
            [req.usuario.id]
        );
        res.json({
            estadisticas: {
                ...filas[0],
                por_estado: estados
            }
        });
    } catch (error) {
        console.error("Error al consultar estadísticas personales:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar las estadísticas personales"
        });
    }
});

router.get("/estadisticas/usuarios/:usuarioId", async (req, res) => {
    if (!enteroPositivo(req.params.usuarioId)) {
        return res.status(400).json({ error: "ID de usuario no válido" });
    }
    const usuarioId = Number(req.params.usuarioId);

    try {
        const [usuarios] = await pool.execute(
            `SELECT u.id, u.nombre_usuario, u.nombre, u.foto_perfil,
                    COALESCE(p.estadisticas, 'publicas') AS privacidad
             FROM usuarios u
             LEFT JOIN privacidad p ON p.usuario_id = u.id
             WHERE u.id = ? AND u.estado = 'activo'`,
            [usuarioId]
        );
        if (usuarios.length === 0) {
            return res.status(404).json({ error: "Usuario no encontrado" });
        }

        const propio = usuarioId === req.usuario.id;
        const privacidad = usuarios[0].privacidad;
        const permitido = propio ||
            privacidad === "publicas" ||
            (privacidad === "amigos" && await esAmigo(req.usuario.id, usuarioId));

        if (!permitido) {
            return res.status(403).json({
                error: "Las estadísticas de este usuario son privadas"
            });
        }

        const [estadisticas] = await pool.execute(
            `SELECT COUNT(DISTINCT b.id) AS total_juegos,
                    COALESCE(SUM(b.horas_totales), 0) AS total_horas,
                    COALESCE(SUM(e.nombre = 'Completado'), 0) AS juegos_completados,
                    COALESCE(SUM(e.nombre = 'Abandonado'), 0) AS juegos_abandonados,
                    (SELECT COUNT(*) FROM usuario_logros ul
                     WHERE ul.usuario_id = ?) AS logros_desbloqueados,
                    (SELECT COALESCE(SUM(ul.puntos_obtenidos), 0)
                     FROM usuario_logros ul WHERE ul.usuario_id = ?)
                        AS puntos_logros
             FROM bibliotecas b
             JOIN estados_juego e ON e.id = b.estado_id
             WHERE b.usuario_id = ?`,
            [usuarioId, usuarioId, usuarioId]
        );

        res.json({
            usuario: {
                id: usuarios[0].id,
                nombre_usuario: usuarios[0].nombre_usuario,
                nombre: usuarios[0].nombre,
                foto_perfil: usuarios[0].foto_perfil
            },
            estadisticas: estadisticas[0]
        });
    } catch (error) {
        console.error("Error al consultar estadísticas de usuario:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar las estadísticas"
        });
    }
});

router.get("/estadisticas/general", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT
                (SELECT COUNT(*) FROM usuarios WHERE estado = 'activo')
                    AS usuarios_activos,
                (SELECT COUNT(*) FROM videojuegos) AS videojuegos,
                (SELECT COUNT(*) FROM bibliotecas) AS juegos_en_bibliotecas,
                (SELECT COALESCE(SUM(horas_totales), 0) FROM bibliotecas)
                    AS horas_registradas,
                (SELECT COUNT(*) FROM sesiones_juego) AS sesiones_registradas,
                (SELECT COUNT(*) FROM usuario_logros) AS logros_desbloqueados,
                (SELECT COUNT(*) FROM publicaciones) AS publicaciones,
                (SELECT COUNT(*) FROM grupos) AS grupos`
        );
        const [juegosPopulares] = await pool.execute(
            `SELECT v.id, v.nombre, COUNT(b.id) AS usuarios_en_biblioteca
             FROM videojuegos v
             LEFT JOIN bibliotecas b ON b.videojuego_id = v.id
             GROUP BY v.id, v.nombre
             ORDER BY usuarios_en_biblioteca DESC, v.nombre ASC
             LIMIT 10`
        );
        res.json({
            estadisticas: filas[0],
            juegos_populares: juegosPopulares
        });
    } catch (error) {
        console.error("Error al consultar estadísticas generales:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar las estadísticas generales"
        });
    }
});

router.get("/rankings/:criterio", async (req, res) => {
    const { criterio } = req.params;
    if (!CRITERIOS.has(criterio)) {
        return res.status(400).json({
            error: "Criterio no válido",
            criterios: [...CRITERIOS]
        });
    }

    const videojuegoId = req.query.videojuego_id;
    if (videojuegoId !== undefined && !enteroPositivo(videojuegoId)) {
        return res.status(400).json({ error: "videojuego_id no es válido" });
    }

    const idJuego = videojuegoId === undefined ? null : Number(videojuegoId);
    let expresionPuntuacion;
    let parametros = [];

    if (criterio === "horas_jugadas") {
        expresionPuntuacion = `COALESCE((
            SELECT SUM(b.horas_totales)
            FROM bibliotecas b
            WHERE b.usuario_id = u.id
            ${idJuego === null ? "" : "AND b.videojuego_id = ?"}
        ), 0)`;
    } else if (criterio === "juegos_completados") {
        expresionPuntuacion = `(
            SELECT COUNT(*)
            FROM bibliotecas b
            JOIN estados_juego e ON e.id = b.estado_id
            WHERE b.usuario_id = u.id
              AND e.nombre = 'Completado'
            ${idJuego === null ? "" : "AND b.videojuego_id = ?"}
        )`;
    } else if (criterio === "logros") {
        expresionPuntuacion = `(
            SELECT COUNT(*)
            FROM usuario_logros ul
            JOIN logros l ON l.id = ul.logro_id
            WHERE ul.usuario_id = u.id
            ${idJuego === null ? "" : "AND l.videojuego_id = ?"}
        )`;
    } else {
        expresionPuntuacion = `COALESCE((
            SELECT SUM(ul.puntos_obtenidos)
            FROM usuario_logros ul
            JOIN logros l ON l.id = ul.logro_id
            WHERE ul.usuario_id = u.id
            ${idJuego === null ? "" : "AND l.videojuego_id = ?"}
        ), 0)`;
    }

    if (idJuego !== null) {
        parametros.push(idJuego);
    }
    parametros.push(req.usuario.id, req.usuario.id, req.usuario.id);

    try {
        if (idJuego !== null) {
            const [juegos] = await pool.execute(
                "SELECT id, nombre FROM videojuegos WHERE id = ?",
                [idJuego]
            );
            if (juegos.length === 0) {
                return res.status(404).json({ error: "Videojuego no encontrado" });
            }
        }

        const [filas] = await pool.execute(
            `SELECT u.id, u.nombre_usuario, u.nombre, u.foto_perfil,
                    ${expresionPuntuacion} AS puntuacion
             FROM usuarios u
             LEFT JOIN privacidad p ON p.usuario_id = u.id
             WHERE u.estado = 'activo'
               AND (
                   u.id = ?
                   OR (
                       COALESCE(p.estadisticas, 'publicas') = 'publicas'
                       OR (
                           COALESCE(p.estadisticas, 'publicas') = 'amigos'
                           AND EXISTS (
                               SELECT 1 FROM amistades a
                               WHERE a.estado = 'aceptada'
                                 AND ((a.usuario_id = u.id AND a.amigo_id = ?)
                                   OR (a.usuario_id = ? AND a.amigo_id = u.id))
                           )
                       )
                   )
               )
             ORDER BY puntuacion DESC, u.id ASC
             LIMIT 100`,
            parametros
        );

        res.json({
            criterio,
            videojuego_id: idJuego,
            total: filas.length,
            ranking: filas.map((fila, indice) => ({
                posicion: indice + 1,
                ...fila
            }))
        });
    } catch (error) {
        console.error("Error al consultar ranking:", error.message);
        res.status(500).json({
            error: "No se pudo consultar el ranking"
        });
    }
});

module.exports = router;
