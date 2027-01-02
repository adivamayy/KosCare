"use client";

import { useState } from "react";

import { ConfirmDialog } from "@/components/owner/confirm-dialog";
import { Button } from "@/components/ui/button";
import type { Room } from "@/lib/owner-rooms";
import { updateTenant, type Tenant } from "@/lib/owner-tenants";

export function TenantCard({
  tenant,
  rooms,
  onChanged,
}: {
  tenant: Tenant;
  rooms: Room[];
  onChanged: () => void;
}) {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function save(data: Parameters<typeof updateTenant>[1]) {
    setIsSaving(true);
    setMessage("");
    try {
      await updateTenant(tenant.id, data);
      onChanged();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Gagal.");
    } finally {
      setIsSaving(false);
    }
  }

    // Hanya kamar yang jelas kosong. Status null (belum diisi) ikut tersaring.
    const availableRooms = rooms.filter(
        (room) =>
        room.occupancyStatus === "AVAILABLE" &&
        room.number !== tenant.room.number,
    );

  return (
    <li className="space-y-3 rounded-xl border p-4">
      <div>
        <p className="font-medium">{tenant.profile.fullName}</p>
        <p className="text-sm text-muted-foreground">
          Kamar {tenant.room.number} · Masuk {tenant.startDate}
          {tenant.profile.phone && ` · ${tenant.profile.phone}`}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <select
          className="h-9 rounded-lg border bg-background px-3 text-sm"
          aria-label={`Pindahkan ${tenant.profile.fullName}`}
          disabled={isSaving || availableRooms.length === 0}
          value=""
          onChange={(event) => save({ roomId: event.target.value })}
        >
          <option value="" disabled>
            {availableRooms.length === 0
              ? "Tidak ada kamar kosong"
              : "Pindah ke kamar..."}
          </option>
          {availableRooms.map((room) => (
            <option key={room.id} value={room.id}>
              Kamar {room.number}
            </option>
          ))}
        </select>
        <Button
          variant="destructive"
          size="lg"
          disabled={isSaving}
          onClick={() => setConfirmEnd(true)}
        >
          Akhiri sewa
        </Button>
      </div>
      <p role="alert" className="text-sm text-destructive">
        {message}
      </p>

      <ConfirmDialog
        open={confirmEnd}
        title={`Akhiri sewa ${tenant.profile.fullName}?`}
        description="Akunnya dinonaktifkan. Riwayat keluhan tetap tersimpan."
        confirmLabel="Akhiri sewa"
        onCancel={() => setConfirmEnd(false)}
        onConfirm={() => {
          setConfirmEnd(false);
          // en-CA menghasilkan format YYYY-MM-DD sesuai zona waktu perangkat.
          save({
            status: "ENDED",
            endDate: new Date().toLocaleDateString("en-CA"),
          });
        }}
      />
    </li>
  );
}