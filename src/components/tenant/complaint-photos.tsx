"use client";

import { useState } from "react";

function Photo({ url, number }: { url: string; number: number }) {
  // URL foto berganti tiap data diperbarui. Gambar memakai yang pertama supaya
  // tidak dimuat ulang terus, link memakai yang terbaru.
  const [src] = useState(url);
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`Buka foto laporan ${number}`}
        className="aspect-square w-full rounded-lg border object-cover"
      />
    </a>
  );
}

export function ComplaintPhotos({ urls }: { urls: string[] }) {
  if (urls.length === 0) return null;
  return (
    <div className="grid grid-cols-3 gap-2">
      {urls.map((url, index) => (
        <Photo key={url.split("?")[0]} url={url} number={index + 1} />
      ))}
    </div>
  );
}
