class AiServiceError extends Error {
    constructor(code, message, status = 503) {
        super(message);
        this.name = "AiServiceError";
        this.code = code;
        this.status = status;
    }
}

module.exports = { AiServiceError };
