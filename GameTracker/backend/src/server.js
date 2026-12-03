
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

// Importar rutas
const juegosRoutes = require("./routes/juegos.routes");
console.log("RUTAS DE JUEGOS CARGADAS CORRECTAMENTE");
const importacionRoutes = require("./routes/importacion.routes");

const app = express();
const PORT = process.env.PORT || 3000;

// ==================================
// CONFIGURACIÓN DE SEGURIDAD
// ==================================

app.use(helmet());

app.use(cors());

// Limitar solicitudes
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        mensaje: "Demasiadas solicitudes. Intenta nuevamente más tarde."
    }
});

app.use(limiter);

// ==================================
// CONFIGURACIÓN DEL SERVIDOR
// ==================================

app.use(express.json({ limit: "10kb" }));

// ==================================
// RUTAS
// ==================================

// Ruta principal
app.get("/", (req, res) => {
    res.json({
        proyecto: "GameTracker",
        estado: "Servidor funcionando",
        mensaje: "API inicial de GameTracker"
    });
});

// Rutas de videojuegos
app.use("/api/juegos", juegosRoutes);
console.log("RUTA /api/juegos REGISTRADA");
app.use("/api/importacion", importacionRoutes);

// ==================================
// INICIAR SERVIDOR
// ==================================

const servidor = app.listen(PORT, () => {
    console.log(`GameTracker API funcionando en http://localhost:${PORT}`);
});

servidor.on("close", () => {
    console.log("El servidor se ha cerrado");
});

servidor.on("error", (error) => {
    console.error("Error del servidor:", error);
});

