async function analyzeProfile(tools) {
    const signals = await tools.getTasteSignals();
    const favorites = signals.favoriteGames.map(game => ({
        gameId: game.videojuego_id,
        name: game.videojuego,
        genres: game.generos ? game.generos.split(", ") : []
    }));
    const genreExposure = signals.genreExposure.map(item => ({
        genre: item.genero,
        gamesInLibrary: Number(item.juegos),
        recordedHours: Number(item.horas_registradas)
    }));

    return {
        agent: "profile-taste-analyst",
        status: favorites.length || genreExposure.length ? "data_available" : "insufficient_data",
        explicitSignals: { favoriteGames: favorites },
        observedActivity: { genreExposure },
        caveats: [
            "Los juegos marcados como favoritos son una senal explicita del usuario.",
            "La presencia de un genero y las horas registradas describen actividad; no prueban que sea favorito."
        ]
    };
}

module.exports = { analyzeProfile };
