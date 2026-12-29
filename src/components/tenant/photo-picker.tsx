"use client";

import { Camera, ImagePlus, X } from "lucide-react";

import { PHOTO_MAX_COUNT, PHOTO_TYPES } from "@/lib/tenant-complaints/photos";
import { cn } from "@/lib/utils";

export type Photo = {
  id: number;
  blob: Blob;
  previewUrl: string;
  /** Terisi setelah berhasil diunggah, jadi tidak diunggah dua kali. */
  path?: string;
};

function PhotoInput({
  isCamera = false,
  className,
  disabled,
  describedBy,
  onSelect,
}: {
  isCamera?: boolean;
  className?: string;
  disabled: boolean;
  describedBy: string;
  onSelect: (files: File[], isFromCamera: boolean) => void;
}) {
  const Icon = isCamera ? Camera : ImagePlus;
  return (
    <label
      className={cn(
        "flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-3 font-medium has-disabled:cursor-default has-disabled:opacity-60 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        className,
      )}
    >
      <input
        type="file"
        accept={PHOTO_TYPES.join(",")}
        multiple={!isCamera}
        capture={isCamera ? "environment" : undefined}
        disabled={disabled}
        aria-describedby={describedBy}
        className="sr-only"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          // Supaya foto yang baru dihapus bisa dipilih lagi.
          event.target.value = "";
          if (files.length > 0) onSelect(files, isCamera);
        }}
      />
      <Icon className="size-5" aria-hidden />
      {isCamera ? "Ambil foto" : "Pilih foto"}
    </label>
  );
}

export function PhotoPicker({
  photos,
  error,
  isPreparing,
  disabled,
  onAdd,
  onRemove,
}: {
  photos: Photo[];
  error: string | null;
  isPreparing: boolean;
  disabled: boolean;
  onAdd: (files: File[], isFromCamera: boolean) => void;
  onRemove: (photo: Photo) => void;
}) {
  const describedBy = error ? "photo-hint photo-error" : "photo-hint";
  return (
    <fieldset disabled={disabled} className="space-y-2.5">
      <legend className="mb-2.5 font-medium">
        Foto <span className="font-normal text-muted-foreground">(opsional)</span>
      </legend>

      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {photos.map((photo, index) => (
            <li key={photo.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.previewUrl}
                alt={`Foto ${index + 1}`}
                className="aspect-square w-full rounded-lg border object-cover"
              />
              <button
                type="button"
                aria-label={`Hapus foto ${index + 1}`}
                onClick={() => onRemove(photo)}
                className="absolute top-0 right-0 flex size-11 items-start justify-end p-1.5 outline-none focus-visible:*:ring-3 focus-visible:*:ring-ring/50"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <X className="size-4" aria-hidden />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {photos.length < PHOTO_MAX_COUNT && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-2 pointer-coarse:grid-cols-2">
            {/* Pemilih foto di sebagian Android tidak menawarkan kamera. */}
            <PhotoInput
              isCamera
              className="hidden pointer-coarse:flex"
              disabled={isPreparing}
              describedBy={describedBy}
              onSelect={onAdd}
            />
            <PhotoInput
              disabled={isPreparing}
              describedBy={describedBy}
              onSelect={onAdd}
            />
          </div>
          <p id="photo-hint" role="status" className="text-sm text-muted-foreground">
            {isPreparing
              ? "Menyiapkan foto..."
              : `Maksimal ${PHOTO_MAX_COUNT} foto, masing-masing 5 MB`}
          </p>
        </div>
      )}

      {error && (
        <p id="photo-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
