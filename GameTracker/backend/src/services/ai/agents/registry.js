const { analyzeProfile } = require("./profile-agent");
const { analyzeStatistics } = require("./statistics-agent");
const { analyzeSessions } = require("./session-agent");
const { analyzeAchievements } = require("./achievement-agent");
const { analyzeCatalog } = require("./catalog-agent");

const agents = Object.freeze({
    "profile-taste-analyst": Object.freeze({
        run: analyzeProfile,
        tools: ["getTasteSignals"]
    }),
    "statistics-behavior-analyst": Object.freeze({
        run: analyzeStatistics,
        tools: ["getStatistics", "getActivityOverview"]
    }),
    "session-history-assistant": Object.freeze({
        run: analyzeSessions,
        tools: ["getRecentSessions"]
    }),
    "achievement-challenge-analyst": Object.freeze({
        run: analyzeAchievements,
        tools: ["getAchievementProgress"]
    }),
    "catalog-quality-assistant": Object.freeze({
        run: analyzeCatalog,
        tools: ["getCatalogQualityData"]
    })
});

function listAnalysisAgents() {
    return Object.keys(agents);
}

async function runAnalysisAgent(agentId, tools, options = {}) {
    const agent = agents[agentId];
    if (!agent) {
        const error = new Error("El agente de analisis solicitado no existe.");
        error.status = 404;
        throw error;
    }
    const scopedTools = Object.fromEntries(agent.tools.map(name => {
        if (typeof tools?.[name] !== "function") {
            throw new Error(`Falta la herramienta interna ${name}.`);
        }
        return [name, tools[name]];
    }));
    return agent.run(Object.freeze(scopedTools), options);
}

module.exports = { listAnalysisAgents, runAnalysisAgent };
