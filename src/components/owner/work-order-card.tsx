"use client";

import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/owner/confirm-dialog";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/tenant-complaints/labels";
import { runWorkOrderAction } from "@/lib/owner-work-orders/api";
import {
  WORK_ORDER_LABELS,
  type WorkOrder,
} from "@/lib/owner-work-orders/contract";

const FIELD = "w-full rounded-lg border bg-background p-2 text-sm";

export function WorkOrderCard({
  order,
  onChanged,
}: {
  order: WorkOrder;
  onChanged: () => void;
}) {
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  
  const isOpen = !["COMPLETED", "CANCELLED"].includes(order.status);

  async function send(
    action: Parameters<typeof runWorkOrderAction>[1],
    data: Record<string, unknown> = {},
  ) {
    setIsSending(true);
    setError("");
    try {
      await runWorkOrderAction(order.id, action, data);
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <li className="space-y-3 rounded-xl border p-4">
      <div>
        <p className="text-xs text-muted-foreground">
          {order.woNumber} · {order.complaint.code} · Kamar{" "}
          {order.room?.number ?? "-"}
        </p>
        <Link
          href={`/owner/keluhan/${order.complaint.id}`}
          className="font-semibold underline-offset-4 hover:underline"
        >
          {order.complaint.title}
        </Link>
        <p className="text-sm">{WORK_ORDER_LABELS[order.status]}</p>
      </div>

      {order.providerName && (
        <p className="text-sm">
          {order.providerName}
          {order.providerContact && ` · ${order.providerContact}`}
          {order.scheduledAt && ` · ${formatDateTime(order.scheduledAt)}`}
        </p>
      )}
      {order.completionNote && (
        <p className="text-sm">
          {order.completionNote}
          {order.actualCost != null &&
            ` · Rp${order.actualCost.toLocaleString("id-ID")}`}
        </p>
      )}

      {order.status === "PENDING_CONFIRMATION" && (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            send("confirm", {
              providerName: form.get("providerName"),
              providerContact: form.get("providerContact") || null,
              scheduledAt: new Date(
                String(form.get("scheduledAt")),
              ).toISOString(),
              confirmationNote: form.get("confirmationNote") || null,
            });
          }}
        >
          <input
            className={FIELD}
            name="providerName"
            aria-label="Nama penyedia"
            placeholder="Nama penyedia atau penangan"
            required
            minLength={2}
            maxLength={100}
          />
          <input
            className={FIELD}
            name="providerContact"
            aria-label="Kontak"
            placeholder="Kontak (opsional)"
            maxLength={100}
          />
          <input
            className={FIELD}
            name="scheduledAt"
            type="datetime-local"
            aria-label="Jadwal"
            required
          />
          <input
            className={FIELD}
            name="confirmationNote"
            aria-label="Catatan"
            placeholder="Catatan (opsional)"
            maxLength={500}
          />
          <Button type="submit" size="lg" disabled={isSending}>
            Konfirmasi jadwal
          </Button>
        </form>
      )}

      {order.status === "SCHEDULED" && (
        <Button size="lg" disabled={isSending} onClick={() => send("start")}>
          Mulai dikerjakan
        </Button>
      )}

      {order.status === "IN_PROGRESS" && (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const cost = form.get("actualCost");
            send("complete", {
              completionNote: form.get("completionNote"),
              actualCost: cost ? Number(cost) : null,
            });
          }}
        >
          <textarea
            className={FIELD}
            name="completionNote"
            aria-label="Catatan penyelesaian"
            placeholder="Apa yang sudah dikerjakan?"
            required
            minLength={5}
            maxLength={1000}
          />
          <input
            className={FIELD}
            name="actualCost"
            type="number"
            min={0}
            aria-label="Biaya aktual"
            placeholder="Biaya aktual (opsional)"
          />
          <Button type="submit" size="lg" disabled={isSending}>
            Tandai selesai
          </Button>
        </form>
      )}

      {isOpen && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);

            setCancelReason(String(form.get("reason")));
          }}
        >
          <input
            className="flex-1 rounded-lg border bg-background p-2 text-sm"
            name="reason"
            aria-label="Alasan pembatalan"
            placeholder="Alasan pembatalan"
            required
            minLength={5}
            maxLength={500}
          />
          <Button
            type="submit"
            size="lg"
            variant="destructive"
            disabled={isSending}
          >
            Batalkan
          </Button>
        </form>
      )}

      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>

      <ConfirmDialog
        open={cancelReason !== ""}
        title="Batalkan work order ini?"
        description="Keluhan akan kembali ditinjau."
        confirmLabel="Batalkan work order"
        onCancel={() => setCancelReason("")}
        onConfirm={() => {
          send("cancel", { reason: cancelReason });
          setCancelReason("");
        }}
      />
    </li>
  );
}