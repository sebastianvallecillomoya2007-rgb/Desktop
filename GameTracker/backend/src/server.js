
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("node:path");
require("dotenv").config();

// Importar rutas
const juegosRoutes = require("./routes/juegos.routes");
console.log("RUTAS DE JUEGOS CARGADAS CORRECTAMENTE");
const importacionRoutes = require("./routes/importacion.routes");
const authRoutes = require("./routes/auth.routes");
const bibliotecaRoutes = require("./routes/biblioteca.routes");
const progresoRoutes = require("./routes/progreso.routes");
const comunidadRoutes = require("./routes/comunidad.routes");
const estadisticasRoutes = require("./routes/estadisticas.routes");
const adminRoutes = require("./routes/admin.routes");
const aiRoutes = require("./routes/ai.routes");

const app = express();
const PORT = process.env.PORT || 3000;
const allowedOrigins = new Set(
    (process.env.CORS_ORIGINS ||
        "http://localhost:5173,http://127.0.0.1:5173")
        .split(",")
        .map(origin => origin.trim())
        .filter(Boolean)
);

// ==================================
// CONFIGURACIÓN DE SEGURIDAD
// ==================================

app.use(helmet());
app.disable("x-powered-by");

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 600
}));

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
app.use("/uploads/profile", express.static(path.join(__dirname, "..", "uploads", "profiles"), {
    immutable: true,
    maxAge: "1y"
}));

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
app.use("/api/auth", authRoutes);
app.use("/api/biblioteca", bibliotecaRoutes);
app.use("/api", progresoRoutes);
app.use("/api", estadisticasRoutes);
app.use("/api/comunidad", comunidadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);

app.use((req, res) => {
    res.status(404).json({
        error: "Ruta no encontrada"
    });
});

app.use((error, req, res, next) => {
    const status = Number.isInteger(error.status) ? error.status : 500;
    console.error(`Error HTTP ${status}:`, error.message);
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ error: "JSON inválido" });
    }
    if (error.type === "entity.too.large") {
        return res.status(413).json({ error: "La solicitud es demasiado grande" });
    }
    res.status(status >= 400 && status < 500 ? status : 500).json({
        error: status >= 400 && status < 500
            ? "Solicitud inválida"
            : "Error interno del servidor"
    });
});

// ==================================
// INICIAR SERVIDOR
// ==================================

if (require.main === module) {
    const servidor = app.listen(PORT, () => {
        console.log(`GameTracker API funcionando en http://localhost:${PORT}`);
    });

    servidor.on("close", () => {
        console.log("El servidor se ha cerrado");
    });

    servidor.on("error", error => {
        console.error("Error del servidor:", error.message);
    });
}

module.exports = app;

