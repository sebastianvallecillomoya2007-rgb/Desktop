function normalize(value) {
    return String(value || "")
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

async function analyzeCatalog(tools) {
    const rows = await tools.getCatalogQualityData({ limit: 1_000 });
    const findings = [];
    const names = new Map();
    const slugs = new Map();

    for (const game of rows) {
        const missing = [];
        if (!game.nombre?.trim()) missing.push("name");
        if (!game.descripcion?.trim()) missing.push("description");
        if (!game.imagen_url?.trim()) missing.push("cover_image");
        if (!game.fecha_lanzamiento) missing.push("release_date");
        if (!game.desarrollador?.trim()) missing.push("developer");
        if (!game.distribuidor?.trim()) missing.push("publisher");
        if (Number(game.generos_registrados) === 0) missing.push("genre");
        if (missing.length) findings.push({ gameId: game.id, game: game.nombre, missing });

        const normalizedName = normalize(game.nombre);
        const normalizedSlug = normalize(game.slug);
        for (const [key, index] of [[normalizedName, names], [normalizedSlug, slugs]]) {
            if (!key) continue;
            if (index.has(key)) {
                findings.push({
                    gameId: game.id,
                    game: game.nombre,
                    possibleDuplicateOf: index.get(key),
                    matchedBy: index === names ? "normalized_name" : "normalized_slug"
                });
            } else {
                index.set(key, game.id);
            }
        }
    }

    return {
        agent: "catalog-quality-assistant",
        status: rows.length ? "data_available" : "insufficient_data",
        inspectedGames: rows.length,
        findings,
        writesPerformed: false,
        caveats: rows.length === 1_000
            ? ["El analisis cubre hasta 1,000 registros recientes del catalogo."]
            : ["Los duplicados son candidatos por coincidencia de nombre o slug normalizado y requieren revision humana."]
    };
}

module.exports = { analyzeCatalog };
