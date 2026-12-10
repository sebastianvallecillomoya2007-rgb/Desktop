async function analyzeAchievements(tools) {
    const games = await tools.getAchievementProgress();
    const progress = games.map(game => ({
        gameId: game.videojuego_id,
        game: game.videojuego,
        registered: Number(game.logros_registrados),
        unlocked: Number(game.logros_desbloqueados),
        points: Number(game.puntos_obtenidos),
        percentage: game.porcentaje
    }));

    return {
        agent: "achievement-challenge-analyst",
        status: progress.length ? "data_available" : "insufficient_data",
        progress,
        closeToCompletion: progress.filter(game =>
            game.percentage !== null && game.percentage >= 80 && game.percentage < 100
        ),
        source: "registered_gametracker_achievements",
        caveats: [
            "El porcentaje usa solo logros cargados en GameTracker.",
            "No representa sincronizacion automatica con Steam, PlayStation o Xbox ni confirma requisitos externos."
        ]
    };
}

module.exports = { analyzeAchievements };
