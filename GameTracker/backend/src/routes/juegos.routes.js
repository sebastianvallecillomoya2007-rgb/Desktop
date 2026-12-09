const express = require("express");
const pool = require("../config/db");
const {
    authenticate,
    authorizePermission
} = require("../middleware/auth.middleware");

const router = express.Router();

const CAMPOS_VIDEOJUEGO = new Set([
    "nombre",
    "slug",
    "descripcion",
    "fecha_lanzamiento",
    "imagen_url",
    "puntuacion_rawg",
    "puntuacion_metacritic",
    "desarrollador",
    "distribuidor",
    "url_juego",
    "rawg_id",
    "freetogame_id"
]);

function enteroPositivo(valor) {
    return /^\d+$/.test(String(valor)) && Number(valor) > 0;
}

function validarFecha(valor) {
    return valor === null || /^\d{4}-\d{2}-\d{2}$/.test(String(valor));
}

function normalizarLista(valor) {
    if (valor === undefined) {
        return undefined;
    }

    if (!Array.isArray(valor)) {
        return [valor];
    }

    return valor;
}

async function resolverIds(conexion, tabla, lista) {
    if (lista === undefined) {
        return undefined;
    }

    const valores = [...new Set(lista
        .filter(valor => typeof valor === "string" || Number.isInteger(valor))
        .map(valor => typeof valor === "string" ? valor.trim() : valor)
        .filter(Boolean))];

    if (valores.length === 0) {
        return [];
    }

    const ids = valores.filter(valor => /^\d+$/.test(String(valor)));
    const nombres = valores.filter(valor => !/^\d+$/.test(String(valor)));
    const encontrados = [];

    if (ids.length > 0) {
        const marcadores = ids.map(() => "?").join(",");
        const [filas] = await conexion.execute(
            `SELECT id FROM ${tabla} WHERE id IN (${marcadores})`,
            ids
        );
        encontrados.push(...filas.map(fila => fila.id));
    }

    if (nombres.length > 0) {
        const marcadores = nombres.map(() => "?").join(",");
        const [filas] = await conexion.execute(
            `SELECT id FROM ${tabla} WHERE nombre IN (${marcadores})`,
            nombres
        );
        encontrados.push(...filas.map(fila => fila.id));
    }

    return [...new Set(encontrados)];
}

async function obtenerJuegosRelacionados(conexion, videojuegoId) {
    const [juego] = await conexion.execute(
        `SELECT v.*
         FROM videojuegos v
         WHERE v.id = ?`,
        [videojuegoId]
    );

    if (juego.length === 0) {
        return null;
    }

    const [generos] = await conexion.execute(
        `SELECT g.id, g.nombre
         FROM videojuego_generos vg
         JOIN generos g ON g.id = vg.genero_id
         WHERE vg.videojuego_id = ?
         ORDER BY g.nombre`,
        [videojuegoId]
    );

    const [plataformas] = await conexion.execute(
        `SELECT p.id, p.nombre
         FROM videojuego_plataformas vp
         JOIN plataformas p ON p.id = vp.plataforma_id
         WHERE vp.videojuego_id = ?
         ORDER BY p.nombre`,
        [videojuegoId]
    );

    return {
        ...juego[0],
        generos,
        plataformas
    };
}

router.get("/", async (req, res) => {
    const pagina = enteroPositivo(req.query.pagina) ? Number(req.query.pagina) : 1;
    const limiteSolicitado = enteroPositivo(req.query.limite)
        ? Number(req.query.limite)
        : 20;
    const limite = Math.min(limiteSolicitado, 100);
    const offset = (pagina - 1) * limite;

    const condiciones = [];
    const parametros = [];

    if (typeof req.query.buscar === "string" && req.query.buscar.trim()) {
        const texto = `%${req.query.buscar.trim()}%`;
        condiciones.push(
            "(v.nombre LIKE ? OR v.slug LIKE ? OR v.descripcion LIKE ?)"
        );
        parametros.push(texto, texto, texto);
    }

    if (typeof req.query.genero === "string" && req.query.genero.trim()) {
        condiciones.push(
            `EXISTS (
                SELECT 1 FROM videojuego_generos vg
                JOIN generos g ON g.id = vg.genero_id
                WHERE vg.videojuego_id = v.id
                  AND (g.id = ? OR g.nombre LIKE ?)
            )`
        );
        parametros.push(
            /^\d+$/.test(req.query.genero.trim()) ? Number(req.query.genero.trim()) : 0,
            req.query.genero.trim()
        );
    }

    if (typeof req.query.plataforma === "string" && req.query.plataforma.trim()) {
        condiciones.push(
            `EXISTS (
                SELECT 1 FROM videojuego_plataformas vp
                JOIN plataformas p ON p.id = vp.plataforma_id
                WHERE vp.videojuego_id = v.id
                  AND (p.id = ? OR p.nombre LIKE ?)
            )`
        );
        parametros.push(
            /^\d+$/.test(req.query.plataforma.trim())
                ? Number(req.query.plataforma.trim())
                : 0,
            req.query.plataforma.trim()
        );
    }

    const ordenesPermitidos = new Set([
        "nombre",
        "fecha_lanzamiento",
        "puntuacion_rawg",
        "puntuacion_metacritic",
        "fecha_registro"
    ]);
    const campoOrden = ordenesPermitidos.has(req.query.orden)
        ? req.query.orden
        : "nombre";
    const direccion = String(req.query.direccion).toLowerCase() === "desc"
        ? "DESC"
        : "ASC";
    const where = condiciones.length > 0
        ? `WHERE ${condiciones.join(" AND ")}`
        : "";

    try {
        const [conteo] = await pool.execute(
            `SELECT COUNT(*) AS total
             FROM videojuegos v ${where}`,
            parametros
        );

        const [filas] = await pool.execute(
            `SELECT
                v.id,
                v.rawg_id,
                v.freetogame_id,
                v.nombre,
                v.slug,
                v.descripcion,
                v.fecha_lanzamiento,
                v.imagen_url,
                v.puntuacion_rawg,
                v.puntuacion_metacritic,
                v.desarrollador,
                v.distribuidor,
                v.url_juego,
                v.fecha_registro,
                v.ultima_actualizacion,
                COALESCE(
                    (SELECT JSON_ARRAYAGG(
                        JSON_OBJECT('id', g.id, 'nombre', g.nombre)
                    )
                    FROM videojuego_generos vg
                    JOIN generos g ON g.id = vg.genero_id
                    WHERE vg.videojuego_id = v.id),
                    JSON_ARRAY()
                ) AS generos,
                COALESCE(
                    (SELECT JSON_ARRAYAGG(
                        JSON_OBJECT('id', p.id, 'nombre', p.nombre)
                    )
                    FROM videojuego_plataformas vp
                    JOIN plataformas p ON p.id = vp.plataforma_id
                    WHERE vp.videojuego_id = v.id),
                    JSON_ARRAY()
                ) AS plataformas
             FROM videojuegos v
             ${where}
             ORDER BY v.${campoOrden} ${direccion}
             LIMIT ? OFFSET ?`,
            [...parametros, limite, offset]
        );

        res.json({
            pagina,
            limite,
            total: conteo[0].total,
            paginas: Math.ceil(conteo[0].total / limite),
            juegos: filas
        });
    } catch (error) {
        console.error("Error al consultar videojuegos:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar los videojuegos"
        });
    }
});

router.get("/:id", async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({
            error: "El ID del videojuego no es válido"
        });
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        const juego = await obtenerJuegosRelacionados(conexion, Number(req.params.id));

        if (!juego) {
            return res.status(404).json({
                error: "Videojuego no encontrado"
            });
        }

        res.json({ juego });
    } catch (error) {
        console.error("Error al consultar videojuego:", error.message);
        res.status(500).json({
            error: "No se pudo consultar el videojuego"
        });
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
});

router.post(
    "/",
    authenticate,
    authorizePermission("gestionar_videojuegos"),
    async (req, res) => {
    const nombre = typeof req.body.nombre === "string"
        ? req.body.nombre.trim()
        : "";

    if (!nombre || nombre.length > 200) {
        return res.status(400).json({
            error: "El nombre es obligatorio y debe tener como máximo 200 caracteres"
        });
    }

    for (const campo of [
        "fecha_lanzamiento",
        "imagen_url",
        "desarrollador",
        "distribuidor",
        "url_juego",
        "slug"
    ]) {
        if (req.body[campo] !== undefined && req.body[campo] !== null &&
            typeof req.body[campo] !== "string") {
            return res.status(400).json({
                error: `El campo ${campo} debe ser texto`
            });
        }
    }

    if (req.body.fecha_lanzamiento !== undefined &&
        !validarFecha(req.body.fecha_lanzamiento)) {
        return res.status(400).json({
            error: "La fecha de lanzamiento debe tener formato YYYY-MM-DD"
        });
    }

    const generosSolicitados = normalizarLista(
        req.body.genero_ids ?? req.body.generos ?? req.body.genero
    );
    const plataformasSolicitadas = normalizarLista(
        req.body.plataforma_ids ?? req.body.plataformas ?? req.body.plataforma
    );

    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();

        const [duplicados] = await conexion.execute(
            "SELECT id FROM videojuegos WHERE nombre = ? LIMIT 1",
            [nombre]
        );

        if (duplicados.length > 0) {
            await conexion.rollback();
            return res.status(409).json({
                error: "Ya existe un videojuego con ese nombre"
            });
        }

        const generosIds = await resolverIds(conexion, "generos", generosSolicitados);
        const plataformasIds = await resolverIds(
            conexion,
            "plataformas",
            plataformasSolicitadas
        );

        if (generosIds !== undefined &&
            generosIds.length !== [...new Set(generosSolicitados)].length) {
            await conexion.rollback();
            return res.status(400).json({
                error: "Uno o más géneros no existen"
            });
        }

        if (plataformasIds !== undefined &&
            plataformasIds.length !== [...new Set(plataformasSolicitadas)].length) {
            await conexion.rollback();
            return res.status(400).json({
                error: "Una o más plataformas no existen"
            });
        }

        const [resultado] = await conexion.execute(
            `INSERT INTO videojuegos (
                rawg_id, freetogame_id, nombre, slug, descripcion,
                fecha_lanzamiento, imagen_url, puntuacion_rawg,
                puntuacion_metacritic, desarrollador, distribuidor, url_juego
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.body.rawg_id ?? null,
                req.body.freetogame_id ?? null,
                nombre,
                req.body.slug ?? null,
                req.body.descripcion ?? null,
                req.body.fecha_lanzamiento ?? null,
                req.body.imagen_url ?? null,
                req.body.puntuacion_rawg ?? null,
                req.body.puntuacion_metacritic ?? null,
                req.body.desarrollador ?? null,
                req.body.distribuidor ?? null,
                req.body.url_juego ?? null
            ]
        );

        for (const generoId of generosIds || []) {
            await conexion.execute(
                "INSERT INTO videojuego_generos (videojuego_id, genero_id) VALUES (?, ?)",
                [resultado.insertId, generoId]
            );
        }

        for (const plataformaId of plataformasIds || []) {
            await conexion.execute(
                "INSERT INTO videojuego_plataformas (videojuego_id, plataforma_id) VALUES (?, ?)",
                [resultado.insertId, plataformaId]
            );
        }

        await conexion.commit();
        const juego = await obtenerJuegosRelacionados(pool, resultado.insertId);

        res.status(201).json({
            mensaje: "Videojuego registrado correctamente",
            juego
        });
    } catch (error) {
        if (conexion) {
            await conexion.rollback();
        }

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                error: "Ya existe un videojuego con esa referencia externa o slug"
            });
        }

        console.error("Error al registrar videojuego:", error.message);
        res.status(500).json({
            error: "No se pudo registrar el videojuego"
        });
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
    }
);

router.patch(
    "/:id",
    authenticate,
    authorizePermission("gestionar_videojuegos"),
    async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({
            error: "El ID del videojuego no es válido"
        });
    }

    const campos = Object.keys(req.body).filter(campo =>
        CAMPOS_VIDEOJUEGO.has(campo)
    );

    if (req.body.fecha_lanzamiento !== undefined &&
        !validarFecha(req.body.fecha_lanzamiento)) {
        return res.status(400).json({
            error: "La fecha de lanzamiento debe tener formato YYYY-MM-DD"
        });
    }

    if (campos.length === 0 &&
        req.body.genero_ids === undefined &&
        req.body.generos === undefined &&
        req.body.genero === undefined &&
        req.body.plataforma_ids === undefined &&
        req.body.plataformas === undefined &&
        req.body.plataforma === undefined) {
        return res.status(400).json({
            error: "No se proporcionaron cambios"
        });
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();

        const [existentes] = await conexion.execute(
            "SELECT id FROM videojuegos WHERE id = ?",
            [req.params.id]
        );

        if (existentes.length === 0) {
            await conexion.rollback();
            return res.status(404).json({
                error: "Videojuego no encontrado"
            });
        }

        if (campos.includes("nombre")) {
            const nuevoNombre = req.body.nombre;
            if (typeof nuevoNombre !== "string" ||
                !nuevoNombre.trim() ||
                nuevoNombre.trim().length > 200) {
                await conexion.rollback();
                return res.status(400).json({
                    error: "El nombre debe tener entre 1 y 200 caracteres"
                });
            }

            const [duplicados] = await conexion.execute(
                "SELECT id FROM videojuegos WHERE nombre = ? AND id <> ? LIMIT 1",
                [nuevoNombre.trim(), req.params.id]
            );

            if (duplicados.length > 0) {
                await conexion.rollback();
                return res.status(409).json({
                    error: "Ya existe otro videojuego con ese nombre"
                });
            }

            req.body.nombre = nuevoNombre.trim();
        }

        if (campos.length > 0) {
            const asignaciones = campos.map(campo => `${campo} = ?`).join(", ");
            await conexion.execute(
                `UPDATE videojuegos SET ${asignaciones} WHERE id = ?`,
                [...campos.map(campo => req.body[campo]), req.params.id]
            );
        }

        const generosSolicitados = normalizarLista(
            req.body.genero_ids ?? req.body.generos ?? req.body.genero
        );
        const plataformasSolicitadas = normalizarLista(
            req.body.plataforma_ids ?? req.body.plataformas ?? req.body.plataforma
        );

        if (generosSolicitados !== undefined) {
            const ids = await resolverIds(conexion, "generos", generosSolicitados);
            if (ids.length !== [...new Set(generosSolicitados)].length) {
                await conexion.rollback();
                return res.status(400).json({
                    error: "Uno o más géneros no existen"
                });
            }

            await conexion.execute(
                "DELETE FROM videojuego_generos WHERE videojuego_id = ?",
                [req.params.id]
            );
            for (const id of ids) {
                await conexion.execute(
                    "INSERT INTO videojuego_generos (videojuego_id, genero_id) VALUES (?, ?)",
                    [req.params.id, id]
                );
            }
        }

        if (plataformasSolicitadas !== undefined) {
            const ids = await resolverIds(conexion, "plataformas", plataformasSolicitadas);
            if (ids.length !== [...new Set(plataformasSolicitadas)].length) {
                await conexion.rollback();
                return res.status(400).json({
                    error: "Una o más plataformas no existen"
                });
            }

            await conexion.execute(
                "DELETE FROM videojuego_plataformas WHERE videojuego_id = ?",
                [req.params.id]
            );
            for (const id of ids) {
                await conexion.execute(
                    "INSERT INTO videojuego_plataformas (videojuego_id, plataforma_id) VALUES (?, ?)",
                    [req.params.id, id]
                );
            }
        }

        await conexion.commit();
        const juego = await obtenerJuegosRelacionados(pool, Number(req.params.id));

        res.json({
            mensaje: "Videojuego actualizado",
            juego
        });
    } catch (error) {
        if (conexion) {
            await conexion.rollback();
        }

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                error: "Ya existe un videojuego con esa referencia externa o slug"
            });
        }

        console.error("Error al actualizar videojuego:", error.message);
        res.status(500).json({
            error: "No se pudo actualizar el videojuego"
        });
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
    }
);

router.delete(
    "/:id",
    authenticate,
    authorizePermission("gestionar_videojuegos"),
    async (req, res) => {
    if (!enteroPositivo(req.params.id)) {
        return res.status(400).json({
            error: "El ID del videojuego no es válido"
            }
        );
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        const [existentes] = await conexion.execute(
            "SELECT id FROM videojuegos WHERE id = ?",
            [req.params.id]
        );

        if (existentes.length === 0) {
            return res.status(404).json({
                error: "Videojuego no encontrado"
            });
        }

        const [referencias] = await conexion.execute(
            `SELECT DISTINCT k.TABLE_NAME AS tabla,
                    k.COLUMN_NAME AS columna
             FROM information_schema.KEY_COLUMN_USAGE k
             WHERE k.REFERENCED_TABLE_SCHEMA = DATABASE()
               AND k.REFERENCED_TABLE_NAME = 'videojuegos'
               AND k.REFERENCED_COLUMN_NAME = 'id'`
        );

        for (const referencia of referencias) {
            const [uso] = await conexion.execute(
                `SELECT 1 FROM ${conexion.escapeId(referencia.tabla)}
                 WHERE ${conexion.escapeId(referencia.columna)} = ? LIMIT 1`,
                [req.params.id]
            );

            if (uso.length > 0) {
                return res.status(409).json({
                    error: "No se puede eliminar el videojuego porque tiene datos asociados",
                    tabla: referencia.tabla
                });
            }
        }

        await conexion.execute(
            "DELETE FROM videojuegos WHERE id = ?",
            [req.params.id]
        );

        res.json({
            mensaje: "Videojuego eliminado correctamente"
        });
    } catch (error) {
        console.error("Error al eliminar videojuego:", error.message);
        res.status(500).json({
            error: "No se pudo eliminar el videojuego"
        });
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
});

module.exports = router;
