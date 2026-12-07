
const express = require("express");

const {
    importarJuegos
} = require("../services/freetogame.service");

const router = express.Router();

router.post("/freetogame", async (req, res) => {
    try {
        console.log("Iniciando importación desde FreeToGame...");

        const resultado = await importarJuegos();

        if (resultado.procesados === 0 && resultado.omitidos > 0) {
            return res.status(500).json({
                error: "No se pudo importar ningún videojuego",
                resultado
            });
        }

        res.json({
            mensaje: resultado.omitidos > 0
                ? "Importación completada parcialmente"
                : "Importación completada",
            resultado
        });

    } catch (error) {
        console.error("Error en la importación:", error.message);

        res.status(500).json({
            error: "No se pudo completar la importación"
        });
    }
});

module.exports = router;
