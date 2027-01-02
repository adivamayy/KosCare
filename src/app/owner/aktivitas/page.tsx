import { ActivityList } from "@/components/owner/activity-list";

export default function OwnerActivityPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Aktivitas</h1>
      <ActivityList />
    </div>
  );
}