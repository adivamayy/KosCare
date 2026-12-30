export const PHOTO_MAX_COUNT = 3;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 2000;

/** Pesannya langsung ditampilkan ke tenant. */
export class PhotoError extends Error {}

/**
 * Menggambar ulang foto menjadi JPEG baru. Data EXIF, termasuk lokasi GPS,
 * tidak ikut tersalin, dan ukurannya jadi lebih kecil untuk diunggah.
 *
 * Foto yang baru diambil dari kamera tidak dibatasi ukuran aslinya, karena
 * tenant tidak bisa mengaturnya. Hasil akhirnya tetap dicek.
 */
export async function preparePhoto(
  file: File,
  isFromCamera: boolean,
): Promise<Blob> {
  if (!PHOTO_TYPES.includes(file.type)) {
    throw new PhotoError(`${file.name}: gunakan foto JPEG, PNG, atau WebP.`);
  }
  if (!isFromCamera && file.size > MAX_BYTES) {
    throw new PhotoError(`${file.name}: ukuran foto maksimal 5 MB.`);
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(
      1,
      MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas tidak tersedia");
    // JPEG tidak punya transparansi. Tanpa ini, bagian transparan jadi hitam.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    if (!blob || blob.size > MAX_BYTES) throw new Error("Foto gagal dibuat ulang");
    return blob;
  } catch {
    throw new PhotoError(`${file.name}: foto tidak bisa dibaca.`);
  } finally {
    URL.revokeObjectURL(url);
  }
}
