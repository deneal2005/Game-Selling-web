/** Skin tiers from rarest to most common. Colour in this shop only ever means one of these. */
export const TIERS = [
  { key: "legend", label: "Legend" },
  { key: "collector", label: "Collector" },
  { key: "epic", label: "Epic" },
  { key: "special", label: "Special" },
  { key: "elite", label: "Elite" },
] as const;
export type TierKey = (typeof TIERS)[number]["key"];
export type TierCounts = Partial<Record<TierKey, number>>;

export const RANKS = [
  "Warrior", "Elite", "Master", "Grandmaster", "Epic", "Legend", "Mythic", "Mythical Honor", "Mythical Glory", "Mythical Immortal",
] as const;

const RELICS = ["sword", "shield", "daggers", "staff", "bow"] as const;
const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

/** The tier an account is known for, which is the rarest one with three skins or more in it. */
export const topTier = (tiers: TierCounts): TierKey | "other" => (TIERS.find((t) => tiers[t.key]! >= 3) ?? TIERS.find((t) => tiers[t.key]))?.key ?? "other";

/** Art for an account without a screenshot. The material is the tier it is known for, the weapon stays the same for each account. */
export const relic = (a: { slug: string; tiers: TierCounts }) => relicSrc(topTier(a.tiers), hash(a.slug));
export const relicSrc = (tier: TierKey | "other", n: number) => `${process.env.BASE ?? ""}/art/${tier}-${RELICS[n % RELICS.length]}.webp`;

/** Counts per tier, rarest first, with whatever the tiers do not cover at the end. */
export function tierRows(tiers: TierCounts, total: number) {
  const known = TIERS.filter((t) => tiers[t.key]).map((t) => ({ key: t.key as TierKey | "other", label: t.label as string, n: tiers[t.key]! }));
  const rest = total - known.reduce((s, t) => s + t.n, 0);
  return rest > 0 ? [...known, { key: "other" as const, label: known.length ? "Other" : "Tier not listed", n: rest }] : known;
}
export const tierSummary = (tiers: TierCounts, total: number) => {
  const known = tierRows(tiers, total).filter((t) => t.key !== "other").map((t) => `${t.n} ${t.label}`);
  return `${total} skins${known.length ? `: ${known.join(", ")}` : ""}`;
};
