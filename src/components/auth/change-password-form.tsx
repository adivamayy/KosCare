"use client";

import { useEffect, useState } from "react";

import { SubmitButton, SubmitError, TextField } from "@/components/auth/fields";
import {
  changePassword,
  getSession,
  landingPath,
  openFresh,
  SessionError,
} from "@/lib/session";

const MIN_LENGTH = 10;
const MAX_LENGTH = 72;

type Errors = { newPassword?: string; confirmation?: string };

export function ChangePasswordForm() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    getSession().catch((cause) => {
      const needsLogin = cause instanceof SessionError && cause.status === 401;
      if (isCurrent && needsLogin) openFresh("/login");
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;
    setSubmitError(null);

    const found: Errors = {};
    if (newPassword.length < MIN_LENGTH) {
      found.newPassword = `Password minimal ${MIN_LENGTH} karakter.`;
    } else if (newPassword.length > MAX_LENGTH) {
      found.newPassword = `Password maksimal ${MAX_LENGTH} karakter.`;
    } else if (confirmation !== newPassword) {
      found.confirmation = "Password belum sama.";
    }
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setIsSending(true);
    try {
      await changePassword(newPassword);
      openFresh(landingPath(await getSession()));
    } catch (cause) {
      if (cause instanceof SessionError && cause.status === 401) {
        openFresh("/login");
        return;
      }
      setSubmitError(
        cause instanceof SessionError
          ? cause.message
          : "Password gagal diganti.",
      );
      setIsSending(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="space-y-5">
      <TextField
        id="newPassword"
        label="Password baru"
        type="password"
        autoComplete="new-password"
        hint={`Minimal ${MIN_LENGTH} karakter.`}
        value={newPassword}
        error={errors.newPassword}
        disabled={isSending}
        onChange={(e) => {
          setNewPassword(e.target.value);
          setErrors({});
        }}
      />
      <TextField
        id="confirmation"
        label="Ulangi password baru"
        type="password"
        autoComplete="new-password"
        value={confirmation}
        error={errors.confirmation}
        disabled={isSending}
        onChange={(e) => {
          setConfirmation(e.target.value);
          setErrors({});
        }}
      />
      <SubmitError message={submitError} />
      <SubmitButton isSending={isSending}>
        {isSending ? "Menyimpan..." : "Simpan password"}
      </SubmitButton>
    </form>
  );
}
