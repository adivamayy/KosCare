const MESSAGES: Record<number, string> = {
  400: "Data laporan belum sesuai. Periksa lagi isiannya.",
  401: "Sesi kamu sudah berakhir. Silakan login lagi.",
  403: "Akunmu belum bisa membuka fitur ini. Hubungi pemilik kos.",
  404: "Laporan tidak ditemukan.",
  409: "Laporan ini sudah diproses sebelumnya.",
  429: "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.",
};

/** status 0 berarti server tidak memberi jawaban, misalnya koneksi putus. */
export class ComplaintError extends Error {
  readonly status: number;

  constructor(status: number, message?: string) {
    super(
      message ??
        MESSAGES[status] ??
        (status === 0
          ? "Tidak bisa terhubung. Periksa koneksi internetmu."
          : "Terjadi gangguan di server. Coba lagi sebentar lagi."),
    );
    this.name = "ComplaintError";
    this.status = status;
  }

  /** Mengulang tidak akan membantu kalau sesi, akses, atau tiketnya tidak ada. */
  get canRetry() {
    return ![401, 403, 404].includes(this.status);
  }
}

export function toComplaintError(error: unknown) {
  return error instanceof ComplaintError ? error : new ComplaintError(0);
}
