require("dotenv").config();
const bcrypt = require("bcryptjs");
const pool = require("../config/db");

const email = (process.env.ADMIN_BOOTSTRAP_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD || "";
const permissionRows = [
    ["ver_perfil", "Consultar perfiles de usuario", "usuarios"],
    ["editar_perfil", "Actualizar el perfil propio", "usuarios"],
    ["gestionar_usuarios", "Administrar usuarios y contenido", "usuarios"],
    ["gestionar_roles", "Administrar roles y permisos", "administracion"],
    ["gestionar_videojuegos", "Administrar el catálogo", "catalogo"],
    ["agregar_videojuegos", "Agregar juegos a la biblioteca", "biblioteca"],
    ["registrar_sesiones", "Registrar sesiones de juego", "seguimiento"],
    ["publicar_contenido", "Crear publicaciones", "comunidad"],
    ["comentar", "Comentar publicaciones", "comunidad"],
    ["gestionar_grupos", "Gestionar grupos", "comunidad"],
    ["consultar_rankings", "Consultar rankings", "rankings"],
];

async function provisionAdmin() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("ADMIN_BOOTSTRAP_EMAIL debe contener un correo válido");
    }
    if (password.length < 8 || password.length > 72) {
        throw new Error("ADMIN_BOOTSTRAP_PASSWORD debe tener entre 8 y 72 caracteres");
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        await connection.execute(
            `INSERT INTO roles (nombre, descripcion)
             VALUES ('administrador', 'Administrador de la plataforma')
             ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion)`
        );
        const [[role]] = await connection.execute(
            "SELECT id FROM roles WHERE nombre = 'administrador' FOR UPDATE"
        );

        for (const [name, description, module] of permissionRows) {
            await connection.execute(
                `INSERT INTO permisos (nombre, descripcion, modulo)
                 VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion), modulo = VALUES(modulo)`,
                [name, description, module]
            );
        }
        await connection.execute(
            `INSERT INTO rol_permisos (rol_id, permiso_id)
             SELECT ?, id FROM permisos
             ON DUPLICATE KEY UPDATE permiso_id = VALUES(permiso_id)`,
            [role.id]
        );

        const [[existing]] = await connection.execute(
            "SELECT id FROM usuarios WHERE correo = ? FOR UPDATE",
            [email]
        );
        if (existing) {
            const passwordHash = await bcrypt.hash(password, 12);
            await connection.execute(
                "UPDATE usuarios SET rol_id = ?, password_hash = ? WHERE id = ?",
                [role.id, passwordHash, existing.id]
            );
        } else {
            const username = email.split("@")[0].replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 50);
            if (username.length < 3) {
                throw new Error("El correo no permite generar un nombre de usuario válido");
            }
            const passwordHash = await bcrypt.hash(password, 12);
            await connection.execute(
                `INSERT INTO usuarios
                 (rol_id, nombre, nombre_usuario, correo, password_hash, estado)
                 VALUES (?, ?, ?, ?, ?, 'activo')`,
                [role.id, username, username, email, passwordHash]
            );
        }

        await connection.commit();
        process.stdout.write("Cuenta administrativa aprovisionada.\n");
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
        await pool.end();
    }
}

provisionAdmin().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
});
