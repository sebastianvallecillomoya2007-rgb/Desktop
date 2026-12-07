const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config();
const pool = require("./config/db");

function splitStatements(sql) {
    const statements = [];
    let start = 0;
    let quote = null;

    for (let index = 0; index < sql.length; index += 1) {
        const character = sql[index];

        if (quote !== null) {
            if (character === "\\") {
                index += 1;
            } else if (character === quote) {
                if (sql[index + 1] === quote) {
                    index += 1;
                } else {
                    quote = null;
                }
            }

            continue;
        }

        if (character === "'" || character === '"' || character === "`") {
            quote = character;
        } else if (character === ";") {
            const statement = sql.slice(start, index).trim();
            if (statement) {
                statements.push(statement);
            }
            start = index + 1;
        }
    }

    if (quote !== null) {
        throw new Error("La migración contiene una cadena SQL sin cerrar");
    }

    const finalStatement = sql.slice(start).trim();
    if (finalStatement) {
        statements.push(finalStatement);
    }

    return statements;
}

async function runMigrations() {
    const migrationsDirectory = path.join(
        __dirname,
        "..",
        "database",
        "migrations"
    );

    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                name VARCHAR(255) NOT NULL,
                applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (name)
            ) ENGINE=InnoDB
              DEFAULT CHARSET=utf8mb4
              COLLATE=utf8mb4_unicode_ci
        `);

        const [appliedRows] = await pool.query(
            "SELECT name FROM schema_migrations"
        );
        const appliedMigrations = new Set(
            appliedRows.map(row => row.name)
        );
        const migrationFiles = fs
            .readdirSync(migrationsDirectory)
            .filter(file => file.toLowerCase().endsWith(".sql"))
            .sort();

        for (const file of migrationFiles) {
            if (appliedMigrations.has(file)) {
                console.log(`Omitida (ya aplicada): ${file}`);
                continue;
            }

            const sql = fs.readFileSync(
                path.join(migrationsDirectory, file),
                "utf8"
            );
            const statements = splitStatements(sql);

            if (statements.length === 0) {
                throw new Error(`La migración está vacía: ${file}`);
            }

            for (const statement of statements) {
                await pool.query(statement);
            }

            await pool.execute(
                "INSERT INTO schema_migrations (name) VALUES (?)",
                [file]
            );
            appliedMigrations.add(file);
            console.log(`Aplicada: ${file}`);
        }
    } finally {
        await pool.end();
    }
}

runMigrations().catch(error => {
    console.error("Error al ejecutar migraciones:", error);
    process.exitCode = 1;
});
