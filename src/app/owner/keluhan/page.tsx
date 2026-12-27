import { ComplaintBrowser } from "@/components/owner/complaint-browser";

export default function OwnerComplaintsPage() {
    return (
        <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Keluhan</h1>
        <ComplaintBrowser />
        </div>
    );
}