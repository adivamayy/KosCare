"use client";

import { useState } from "react";

import { OwnerComplaintList } from "@/components/owner/complaint-list";
import { Button } from "@/components/ui/button";
import { URGENCIES } from "@/lib/owner-complaints/contract";
import { OWNER_STATUS_LABELS } from "@/lib/owner-complaints/labels";
import {
    COMPLAINT_CATEGORIES,
    COMPLAINT_STATUSES,
} from "@/lib/tenant-complaints/contract";
import { CATEGORY_LABELS } from "@/lib/tenant-complaints/labels";

const EMPTY = { q: "", status: "", category: "", urgency: "" };
const FIELD = "h-9 rounded-lg border bg-background px-3 text-sm";

export function ComplaintBrowser() {
    const [filters, setFilters] = useState(EMPTY);
    const [search, setSearch] = useState("");

    const params = new URLSearchParams({ limit: "50" });
    for (const [key, value] of Object.entries(filters)) {
        if (value) params.set(key, value);
    }
    const query = params.toString();

    function update(key: keyof typeof EMPTY, value: string) {
        setFilters((current) => ({ ...current, [key]: value }));
    }

    return (
        <div className="space-y-4">
        <form
            className="flex flex-wrap gap-2"
            onSubmit={(event) => {
            event.preventDefault();
            update("q", search.trim());
            }}
        >
            <input
            className={FIELD}
            aria-label="Cari judul atau kode"
            placeholder="Cari judul atau kode"
            maxLength={50}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            />
            <Button type="submit" size="lg">
            Cari
            </Button>

            <select
            className={FIELD}
            aria-label="Status"
            value={filters.status}
            onChange={(event) => update("status", event.target.value)}
            >
            <option value="">Semua status</option>
            {COMPLAINT_STATUSES.map((status) => (
                <option key={status} value={status}>
                {OWNER_STATUS_LABELS[status]}
                </option>
            ))}
            </select>

            <select
            className={FIELD}
            aria-label="Kategori"
            value={filters.category}
            onChange={(event) => update("category", event.target.value)}
            >
            <option value="">Semua kategori</option>
            {COMPLAINT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
                </option>
            ))}
            </select>

            <select
            className={FIELD}
            aria-label="Urgensi"
            value={filters.urgency}
            onChange={(event) => update("urgency", event.target.value)}
            >
            <option value="">Semua urgensi</option>
            {URGENCIES.map((urgency) => (
                <option key={urgency} value={urgency}>
                {urgency}
                </option>
            ))}
            </select>

            <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
                setFilters(EMPTY);
                setSearch("");
            }}
            >
            Reset
            </Button>
        </form>

        <OwnerComplaintList key={query} query={query} />
        </div>
    );
}