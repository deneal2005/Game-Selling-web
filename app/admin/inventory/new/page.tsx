import { Head } from "@/components/admin";
import { requireStaff } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { StockForm } from "../stock-form";

export const metadata = { title: "Add stock" };

export default async function NewStock() {
  await requireStaff("admin");
  const [categories, s] = await Promise.all([listCategories(), getSettings()]);
  return <><Head title="Add stock" /><p className="-mt-4 mb-6 text-sm text-mute">The Stock ID is created when you save</p><StockForm categories={categories} emiReady={!!s.emiDelivery} /></>;
}
