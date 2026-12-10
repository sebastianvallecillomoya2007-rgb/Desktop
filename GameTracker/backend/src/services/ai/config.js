const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_MAX_OUTPUT_TOKENS = 700;
const DEFAULT_MAX_MESSAGE_CHARS = 2_000;
const DEFAULT_RATE_LIMIT = 10;
const DEFAULT_RATE_WINDOW_MS = 60_000;

function positiveInteger(value, fallback, maximum) {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0
        ? Math.min(parsed, maximum)
        : fallback;
}

function getAiConfig(env = process.env) {
    const provider = (env.AI_PROVIDER || "").trim().toLowerCase();
    const baseUrl = (env.AI_BASE_URL || "").trim().replace(/\/+$/, "");
    const apiKey = (env.AI_API_KEY || "").trim();
    const model = (env.AI_MODEL || "").trim();
    const configured = Boolean(provider && baseUrl && apiKey && model);

    return Object.freeze({
        configured,
        provider,
        baseUrl,
        apiKey,
        model,
        timeoutMs: positiveInteger(env.AI_TIMEOUT_MS, DEFAULT_TIMEOUT_MS, 60_000),
        maxOutputTokens: positiveInteger(
            env.AI_MAX_OUTPUT_TOKENS,
            DEFAULT_MAX_OUTPUT_TOKENS,
            2_000
        ),
        maxMessageChars: positiveInteger(
            env.AI_MAX_MESSAGE_CHARS,
            DEFAULT_MAX_MESSAGE_CHARS,
            8_000
        ),
        rateLimit: positiveInteger(env.AI_RATE_LIMIT, DEFAULT_RATE_LIMIT, 60),
        rateWindowMs: positiveInteger(
            env.AI_RATE_WINDOW_MS,
            DEFAULT_RATE_WINDOW_MS,
            3_600_000
        )
    });
}

module.exports = { getAiConfig };
