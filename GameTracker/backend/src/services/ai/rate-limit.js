const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const { getAiConfig } = require("./config");

function createAiRateLimiter(env = process.env) {
    const config = getAiConfig(env);
    return rateLimit({
        windowMs: config.rateWindowMs,
        limit: config.rateLimit,
        // Montar después de authenticate para contar por cuenta, con IP como respaldo.
        keyGenerator: req => req.usuario?.id
            ? `user:${req.usuario.id}`
            : ipKeyGenerator(req.ip),
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { error: "Alcanzaste el límite temporal del asistente. Intenta más tarde." }
    });
}

module.exports = { createAiRateLimiter };
