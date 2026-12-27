"use client";

import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TextFieldProps = Omit<React.ComponentProps<"input">, "children"> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  /** Tombol di ujung kanan kolom. */
  action?: React.ReactNode;
};

export function TextField({
  id,
  label,
  error,
  hint,
  action,
  ...props
}: TextFieldProps) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            "h-12 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive",
            action && "pr-13",
          )}
          {...props}
        />
        {action}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Kolom password dengan tombol mata. Awalnya selalu tersembunyi. */
export function PasswordField(props: Omit<TextFieldProps, "type" | "action">) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  return (
    <TextField
      {...props}
      type={isVisible ? "text" : "password"}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      action={
        <button
          type="button"
          aria-label={isVisible ? "Sembunyikan password" : "Tampilkan password"}
          aria-controls={props.id}
          onClick={() => setIsVisible((current) => !current)}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Icon className="size-5" aria-hidden />
        </button>
      }
    />
  );
}

export function SubmitError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-lg border border-destructive px-4 py-3 text-sm"
    >
      {message}
    </p>
  );
}

export function SubmitButton({
  isSending,
  children,
}: {
  isSending: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="submit"
      className="h-12 w-full text-base"
      disabled={isSending}
    >
      {isSending && <LoaderCircle className="size-5 animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}
