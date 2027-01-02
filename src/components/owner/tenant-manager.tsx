"use client";

import { useState } from "react";

import { CardSkeletons, ErrorState } from "@/components/tenant/states";
import { useLiveData } from "@/components/tenant/use-live-data";
import { Button } from "@/components/ui/button";
import { listRooms } from "@/lib/owner-rooms";
import { createTenant, listTenants } from "@/lib/owner-tenants";
import { TenantCard } from "@/components/owner/tenant-card";

const FIELD = "h-9 w-full rounded-lg border bg-background px-3 text-sm";

export function TenantManager() {
  const tenants = useLiveData(listTenants);
  const rooms = useLiveData(listRooms);
  const [message, setMessage] = useState("");
  const [account, setAccount] = useState({ email: "", password: "" });
  const [isSaving, setIsSaving] = useState(false);

    // Hanya kamar berstatus kosong yang boleh dipilih.
  const availableRooms =
    rooms.data?.filter((room) => room.occupancyStatus === "AVAILABLE") ?? [];

  async function submit(form: HTMLFormElement) {
    const values = new FormData(form);
    const email = String(values.get("email"));
    setIsSaving(true);
    setMessage("");
    try {
      const result = await createTenant({
        fullName: values.get("fullName"),
        email,
        phone: values.get("phone") || null,
        roomId: values.get("roomId"),
        startDate: values.get("startDate"),
      });
      setAccount({ email, password: result.temporaryPassword });
      form.reset();
      tenants.retry();
      rooms.retry();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Gagal.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Penghuni</h2>

      <form
        className="grid max-w-xl gap-2 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit(event.currentTarget);
        }}
      >
        <input
          className={FIELD}
          name="fullName"
          aria-label="Nama lengkap"
          placeholder="Nama lengkap"
          required
          minLength={2}
          maxLength={100}
        />
        <input
          className={FIELD}
          name="email"
          type="email"
          aria-label="Email"
          placeholder="Email"
          required
        />
        <input
          className={FIELD}
          name="phone"
          aria-label="Nomor telepon"
          placeholder="Telepon (opsional)"
          maxLength={20}
        />
        <select className={FIELD} name="roomId" aria-label="Kamar" required>
          <option value="">
            {rooms.data && availableRooms.length === 0
              ? "Tidak ada kamar kosong"
              : "Pilih kamar"}
          </option>
          {availableRooms.map((room) => (
            <option key={room.id} value={room.id}>
              Kamar {room.number}
            </option>
          ))}
        </select>
        <input
          className={FIELD}
          name="startDate"
          type="date"
          aria-label="Tanggal masuk"
          required
        />
        <Button type="submit" size="lg" disabled={isSaving}>
          {isSaving ? "Menyimpan..." : "Tambah penghuni"}
        </Button>
      </form>
      <p role="alert" className="text-sm text-destructive">
        {message}
      </p>

      {account.password && (
        <div className="space-y-1 rounded-xl border p-4 text-sm">
          <p className="font-semibold">Akun dibuat untuk {account.email}</p>
          <p>
            Password sementara: <code>{account.password}</code>
          </p>
          <p className="text-muted-foreground">
            Hanya tampil sekali. Salin dan kirim ke penghuni.
          </p>
        </div>
      )}

      {!tenants.data && tenants.error && (
        <ErrorState
          error={tenants.error}
          onRetry={tenants.retry}
          isRetrying={tenants.isLoading}
        />
      )}
      {!tenants.data && !tenants.error && <CardSkeletons />}
      <ul className="space-y-2">
        {tenants.data?.map((tenant) => (
        <TenantCard
            key={tenant.id}
            tenant={tenant}
            rooms={rooms.data ?? []}
            onChanged={tenants.retry}
        />
        ))}
      </ul>
    </section>
  );
}