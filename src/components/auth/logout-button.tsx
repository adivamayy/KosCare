"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { logout, openFresh } from "@/lib/session";

export function LogoutButton() {
  const [isSending, setIsSending] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  async function handleClick() {
    setIsSending(true);
    setHasFailed(false);
    try {
      await logout();
      openFresh("/login");
    } catch {
      setHasFailed(true);
      setIsSending(false);
    }
  }

  return (
    <div className="shrink-0 text-right">
      <Button
        variant="ghost"
        className="h-11 px-3"
        onClick={handleClick}
        disabled={isSending}
      >
        <LogOut aria-hidden />
        {isSending ? "Keluar..." : "Keluar"}
      </Button>
      {hasFailed && (
        <p role="alert" className="text-sm text-destructive">
          Gagal keluar. Coba lagi.
        </p>
      )}
    </div>
  );
}
