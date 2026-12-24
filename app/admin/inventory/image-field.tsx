"use client";

import { ArrowLeft, ArrowRight, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** Shrinks big photos in the browser first, so uploads stay quick on mobile data and under host body limits. */
async function shrink(file: File) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const k = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
  if (k === 1 && file.size < 2_000_000) return file;
  const c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k));
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.convertToBlob({ type: "image/webp", quality: 0.9 });
}

export function ImageField({ initial }: { initial: string[] }) {
  const [ids, setIds] = useState(initial);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  // Hidden inputs change without an input event, so tell the live preview by hand.
  useEffect(() => { box.current?.closest("form")?.dispatchEvent(new Event("input")); }, [ids]);
  async function add(files: File[]) {
    setError("");
    setBusy(files.length);
    for (const f of files) {
      try {
        const res = await fetch("/admin/images", { method: "POST", body: await shrink(f) });
        if (!res.ok) throw new Error(await res.text());
        const { id } = await res.json();
        setIds((x) => [...x, id]);
      } catch (e) {
        setError(`${f.name}: ${e instanceof Error ? e.message : "upload failed"}`);
      }
      setBusy((n) => n - 1);
    }
  }
  const move = (i: number, by: number) => setIds((x) => { const y = [...x]; [y[i], y[i + by]] = [y[i + by], y[i]]; return y; });
  const mini = "grid size-9 place-items-center rounded-md text-soft hover:bg-hover hover:text-ink disabled:opacity-30";
  return (
    <div ref={box} className="grid gap-3">
      {ids.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {ids.map((id, i) => (
            <li key={id} className="overflow-hidden rounded-lg border border-line bg-deep">
              <input type="hidden" name="image" value={id} />
              <div className="relative aspect-video"><Image src={`/img/${id}`} alt={`Screenshot ${i + 1}`} fill sizes="220px" className="object-cover" />{i === 0 && <span className="absolute bottom-1 left-1 rounded bg-deep px-1.5 text-xs">Cover</span>}</div>
              <div className="flex justify-between p-1">
                <button type="button" className={mini} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move screenshot ${i + 1} left`}><ArrowLeft size={16} strokeWidth={1.5} /></button>
                <button type="button" className={mini} onClick={() => setIds(ids.filter((x) => x !== id))} aria-label={`Remove screenshot ${i + 1}`}><X size={16} strokeWidth={1.5} /></button>
                <button type="button" className={mini} disabled={i === ids.length - 1} onClick={() => move(i, 1)} aria-label={`Move screenshot ${i + 1} right`}><ArrowRight size={16} strokeWidth={1.5} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label className="btn-side relative justify-self-start focus-within:outline-2 focus-within:outline-ink">
        <ImagePlus size={16} strokeWidth={1.5} aria-hidden="true" />{busy ? `Uploading ${busy}` : "Add screenshots"}
        <input type="file" accept="image/*" multiple disabled={busy > 0} className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
      </label>
      <p role="alert" className="text-sm text-bad empty:hidden">{error}</p>
      <p className="text-[13px] text-mute">Crop out the player ID and any linked email before you upload. Anyone can see these.</p>
    </div>
  );
}
