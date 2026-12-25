"use client";

import { ArrowLeft, ArrowRight, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { shotSrc } from "@/components/art";
import { HideDialog } from "./hide-dialog";

export function ImageField({ initial }: { initial: { id: string; wide: boolean }[] }) {
  const [shots, setShots] = useState(initial);
  const [queue, setQueue] = useState<ImageBitmap[]>([]);
  const [of, setOf] = useState(0);
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  // Hidden inputs change without an input event, so tell the live preview by hand.
  useEffect(() => { box.current?.closest("form")?.dispatchEvent(new Event("input")); }, [shots]);
  async function pick(files: File[]) {
    setError("");
    const opened = await Promise.all(files.map((f) => createImageBitmap(f).catch(() => null)));
    const bad = files.filter((_, i) => !opened[i]).map((f) => f.name);
    // A picture that cannot be shown cannot be checked for a name, so it is not uploaded.
    if (bad.length) setError(`This browser cannot open ${bad.join(", ")}. Save it as JPG or PNG and try again.`);
    const good = opened.filter((x) => x !== null);
    setQueue(good);
    setOf(good.length);
  }
  const next = () => { queue[0].close(); setQueue(queue.slice(1)); };
  async function upload(file: Blob) {
    const res = await fetch("/admin/images", { method: "POST", body: file });
    if (!res.ok) throw new Error(await res.text());
    const { id } = await res.json();
    setShots((x) => [...x, { id, wide: queue[0].width > queue[0].height }]);
    next();
  }
  const move = (i: number, by: number) => setShots((x) => { const y = [...x]; [y[i], y[i + by]] = [y[i + by], y[i]]; return y; });
  const mini = "grid size-9 place-items-center rounded-md text-soft hover:bg-hover hover:text-ink disabled:opacity-30";
  return (
    <div ref={box} className="grid gap-3">
      {shots.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shots.map(({ id, wide }, i) => (
            <li key={id} className="overflow-hidden rounded-lg border border-line bg-deep">
              <input type="hidden" name="image" value={id} data-wide={wide} />
              <div className="relative aspect-[3/4]"><Image src={shotSrc(id)} alt={`Picture ${i + 1}`} fill sizes="220px" className="object-contain" />{i === 0 && <span className="absolute bottom-1 left-1 rounded bg-deep px-1.5 text-xs">Cover</span>}</div>
              <div className="flex justify-between p-1">
                <button type="button" className={mini} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move picture ${i + 1} left`}><ArrowLeft size={16} strokeWidth={1.5} /></button>
                <button type="button" className={mini} onClick={() => setShots(shots.filter((x) => x.id !== id))} aria-label={`Remove picture ${i + 1}`}><X size={16} strokeWidth={1.5} /></button>
                <button type="button" className={mini} disabled={i === shots.length - 1} onClick={() => move(i, 1)} aria-label={`Move picture ${i + 1} right`}><ArrowRight size={16} strokeWidth={1.5} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label className="relative grid min-h-28 place-items-center gap-1 rounded-xl border border-dashed border-edge bg-deep p-5 text-center transition-colors focus-within:outline-2 focus-within:outline-gold hover:bg-raised">
        <span className="flex items-center gap-2 font-medium"><ImagePlus size={18} strokeWidth={1.5} aria-hidden="true" />Add pictures</span>
        <span className="text-[13px] text-mute">Drop them here or choose files. Tall collages and single screenshots both work. You hide the name and ID in the next step.</span>
        <input type="file" accept="image/*" multiple disabled={queue.length > 0} className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => { pick([...(e.target.files ?? [])]); e.target.value = ""; }} />
      </label>
      <p role="alert" className="text-sm text-bad empty:hidden">{error}</p>
      {queue[0] && <HideDialog key={queue.length} picture={queue[0]} count={of > 1 ? `Picture ${of - queue.length + 1} of ${of}` : ""} onDone={upload} onSkip={next} />}
    </div>
  );
}
