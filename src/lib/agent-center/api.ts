import { call, post } from "@/lib/session";

import { agentRunSchema, createdRunSchema } from "./contract";

export function startRun(instruction: string) {
  return post("/api/agent/runs", createdRunSchema, { instruction });
}

export function getRun(runId: string) {
  return call(`/api/agent/runs/${encodeURIComponent(runId)}`, agentRunSchema);
}
