import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCsv, toCsv } from "../lib/csv";
import { moveArea, nameSpot, sizeArea } from "../lib/hide";
import { addMonths, couponDiscount, emiPlan, marginPercent, priceForMargin, profit } from "../lib/money";
import { relic, tierRows, topTier } from "../lib/tiers";

process.env.CREDENTIALS_KEY = Buffer.alloc(32, 7).toString("base64");

test("profit and margin", () => {
  assert.equal(profit(5000, 7000), 2000); // the example from the blueprint
  assert.equal(marginPercent(5000, 7000), 28.6);
  assert.equal(priceForMargin(5000, 50), 10000);
  assert.equal(priceForMargin(5000, 100), null);
  assert.equal(marginPercent(0, 0), 0);
});

test("installments always add up to the total", () => {
  for (const [price, months, fee] of [[10000, 3, 0], [9999, 7, 5], [101, 12, 3]]) {
    const p = emiPlan(price, months, fee);
    assert.equal(p.amounts.length, months);
    assert.equal(p.amounts.reduce((a, b) => a + b), p.total);
    assert.equal(p.total, price + p.fee);
  }
});

test("due dates clamp to short months", () => {
  assert.equal(addMonths(new Date("2026-01-31T10:00:00Z"), 1).toISOString(), "2026-02-28T10:00:00.000Z");
  assert.equal(addMonths(new Date("2026-12-24T00:00:00Z"), 2).toISOString(), "2027-02-24T00:00:00.000Z");
});

test("a coupon never makes an order free or negative", () => {
  assert.equal(couponDiscount({ percent: 10, amount: null }, 999), 99);
  assert.equal(couponDiscount({ percent: null, amount: 5000 }, 999), 998);
  assert.equal(couponDiscount({ percent: 100, amount: null }, 500), 499);
});

test("csv round trip, quotes and formula cells", () => {
  const [r] = parseCsv('\uFEFFtitle,skins\r\n"Mythic ""main"", IN","Chou\nGusion"\r\n\r\n');
  assert.deepEqual(r, { title: 'Mythic "main", IN', skins: "Chou\nGusion" });
  assert.throws(() => parseCsv('a\n"open'));
  assert.equal(toCsv(["a", "b"], [["=1+1", -5]]), "a,b\r\n'=1+1,-5");
});

test("tier rows add up to every skin, and art follows the tier an account is known for", () => {
  const rows = tierRows({ legend: 3, epic: 40, elite: 80 }, 240);
  assert.deepEqual(rows.map((r) => [r.key, r.n]), [["legend", 3], ["epic", 40], ["elite", 80], ["other", 117]]);
  assert.equal(topTier({ legend: 1, collector: 3, elite: 9 }), "collector");
  assert.equal(topTier({ legend: 0, collector: 1 }), "collector");
  assert.equal(topTier({}), "other");
  assert.equal(relic({ slug: "a", tiers: { epic: 1 } }), relic({ slug: "a", tiers: { epic: 1 } }));
  assert.match(relic({ slug: "a", tiers: { epic: 1 } }), /^\/art\/epic-(sword|shield|daggers|staff|bow)\.webp$/);
});

test("credentials: round trip, bound to their row, tamper evident", async () => {
  const { encrypt, decrypt } = await import("../lib/crypto");
  const sealed = encrypt("hunter2", "row-a");
  assert.ok(!sealed.includes("hunter2"));
  assert.equal(decrypt(sealed, "row-a"), "hunter2");
  assert.throws(() => decrypt(sealed, "row-b"));
  assert.throws(() => decrypt(sealed.slice(0, -4) + "AAAA", "row-a"));
});

test("passwords verify and TOTP matches RFC 6238", async () => {
  const { hashPassword, verifyPassword, checkTotp } = await import("../lib/crypto");
  const h = await hashPassword("correct horse");
  assert.ok(await verifyPassword("correct horse", h));
  assert.ok(!(await verifyPassword("wrong horse", h)));
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"; // RFC test secret "12345678901234567890"
  assert.equal(checkTotp(secret, "287082", 0, 59_000), 1);
  assert.equal(checkTotp(secret, "081804", 0, 1_111_111_109_000), 37037036);
  assert.equal(checkTotp(secret, "287082", 1, 59_000), null, "a used code is refused");
  assert.equal(checkTotp(secret, "000000", 0, 59_000), null);
});

test("the box that hides a player covers the photo, name, ID and squad on real uploads", () => {
  // width, height, then the left, top, right and bottom edge of that block in pixels, measured on four seller pictures and one plain screenshot
  for (const [W, H, l, t, r, b] of [[1130, 1600, 178, 72, 405, 200], [1216, 1600, 207, 60, 420, 190], [1130, 1600, 183, 63, 405, 200], [1194, 1600, 200, 65, 402, 187], [1130, 523, 178, 72, 405, 200], [1216, 521, 207, 60, 420, 190]]) {
    const a = nameSpot(W, H);
    assert.ok(a.x * W <= l && a.y * H <= t && (a.x + a.w) * W >= r && (a.y + a.h) * H >= b, `${W}x${H}`);
  }
});

test("a hidden area stays inside the picture", () => {
  const a = { x: 0.8, y: 0.8, w: 0.2, h: 0.2 };
  assert.deepEqual(moveArea(a, 1, -2), { ...a, y: 0 });
  assert.ok(sizeArea(a, 5, 5).w <= 0.2 + 1e-9);
  assert.ok(sizeArea(a, -5, -5).w > 0);
});
