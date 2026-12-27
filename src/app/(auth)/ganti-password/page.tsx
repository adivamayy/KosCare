import type { Metadata } from "next";

import { ChangePasswordForm } from "@/components/auth/change-password-form";

export const metadata: Metadata = { title: "Ganti Password | KosCare" };

export default function ChangePasswordPage() {
  return (
    <>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Ganti password
        </h1>
        <p className="text-muted-foreground">
          Password sementara wajib diganti sebelum kamu memakai KosCare.
        </p>
      </header>
      <ChangePasswordForm />
    </>
  );
}
