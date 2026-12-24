/** Skin tiers from rarest to most common. Colour in this shop only ever means one of these. */
export const TIERS = [
  { key: "legend", label: "Legend", size: 3 },
  { key: "collector", label: "Collector", size: 2 },
  { key: "epic", label: "Epic", size: 1 },
  { key: "special", label: "Special", size: 1 },
  { key: "elite", label: "Elite", size: 1 },
] as const;
export type TierKey = (typeof TIERS)[number]["key"];
export type TierCounts = Partial<Record<TierKey, number>>;

export const RANKS = [
  "Warrior", "Elite", "Master", "Grandmaster", "Epic", "Legend", "Mythic", "Mythical Honor", "Mythical Glory", "Mythical Immortal",
] as const;

type Placed = { tier: TierKey | "other"; x: number; y: number; size: number };

/**
 * Packs one tile per skin into a grid, rarest first, with rarer skins taking bigger tiles.
 * Unit tiles are merged into horizontal runs so a 500 skin account stays a small SVG.
 */
export function packMosaic(tiers: TierCounts, totalSkins: number, aspect: number) {
  const known = TIERS.map((t) => ({ ...t, n: Math.max(0, tiers[t.key] ?? 0) }));
  const other = Math.max(0, totalSkins - known.reduce((s, t) => s + t.n, 0));
  const area = known.reduce((s, t) => s + t.n * t.size * t.size, 0) + other;
  const cols = Math.max(6, Math.ceil(Math.sqrt(Math.max(area, 1) * aspect)));
  const taken: boolean[][] = [];
  const free = (x: number, y: number, s: number) => {
    if (x + s > cols) return false;
    for (let j = y; j < y + s; j++) for (let i = x; i < x + s; i++) if (taken[j]?.[i]) return false;
    return true;
  };
  const gems: Placed[] = [];
  const runs: { tier: Placed["tier"]; x: number; y: number; w: number }[] = [];
  for (const { key, size, n } of [...known, { key: "other" as const, size: 1, n: other }]) {
    let x = 0, y = 0;
    for (let k = 0; k < n; k++) {
      while (!free(x, y, size)) if (++x >= cols) { x = 0; y++; }
      for (let j = y; j < y + size; j++) for (let i = x; i < x + size; i++) (taken[j] ??= [])[i] = true;
      if (size > 1) gems.push({ tier: key, x, y, size });
      else {
        const last = runs.at(-1);
        if (last && last.tier === key && last.y === y && last.x + last.w === x) last.w++;
        else runs.push({ tier: key, x, y, w: 1 });
      }
    }
  }
  return { cols, rows: Math.max(taken.length, 1), gems, runs };
}
