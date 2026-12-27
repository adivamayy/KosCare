import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

export function TextField({
  id,
  label,
  error,
  hint,
  ...props
}: React.ComponentProps<"input"> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
        {...props}
      />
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
