"use client";

import { Dialog } from "radix-ui";

import { Button } from "@/components/ui/button";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 bg-black/40" />
        <Dialog.Content
          lang="id"
          className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-lg space-y-5 rounded-t-2xl bg-background p-5 font-[family-name:var(--font-geist-sans)] sm:top-1/4 sm:bottom-auto sm:rounded-2xl"
        >
          <div className="space-y-1">
            <Dialog.Title className="text-lg font-semibold">
              {title}
            </Dialog.Title>
            <Dialog.Description className="text-muted-foreground">
              {description}
            </Dialog.Description>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-12 text-base" onClick={onCancel}>
              Batal
            </Button>
            <Button className="h-12 text-base" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}