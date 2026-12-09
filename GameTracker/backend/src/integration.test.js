require("dotenv").config();

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");

const allowedHosts = new Set(["localhost", "127.0.0.1", "::1"]);
if (
    process.env.DB_NAME !== "gametracker_test" ||
    !allowedHosts.has(process.env.DB_HOST)
) {
    throw new Error(
        "Integration tests require a local database named gametracker_test"
    );
}

process.env.JWT_SECRET =
    process.env.JWT_SECRET || "test-secret-with-more-than-32-bytes-123";
process.env.CORS_ORIGINS = "http://localhost:5173";

const app = require("./server");
const pool = require("./config/db");

let server;
let baseUrl;
let fixtureUserId;
let fixtureGameId;

async function request(path, { method = "GET", token, body } = {}) {
    const headers = {};
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    if (body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    return {
        response,
        body: await response.json()
    };
}

before(async () => {
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    try {
        if (server) {
            await new Promise((resolve, reject) => {
                server.close(error => error ? reject(error) : resolve());
            });
        }
    } finally {
        try {
            if (fixtureUserId) {
                await pool.execute("DELETE FROM usuarios WHERE id = ?", [
                    fixtureUserId
                ]);
            }
            if (fixtureGameId) {
                await pool.execute("DELETE FROM videojuegos WHERE id = ?", [
                    fixtureGameId
                ]);
            }
        } finally {
            await pool.end();
        }
    }
});

test("authenticated library and community CRUD works on migrated MySQL", async () => {
    const suffix = randomUUID();
    const [juego] = await pool.execute(
        "INSERT INTO videojuegos (nombre, slug) VALUES (?, ?)",
        [`Integration game ${suffix}`, `integration-${suffix}`]
    );
    fixtureGameId = juego.insertId;

    const registro = await request("/api/auth/registro", {
        method: "POST",
        body: {
            nombre: "Integration Test",
            nombre_usuario: `integration_${suffix.slice(0, 12)}`,
            correo: `integration-${suffix}@example.test`,
            password: "integration-password-123"
        }
    });
    assert.equal(registro.response.status, 201);
    fixtureUserId = registro.body.usuario.id;

    const login = await request("/api/auth/login", {
        method: "POST",
        body: {
            identificador: registro.body.usuario.correo,
            password: "integration-password-123"
        }
    });
    assert.equal(login.response.status, 200);
    const token = login.body.token;
    assert.ok(token);

    const perfil = await request("/api/auth/perfil", { token });
    assert.equal(perfil.response.status, 200);

    const perfilActualizado = await request("/api/auth/perfil", {
        method: "PATCH",
        token,
        body: { nombre: "Integration Updated" }
    });
    assert.equal(perfilActualizado.response.status, 200);
    assert.equal(perfilActualizado.body.usuario.nombre, "Integration Updated");

    const agregado = await request("/api/biblioteca", {
        method: "POST",
        token,
        body: { videojuego_id: fixtureGameId }
    });
    assert.equal(agregado.response.status, 201);
    assert.equal(agregado.body.item.favorito, 0);

    const marcadoFavorito = await request(
        `/api/biblioteca/favoritos/${fixtureGameId}`,
        { method: "PUT", token }
    );
    assert.equal(marcadoFavorito.response.status, 200);

    const favoritos = await request("/api/biblioteca/favoritos/lista", { token });
    assert.equal(favoritos.response.status, 200);
    assert.equal(favoritos.body.total, 1);

    const biblioteca = await request("/api/biblioteca", { token });
    assert.equal(biblioteca.response.status, 200);
    assert.equal(biblioteca.body.total, 1);
    assert.equal(biblioteca.body.biblioteca[0].favorito, 1);

    const bibliotecaActualizada = await request(
        `/api/biblioteca/${fixtureGameId}`,
        {
            method: "PATCH",
            token,
            body: { estado: "Completado", horas_totales: 2 }
        }
    );
    assert.equal(bibliotecaActualizada.response.status, 200);

    const sesion = await request(
        `/api/biblioteca/${fixtureGameId}/sesiones`,
        {
            method: "POST",
            token,
            body: {
                fecha_inicio: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
                notas: "integration"
            }
        }
    );
    assert.equal(sesion.response.status, 201);

    const cierreSesion = await request(
        `/api/biblioteca/sesiones/${sesion.body.sesion_id}/cerrar`,
        {
            method: "PATCH",
            token,
            body: {
                fecha_fin: new Date().toISOString()
            }
        }
    );
    assert.equal(cierreSesion.response.status, 200);

    const sesiones = await request("/api/biblioteca/sesiones", { token });
    assert.equal(sesiones.response.status, 200);
    assert.equal(sesiones.body.total, 1);

    const lista = await request("/api/biblioteca/listas", {
        method: "POST",
        token,
        body: { nombre: `Lista ${suffix.slice(0, 8)}` }
    });
    assert.equal(lista.response.status, 201);

    const juegoEnLista = await request(
        `/api/biblioteca/listas/${lista.body.lista_id}/videojuegos`,
        {
            method: "POST",
            token,
            body: { videojuego_id: fixtureGameId }
        }
    );
    assert.equal(juegoEnLista.response.status, 201);

    const listas = await request("/api/biblioteca/listas", { token });
    assert.equal(listas.response.status, 200);
    assert.equal(listas.body.listas[0].total_videojuegos, 1);

    const juegoFueraLista = await request(
        `/api/biblioteca/listas/${lista.body.lista_id}/videojuegos/${fixtureGameId}`,
        { method: "DELETE", token }
    );
    assert.equal(juegoFueraLista.response.status, 200);

    const listaEliminada = await request(
        `/api/biblioteca/listas/${lista.body.lista_id}`,
        { method: "DELETE", token }
    );
    assert.equal(listaEliminada.response.status, 200);

    const publicacion = await request("/api/comunidad/publicaciones", {
        method: "POST",
        token,
        body: { contenido: "Integration publication" }
    });
    assert.equal(publicacion.response.status, 201);

    const comentario = await request(
        `/api/comunidad/publicaciones/${publicacion.body.publicacion_id}/comentarios`,
        {
            method: "POST",
            token,
            body: { contenido: "Integration comment" }
        }
    );
    assert.equal(comentario.response.status, 201);

    const publicaciones = await request("/api/comunidad/publicaciones", { token });
    assert.equal(publicaciones.response.status, 200);
    assert.ok(publicaciones.body.publicaciones.some(
        item => item.id === publicacion.body.publicacion_id
    ));

    const comentarios = await request(
        `/api/comunidad/publicaciones/${publicacion.body.publicacion_id}/comentarios`,
        { token }
    );
    assert.equal(comentarios.response.status, 200);
    assert.equal(comentarios.body.total, 1);

    const reaccion = await request(
        `/api/comunidad/publicaciones/${publicacion.body.publicacion_id}/reaccion`,
        {
            method: "PUT",
            token,
            body: { tipo: "me_gusta" }
        }
    );
    assert.equal(reaccion.response.status, 200);

    const comentarioEliminado = await request(
        `/api/comunidad/comentarios/${comentario.body.comentario_id}`,
        { method: "DELETE", token }
    );
    assert.equal(comentarioEliminado.response.status, 200);

    const reaccionEliminada = await request(
        `/api/comunidad/publicaciones/${publicacion.body.publicacion_id}/reaccion`,
        { method: "DELETE", token }
    );
    assert.equal(reaccionEliminada.response.status, 200);

    const publicacionEliminada = await request(
        `/api/comunidad/publicaciones/${publicacion.body.publicacion_id}`,
        { method: "DELETE", token }
    );
    assert.equal(publicacionEliminada.response.status, 200);

    const grupo = await request("/api/comunidad/grupos", {
        method: "POST",
        token,
        body: { nombre: `Grupo ${suffix.slice(0, 8)}` }
    });
    assert.equal(grupo.response.status, 201);

    const miembro = await request(
        `/api/comunidad/grupos/${grupo.body.grupo_id}/miembros`,
        { token }
    );
    assert.equal(miembro.response.status, 200);
    assert.equal(miembro.body.total, 1);

    const grupoEliminado = await request(
        `/api/comunidad/grupos/${grupo.body.grupo_id}`,
        { method: "DELETE", token }
    );
    assert.equal(grupoEliminado.response.status, 200);

    const estadisticas = await request(
        "/api/biblioteca/estadisticas/personales",
        { token }
    );
    assert.equal(estadisticas.response.status, 200);
    assert.equal(estadisticas.body.estadisticas.total_juegos, 1);

    const favoritoEliminado = await request(
        `/api/biblioteca/favoritos/${fixtureGameId}`,
        { method: "DELETE", token }
    );
    assert.equal(favoritoEliminado.response.status, 200);

    const bibliotecaEliminada = await request(
        `/api/biblioteca/${fixtureGameId}`,
        { method: "DELETE", token }
    );
    assert.equal(bibliotecaEliminada.response.status, 200);

    const cierreSesionToken = await request("/api/auth/logout", {
        method: "POST",
        token
    });
    assert.equal(cierreSesionToken.response.status, 200);

    const tokenRevocado = await request("/api/auth/perfil", { token });
    assert.equal(tokenRevocado.response.status, 401);
});
