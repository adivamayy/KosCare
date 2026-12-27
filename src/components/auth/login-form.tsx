"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

import {
  PasswordField,
  SubmitButton,
  SubmitError,
  TextField,
} from "@/components/auth/fields";
import {
  getSession,
  landingPath,
  login,
  openFresh,
  SessionError,
} from "@/lib/session";

type Errors = { email?: string; password?: string };

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Sesi masih aktif: langsung ke portal.
  useEffect(() => {
    let isCurrent = true;
    getSession().then(
      (session) => {
        if (isCurrent) openFresh(landingPath(session));
      },
      () => {
        // Belum login. Form sudah tampil, jadi tidak perlu pesan.
      },
    );
    return () => {
      isCurrent = false;
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;
    setSubmitError(null);

    const cleanEmail = email.trim();
    const found: Errors = {
      email: z.email().safeParse(cleanEmail).success
        ? undefined
        : "Tulis email yang benar.",
      password: password ? undefined : "Isi password.",
    };
    setErrors(found);
    const firstInvalid = found.email ? "email" : found.password && "password";
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setIsSending(true);
    try {
      openFresh(landingPath(await login(cleanEmail, password)));
      // Tombol tetap terkunci sampai halaman berikutnya terbuka.
    } catch (cause) {
      setSubmitError(
        cause instanceof SessionError ? cause.message : "Login gagal.",
      );
      setIsSending(false);
    }
  }

  return (
    // method="post": password tidak masuk ke alamat bila form dikirim sebelum siap.
    <form method="post" onSubmit={handleSubmit} noValidate className="space-y-5">
      <TextField
        id="email"
        label="Email"
        type="email"
        autoComplete="username"
        autoCapitalize="none"
        value={email}
        error={errors.email}
        disabled={isSending}
        onChange={(e) => {
          setEmail(e.target.value);
          setErrors((current) => ({ ...current, email: undefined }));
        }}
      />
      <PasswordField
        id="password"
        label="Password"
        autoComplete="current-password"
        value={password}
        error={errors.password}
        disabled={isSending}
        onChange={(e) => {
          setPassword(e.target.value);
          setErrors((current) => ({ ...current, password: undefined }));
        }}
      />
      <SubmitError message={submitError} />
      <SubmitButton isSending={isSending}>
        {isSending ? "Memeriksa..." : "Masuk"}
      </SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        Belum punya akun? Minta ke pemilik kos.
      </p>
    </form>
  );
}
