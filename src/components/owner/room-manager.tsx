"use client";

import { useState } from "react";

import {
  CardSkeletons,
  EmptyState,
  ErrorState,
} from "@/components/tenant/states";
import { useLiveData } from "@/components/tenant/use-live-data";
import { Button } from "@/components/ui/button";
import { listRooms, saveRoom } from "@/lib/owner-rooms";

const FIELD = "h-9 rounded-lg border bg-background px-3 text-sm";

export function RoomManager() {
  const { data, error, isLoading, retry } = useLiveData(listRooms);
  const [number, setNumber] = useState("");
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function save(
    values: Parameters<typeof saveRoom>[0],
    id?: string,
  ) {
    setIsSaving(true);
    setMessage("");
    try {
      await saveRoom(values, id);
      if (!id) setNumber("");
      setMessage("Tersimpan.");
      retry();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Gagal.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          save({ number });
        }}
      >
        <input
          className={FIELD}
          aria-label="Nomor kamar"
          placeholder="Nomor kamar, misal B13"
          required
          maxLength={10}
          value={number}
          onChange={(event) => setNumber(event.target.value)}
        />
        <Button type="submit" size="lg" disabled={isSaving}>
          Tambah kamar
        </Button>
      </form>
      <p role="status" className="text-sm">
        {message}
      </p>

      {!data && error && (
        <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
      )}
      {!data && !error && <CardSkeletons />}
      {data?.length === 0 && <EmptyState title="Belum ada kamar" />}

      <ul className="space-y-2">
        {data?.map((room) => (
          <li
            key={room.id}
            className="flex items-center justify-between rounded-xl border p-4"
          >
            <p className="font-medium">Kamar {room.number}</p>
            <select
              className={FIELD}
              aria-label={`Status kamar ${room.number}`}
              disabled={isSaving}
              value={room.occupancyStatus ?? ""}
              onChange={(event) =>
                save({ occupancyStatus: event.target.value || null }, room.id)
              }
            >
              <option value="">Belum diisi</option>
              <option value="OCCUPIED">Terisi</option>
              <option value="AVAILABLE">Kosong</option>
            </select>
          </li>
        ))}
      </ul>
    </div>
  );
}