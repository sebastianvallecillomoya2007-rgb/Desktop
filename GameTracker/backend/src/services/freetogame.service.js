
const pool = require("../config/db");

const API_URL = "https://www.freetogame.com/api/games";

// Obtener videojuegos desde FreeToGame
async function obtenerJuegosAPI() {
    const respuesta = await fetch(API_URL, {
        signal: AbortSignal.timeout(15000)
    });

    if (!respuesta.ok) {
        throw new Error(
            `Error al consultar FreeToGame: ${respuesta.status}`
        );
    }

    const juegos = await respuesta.json();
    if (!Array.isArray(juegos) || juegos.length > 2000) {
        throw new Error("Respuesta inválida de FreeToGame");
    }

    return juegos;
}

// Importar videojuegos a MySQL
async function importarJuegos() {
    const juegos = await obtenerJuegosAPI();

    let importados = 0;
    let omitidos = 0;

    for (const juego of juegos) {
        let conexion;
        try {
            if (
                !Number.isSafeInteger(juego.id) ||
                juego.id <= 0 ||
                typeof juego.title !== "string" ||
                juego.title.trim().length === 0 ||
                juego.title.length > 200
            ) {
                omitidos++;
                continue;
            }

            conexion = await pool.getConnection();
            await conexion.beginTransaction();

            const [resultado] = await conexion.execute(
                `INSERT INTO videojuegos (
                    freetogame_id,
                    nombre,
                    descripcion,
                    fecha_lanzamiento,
                    imagen_url,
                    desarrollador,
                    distribuidor,
                    url_juego
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    nombre = VALUES(nombre),
                    descripcion = VALUES(descripcion),
                    imagen_url = VALUES(imagen_url),
                    desarrollador = VALUES(desarrollador),
                    distribuidor = VALUES(distribuidor),
                    url_juego = VALUES(url_juego)`,
                [
                    juego.id,
                    juego.title,
                    juego.short_description || null,
                    juego.release_date || null,
                    juego.thumbnail || null,
                    juego.developer || null,
                    juego.publisher || null,
                    juego.game_url || null
                ]
            );

            let videojuegoId = resultado.insertId;
            if (!videojuegoId) {
                const [existente] = await conexion.execute(
                    "SELECT id FROM videojuegos WHERE freetogame_id = ?",
                    [juego.id]
                );
                videojuegoId = existente[0]?.id;
            }

            if (videojuegoId && juego.genre) {
                await conexion.execute(
                    `INSERT INTO generos (nombre)
                     VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
                    [juego.genre]
                );
                const [genero] = await conexion.execute(
                    "SELECT id FROM generos WHERE nombre = ?",
                    [juego.genre]
                );

                if (genero.length > 0) {
                    await conexion.execute(
                        `INSERT IGNORE INTO videojuego_generos
                         (videojuego_id, genero_id) VALUES (?, ?)`,
                        [videojuegoId, genero[0].id]
                    );
                }
            }

            if (videojuegoId && juego.platform) {
                await conexion.execute(
                    `INSERT INTO plataformas (nombre)
                     VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
                    [juego.platform]
                );
                const [plataforma] = await conexion.execute(
                    "SELECT id FROM plataformas WHERE nombre = ?",
                    [juego.platform]
                );

                if (plataforma.length > 0) {
                    await conexion.execute(
                        `INSERT IGNORE INTO videojuego_plataformas
                         (videojuego_id, plataforma_id) VALUES (?, ?)`,
                        [videojuegoId, plataforma[0].id]
                    );
                }
            }

            await conexion.commit();
            importados++;
        } catch (error) {
            if (conexion) {
                await conexion.rollback();
            }

            console.error(
                `No se pudo importar el juego externo ${juego.id}:`,
                error.message
            );

            omitidos++;
        } finally {
            if (conexion) {
                conexion.release();
            }
        }
    }

    return {
        total_api: juegos.length,
        procesados: importados,
        omitidos
    };
}

module.exports = {
    obtenerJuegosAPI,
    importarJuegos
};
