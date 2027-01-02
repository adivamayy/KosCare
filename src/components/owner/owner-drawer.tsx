"use client";

import { Menu, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";

import { useUnreadCount } from "@/components/notifications/use-unread-count";
import { UnreadBadge } from "@/components/owner/unread-badge";
import { Button } from "@/components/ui/button";

export function OwnerDrawer({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const unreadCount = useUnreadCount();

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="outline" size="icon-lg" aria-label="Buka menu">
          <span className="relative">
            <Menu aria-hidden />
            <UnreadBadge count={unreadCount} />
          </span>
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-30 w-64 overflow-y-auto bg-background p-4 font-[family-name:var(--font-geist-sans)]"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) setOpen(false);
          }}
        >
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="px-3 text-lg font-semibold">
              KosCare
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon-lg" aria-label="Tutup menu">
                <X aria-hidden />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}