import { desc, isNull } from "drizzle-orm";
import Link from "next/link";
import { Head } from "@/components/admin";
import { requireStaff } from "@/lib/auth";
import { db, notifications } from "@/lib/db";
import { dayTime } from "@/lib/labels";
import { markAllRead } from "../actions";

export const metadata = { title: "Notifications" };

export default async function Notifications() {
  await requireStaff("notifications");
  const rows = await db.select().from(notifications).where(isNull(notifications.userId)).orderBy(desc(notifications.createdAt)).limit(100);
  return (
    <>
      <Head title="Notifications">{rows.some((r) => !r.readAt) && <form action={markAllRead}><button className="btn-side btn-sm">Mark all read</button></form>}</Head>
      {!rows.length && <p className="card p-6 text-soft">Nothing yet</p>}
      {rows.length > 0 && <ul className="card max-w-3xl divide-y divide-line">
        {rows.map((n) => (
          <li key={n.id} className="flex gap-3 px-4 py-3">
            <span className={`mt-2 size-2 shrink-0 rounded-full ${n.readAt ? "" : "bg-gold"}`} aria-hidden="true" />
            <div className="min-w-0 flex-1"><p className="flex flex-wrap justify-between gap-x-4">{n.href ? <Link href={n.href} className="hover:underline hover:underline-offset-4">{n.title}</Link> : n.title}<span className="text-sm text-mute">{!n.readAt && <span className="sr-only">Unread, </span>}{dayTime(n.createdAt)}</span></p>
              <p className="text-sm break-words whitespace-pre-line text-soft">{n.body}</p>{n.sent?.includes("failed") && <p className="mt-1 text-sm break-words text-warn">{n.sent}</p>}</div>
          </li>
        ))}
      </ul>}
    </>
  );
}
