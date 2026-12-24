import { desc, eq } from "drizzle-orm";
import { Head } from "@/components/admin";
import { ActionForm, Submit } from "@/components/form";
import { requireStaff } from "@/lib/auth";
import { db, orders, reviews, users } from "@/lib/db";
import { day } from "@/lib/labels";
import { moderateReview } from "../actions";

export const metadata = { title: "Reviews" };

export default async function Reviews() {
  await requireStaff("reviews");
  const rows = await db.select({ r: reviews, name: users.name, number: orders.number }).from(reviews).innerJoin(users, eq(users.id, reviews.userId)).innerJoin(orders, eq(orders.id, reviews.orderId)).orderBy(desc(reviews.createdAt)).limit(200);
  return (
    <>
      <Head title="Reviews" />
      {!rows.length && <p className="card p-6 text-soft">No reviews yet. Buyers can leave one after delivery.</p>}
      <ul className="grid max-w-3xl gap-3">
        {rows.map(({ r, name, number }) => (
          <li key={r.id} className="card p-5">
            <p className="flex flex-wrap justify-between gap-2 text-sm text-mute"><span>{name}, {number}, {day(r.createdAt)}</span><span>{r.approvedAt ? "On the shop" : "Hidden"}</span></p>
            <p className="mt-2">{r.rating} out of 5</p><p className="mt-1 whitespace-pre-line text-soft">{r.body}</p>
            <ActionForm action={moderateReview} className="mt-3 grid justify-start gap-2"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="what" value={r.approvedAt ? "hide" : "publish"} /><Submit className="btn-side btn-sm">{r.approvedAt ? "Hide" : "Publish"}</Submit></ActionForm>
          </li>
        ))}
      </ul>
    </>
  );
}
