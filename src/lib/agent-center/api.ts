import { call, post } from "@/lib/session";

import {
  agentRunSchema,
  createdRunSchema,
  runHistorySchema,
} from "./contract";

export function startRun(instruction: string) {
  return post("/api/agent/runs", createdRunSchema, { instruction });
}

export function getRun(runId: string) {
  return call(`/api/agent/runs/${encodeURIComponent(runId)}`, agentRunSchema);
}

export function listRuns(cursor?: string) {
  const query = new URLSearchParams({ limit: "10" });
  if (cursor) query.set("cursor", cursor);
  return call(`/api/agent/runs?${query}`, runHistorySchema);
}
