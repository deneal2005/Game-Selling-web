import { eq } from "drizzle-orm";
import sharp from "sharp";
import { accounts, client, categories, db, images, settings } from "../lib/db";
import { saveStock, setImages, stockSchema } from "../lib/stock";

/** Creates the categories. With --demo it also adds made-up accounts for trying the shop out. */
const cats = [
  ["collector", "Collector and Legend", "Accounts built around Legend and Collector skins"],
  ["high-rank", "High rank", "Mythical Honor and above, ready for ranked"],
  ["hero-mains", "Hero mains", "Deep skin lines and gear on one or two heroes"],
  ["value", "Value picks", "Most skins for the money"],
  ["starter", "Starters", "Clean, cheap accounts to begin on"],
];
await db.insert(categories).values(cats.map(([slug, name, description]) => ({ slug, name, description }))).onConflictDoNothing();

type Demo = { title: string; category: string; rank: string; price: number; cost: number; totalSkins: number; tiers: [number, number, number, number, number]; hero: string; rare: string; tags: string; more?: Record<string, unknown>; pictures?: string[] };
/** Real pictures from sellers with the player hidden, in scripts/demo. Only skins whose rarity label can be read in the picture are counted. */
const seen = "Sample listing, made to show how a seller's own pictures look here. The price is made up. The rarity counts only cover skins whose label can be read in the picture.";
const demo: Demo[] = [
  { title: "Mega Collector V with 460 skins", category: "collector", rank: "Mythical Immortal", price: 58000, cost: 44000, totalSkins: 460, tiers: [2, 3, 0, 0, 0], hero: "", rare: "", tags: "", pictures: ["mega-460"], more: { featured: "on", heroCount: 133, accountLevel: 92, description: seen } },
  { title: "Exalted Collector III with 394 skins", category: "collector", rank: "Mythical Immortal", price: 41000, cost: 31000, totalSkins: 394, tiers: [1, 0, 0, 0, 0], hero: "", rare: "", tags: "", pictures: ["exalted-394"], more: { featured: "on", heroCount: 133, accountLevel: 106, description: seen } },
  { title: "Renowned Collector II with 249 skins", category: "collector", rank: "Mythical Honor", price: 27000, cost: 20000, totalSkins: 249, tiers: [1, 0, 11, 19, 0], hero: "", rare: "", tags: "", pictures: ["renowned-249"], more: { featured: "on", heroCount: 107, accountLevel: 60, description: seen } },
  { title: "Renowned Collector IV with 230 skins", category: "collector", rank: "Mythical Immortal", price: 24500, cost: 18000, totalSkins: 230, tiers: [0, 3, 6, 25, 1], hero: "", rare: "", tags: "", pictures: ["renowned-230"], more: { featured: "on", heroCount: 83, accountLevel: 49, description: seen } },
  { title: "Three 16:9 screenshots, 460 skins", category: "collector", rank: "Mythical Immortal", price: 57000, cost: 43000, totalSkins: 460, tiers: [2, 3, 0, 0, 0], hero: "", rare: "", tags: "", pictures: ["wide-1", "wide-2", "wide-3"], more: { heroCount: 133, accountLevel: 92, description: seen } },
  { title: "Gusion and Lancelot collector account", category: "collector", rank: "Mythical Glory", price: 42500, cost: 31000, totalSkins: 412, tiers: [6, 14, 78, 96, 121], hero: "Gusion Cyber Assassin, Lancelot Swordmaster, Chou Thunderfist, Fanny Lifeguard, Ling Night Shade, Hayabusa Shadow of Obscurity, Granger Death Chanter, Claude Blazing Trace, Kagura Cherry Witch, Karrie Hawkwatch", rare: "Gusion K', Lancelot Royal Matador, Alucard Obsidian Blade, Franco King of Hell", tags: "Full emblems, All heroes, Old account", more: { emiEnabled: "on", emiMonths: 4, emiFeePercent: 4, featured: "on", heroCount: 129, accountLevel: 118, bindInfo: "Moonton account, email can be changed" } },
  { title: "Legend Alucard with 9 Collector skins", category: "collector", rank: "Mythic", price: 28900, cost: 21500, totalSkins: 286, tiers: [3, 9, 52, 61, 88], hero: "Alucard Viscount, Miya Moonlight Archer, Saber Regulator, Zilong Eastern Warrior, Johnson Automata", rare: "Alucard Obsidian Blade, Saber Codename Storm, Gord Conqueror", tags: "Old account, Season 1 border", more: { emiEnabled: "on", emiMonths: 3, heroCount: 121 } },
  { title: "Mythical Immortal jungle account", category: "high-rank", rank: "Mythical Immortal", price: 19500, cost: 13800, totalSkins: 164, tiers: [1, 4, 31, 38, 52], hero: "Ling Night Shade, Fanny Lifeguard, Hayabusa Shadow of Obscurity, Lancelot Swordmaster", rare: "Ling Collector, Fanny Skylark", tags: "Full emblems, Top local", more: { heroCount: 112, accountLevel: 96 } },
  { title: "Chou main, 1,900 matches", category: "hero-mains", rank: "Mythical Honor", price: 12400, cost: 8200, totalSkins: 148, tiers: [1, 2, 24, 35, 47], hero: "Chou Thunderfist, Chou Dragon Boy, Chou Go Ballistic, Paquito Underground Boxing", rare: "Chou Iori Yagami", tags: "Top local, Full emblems" },
  { title: "Kagura and Pharsa mage account", category: "hero-mains", rank: "Mythic", price: 9800, cost: 6900, totalSkins: 131, tiers: [0, 3, 22, 29, 41], hero: "Kagura Cherry Witch, Kagura Flower Season, Pharsa Peafowl Dance, Lunox Butterfly Seraphim", rare: "Kagura Water Lily", tags: "All mages" },
  { title: "230 skins on a Legend rank account", category: "value", rank: "Legend", price: 8600, cost: 5600, totalSkins: 230, tiers: [0, 1, 28, 57, 96], hero: "Layla Malefic Gunner, Tigreal Fallen Guard, Eudora Christmas Carnival, Balmond Savage Hunter", rare: "", tags: "Old account" },
  { title: "Marksman set with 96 skins", category: "value", rank: "Epic", price: 4200, cost: 2700, totalSkins: 96, tiers: [0, 0, 14, 22, 39], hero: "Claude Blazing Trace, Karrie Hawkwatch, Granger Death Chanter, Moskov Yasha", rare: "", tags: "All marksmen", more: { deliveryMode: "automatic" } },
  { title: "Clean starter with 32 skins", category: "starter", rank: "Grandmaster", price: 1450, cost: 800, totalSkins: 32, tiers: [0, 0, 2, 7, 15], hero: "Miya Moonlight Archer, Zilong Eastern Warrior", rare: "", tags: "Name change card", more: { deliveryMode: "automatic" } },
  { title: "Tank and support account, 118 skins", category: "value", rank: "Mythic", price: 6900, cost: 4900, totalSkins: 118, tiers: [0, 1, 19, 28, 40], hero: "Franco Wild Boar, Khufra Volcanic Overlord, Tigreal Fallen Guard, Angela Vessel of Delusion", rare: "Franco King of Hell", tags: "Full emblems" },
  { title: "Fresh Epic account for ranked duo", category: "starter", rank: "Epic", price: 2300, cost: 1500, totalSkins: 54, tiers: [0, 0, 6, 12, 22], hero: "Layla Malefic Gunner, Nana Wind Fairy", rare: "", tags: "Name change card" },
];
if (process.argv.includes("--demo")) {
  await db.insert(settings).values({ data: { emiDelivery: "after_full", whatsapp: "", supportEmail: "" } }).onConflictDoNothing();
  for (const [i, d] of demo.entries()) {
    if ((await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.title, d.title))).length) continue;
    const [legend, collector, epic, special, elite] = d.tiers;
    const v = stockSchema.parse({
      ...d, legend, collector, epic, special, elite, heroSkins: d.hero, rareSkins: d.rare,
      description: "Sample listing for trying the shop out. Replace it with a real account before launch.",
      ownerName: `Demo owner ${i + 1}`, ownerPhone: "9000000000", login: `demo${i + 1}@example.com`, password: `demo-password-${i + 1}`, extra: "Recovery email is changed on request", ...d.more,
    });
    await db.transaction(async (tx) => {
      const { id } = await saveStock(tx, v);
      const ids: string[] = [];
      for (const name of d.pictures ?? []) {
        const { data, info } = await sharp(`scripts/demo/${name}.webp`).toBuffer({ resolveWithObject: true });
        const [row] = await tx.insert(images).values({ data, width: info.width, height: info.height }).returning({ id: images.id });
        ids.push(row.id);
      }
      await setImages(tx, id, ids);
    });
  }
}
console.log("Seeded");
await client.end();
