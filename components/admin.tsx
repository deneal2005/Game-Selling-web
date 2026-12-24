import Link from "next/link";
import type { ReactNode } from "react";

export const Head = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="mb-6 flex min-h-11 flex-wrap items-center justify-between gap-3"><h1 className="text-2xl lg:text-[28px]">{title}</h1>{children && <div className="flex flex-wrap items-center gap-2">{children}</div>}</div>
);

/** Table that scrolls sideways inside its card on small screens. A header starting with > is right aligned. A cell link with the class row-link makes the whole row clickable. */
export function Table({ head, rows, empty = "Nothing here yet" }: { head: string[]; rows: { key: string; cells: ReactNode[] }[]; empty?: ReactNode }) {
  const right = head.map((h) => h.startsWith(">"));
  if (!rows.length) return <p className="card p-6 text-soft">{empty}</p>;
  return (
    <div className="card overflow-auto lg:max-h-[calc(100vh-10rem)]" tabIndex={0} role="region" aria-label="Table">
      <table className="tbl">
        <thead><tr>{head.map((h, i) => <th key={i} scope="col" className={right[i] ? "text-right" : ""}>{h.replace(/^>/, "") || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key}>{r.cells.map((c, i) => <td key={i} className={right[i] ? "text-right" : ""}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export const Stat = ({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) => (
  <div className="card p-4 sm:p-5"><p className="text-sm text-soft">{label}</p><p className="mt-2.5 text-2xl leading-none font-medium sm:text-[28px]">{value}</p>{note && <p className="mt-2.5 text-[13px] leading-5 text-mute">{note}</p>}</div>
);

export const Tabs = ({ base, param, value, options }: { base: string; param: string; value: string; options: { value: string; label: string; n?: number }[] }) => (
  <nav aria-label="Filter" className="mb-4 flex gap-1 overflow-x-auto pb-1">
    {options.map((o) => (
      <Link key={o.value} href={o.value ? `${base}?${param}=${o.value}` : base} aria-current={o.value === value ? "page" : undefined} className={`flex h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-sm ${o.value === value ? "bg-raised text-ink" : "text-soft hover:bg-raised/60 hover:text-ink"}`}>
        {o.label}{o.n ? <span className="text-mute">{o.n}</span> : null}
      </Link>
    ))}
  </nav>
);

export function Pager({ page, size, total, href }: { page: number; size: number; total: number; href: (p: number) => string }) {
  if (total <= size) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm text-soft">
      {page > 1 ? <Link className="btn-side btn-sm" href={href(page - 1)}>Previous</Link> : <span />}
      Page {page} of {Math.ceil(total / size)}
      {page * size < total ? <Link className="btn-side btn-sm" href={href(page + 1)}>Next</Link> : <span />}
    </nav>
  );
}
export const pageOf = (v: unknown) => Math.min(10_000, Math.max(1, Math.floor(Number(v)) || 1));
