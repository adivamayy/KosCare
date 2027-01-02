import * as api from "./api";
import * as mock from "./mock";

/**
 * Tulis NEXT_PUBLIC_AGENT_SOURCE=mock di .env.local untuk memakai agent tiruan.
 * Tanpa itu, aplikasi memanggil /api/agent/runs.
 */
export const isAgentMock = process.env.NEXT_PUBLIC_AGENT_SOURCE === "mock";

export const { startRun, getRun, listRuns } = isAgentMock ? mock : api;
