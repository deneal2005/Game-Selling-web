import { count, desc, eq } from "drizzle-orm";
import { Head, Pager, pageOf, Table } from "@/components/admin";
import { requireStaff } from "@/lib/auth";
import { auditLogs, db, users } from "@/lib/db";
import { dayTime } from "@/lib/labels";

export const metadata = { title: "Activity log" };
const SIZE = 100;

export default async function Logs({ searchParams }: PageProps<"/admin/logs">) {
  await requireStaff("admin");
  const page = pageOf((await searchParams).page);
  const [rows, [{ n }]] = await Promise.all([
    db.select({ l: auditLogs, email: users.email }).from(auditLogs).leftJoin(users, eq(users.id, auditLogs.userId)).orderBy(desc(auditLogs.createdAt)).limit(SIZE).offset((page - 1) * SIZE),
    db.select({ n: count() }).from(auditLogs),
  ]);
  return (
    <>
      <Head title="Activity log" />
      <Table head={["When", "Who", "Action", "Target", "IP address"]} rows={rows.map(({ l, email }) => ({ key: l.id, cells: [<span key="w" className="whitespace-nowrap text-soft">{dayTime(l.createdAt)}</span>, email ?? "System", l.action, <span key="t" className="break-all text-soft">{l.target}</span>, <span key="i" className="text-soft">{l.ip}</span>] }))} />
      <Pager page={page} size={SIZE} total={n} href={(p) => `/admin/logs?page=${p}`} />
    </>
  );
}
