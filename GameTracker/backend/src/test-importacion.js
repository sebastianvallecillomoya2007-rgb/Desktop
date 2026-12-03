
require("dotenv").config();

const {
    obtenerJuegosAPI,
    importarJuegos
} = require("./services/freetogame.service");

async function probarImportacion() {
    try {
        console.log("Consultando FreeToGame...");

        const juegos = await obtenerJuegosAPI();

        console.log("Videojuegos encontrados:", juegos.length);
        console.log("Primer videojuego:", juegos[0].title);

        console.log("\nIniciando importación a MySQL...");

        const resultado = await importarJuegos();

        console.log("\nResultado de la importación:");
        console.log(resultado);

    } catch (error) {
        console.error("Error en la prueba:", error.message);
    } finally {
        process.exit();
    }
}

probarImportacion();
