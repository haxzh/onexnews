import AdminDashboard from "@/components/admin/admin-dashboard";
import Link from "next/link";
import {
  BarChart3,
  ClipboardList,
  CalendarClock,
  Images,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Settings,
  Tags,
} from "lucide-react";
export const instant = false;
export default function AdminPage() {
  return (
    <>
      <div className="mb-5 flex flex-wrap justify-end gap-2">
        {[
          { href: "/admin/homepage", label: "Homepage", icon: LayoutDashboard },
          { href: "/admin/scheduling", label: "Scheduling", icon: CalendarClock },
          { href: "/admin/comments", label: "Comments", icon: MessageSquare },
          { href: "/admin/media", label: "Media library", icon: Images },
          { href: "/admin/newsletter", label: "Subscribers", icon: Mail },
          { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
          { href: "/admin/taxonomy", label: "Categories & tags", icon: Tags },
          { href: "/admin/settings", label: "Settings", icon: Settings },
          { href: "/admin/activity", label: "Activity log", icon: ClipboardList },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center gap-2 border border-[#d9dfe6] bg-white px-3 py-2.5 text-xs font-semibold text-[#344054] transition hover:border-[#536b8a] hover:text-[#09234b]"
            >
              <Icon size={15} />
              {item.label}
            </Link>
          );
        })}
      </div>
      <AdminDashboard />
    </>
  );
}
