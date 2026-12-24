import type { Metadata } from "next";
import { and, count, inArray, isNull } from "drizzle-orm";
import { Bell, CalendarClock, ChartColumn, ClipboardList, CreditCard, History, LayoutDashboard, Package, Percent, Send, Settings, Star, TicketPercent, Users, Wallet, type LucideIcon } from "lucide-react";
import { logout } from "../(shop)/actions";
import { AdminNav } from "./nav";
import { GemDefs } from "@/components/mosaic";
import { Toaster } from "@/components/toast";
import { can, requireStaff, type Perm } from "@/lib/auth";
import { db, notifications, orders } from "@/lib/db";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

const NAV: [string, [string, string, Perm, LucideIcon][]][] = [
  ["", [["/admin", "Overview", "orders", LayoutDashboard], ["/admin/notifications", "Notifications", "notifications", Bell]]],
  ["Sales", [["/admin/orders", "Orders", "orders", ClipboardList], ["/admin/deliveries", "Delivery", "orders", Send], ["/admin/payments", "Payments", "admin", CreditCard], ["/admin/emi", "EMI", "admin", CalendarClock], ["/admin/coupons", "Coupons", "admin", TicketPercent]]],
  ["Stock", [["/admin/inventory", "Inventory", "admin", Package], ["/admin/pricing", "Pricing and profit", "admin", Percent]]],
  ["People", [["/admin/customers", "Customers", "customers", Users], ["/admin/reviews", "Reviews", "reviews", Star]]],
  ["Reports", [["/admin/analytics", "Sales analytics", "admin", ChartColumn], ["/admin/reports", "Revenue and profit", "admin", Wallet]]],
  ["System", [["/admin/settings", "Settings", "admin", Settings], ["/admin/logs", "Activity log", "admin", History]]],
];

// Each page and action checks access again. This layout only decides what the menu shows.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const me = await requireStaff("orders");
  const [[unread], [todo]] = await Promise.all([
    db.select({ n: count() }).from(notifications).where(and(isNull(notifications.userId), isNull(notifications.readAt))),
    db.select({ n: count() }).from(orders).where(inArray(orders.status, ["awaiting_confirmation", "refund_requested"])),
  ]);
  const badge: Record<string, number> = { "/admin/notifications": unread.n, "/admin/orders": todo.n };
  const groups = NAV.map(([title, links]) => ({
    title,
    links: links.filter(([, , p]) => can(me.role, p)).map(([href, label, , Icon]) => ({ href, label, n: badge[href] ?? 0, icon: <Icon size={16} strokeWidth={1.5} aria-hidden="true" /> })),
  })).filter((g) => g.links.length);
  const extra = can(me.role, "admin") ? [{ href: "/admin/inventory/new", label: "Add stock" }, { href: "/admin/inventory/import", label: "Bulk upload" }] : [];
  return (
    <div className="admin flex min-h-screen flex-col lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <GemDefs />
      <Toaster />
      <AdminNav groups={groups} name={me.name} extra={extra}>
        <form action={logout}><button className="rounded-lg px-2 py-1.5 text-xs text-soft hover:bg-raised hover:text-ink">Sign out</button></form>
      </AdminNav>
      <main className="mx-auto w-full max-w-[1600px] min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">{children}</main>
    </div>
  );
}
