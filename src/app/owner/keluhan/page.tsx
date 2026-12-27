import { OwnerComplaintList } from "@/components/owner/complaint-list";

export default function OwnerComplaintsPage() {
    return (
        <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Keluhan</h1>
        <OwnerComplaintList />
        </div>
    );
}