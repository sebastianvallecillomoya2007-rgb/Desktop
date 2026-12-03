
const express = require("express");

const router = express.Router();

let juegos = [
    {
        id: 1,
        nombre: "Cyberpunk 2077",
        genero: "RPG",
        plataforma: "PC"
    },
    {
        id: 2,
        nombre: "Minecraft",
        genero: "Sandbox",
        plataforma: "PC"
    }
];

// GET: consultar videojuegos
router.get("/", (req, res) => {
    res.json({
        total: juegos.length,
        juegos: juegos
    });
});

// POST: registrar videojuego
router.post("/", (req, res) => {
    const { nombre, genero, plataforma } = req.body;

    if (!nombre || !genero || !plataforma) {
        return res.status(400).json({
            error: "Todos los campos son obligatorios"
        });
    }

    const nuevoJuego = {
        id: juegos.length + 1,
        nombre,
        genero,
        plataforma
    };

    juegos.push(nuevoJuego);

    res.status(201).json({
        mensaje: "Videojuego registrado correctamente",
        juego: nuevoJuego
    });
});

module.exports = router;

