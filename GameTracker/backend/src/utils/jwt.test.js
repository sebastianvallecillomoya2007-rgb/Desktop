const test = require("node:test");
const assert = require("node:assert/strict");
const {
    getJwtSecret,
    hashTokenId
} = require("./jwt");

test("rejects JWT secrets shorter than 32 bytes", () => {
    const previous = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "short-secret";

    try {
        assert.throws(() => getJwtSecret(), /32 bytes/);
    } finally {
        if (previous === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = previous;
        }
    }
});

test("accepts JWT secrets of at least 32 bytes", () => {
    const previous = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "0123456789abcdef0123456789abcdef";

    try {
        assert.equal(getJwtSecret(), process.env.JWT_SECRET);
    } finally {
        if (previous === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = previous;
        }
    }
});

test("hashes token identifiers deterministically without returning them", () => {
    const tokenId = "test-token-id";
    const firstHash = hashTokenId(tokenId);

    assert.match(firstHash, /^[a-f0-9]{64}$/);
    assert.equal(hashTokenId(tokenId), firstHash);
    assert.notEqual(hashTokenId("another-token-id"), firstHash);
    assert.notEqual(firstHash, tokenId);
});
