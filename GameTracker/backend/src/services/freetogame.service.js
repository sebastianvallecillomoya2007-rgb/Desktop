
const pool = require("../config/db");

const API_URL = "https://www.freetogame.com/api/games";

// Obtener videojuegos desde FreeToGame
async function obtenerJuegosAPI() {
    const respuesta = await fetch(API_URL);

    if (!respuesta.ok) {
        throw new Error(
            `Error al consultar FreeToGame: ${respuesta.status}`
        );
    }

    return await respuesta.json();
}

// Importar videojuegos a MySQL
async function importarJuegos() {
    const juegos = await obtenerJuegosAPI();

    let importados = 0;
    let omitidos = 0;

    for (const juego of juegos) {
        try {
            await pool.execute(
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

            importados++;
        } catch (error) {
            console.error(
                `No se pudo importar ${juego.title}:`,
                error.message
            );

            omitidos++;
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
