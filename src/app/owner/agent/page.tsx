import type { Metadata } from "next";

import { AgentCenter } from "@/components/agent/agent-center";
import { isAgentMock } from "@/lib/agent-center";

export const metadata: Metadata = { title: "Agent Center | KosCare" };

export default function AgentCenterPage() {
  return (
    <>
      {isAgentMock && (
        <p className="mx-auto mb-6 max-w-3xl rounded-lg bg-muted px-4 py-2 text-sm">
          Mode data contoh. Hasil agent di halaman ini fiktif.
        </p>
      )}
      <AgentCenter />
    </>
  );
}
