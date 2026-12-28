"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function TechnicianSearch({ complaintId }: { complaintId: string }) {
    const [url, setUrl] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    async function search() {
        setIsLoading(true);
        setError("");
        try {
        const response = await fetch(
            `/api/providers?complaintId=${encodeURIComponent(complaintId)}`,
        );
        const body = await response.json();
        if (!response.ok) throw new Error(body?.error?.message);
        setUrl(body.data.fallbackUrl);
        } catch {
        setError("Gagal menyiapkan pencarian. Coba lagi.");
        } finally {
        setIsLoading(false);
        }
    }

    return (
        <div className="space-y-2 text-sm">
        {url ? (
            <>
            <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline underline-offset-4"
            >
                Buka pencarian di Google Maps
            </a>
            <p className="text-muted-foreground">
                Ketersediaan belum dikonfirmasi. Hubungi penyedia sendiri.
            </p>
            </>
        ) : (
            <Button variant="outline" size="lg" disabled={isLoading} onClick={search}>
            {isLoading ? "Menyiapkan..." : "Cari teknisi"}
            </Button>
        )}
        <p role="alert" className="text-destructive">
            {error}
        </p>
        </div>
    );
}