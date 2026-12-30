import { WorkOrderList } from "@/components/owner/work-order-list";

export default function OwnerWorkOrderPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Work Order</h1>
      <WorkOrderList />
    </div>
  );
}