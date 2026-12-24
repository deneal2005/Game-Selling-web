import type { Metadata } from "next";
import { and, count, inArray, isNull } from "drizzle-orm";
import { logout } from "../(shop)/actions";
import { AdminNav } from "./nav";
import { GemDefs } from "@/components/mosaic";
import { can, requireStaff, type Perm } from "@/lib/auth";
import { db, notifications, orders } from "@/lib/db";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

const NAV: [string, [string, string, Perm][]][] = [
  ["", [["/admin", "Overview", "orders"], ["/admin/notifications", "Notifications", "notifications"]]],
  ["Stock", [["/admin/inventory", "Inventory", "admin"], ["/admin/inventory/new", "Add stock", "admin"], ["/admin/inventory/import", "Bulk upload", "admin"], ["/admin/pricing", "Pricing and profit", "admin"]]],
  ["Sales", [["/admin/orders", "Orders", "orders"], ["/admin/payments", "Payments", "admin"], ["/admin/deliveries", "Delivery", "orders"], ["/admin/emi", "EMI", "admin"], ["/admin/coupons", "Coupons", "admin"]]],
  ["People", [["/admin/customers", "Customers", "customers"], ["/admin/reviews", "Reviews", "reviews"]]],
  ["Reports", [["/admin/analytics", "Sales analytics", "admin"], ["/admin/reports", "Revenue and profit", "admin"]]],
  ["System", [["/admin/settings", "Settings", "admin"], ["/admin/logs", "Activity log", "admin"]]],
];

// Each page and action checks access again. This layout only decides what the menu shows.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const me = await requireStaff("orders");
  const [[unread], [todo]] = await Promise.all([
    db.select({ n: count() }).from(notifications).where(and(isNull(notifications.userId), isNull(notifications.readAt))),
    db.select({ n: count() }).from(orders).where(inArray(orders.status, ["awaiting_confirmation", "refund_requested"])),
  ]);
  const badge: Record<string, number> = { "/admin/notifications": unread.n, "/admin/orders": todo.n };
  const groups = NAV.map(([title, links]) => ({ title, links: links.filter(([, , p]) => can(me.role, p)).map(([href, label]) => ({ href, label, n: badge[href] ?? 0 })) })).filter((g) => g.links.length);
  return (
    <div className="flex min-h-screen flex-col lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <GemDefs />
      <AdminNav groups={groups} name={me.name}>
        <form action={logout}><button className="flex h-9 w-full items-center rounded-lg px-3 text-sm text-soft hover:bg-raised hover:text-ink">Sign out</button></form>
      </AdminNav>
      <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
