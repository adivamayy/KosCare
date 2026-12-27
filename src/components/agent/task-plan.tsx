import { Circle, CircleCheck, CircleX, LoaderCircle } from "lucide-react";

import type { PlanItem } from "@/lib/agent-center/contract";
import { cn } from "@/lib/utils";

const STATUS = {
  PENDING: { icon: Circle, label: "belum dikerjakan" },
  RUNNING: { icon: LoaderCircle, label: "sedang dikerjakan" },
  DONE: { icon: CircleCheck, label: "selesai" },
  FAILED: { icon: CircleX, label: "gagal" },
};

export function TaskPlan({ plan }: { plan: PlanItem[] }) {
  return (
    <ol className="space-y-2">
      {plan.map(({ title, status }, index) => {
        const state = status && STATUS[status];
        return (
          <li key={index} className="flex gap-3 text-sm">
            {state ? (
              <state.icon
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  status === "RUNNING" &&
                    "animate-spin motion-reduce:animate-none",
                  status === "FAILED" && "text-destructive",
                )}
                aria-hidden
              />
            ) : (
              <span className="w-4 shrink-0 text-muted-foreground tabular-nums">
                {index + 1}.
              </span>
            )}
            <span
              className={cn(
                "min-w-0 [overflow-wrap:anywhere]",
                status === "PENDING" && "text-muted-foreground",
              )}
            >
              {title}
              {state && <span className="sr-only"> ({state.label})</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
