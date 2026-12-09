const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");

process.env.DB_HOST = process.env.DB_HOST || "127.0.0.1";
process.env.DB_PORT = process.env.DB_PORT || "3306";
process.env.DB_USER = process.env.DB_USER || "test-only";
process.env.DB_PASSWORD = process.env.DB_PASSWORD || "test-only";
process.env.DB_NAME = process.env.DB_NAME || "gametracker_test";
process.env.JWT_SECRET =
    process.env.JWT_SECRET || "test-secret-with-more-than-32-bytes-123";
process.env.CORS_ORIGINS = "http://localhost:5173";

const app = require("./server");
const pool = require("./config/db");

let servidor;
let baseUrl;

before(async () => {
    servidor = app.listen(0, "127.0.0.1");
    await once(servidor, "listening");
    baseUrl = `http://127.0.0.1:${servidor.address().port}`;
});

after(async () => {
    if (servidor) {
        await new Promise((resolve, reject) => {
            servidor.close(error => error ? reject(error) : resolve());
        });
    }
    await pool.end();
});

test("public health endpoint responds without server-identifying header", async () => {
    const response = await fetch(`${baseUrl}/`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.proyecto, "GameTracker");
    assert.equal(response.headers.get("x-powered-by"), null);
});

test("CORS allows configured origin and omits unconfigured origin", async () => {
    const allowed = await fetch(`${baseUrl}/`, {
        headers: { Origin: "http://localhost:5173" }
    });
    const blocked = await fetch(`${baseUrl}/`, {
        headers: { Origin: "https://not-allowed.example" }
    });

    assert.equal(
        allowed.headers.get("access-control-allow-origin"),
        "http://localhost:5173"
    );
    assert.equal(blocked.headers.get("access-control-allow-origin"), null);
});

test("administration, statistics, and import routes require authentication", async () => {
    const paths = [
        "/api/admin/usuarios",
        "/api/estadisticas/general",
        "/api/comunidad/reportes"
    ];

    for (const path of paths) {
        const response = await fetch(`${baseUrl}${path}`);
        assert.equal(response.status, 401, path);
    }

    const importResponse = await fetch(
        `${baseUrl}/api/importacion/freetogame`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{}"
        }
    );
    assert.equal(importResponse.status, 401);
});

test("invalid JSON receives a safe client error", async () => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{invalid"
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "JSON inválido" });
});
