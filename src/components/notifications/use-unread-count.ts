"use client";

import { useEffect, useState } from "react";

import { getUnreadCount, onNotificationsChanged } from "@/lib/notifications";

/** PRD NOTIF-001: diperiksa tiap 15 detik. */
const REFRESH_MS = 15_000;

export function useUnreadCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    const refresh = () => {
      if (document.hidden) return;
      getUnreadCount().then(
        (latest) => {
          if (isCurrent) setCount(latest);
        },
        () => {
          // Gagal ambil: angka terakhir dipertahankan sampai percobaan berikutnya.
        },
      );
    };

    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    const unsubscribe = onNotificationsChanged(refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      isCurrent = false;
      clearInterval(timer);
      unsubscribe();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return count;
}
