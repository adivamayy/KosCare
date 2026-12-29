import * as api from "./api";
import * as mock from "./mock";

/**
 * Satu-satunya tempat yang memilih sumber data. Tulis
 * NEXT_PUBLIC_COMPLAINTS_SOURCE=mock di .env.local untuk memakai data contoh.
 * Tanpa itu, aplikasi memanggil API asli.
 */
export const isMock = process.env.NEXT_PUBLIC_COMPLAINTS_SOURCE === "mock";

export const {
  listComplaints,
  getComplaint,
  createComplaint,
  uploadPhoto,
  confirmResolution,
} = isMock ? mock : api;
