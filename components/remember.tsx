"use client";

import { useEffect } from "react";

/** Keeps the last few viewed accounts in a cookie the home page reads. */
export function Remember({ id }: { id: string }) {
  useEffect(() => {
    const old = document.cookie.match(/(?:^|; )recent=([^;]*)/)?.[1].split(".") ?? [];
    document.cookie = `recent=${[id, ...old.filter((x) => x && x !== id)].slice(0, 8).join(".")}; path=/; max-age=2592000; samesite=lax`;
  }, [id]);
  return null;
}
