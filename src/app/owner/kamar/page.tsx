import { RoomManager } from "@/components/owner/room-manager";

export default function OwnerRoomsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Kamar dan Tenant</h1>
      <RoomManager />
    </div>
  );
}