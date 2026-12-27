import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { ComplaintError } from "@/lib/tenant-complaints/errors";

export function PageHeading({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="space-y-1">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {children && <p className="text-muted-foreground">{children}</p>}
    </header>
  );
}

export function CardSkeletons({ count = 3 }: { count?: number }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Memuat data</span>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="h-28 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="space-y-1 rounded-xl border border-dashed px-5 py-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="text-sm text-muted-foreground">{children}</p>}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
  isRetrying,
}: {
  error: ComplaintError;
  onRetry: () => void;
  isRetrying: boolean;
}) {
  return (
    <div role="alert" className="space-y-4 rounded-xl border px-5 py-8 text-center">
      <p>{error.message}</p>
      {error.canRetry && (
        <Button
          variant="outline"
          className="h-11 px-5"
          onClick={onRetry}
          disabled={isRetrying}
        >
          {isRetrying ? "Memuat..." : "Coba lagi"}
        </Button>
      )}
      {/* /login juga mengarahkan akun dengan password sementara ke ganti password. */}
      {(error.status === 401 || error.status === 403) && (
        <Button asChild className="h-11 px-5">
          <Link href="/login">Ke halaman login</Link>
        </Button>
      )}
    </div>
  );
}

/** Dipakai saat data lama masih tampil tetapi pembaruan terakhir gagal. */
export function StaleNotice({ error }: { error: ComplaintError }) {
  return (
    <p role="status" className="rounded-lg bg-muted px-4 py-3 text-sm">
      Data belum diperbarui. {error.message}
    </p>
  );
}
