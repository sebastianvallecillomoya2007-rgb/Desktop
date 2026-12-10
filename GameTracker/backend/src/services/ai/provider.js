const { getAiConfig } = require("./config");
const { AiServiceError } = require("./errors");

function buildChatCompletionsUrl(baseUrl) {
    const normalized = baseUrl.replace(/\/+$/, "");
    return normalized.endsWith("/chat/completions")
        ? normalized
        : `${normalized}/chat/completions`;
}

async function generateChatCompletion({ messages, fetchImpl = globalThis.fetch, env }) {
    const config = getAiConfig(env);
    if (!config.configured) {
        throw new AiServiceError(
            "AI_NOT_CONFIGURED",
            "El asistente de IA todavía no está configurado.",
            503
        );
    }
    if (config.provider !== "openai-compatible") {
        throw new AiServiceError(
            "AI_PROVIDER_UNSUPPORTED",
            "El proveedor de IA configurado no es compatible.",
            503
        );
    }
    if (typeof fetchImpl !== "function") {
        throw new AiServiceError("AI_UNAVAILABLE", "El servicio de IA no está disponible.");
    }
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 12) {
        throw new AiServiceError("AI_INVALID_REQUEST", "La solicitud del asistente no es válida.", 400);
    }
    let totalCharacters = 0;
    for (const message of messages) {
        if (!message || !["system", "user", "assistant"].includes(message.role) ||
            typeof message.content !== "string" || !message.content.trim()) {
            throw new AiServiceError("AI_INVALID_REQUEST", "La solicitud del asistente no es válida.", 400);
        }
        totalCharacters += message.content.length;
        if (message.content.length > config.maxMessageChars || totalCharacters > 8_000) {
            throw new AiServiceError("AI_MESSAGE_TOO_LONG", "El mensaje supera el límite permitido.", 413);
        }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs);
    try {
        const response = await fetchImpl(buildChatCompletionsUrl(config.baseUrl), {
            method: "POST",
            headers: {
                Authorization: `Bearer ${config.apiKey}`,
                "Content-Type": "application/json",
                Accept: "application/json"
            },
            body: JSON.stringify({
                model: config.model,
                messages,
                max_tokens: config.maxOutputTokens,
                temperature: 0.4
            }),
            signal: controller.signal
        });

        if (!response.ok) {
            // No incluir cuerpo, URL, encabezados ni credenciales del proveedor en errores/logs.
            throw new AiServiceError(
                "AI_PROVIDER_ERROR",
                "El servicio de IA no pudo completar la solicitud.",
                502
            );
        }

        let payload;
        try {
            payload = await response.json();
        } catch {
            throw new AiServiceError(
                "AI_INVALID_PROVIDER_RESPONSE",
                "El servicio de IA devolvió una respuesta no válida.",
                502
            );
        }
        const content = payload?.choices?.[0]?.message?.content;
        if (typeof content !== "string" || !content.trim()) {
            throw new AiServiceError(
                "AI_INVALID_PROVIDER_RESPONSE",
                "El servicio de IA devolvió una respuesta no válida.",
                502
            );
        }
        return content.trim();
    } catch (error) {
        if (error instanceof AiServiceError) throw error;
        if (error?.name === "AbortError") {
            throw new AiServiceError("AI_TIMEOUT", "El asistente tardó demasiado en responder.", 504);
        }
        throw new AiServiceError("AI_UNAVAILABLE", "No se pudo conectar con el servicio de IA.", 502);
    } finally {
        clearTimeout(timeout);
    }
}

module.exports = { generateChatCompletion };
