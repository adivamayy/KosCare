"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { toComplaintError, type ComplaintError } from "@/lib/tenant-complaints/errors";

/** PRD TENANT-002: perubahan harus tampil dalam 15 detik. */
const REFRESH_MS = 10_000;

/**
 * Mengambil data saat halaman dibuka, lalu memperbaruinya berkala selama
 * halaman terlihat. `load` harus stabil (fungsi modul atau useCallback).
 */
export function useLiveData<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ComplaintError | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const inFlight = useRef(false);
  const stopped = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      setData(await load());
      setError(null);
      stopped.current = false;
    } catch (cause) {
      const failure = toComplaintError(cause);
      stopped.current = !failure.canRetry;
      setError(failure);
    } finally {
      inFlight.current = false;
      setIsLoading(false);
    }
  }, [load]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (!document.hidden && !stopped.current) void refresh();
    };
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [refresh]);

  const retry = useCallback(() => {
    setIsLoading(true);
    void refresh();
  }, [refresh]);

  return { data, error, isLoading, retry };
}
