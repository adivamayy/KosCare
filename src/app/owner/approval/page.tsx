import { ApprovalList } from "@/components/owner/approval-list";

export default function OwnerApprovalPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Approval</h1>
      <ApprovalList />
    </div>
  );
}