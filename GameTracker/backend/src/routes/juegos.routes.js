
const express = require("express");
const pool = require("../config/db");

const router = express.Router();

// ==================================
// GET: CONSULTAR VIDEOJUEGOS
// ==================================

router.get("/", async (req, res) => {
    try {
        const [filas] = await pool.query(`
            SELECT
                v.id,
                v.nombre,
                v.fecha_lanzamiento,
                v.imagen_url,
                v.puntuacion_rawg,
                v.puntuacion_metacritic,
                GROUP_CONCAT(DISTINCT g.nombre) AS generos,
                GROUP_CONCAT(DISTINCT p.nombre) AS plataformas
            FROM videojuegos v
            LEFT JOIN videojuego_generos vg
                ON v.id = vg.videojuego_id
            LEFT JOIN generos g
                ON vg.genero_id = g.id
            LEFT JOIN videojuego_plataformas vp
                ON v.id = vp.videojuego_id
            LEFT JOIN plataformas p
                ON vp.plataforma_id = p.id
            GROUP BY v.id
            ORDER BY v.nombre ASC
        `);

        const juegos = filas.map(juego => ({
            ...juego,
            generos: juego.generos ? juego.generos.split(",") : [],
            plataformas: juego.plataformas
                ? juego.plataformas.split(",")
                : []
        }));

        res.json({
            total: juegos.length,
            juegos
        });

    } catch (error) {
        console.error("Error al consultar videojuegos:", error.message);

        res.status(500).json({
            error: "No se pudieron consultar los videojuegos"
        });
    }
});


// ==================================
// POST: REGISTRAR VIDEOJUEGO
// ==================================

router.post("/", async (req, res) => {
    const { nombre, genero, plataforma } = req.body;

    if (
        typeof nombre !== "string" ||
        typeof genero !== "string" ||
        typeof plataforma !== "string" ||
        !nombre.trim() ||
        !genero.trim() ||
        !plataforma.trim()
    ) {
        return res.status(400).json({
            error: "Nombre, género y plataforma son obligatorios"
        });
    }

    let conexion;
    let transaccionIniciada = false;

    try {
        conexion = await pool.getConnection();

        await conexion.beginTransaction();
        transaccionIniciada = true;

        // Buscar el género
        const [generos] = await conexion.execute(
            "SELECT id FROM generos WHERE nombre = ?",
            [genero.trim()]
        );

        if (generos.length === 0) {
            await conexion.rollback();
            transaccionIniciada = false;

            return res.status(400).json({
                error: "El género indicado no existe en la base de datos"
            });
        }

        // Buscar la plataforma
        const [plataformas] = await conexion.execute(
            "SELECT id FROM plataformas WHERE nombre = ?",
            [plataforma.trim()]
        );

        if (plataformas.length === 0) {
            await conexion.rollback();
            transaccionIniciada = false;

            return res.status(400).json({
                error: "La plataforma indicada no existe en la base de datos"
            });
        }

        // Registrar videojuego
        const [resultado] = await conexion.execute(
            "INSERT INTO videojuegos (nombre) VALUES (?)",
            [nombre.trim()]
        );

        const videojuegoId = resultado.insertId;

        // Relacionar videojuego con género
        await conexion.execute(
            `INSERT INTO videojuego_generos
             (videojuego_id, genero_id) VALUES (?, ?)`,
            [videojuegoId, generos[0].id]
        );

        // Relacionar videojuego con plataforma
        await conexion.execute(
            `INSERT INTO videojuego_plataformas
             (videojuego_id, plataforma_id) VALUES (?, ?)`,
            [videojuegoId, plataformas[0].id]
        );

        await conexion.commit();
        transaccionIniciada = false;

        res.status(201).json({
            mensaje: "Videojuego registrado correctamente",
            juego: {
                id: videojuegoId,
                nombre: nombre.trim(),
                genero: genero.trim(),
                plataforma: plataforma.trim()
            }
        });

    } catch (error) {
        if (conexion && transaccionIniciada) {
            await conexion.rollback();
        }

        console.error("Error al registrar videojuego:", error.message);

        res.status(500).json({
            error: "No se pudo registrar el videojuego"
        });

    } finally {
        if (conexion) {
            conexion.release();
        }
    }
});

module.exports = router;


