function validDate(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

async function analyzeSessions(tools) {
    const sessions = await tools.getRecentSessions({ limit: 50 });
    const findings = [];
    const exactStarts = new Map();

    for (const session of sessions) {
        const start = validDate(session.fecha_inicio);
        const end = validDate(session.fecha_fin);
        const duration = session.duracion_minutos === null
            ? null
            : Number(session.duracion_minutos);
        const flags = [];

        if (!start) flags.push("missing_or_invalid_start");
        if (!end) flags.push("open_session");
        if (duration === null || !Number.isFinite(duration)) flags.push("missing_duration");
        if (duration !== null && (!Number.isFinite(duration) || duration < 0 || duration > 24 * 60)) {
            flags.push("duration_out_of_expected_range");
        }
        if (start && end && end < start) flags.push("end_before_start");

        const startKey = start
            ? `${session.videojuego_id}:${start.toISOString()}`
            : null;
        if (startKey && exactStarts.has(startKey)) {
            flags.push("possible_duplicate_start");
            const previous = exactStarts.get(startKey);
            if (!previous.flags.includes("possible_duplicate_start")) {
                previous.flags.push("possible_duplicate_start");
            }
        } else if (startKey) {
            exactStarts.set(startKey, { flags });
        }

        if (flags.length) {
            findings.push({
                sessionId: session.id,
                game: session.videojuego,
                flags
            });
        }
    }

    return {
        agent: "session-history-assistant",
        status: sessions.length ? "data_available" : "insufficient_data",
        inspectedSessions: sessions.length,
        findings,
        actionsTaken: [],
        caveats: sessions.length === 50
            ? ["La revision cubre las 50 sesiones mas recientes."]
            : []
    };
}

module.exports = { analyzeSessions };
