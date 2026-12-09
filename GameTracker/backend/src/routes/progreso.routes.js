const express = require("express");
const pool = require("../config/db");
const { authenticate, authorize } = require("../middleware/auth.middleware");

const router = express.Router();

function enteroPositivo(valor) {
    return /^\d+$/.test(String(valor)) && Number(valor) > 0;
}

function validarFecha(valor) {
    return valor === null || /^\d{4}-\d{2}-\d{2}$/.test(String(valor));
}

async function recalcularObjetivo(conexion, objetivoId) {
    const [filas] = await conexion.execute(
        `SELECT o.id, o.valor_objetivo, p.valor_actual
         FROM objetivos o
         LEFT JOIN progreso_objetivos p ON p.objetivo_id = o.id
         WHERE o.id = ?`,
        [objetivoId]
    );

    if (filas.length === 0) {
        return null;
    }

    const objetivo = filas[0];
    const meta = Number(objetivo.valor_objetivo);
    const progreso = Math.max(0, Number(objetivo.valor_actual || 0));
    const porcentaje = meta > 0
        ? Math.min(100, (progreso / meta) * 100)
        : 0;

    await conexion.execute(
        `INSERT INTO progreso_objetivos
         (objetivo_id, valor_actual, porcentaje)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
         valor_actual = VALUES(valor_actual),
         porcentaje = VALUES(porcentaje),
         fecha_actualizacion = CURRENT_TIMESTAMP`,
        [objetivoId, progreso, porcentaje]
    );

    if (porcentaje >= 100) {
        await conexion.execute(
            `UPDATE objetivos SET estado = 'completado'
             WHERE id = ? AND estado <> 'cancelado'`,
            [objetivoId]
        );
    } else {
        await conexion.execute(
            `UPDATE objetivos SET estado = 'en_progreso'
             WHERE id = ? AND estado = 'pendiente'`,
            [objetivoId]
        );
    }

    const [actualizado] = await conexion.execute(
        `SELECT o.*, p.valor_actual, p.porcentaje
         FROM objetivos o
         LEFT JOIN progreso_objetivos p ON p.objetivo_id = o.id
         WHERE o.id = ?`,
        [objetivoId]
    );

    return actualizado[0];
}

router.use(authenticate);

router.get("/logros", async (req, res) => {
    const videojuegoId = req.query.videojuego_id;
    const condiciones = [];
    const parametros = [];

    if (videojuegoId !== undefined) {
        if (!enteroPositivo(videojuegoId)) {
            return res.status(400).json({
                error: "videojuego_id no es válido"
            });
        }
        condiciones.push("l.videojuego_id = ?");
        parametros.push(Number(videojuegoId));
    }

    const where = condiciones.length > 0
        ? `WHERE ${condiciones.join(" AND ")}`
        : "";

    try {
        const [filas] = await pool.execute(
            `SELECT l.id, l.videojuego_id, l.categoria_id, l.nombre,
                    l.descripcion, l.icono_url, l.puntos, l.rareza,
                    c.nombre AS categoria, v.nombre AS videojuego
             FROM logros l
             LEFT JOIN categorias_logros c ON c.id = l.categoria_id
             JOIN videojuegos v ON v.id = l.videojuego_id
             ${where}
             ORDER BY v.nombre, l.nombre`,
            parametros
        );
        res.json({ total: filas.length, logros: filas });
    } catch (error) {
        console.error("Error al consultar logros:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar los logros"
        });
    }
});

router.get("/logros/mis-logros", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT ul.id, ul.logro_id, ul.fecha_desbloqueo,
                    ul.puntos_obtenidos, l.nombre, l.descripcion,
                    l.icono_url, l.rareza, l.videojuego_id,
                    v.nombre AS videojuego
             FROM usuario_logros ul
             JOIN logros l ON l.id = ul.logro_id
             JOIN videojuegos v ON v.id = l.videojuego_id
             WHERE ul.usuario_id = ?
             ORDER BY ul.fecha_desbloqueo DESC`,
            [req.usuario.id]
        );
        res.json({ total: filas.length, logros: filas });
    } catch (error) {
        console.error("Error al consultar logros del usuario:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar los logros"
        });
    }
});

router.post("/logros/:logroId/desbloquear", async (req, res) => {
    if (!enteroPositivo(req.params.logroId)) {
        return res.status(400).json({
            error: "El ID del logro no es válido"
        });
    }

    try {
        const [logros] = await pool.execute(
            "SELECT id, puntos FROM logros WHERE id = ?",
            [req.params.logroId]
        );

        if (logros.length === 0) {
            return res.status(404).json({
                error: "Logro no encontrado"
            });
        }

        await pool.execute(
            `INSERT INTO usuario_logros
             (usuario_id, logro_id, puntos_obtenidos)
             VALUES (?, ?, ?)`,
            [req.usuario.id, req.params.logroId, logros[0].puntos || 0]
        );

        res.status(201).json({
            mensaje: "Logro desbloqueado"
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                error: "El logro ya fue desbloqueado"
            });
        }

        console.error("Error al desbloquear logro:", error.message);
        res.status(500).json({
            error: "No se pudo desbloquear el logro"
        });
    }
});

router.post("/logros", authorize("administrador"), async (req, res) => {
    const videojuegoId = Number(req.body.videojuego_id);
    const nombre = typeof req.body.nombre === "string"
        ? req.body.nombre.trim()
        : "";

    if (!enteroPositivo(videojuegoId) || !nombre || nombre.length > 150) {
        return res.status(400).json({
            error: "videojuego_id y nombre son obligatorios"
        });
    }

    const puntos = req.body.puntos === undefined ? 0 : Number(req.body.puntos);
    if (!Number.isInteger(puntos) || puntos < 0) {
        return res.status(400).json({
            error: "puntos debe ser un entero no negativo"
        });
    }

    const rarezas = ["comun", "raro", "epico", "legendario"];
    const rareza = rarezas.includes(req.body.rareza)
        ? req.body.rareza
        : "comun";

    try {
        const [juegos] = await pool.execute(
            "SELECT id FROM videojuegos WHERE id = ?",
            [videojuegoId]
        );
        if (juegos.length === 0) {
            return res.status(404).json({
                error: "Videojuego no encontrado"
            });
        }

        const categoriaId = enteroPositivo(req.body.categoria_id)
            ? Number(req.body.categoria_id)
            : null;

        if (categoriaId) {
            const [categorias] = await pool.execute(
                "SELECT id FROM categorias_logros WHERE id = ?",
                [categoriaId]
            );
            if (categorias.length === 0) {
                return res.status(400).json({
                    error: "La categoría no existe"
                });
            }
        }

        const [resultado] = await pool.execute(
            `INSERT INTO logros
             (videojuego_id, categoria_id, nombre, descripcion,
              icono_url, puntos, rareza)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                videojuegoId,
                categoriaId,
                nombre,
                typeof req.body.descripcion === "string"
                    ? req.body.descripcion
                    : null,
                typeof req.body.icono_url === "string"
                    ? req.body.icono_url
                    : null,
                puntos,
                rareza
            ]
        );

        res.status(201).json({
            mensaje: "Logro creado",
            logro_id: resultado.insertId
        });
    } catch (error) {
        console.error("Error al crear logro:", error.message);
        res.status(500).json({
            error: "No se pudo crear el logro"
        });
    }
});

router.get("/objetivos", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT o.*, p.valor_actual, p.porcentaje,
                    b.videojuego_id, v.nombre AS videojuego
             FROM objetivos o
             JOIN bibliotecas b ON b.id = o.biblioteca_id
             JOIN videojuegos v ON v.id = b.videojuego_id
             LEFT JOIN progreso_objetivos p ON p.objetivo_id = o.id
             WHERE b.usuario_id = ?
             ORDER BY o.fecha_creacion DESC`,
            [req.usuario.id]
        );

        res.json({ total: filas.length, objetivos: filas });
    } catch (error) {
        console.error("Error al consultar objetivos:", error.message);
        res.status(500).json({
            error: "No se pudieron consultar los objetivos"
        });
    }
});

router.post("/objetivos", async (req, res) => {
    const videojuegoId = Number(req.body.videojuego_id);
    const titulo = typeof req.body.titulo === "string"
        ? req.body.titulo.trim()
        : "";
    const valorObjetivo = Number(req.body.valor_objetivo);

    if (!enteroPositivo(videojuegoId) ||
        !titulo ||
        titulo.length > 150 ||
        !Number.isFinite(valorObjetivo) ||
        valorObjetivo <= 0) {
        return res.status(400).json({
            error: "videojuego_id, título y valor_objetivo válido son obligatorios"
        });
    }

    if (req.body.fecha_limite !== undefined &&
        !validarFecha(req.body.fecha_limite)) {
        return res.status(400).json({
            error: "fecha_limite debe tener formato YYYY-MM-DD"
        });
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();

        const [bibliotecas] = await conexion.execute(
            `SELECT id FROM bibliotecas
             WHERE usuario_id = ? AND videojuego_id = ?`,
            [req.usuario.id, videojuegoId]
        );

        if (bibliotecas.length === 0) {
            await conexion.rollback();
            return res.status(404).json({
                error: "El videojuego debe estar en la biblioteca"
            });
        }

        const [resultado] = await conexion.execute(
            `INSERT INTO objetivos
             (biblioteca_id, titulo, descripcion, valor_objetivo,
              unidad, fecha_limite)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                bibliotecas[0].id,
                titulo,
                typeof req.body.descripcion === "string"
                    ? req.body.descripcion
                    : null,
                valorObjetivo,
                typeof req.body.unidad === "string"
                    ? req.body.unidad
                    : null,
                req.body.fecha_limite || null
            ]
        );

        await conexion.execute(
            `INSERT INTO progreso_objetivos
             (objetivo_id, valor_actual, porcentaje)
             VALUES (?, 0, 0)`,
            [resultado.insertId]
        );

        await conexion.commit();
        res.status(201).json({
            mensaje: "Objetivo creado",
            objetivo_id: resultado.insertId
        });
    } catch (error) {
        if (conexion) {
            await conexion.rollback();
        }
        console.error("Error al crear objetivo:", error.message);
        res.status(500).json({
            error: "No se pudo crear el objetivo"
        });
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
});

router.patch("/objetivos/:objetivoId", async (req, res) => {
    if (!enteroPositivo(req.params.objetivoId)) {
        return res.status(400).json({
            error: "El ID del objetivo no es válido"
        });
    }

    if (req.body.fecha_limite !== undefined &&
        !validarFecha(req.body.fecha_limite)) {
        return res.status(400).json({
            error: "fecha_limite debe tener formato YYYY-MM-DD"
        });
    }

    let conexion;
    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();

        const [objetivos] = await conexion.execute(
            `SELECT o.*
             FROM objetivos o
             JOIN bibliotecas b ON b.id = o.biblioteca_id
             WHERE o.id = ? AND b.usuario_id = ?`,
            [req.params.objetivoId, req.usuario.id]
        );

        if (objetivos.length === 0) {
            await conexion.rollback();
            return res.status(404).json({
                error: "Objetivo no encontrado"
            });
        }

        const campos = [];
        const valores = [];

        if (req.body.titulo !== undefined) {
            const titulo = String(req.body.titulo).trim();
            if (!titulo || titulo.length > 150) {
                await conexion.rollback();
                return res.status(400).json({
                    error: "El título debe tener entre 1 y 150 caracteres"
                });
            }
            campos.push("titulo = ?");
            valores.push(titulo);
        }

        if (req.body.descripcion !== undefined) {
            campos.push("descripcion = ?");
            valores.push(String(req.body.descripcion));
        }

        if (req.body.valor_objetivo !== undefined) {
            const meta = Number(req.body.valor_objetivo);
            if (!Number.isFinite(meta) || meta <= 0) {
                await conexion.rollback();
                return res.status(400).json({
                    error: "valor_objetivo debe ser mayor que cero"
                });
            }
            campos.push("valor_objetivo = ?");
            valores.push(meta);
        }

        if (req.body.unidad !== undefined) {
            campos.push("unidad = ?");
            valores.push(String(req.body.unidad));
        }

        if (req.body.fecha_limite !== undefined) {
            campos.push("fecha_limite = ?");
            valores.push(req.body.fecha_limite);
        }

        if (["pendiente", "en_progreso", "completado", "cancelado"]
            .includes(req.body.estado)) {
            campos.push("estado = ?");
            valores.push(req.body.estado);
        }

        if (campos.length === 0 && req.body.valor_actual === undefined) {
            await conexion.rollback();
            return res.status(400).json({
                error: "No se proporcionaron cambios"
            });
        }

        if (campos.length > 0) {
            await conexion.execute(
                `UPDATE objetivos SET ${campos.join(", ")}
                 WHERE id = ?`,
                [...valores, req.params.objetivoId]
            );
        }

        if (req.body.valor_actual !== undefined) {
            const progreso = Number(req.body.valor_actual);
            if (!Number.isFinite(progreso) || progreso < 0) {
                await conexion.rollback();
                return res.status(400).json({
                    error: "valor_actual debe ser un número no negativo"
                });
            }

            await conexion.execute(
                `INSERT INTO progreso_objetivos
                 (objetivo_id, valor_actual, porcentaje)
                 VALUES (?, ?, 0)
                 ON DUPLICATE KEY UPDATE valor_actual = VALUES(valor_actual)`,
                [req.params.objetivoId, progreso]
            );
        }

        await conexion.commit();
        const objetivo = await recalcularObjetivo(
            pool,
            Number(req.params.objetivoId)
        );

        res.json({
            mensaje: "Objetivo actualizado",
            objetivo
        });
    } catch (error) {
        if (conexion) {
            await conexion.rollback();
        }
        console.error("Error al actualizar objetivo:", error.message);
        res.status(500).json({
            error: "No se pudo actualizar el objetivo"
        });
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
});

router.delete("/objetivos/:objetivoId", async (req, res) => {
    if (!enteroPositivo(req.params.objetivoId)) {
        return res.status(400).json({
            error: "El ID del objetivo no es válido"
        });
    }

    try {
        const [resultado] = await pool.execute(
            `DELETE o FROM objetivos o
             JOIN bibliotecas b ON b.id = o.biblioteca_id
             WHERE o.id = ? AND b.usuario_id = ?`,
            [req.params.objetivoId, req.usuario.id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                error: "Objetivo no encontrado"
            });
        }

        res.json({ mensaje: "Objetivo eliminado" });
    } catch (error) {
        console.error("Error al eliminar objetivo:", error.message);
        res.status(500).json({
            error: "No se pudo eliminar el objetivo"
        });
    }
});

router.get("/progreso", async (req, res) => {
    try {
        const [filas] = await pool.execute(
            `SELECT o.id, o.titulo, o.valor_objetivo, o.unidad,
                    o.estado, o.fecha_limite,
                    p.valor_actual, p.porcentaje,
                    b.videojuego_id, v.nombre AS videojuego
             FROM objetivos o
             JOIN bibliotecas b ON b.id = o.biblioteca_id
             JOIN videojuegos v ON v.id = b.videojuego_id
             LEFT JOIN progreso_objetivos p ON p.objetivo_id = o.id
             WHERE b.usuario_id = ?
             ORDER BY o.fecha_creacion DESC`,
            [req.usuario.id]
        );

        res.json({ total: filas.length, progreso: filas });
    } catch (error) {
        console.error("Error al consultar progreso:", error.message);
        res.status(500).json({
            error: "No se pudo consultar el progreso"
        });
    }
});

module.exports = router;
