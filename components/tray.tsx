"use client";

import type { ReactNode } from "react";

/** Mosaic under a lamp that follows the pointer. */
export const Tray = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div
    className={`tray ${className}`}
    onPointerMove={(e) => {
      if (e.pointerType !== "mouse") return;
      const r = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--lx", String((((e.clientX - r.left) / r.width) * 100 - 50) / 2.2));
      e.currentTarget.style.setProperty("--ly", String((((e.clientY - r.top) / r.height) * 100 - 50) / 2.2));
    }}
  >
    {children}
    <div className="lamp" aria-hidden="true" />
  </div>
);
