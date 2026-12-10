async function analyzeStatistics(tools, { days = 30 } = {}) {
    const [allTime, period] = await Promise.all([
        tools.getStatistics(),
        tools.getActivityOverview({ days })
    ]);
    const sessionCount = Number(period.summary?.sesiones || 0);

    return {
        agent: "statistics-behavior-analyst",
        status: sessionCount > 0 || Number(allTime?.total_juegos || 0) > 0
            ? "data_available"
            : "insufficient_data",
        source: "gametracker_database",
        allTime: {
            games: Number(allTime?.total_juegos || 0),
            recordedHours: Number(allTime?.total_horas || 0),
            completedGames: Number(allTime?.juegos_completados || 0),
            abandonedGames: Number(allTime?.juegos_abandonados || 0),
            sessions: Number(allTime?.total_sesiones || 0),
            unlockedAchievements: Number(allTime?.logros_desbloqueados || 0)
        },
        period: {
            days: period.days,
            sessions: sessionCount,
            recordedMinutes: Number(period.summary?.minutos_registrados || 0),
            distinctGames: Number(period.summary?.juegos_distintos || 0),
            mostActiveGames: period.topGames.map(game => ({
                gameId: game.videojuego_id,
                name: game.videojuego,
                sessions: Number(game.sesiones),
                recordedMinutes: Number(game.minutos_registrados)
            }))
        },
        caveats: sessionCount === 0
            ? ["No hay sesiones registradas en el periodo; no se infieren tendencias de actividad."]
            : []
    };
}

module.exports = { analyzeStatistics };
