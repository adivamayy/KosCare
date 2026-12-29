"use client";

import { ImagePlus, X } from "lucide-react";

import { PHOTO_MAX_COUNT, PHOTO_TYPES } from "@/lib/tenant-complaints/photos";

export type Photo = {
  id: number;
  blob: Blob;
  previewUrl: string;
  /** Terisi setelah berhasil diunggah, jadi tidak diunggah dua kali. */
  path?: string;
};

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
  onAdd: (files: File[]) => void;
  onRemove: (photo: Photo) => void;
}) {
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
        <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-4 py-3 text-center has-disabled:cursor-default has-disabled:opacity-60 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
          <input
            type="file"
            multiple
            accept={PHOTO_TYPES.join(",")}
            disabled={isPreparing}
            aria-describedby={error ? "photo-hint photo-error" : "photo-hint"}
            className="sr-only"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              // Supaya foto yang baru dihapus bisa dipilih lagi.
              event.target.value = "";
              if (files.length > 0) onAdd(files);
            }}
          />
          <span className="flex items-center gap-2 font-medium">
            <ImagePlus className="size-5" aria-hidden />
            {isPreparing ? "Menyiapkan foto..." : "Tambah foto"}
          </span>
          <span id="photo-hint" className="text-sm text-muted-foreground">
            Maksimal {PHOTO_MAX_COUNT} foto, masing-masing 5 MB
          </span>
        </label>
      )}

      {error && (
        <p id="photo-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
