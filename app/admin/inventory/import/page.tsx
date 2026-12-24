import { Head } from "@/components/admin";
import { ActionForm, Submit } from "@/components/form";
import { requireStaff } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";
import { toCsv } from "@/lib/csv";
import { RANKS } from "@/lib/tiers";
import { importStock } from "../../actions";

export const metadata = { title: "Bulk upload" };

const COLUMNS: [string, string, string][] = [
  ["title", "Gusion main with 6 Legend skins", "Required"], ["price", "12400", "Required, selling price in whole rupees"], ["cost", "8200", "Required, original owner price"],
  ["totalSkins", "148", "Required"], ["rank", "Mythic", `Required, one of ${RANKS.join(", ")}`], ["category", "Hero mains", "Required, category name"],
  ["heroSkins", "Gusion Cyber Assassin; Chou Thunderfist", "Separate names with ;"], ["rareSkins", "Gusion K'", "Separate names with ;"], ["tags", "Full emblems; Old account", "Separate tags with ;"],
  ["description", "", ""], ["heroCount", "118", ""], ["accountLevel", "87", ""], ["bindInfo", "Moonton account", "Login type"],
  ["legend", "6", "Skins of this tier"], ["collector", "2", ""], ["epic", "24", ""], ["special", "35", ""], ["elite", "47", ""],
  ["status", "available", "available, reserved, sold or unavailable"], ["deliveryMode", "manual", "manual or automatic"], ["featured", "no", "yes or no"],
  ["emiEnabled", "no", "yes or no"], ["emiMonths", "3", "2 to 12"], ["emiFeePercent", "0", ""],
  ["ownerName", "", "Private"], ["ownerPhone", "", "Private"], ["notes", "", "Private"], ["login", "", "Private, encrypted on upload"], ["password", "", "Private, encrypted on upload"], ["extra", "", "Private, recovery details"],
];

export default async function Import() {
  await requireStaff("admin");
  const categories = await listCategories();
  const template = toCsv(COLUMNS.map((c) => c[0]), [COLUMNS.map((c) => (c[0] === "category" ? (categories[0]?.name ?? c[1]) : c[1]))]);
  return (
    <>
      <Head title="Bulk upload"><a download="stock-template.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(template)}`} className="btn-side btn-sm">Download template</a></Head>
      <ActionForm action={importStock} className="card grid max-w-xl gap-4 p-4 sm:p-6">
        <label className="grid gap-1.5 text-sm text-soft">CSV file, up to 500 accounts and 1 MB<input type="file" name="file" accept=".csv,text/csv" required className="field py-2 file:mr-3 file:rounded file:border-0 file:bg-raised file:px-3 file:text-ink" /></label>
        <p className="text-sm text-mute">If any row has a mistake, nothing is saved and you get the row number. Delete the file afterwards if it holds passwords. Screenshots are added on each account.</p>
        <Submit className="btn-main justify-self-start">Upload</Submit>
      </ActionForm>
      <h2 className="mt-10 mb-3 text-lg">Columns</h2>
      <div className="card overflow-x-auto" tabIndex={0} role="region" aria-label="Columns"><table className="tbl"><thead><tr><th scope="col">Column</th><th scope="col">Example</th><th scope="col">Notes</th></tr></thead><tbody>{COLUMNS.map(([k, e, n]) => <tr key={k}><td>{k}</td><td className="text-soft">{e}</td><td className="text-soft">{n}</td></tr>)}</tbody></table></div>
      <p className="mt-3 text-sm text-mute">Your categories: {categories.map((c) => c.name).join(", ")}</p>
    </>
  );
}
