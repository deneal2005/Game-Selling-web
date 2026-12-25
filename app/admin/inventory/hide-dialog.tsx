"use client";

import { EyeOff, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { moveArea, nameSpot, paint, sizeArea, type Area } from "@/lib/hide";

const LONG = 2400;

/** Shows one new picture before it is uploaded. What is hidden here is painted into the file, so the original never leaves this computer. */
export function HideDialog({ picture, count, onDone, onSkip }: { picture: ImageBitmap; count: string; onDone: (file: Blob) => Promise<void>; onSkip: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const last = useRef([0, 0]);
  const [areas, setAreas] = useState<Area[]>(() => [nameSpot(picture.width, picture.height)]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const shown = Math.min(1, 1300 / picture.width);

  useEffect(() => { dialog.current?.showModal(); dialog.current?.querySelector<HTMLElement>("[role=group]")?.focus(); }, []);
  useEffect(() => { paint(view.current!, picture, areas); }, [picture, areas]);

  const change = (i: number, fn: typeof moveArea, dx: number, dy: number) => setAreas((all) => all.map((a, j) => (j === i ? fn(a, dx, dy) : a)));
  function drag(i: number, fn: typeof moveArea) {
    return (e: React.PointerEvent<HTMLElement>) => {
      if (!e.buttons || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const r = view.current!.getBoundingClientRect();
      change(i, fn, (e.clientX - last.current[0]) / r.width, (e.clientY - last.current[1]) / r.height);
      last.current = [e.clientX, e.clientY];
      e.stopPropagation();
    };
  }
  const grab = (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = [e.clientX, e.clientY]; e.stopPropagation(); };
  function keys(i: number, e: React.KeyboardEvent) {
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); return setAreas((all) => all.filter((_, j) => j !== i)); }
    const by = { ArrowLeft: [-0.005, 0], ArrowRight: [0.005, 0], ArrowUp: [0, -0.005], ArrowDown: [0, 0.005] }[e.key];
    if (!by) return;
    e.preventDefault();
    change(i, e.shiftKey ? sizeArea : moveArea, by[0], by[1]);
  }
  async function use() {
    setBusy(true);
    setError("");
    try {
      const k = Math.min(1, LONG / Math.max(picture.width, picture.height));
      const file = new OffscreenCanvas(Math.round(picture.width * k), Math.round(picture.height * k));
      paint(file, picture, areas);
      await onDone(await file.convertToBlob({ type: "image/webp", quality: 0.92 }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="hide-title" onCancel={(e) => { e.preventDefault(); if (!busy) onSkip(); }} className="card m-auto max-h-none w-[min(1080px,calc(100vw-24px))] max-w-none p-0">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="max-h-[62dvh] overflow-auto bg-deep lg:max-h-[84dvh]">
          <div className="relative">
            <canvas ref={view} width={Math.round(picture.width * shown)} height={Math.round(picture.height * shown)} className="block w-full" role="img" aria-label="The new picture, with hidden areas frosted" />
            {areas.map((a, i) => (
              <div key={i} role="group" tabIndex={0} aria-label={`Hidden area ${i + 1}. Arrow keys move it, Shift with arrow keys resizes it, Delete removes it`}
                onPointerDown={grab} onPointerMove={drag(i, moveArea)} onKeyDown={(e) => e.target === e.currentTarget && keys(i, e)}
                className="absolute cursor-move touch-none outline-2 outline-gold focus-visible:outline-4"
                style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, width: `${a.w * 100}%`, height: `${a.h * 100}%` }}>
                <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => setAreas((all) => all.filter((_, j) => j !== i))} aria-label={`Show area ${i + 1} again`} className="absolute -top-3.5 -right-3.5 grid size-7 place-items-center rounded-full bg-gold text-deep"><X size={15} strokeWidth={2.25} /></button>
                <span aria-hidden="true" onPointerDown={grab} onPointerMove={drag(i, sizeArea)} className="absolute -right-3 -bottom-3 size-6 cursor-nwse-resize touch-none rounded-full border-[7px] border-transparent bg-gold bg-clip-padding" />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4 p-5 lg:p-6">
          {count && <p className="text-sm text-mute">{count}</p>}
          <h2 id="hide-title" className="text-xl">Hide the player&rsquo;s name and ID</h2>
          <p className="text-sm text-soft">Everything inside the gold box is wiped from the picture before it is uploaded. Drag the box to move it, or drag its corner to resize it.</p>
          <p className="text-sm text-soft">Check for friends&rsquo; photos, a linked email and phone notifications too.</p>
          <button type="button" className="btn-side" onClick={() => setAreas((all) => [...all, { x: 0.4, y: 0.4 * Math.min(1, picture.width / picture.height), w: 0.2, h: 0.06 * (picture.width / picture.height) }])}><EyeOff size={16} strokeWidth={1.5} aria-hidden="true" />Hide something else</button>
          <p role="alert" className="text-sm text-bad empty:hidden">{error}</p>
          <div className="mt-auto grid gap-2">
            <button type="button" className="btn-main" disabled={busy} onClick={use}>{busy ? "Uploading" : areas.length ? "Hide and upload" : "Upload with nothing hidden"}</button>
            <button type="button" className="btn-quiet" disabled={busy} onClick={onSkip}>Skip this picture</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
