const { createHash } = require("node:crypto");

function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (typeof secret !== "string" || Buffer.byteLength(secret, "utf8") < 32) {
        throw new Error("JWT_SECRET debe tener al menos 32 bytes");
    }
    return secret;
}

function hashTokenId(tokenId) {
    return createHash("sha256").update(tokenId).digest("hex");
}

module.exports = {
    getJwtSecret,
    hashTokenId
};
