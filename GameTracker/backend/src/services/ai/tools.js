const poolDefault = require("../../config/db");

function validUserId(value) {
    const userId = Number(value);
    if (!Number.isSafeInteger(userId) || userId <= 0) {
        const error = new Error("Se requiere un usuario autenticado válido.");
        error.status = 401;
        throw error;
    }
    return userId;
}

function boundedLimit(value, fallback = 20, maximum = 50) {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0
        ? Math.min(parsed, maximum)
        : fallback;
}

// Las herramientas quedan ligadas al usuario autenticado al crearlas.
// Ninguna acepta user_id como parámetro y todas las consultas son de solo lectura.
function createGameTrackerTools(authenticatedUserId, pool = poolDefault) {
    const userId = validUserId(authenticatedUserId);

    return Object.freeze({
        async getLibrary({ limit } = {}) {
            const safeLimit = boundedLimit(limit);
            const [rows] = await pool.execute(
                `SELECT b.videojuego_id, v.nombre AS videojuego, v.descripcion,
                        v.imagen_url, b.horas_totales, b.platinado,
                        e.nombre AS estado, EXISTS (
                            SELECT 1 FROM favoritos f
                            WHERE f.usuario_id = b.usuario_id
                              AND f.videojuego_id = b.videojuego_id
                        ) AS favorito
                 FROM bibliotecas b
                 JOIN estados_juego e ON e.id = b.estado_id
                 JOIN videojuegos v ON v.id = b.videojuego_id
                 WHERE b.usuario_id = ?
                 ORDER BY b.fecha_agregado DESC
                 LIMIT ?`,
                [userId, safeLimit]
            );
            return rows;
        },

        async getTasteSignals() {
            const [favorites] = await pool.execute(
                `SELECT v.id AS videojuego_id, v.nombre AS videojuego,
                        GROUP_CONCAT(DISTINCT g.nombre ORDER BY g.nombre SEPARATOR ', ') AS generos
                 FROM favoritos f
                 JOIN videojuegos v ON v.id = f.videojuego_id
                 LEFT JOIN videojuego_generos vg ON vg.videojuego_id = v.id
                 LEFT JOIN generos g ON g.id = vg.genero_id
                 WHERE f.usuario_id = ?
                 GROUP BY v.id, v.nombre
                 ORDER BY v.nombre
                 LIMIT 50`,
                [userId]
            );
            const [exposure] = await pool.execute(
                `SELECT g.nombre AS genero, COUNT(DISTINCT b.videojuego_id) AS juegos,
                        COALESCE(SUM(b.horas_totales), 0) AS horas_registradas
                 FROM bibliotecas b
                 JOIN videojuego_generos vg ON vg.videojuego_id = b.videojuego_id
                 JOIN generos g ON g.id = vg.genero_id
                 WHERE b.usuario_id = ?
                 GROUP BY g.id, g.nombre
                 ORDER BY juegos DESC, horas_registradas DESC, g.nombre
                 LIMIT 20`,
                [userId]
            );
            return { favoriteGames: favorites, genreExposure: exposure };
        },

        async getStatistics() {
            const [rows] = await pool.execute(
                `SELECT COUNT(DISTINCT b.id) AS total_juegos,
                        COALESCE(SUM(b.horas_totales), 0) AS total_horas,
                        COALESCE(SUM(e.nombre = 'Completado'), 0) AS juegos_completados,
                        COALESCE(SUM(e.nombre = 'Abandonado'), 0) AS juegos_abandonados,
                        (SELECT COUNT(*) FROM sesiones_juego s
                         JOIN bibliotecas sb ON sb.id = s.biblioteca_id
                         WHERE sb.usuario_id = ?) AS total_sesiones,
                        (SELECT COUNT(*) FROM usuario_logros ul
                         WHERE ul.usuario_id = ?) AS logros_desbloqueados
                 FROM bibliotecas b
                 JOIN estados_juego e ON e.id = b.estado_id
                 WHERE b.usuario_id = ?`,
                [userId, userId, userId]
            );
            return rows[0];
        },

        async getRecentSessions({ limit } = {}) {
            const safeLimit = boundedLimit(limit, 15, 30);
            const [rows] = await pool.execute(
                `SELECT s.id, b.videojuego_id, s.fecha_inicio, s.fecha_fin, s.duracion_minutos,
                        s.notas, v.nombre AS videojuego
                 FROM sesiones_juego s
                 JOIN bibliotecas b ON b.id = s.biblioteca_id
                 JOIN videojuegos v ON v.id = b.videojuego_id
                 WHERE b.usuario_id = ?
                 ORDER BY s.fecha_inicio DESC
                 LIMIT ?`,
                [userId, safeLimit]
            );
            return rows;
        },

        async getActivityOverview({ days = 30 } = {}) {
            const allowedDays = new Set([7, 30, 90, 365]);
            const period = allowedDays.has(Number(days)) ? Number(days) : 30;
            // El intervalo solo puede proceder de esta lista fija, nunca de texto libre.
            const [summary] = await pool.execute(
                `SELECT COUNT(*) AS sesiones,
                        COALESCE(SUM(s.duracion_minutos), 0) AS minutos_registrados,
                        COUNT(DISTINCT b.videojuego_id) AS juegos_distintos
                 FROM sesiones_juego s
                 JOIN bibliotecas b ON b.id = s.biblioteca_id
                 WHERE b.usuario_id = ?
                   AND s.fecha_inicio >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL ${period} DAY)`,
                [userId]
            );
            const [topGames] = await pool.execute(
                `SELECT v.id AS videojuego_id, v.nombre AS videojuego,
                        COUNT(*) AS sesiones,
                        COALESCE(SUM(s.duracion_minutos), 0) AS minutos_registrados
                 FROM sesiones_juego s
                 JOIN bibliotecas b ON b.id = s.biblioteca_id
                 JOIN videojuegos v ON v.id = b.videojuego_id
                 WHERE b.usuario_id = ?
                   AND s.fecha_inicio >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL ${period} DAY)
                 GROUP BY v.id, v.nombre
                 ORDER BY minutos_registrados DESC, sesiones DESC
                 LIMIT 5`,
                [userId]
            );
            return { days: period, summary: summary[0], topGames };
        },

        async getGoals({ limit } = {}) {
            const safeLimit = boundedLimit(limit, 30, 50);
            const [rows] = await pool.execute(
                `SELECT o.id, o.titulo, o.descripcion, o.valor_objetivo,
                        o.unidad, o.fecha_limite, o.estado,
                        v.id AS videojuego_id, v.nombre AS videojuego
                 FROM objetivos o
                 JOIN bibliotecas b ON b.id = o.biblioteca_id
                 JOIN videojuegos v ON v.id = b.videojuego_id
                 WHERE b.usuario_id = ?
                 ORDER BY o.fecha_limite IS NULL, o.fecha_limite ASC
                 LIMIT ?`,
                [userId, safeLimit]
            );
            return rows;
        },

        async getUnlockedAchievements({ limit } = {}) {
            const safeLimit = boundedLimit(limit, 30, 50);
            const [rows] = await pool.execute(
                `SELECT ul.logro_id, ul.fecha_desbloqueo, ul.puntos_obtenidos,
                        l.nombre AS logro, l.descripcion,
                        v.id AS videojuego_id, v.nombre AS videojuego
                 FROM usuario_logros ul
                 JOIN logros l ON l.id = ul.logro_id
                 JOIN videojuegos v ON v.id = l.videojuego_id
                 WHERE ul.usuario_id = ?
                 ORDER BY ul.fecha_desbloqueo DESC
                 LIMIT ?`,
                [userId, safeLimit]
            );
            return rows;
        },

        async getAchievementProgress() {
            const [rows] = await pool.execute(
                `SELECT v.id AS videojuego_id, v.nombre AS videojuego,
                        COUNT(DISTINCT l.id) AS logros_registrados,
                        COUNT(DISTINCT ul.logro_id) AS logros_desbloqueados,
                        COALESCE(SUM(ul.puntos_obtenidos), 0) AS puntos_obtenidos
                 FROM videojuegos v
                 JOIN logros l ON l.videojuego_id = v.id
                 LEFT JOIN usuario_logros ul
                   ON ul.logro_id = l.id AND ul.usuario_id = ?
                 GROUP BY v.id, v.nombre
                 ORDER BY logros_desbloqueados DESC, v.nombre
                 LIMIT 100`,
                [userId]
            );
            return rows.map(row => ({
                ...row,
                porcentaje: Number(row.logros_registrados) > 0
                    ? Math.round(Number(row.logros_desbloqueados) /
                        Number(row.logros_registrados) * 100)
                    : null
            }));
        },

        async getCatalogQualityData({ limit } = {}) {
            const safeLimit = boundedLimit(limit, 500, 1_000);
            const [rows] = await pool.execute(
                `SELECT v.id, v.rawg_id, v.freetogame_id, v.nombre, v.slug,
                        v.descripcion, v.imagen_url, v.fecha_lanzamiento,
                        v.desarrollador, v.distribuidor,
                        COUNT(DISTINCT vg.genero_id) AS generos_registrados
                 FROM videojuegos v
                 LEFT JOIN videojuego_generos vg ON vg.videojuego_id = v.id
                 GROUP BY v.id, v.rawg_id, v.freetogame_id, v.nombre, v.slug,
                          v.descripcion, v.imagen_url, v.fecha_lanzamiento,
                          v.desarrollador, v.distribuidor
                 ORDER BY v.id DESC
                 LIMIT ?`,
                [safeLimit]
            );
            return rows;
        },

        async searchCatalog({ query, limit } = {}) {
            const term = typeof query === "string" ? query.trim().slice(0, 100) : "";
            if (!term) return [];
            const safeLimit = boundedLimit(limit, 10, 20);
            const [rows] = await pool.execute(
                `SELECT v.id, v.nombre, v.descripcion, v.imagen_url,
                        v.fecha_lanzamiento, v.puntuacion_rawg,
                        GROUP_CONCAT(DISTINCT g.nombre ORDER BY g.nombre SEPARATOR ', ') AS generos
                 FROM videojuegos v
                 LEFT JOIN videojuego_generos vg ON vg.videojuego_id = v.id
                 LEFT JOIN generos g ON g.id = vg.genero_id
                 WHERE v.nombre LIKE ?
                 GROUP BY v.id, v.nombre, v.descripcion, v.imagen_url,
                          v.fecha_lanzamiento, v.puntuacion_rawg
                 ORDER BY v.nombre ASC
                 LIMIT ?`,
                [`%${term}%`, safeLimit]
            );
            return rows;
        }
    });
}

module.exports = { createGameTrackerTools };
