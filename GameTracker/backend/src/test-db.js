
require("dotenv").config();

const pool = require("./config/db");

async function probarConexion() {
    try {
        const conexion = await pool.getConnection();

        console.log("Conexión a MySQL establecida correctamente.");

        const [resultado] = await conexion.query(
            "SELECT DATABASE() AS base_datos"
        );

        console.log("Base de datos:", resultado[0].base_datos);

        conexion.release();

    } catch (error) {
        console.error("Error al conectar con MySQL:");
        console.error(error.message);
        process.exitCode = 1;

    } finally {
        await pool.end();
    }
}

probarConexion();
