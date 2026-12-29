"use client";

import { CircleCheck, LoaderCircle, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { PhotoPicker, type Photo } from "@/components/tenant/photo-picker";
import { PageHeading } from "@/components/tenant/states";
import { Button } from "@/components/ui/button";
import { createComplaint, uploadPhoto } from "@/lib/tenant-complaints";
import {
  AREA_LABEL_MAX,
  COMPLAINT_CATEGORIES,
  createComplaintSchema,
  DESCRIPTION_LIMIT,
  TITLE_LIMIT,
  type ComplaintCategory,
  type CreatedComplaint,
} from "@/lib/tenant-complaints/contract";
import {
  toComplaintError,
  type ComplaintError,
} from "@/lib/tenant-complaints/errors";
import { CATEGORY_LABELS } from "@/lib/tenant-complaints/labels";
import {
  PHOTO_MAX_COUNT,
  PhotoError,
  preparePhoto,
} from "@/lib/tenant-complaints/photos";
import { mentionsDanger } from "@/lib/tenant-complaints/safety";

type Field = "category" | "title" | "description" | "areaLabel";
type Errors = Partial<Record<Field, string>>;

const FIELD_ORDER: Field[] = ["category", "areaLabel", "title", "description"];
const EMPTY = {
  category: "" as ComplaintCategory | "",
  isSharedArea: false,
  areaLabel: "",
  title: "",
  description: "",
};

const inputStyle =
  "w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";
const choiceStyle =
  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-secondary has-checked:font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

/** crypto.randomUUID tidak ada saat dibuka dari ponsel lewat http://192.168.x.x. */
function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

function FieldError({ field, errors }: { field: Field; errors: Errors }) {
  if (!errors[field]) return null;
  return (
    <p id={`${field}-error`} className="text-sm text-destructive">
      {errors[field]}
    </p>
  );
}

export function ComplaintForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [created, setCreated] = useState<CreatedComplaint | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  /** Foto jadi penyebab gagal, jadi tenant boleh mengirim tanpa foto. */
  const [canSkipPhotos, setCanSkipPhotos] = useState(false);
  const nextPhotoId = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  // Isi yang sama memakai kunci yang sama, jadi kirim ulang tidak membuat tiket ganda.
  const attempt = useRef<{ body: string; key: string } | null>(null);

  const isDangerous = mentionsDanger(`${values.title} ${values.description}`);

  useEffect(() => {
    if (!created) return;
    successRef.current?.focus();
    // Next.js menyimpan state halaman yang ditinggalkan. Kembalikan ke form kosong.
    return () => setCreated(null);
  }, [created]);

  function update(patch: Partial<typeof EMPTY>, field?: Field) {
    setValues((current) => ({ ...current, ...patch }));
    if (field) setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function addPhotos(files: File[], isFromCamera: boolean) {
    const room = PHOTO_MAX_COUNT - photos.length;
    const problems =
      files.length > room ? [`Maksimal ${PHOTO_MAX_COUNT} foto.`] : [];
    setPhotoError(null);
    setIsPreparing(true);
    // Satu per satu, supaya ponsel tidak kehabisan memori.
    for (const file of files.slice(0, room)) {
      try {
        const blob = await preparePhoto(file, isFromCamera);
        const photo: Photo = {
          id: nextPhotoId.current++,
          blob,
          previewUrl: URL.createObjectURL(blob),
        };
        setPhotos((current) => [...current, photo]);
      } catch (cause) {
        problems.push(
          cause instanceof PhotoError ? cause.message : "Foto tidak bisa dibaca.",
        );
      }
    }
    setPhotoError(problems.join(" ") || null);
    setIsPreparing(false);
  }

  function removePhoto(photo: Photo) {
    URL.revokeObjectURL(photo.previewUrl);
    setPhotos((current) => current.filter((item) => item.id !== photo.id));
    setPhotoError(null);
  }

  function clearPhotos() {
    for (const photo of photos) URL.revokeObjectURL(photo.previewUrl);
    setPhotos([]);
    setPhotoError(null);
  }

  /** Mengunggah foto yang belum terunggah. Yang sudah berhasil tidak diulang. */
  async function uploadPhotos(): Promise<
    { paths: string[] } | { failure: ComplaintError }
  > {
    const results = await Promise.allSettled(
      photos.map(async (photo) => photo.path ?? (await uploadPhoto(photo.blob))),
    );
    const paths = results.map((result) =>
      result.status === "fulfilled" ? result.value : undefined,
    );
    setPhotos((current) =>
      current.map((photo, index) => ({ ...photo, path: paths[index] })),
    );
    const failed = results.find((result) => result.status === "rejected");
    if (failed) return { failure: toComplaintError(failed.reason) };
    return { paths: paths.filter((path) => path !== undefined) };
  }

  async function submit(withPhotos: boolean) {
    if (isSending || isPreparing) return;
    setSubmitError(null);
    setCanSkipPhotos(false);

    const parsed = createComplaintSchema.safeParse({
      category: values.category,
      title: values.title,
      description: values.description,
      areaLabel: values.isSharedArea ? values.areaLabel : null,
      attachmentPaths: [],
    });

    if (!parsed.success) {
      const found: Errors = {};
      for (const issue of parsed.error.issues) {
        found[issue.path[0] as Field] ??= issue.message;
      }
      setErrors(found);
      const first = FIELD_ORDER.find((field) => found[field]);
      formRef.current
        ?.querySelector<HTMLElement>(`[name="${first}"]`)
        ?.focus();
      return;
    }

    setErrors({});
    setIsSending(true);
    const hasPhotos = withPhotos && photos.length > 0;
    try {
      let attachmentPaths: string[] = [];
      if (hasPhotos) {
        setIsUploading(true);
        const upload = await uploadPhotos();
        setIsUploading(false);
        if ("failure" in upload) {
          // Sesi habis atau akses ditolak: tanpa foto pun akan gagal.
          const isPhotoProblem = ![401, 403].includes(upload.failure.status);
          setCanSkipPhotos(isPhotoProblem);
          setSubmitError(
            isPhotoProblem ? "Foto gagal diunggah." : upload.failure.message,
          );
          return;
        }
        attachmentPaths = upload.paths;
      }

      const input = { ...parsed.data, attachmentPaths };
      const body = JSON.stringify(input);
      if (attempt.current?.body !== body) {
        attempt.current = { body, key: newKey() };
      }
      const result = await createComplaint(input, attempt.current.key);
      attempt.current = null;
      setValues(EMPTY);
      clearPhotos();
      setCreated(result);
      window.scrollTo({ top: 0 });
    } catch (cause) {
      const failure = toComplaintError(cause);
      if (failure.status === 400 && hasPhotos) {
        // Server menolak isi laporan, kemungkinan fotonya. Unggah ulang nanti.
        setPhotos((current) =>
          current.map((photo) => ({ ...photo, path: undefined })),
        );
        setCanSkipPhotos(true);
      }
      setSubmitError(failure.message);
    } finally {
      setIsSending(false);
    }
  }

  if (created) {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        className="space-y-6 pt-10 text-center outline-none"
      >
        <CircleCheck className="mx-auto size-12" aria-hidden />
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            Laporan diterima
          </h1>
          <p>
            Nomor tiket:{" "}
            <strong className="font-mono">{created.code}</strong>
          </p>
          <p className="text-muted-foreground">
            Perkembangannya bisa kamu lihat di Keluhan Saya.
          </p>
        </div>
        <div className="space-y-3">
          <Button asChild className="h-12 w-full text-base">
            <Link href={`/tenant/keluhan/${encodeURIComponent(created.id)}`}>
              Lihat laporan
            </Link>
          </Button>
          <Button
            variant="outline"
            className="h-12 w-full text-base"
            onClick={() => setCreated(null)}
          >
            Buat laporan lain
          </Button>
        </div>
      </div>
    );
  }

  const describe = (field: Field, extra?: string) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby":
      [errors[field] && `${field}-error`, extra].filter(Boolean).join(" ") ||
      undefined,
  });

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        void submit(true);
      }}
      noValidate
      className="space-y-7"
    >
      <PageHeading title="Lapor Masalah">
        Ceritakan masalahnya supaya bisa segera ditinjau.
      </PageHeading>

      <fieldset className="space-y-2.5" disabled={isSending}>
        <legend className="mb-2.5 font-medium">Kategori</legend>
        <div className="grid grid-cols-2 gap-2">
          {COMPLAINT_CATEGORIES.map((category) => (
            <label key={category} className={choiceStyle}>
              <input
                type="radio"
                name="category"
                value={category}
                checked={values.category === category}
                onChange={() => update({ category }, "category")}
                className="size-4 shrink-0 accent-primary outline-none"
                {...describe("category")}
              />
              {CATEGORY_LABELS[category]}
            </label>
          ))}
        </div>
        <FieldError field="category" errors={errors} />
      </fieldset>

      <fieldset className="space-y-2.5" disabled={isSending}>
        <legend className="mb-2.5 font-medium">Lokasi</legend>
        <div className="grid grid-cols-2 gap-2">
          {[false, true].map((isSharedArea) => (
            <label key={String(isSharedArea)} className={choiceStyle}>
              <input
                type="radio"
                name="location"
                checked={values.isSharedArea === isSharedArea}
                onChange={() => update({ isSharedArea }, "areaLabel")}
                className="size-4 shrink-0 accent-primary outline-none"
              />
              {isSharedArea ? "Area bersama" : "Kamar saya"}
            </label>
          ))}
        </div>
        {values.isSharedArea && (
          <div className="space-y-2 pt-1">
            <label htmlFor="areaLabel" className="block text-sm font-medium">
              Nama area
            </label>
            <input
              id="areaLabel"
              name="areaLabel"
              value={values.areaLabel}
              maxLength={AREA_LABEL_MAX}
              onChange={(e) => update({ areaLabel: e.target.value }, "areaLabel")}
              placeholder="Contoh: dapur lantai 2"
              className={`${inputStyle} h-12`}
              {...describe("areaLabel")}
            />
            <FieldError field="areaLabel" errors={errors} />
          </div>
        )}
      </fieldset>

      <div className="space-y-2">
        <label htmlFor="title" className="block font-medium">
          Judul
        </label>
        <input
          id="title"
          name="title"
          value={values.title}
          maxLength={TITLE_LIMIT.max}
          disabled={isSending}
          onChange={(e) => update({ title: e.target.value }, "title")}
          placeholder="Contoh: AC kamar tidak dingin"
          className={`${inputStyle} h-12`}
          {...describe("title")}
        />
        <FieldError field="title" errors={errors} />
      </div>

      <div className="space-y-2">
        <label htmlFor="description" className="block font-medium">
          Deskripsi
        </label>
        <textarea
          id="description"
          name="description"
          rows={5}
          value={values.description}
          maxLength={DESCRIPTION_LIMIT.max}
          disabled={isSending}
          onChange={(e) =>
            update({ description: e.target.value }, "description")
          }
          placeholder="Apa yang terjadi, dan sejak kapan?"
          className={`${inputStyle} py-2.5`}
          {...describe("description", "description-count")}
        />
        <FieldError field="description" errors={errors} />
        <p
          id="description-count"
          className="text-right text-sm text-muted-foreground tabular-nums"
        >
          {values.description.length}/{DESCRIPTION_LIMIT.max}
        </p>
      </div>

      <PhotoPicker
        photos={photos}
        error={photoError}
        isPreparing={isPreparing}
        disabled={isSending}
        onAdd={addPhotos}
        onRemove={removePhoto}
      />

      <div role="alert">
        {isDangerous && (
          <div className="flex gap-3 rounded-xl border-2 border-destructive p-4">
            <TriangleAlert
              className="size-5 shrink-0 text-destructive"
              aria-hidden
            />
            <div className="space-y-1">
              <p className="font-semibold">Utamakan keselamatanmu</p>
              {/* Draf teks: PRD mewajibkan saran ini tetapi belum memberi isinya. */}
              <p className="text-sm">
                Jauhi sumber bahaya dan jangan mencoba memperbaikinya sendiri.
                Jika ada api, asap, atau bau gas, segera keluar dari ruangan dan
                hubungi layanan darurat. Kabari juga pemilik kos secara
                langsung.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {submitError && (
          <p
            role="alert"
            className="rounded-lg border border-destructive px-4 py-3 text-sm"
          >
            {submitError} Isian laporanmu masih tersimpan di halaman ini.
          </p>
        )}
        <Button
          type="submit"
          className="h-12 w-full text-base"
          disabled={isSending || isPreparing}
        >
          {isSending && (
            <LoaderCircle className="size-5 animate-spin" aria-hidden />
          )}
          {isUploading
            ? "Mengunggah foto..."
            : isSending
              ? "Mengirim..."
              : canSkipPhotos
                ? "Coba lagi"
                : "Kirim laporan"}
        </Button>
        {canSkipPhotos && photos.length > 0 && (
          <Button
            type="button"
            variant="outline"
            className="h-12 w-full text-base"
            onClick={() => submit(false)}
            disabled={isSending || isPreparing}
          >
            Kirim tanpa foto
          </Button>
        )}
        <p className="text-center text-sm text-muted-foreground">
          Laporanmu dianalisis dengan bantuan AI, lalu ditinjau pemilik kos.
        </p>
      </div>
    </form>
  );
}
