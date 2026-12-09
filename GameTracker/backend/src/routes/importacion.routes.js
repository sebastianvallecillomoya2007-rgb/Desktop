
const express = require("express");
const rateLimit = require("express-rate-limit");
const {
    authenticate,
    authorizePermission
} = require("../middleware/auth.middleware");

const {
    importarJuegos
} = require("../services/freetogame.service");

const router = express.Router();
const importarLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 1,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "La importación se puede ejecutar una vez cada cinco minutos" }
});

router.post(
    "/freetogame",
    authenticate,
    authorizePermission("gestionar_videojuegos"),
    importarLimiter,
    async (req, res) => {
    try {
        console.log("Iniciando importación desde FreeToGame...");

        const resultado = await importarJuegos();

        if (resultado.procesados === 0 && resultado.omitidos > 0) {
            return res.status(500).json({
                error: "No se pudo importar ningún videojuego",
                resultado
                }
            );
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
