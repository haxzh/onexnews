import AdminDashboard from "@/components/admin/admin-dashboard";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
export const instant = false;
export default function AdminPage() {
  return (
    <>
      <div className="mb-5 flex justify-end">
        <Link
          href="/admin/comments"
          className="inline-flex items-center gap-2 border border-[#d9dfe6] bg-white px-4 py-2.5 text-xs font-semibold text-[#344054] transition hover:border-[#536b8a] hover:text-[#09234b]"
        >
          <MessageSquare size={15} />
          Moderate comments
        </Link>
      </div>
      <AdminDashboard />
    </>
  );
}
