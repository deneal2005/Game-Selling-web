import "server-only";
import {
  createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual,
} from "node:crypto";

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");
export const hmacHex = (secret: string, body: string) => createHmac("sha256", secret).update(body).digest("hex");

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Short public code without look-alike characters. */
export function publicCode(length: number) {
  const abc = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
  return Array.from({ length }, () => abc[randomInt(abc.length)]).join("");
}

// ---- passwords (scrypt, OWASP parameters N=2^15 r=8 p=3, 32 MB per hash)
const N = 2 ** 15;
const scrypt = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) =>
    scryptCb(pw.normalize("NFKC"), salt, 32, { N, r: 8, p: 3, maxmem: 256 * N * 8 }, (e, k) => (e ? no(e) : ok(k))));

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${(await scrypt(pw, salt)).toString("base64")}`;
}
export async function verifyPassword(pw: string, stored: string) {
  const [salt, key] = stored.split(".").map((s) => Buffer.from(s, "base64"));
  return timingSafeEqual(await scrypt(pw, salt), key);
}

// ---- encryption at rest (AES-256-GCM). `context` binds a ciphertext to its row so it cannot be pasted onto another.
function key() {
  const k = Buffer.from(process.env.CREDENTIALS_KEY ?? "", "base64");
  if (k.length !== 32) throw new Error("CREDENTIALS_KEY must be 32 bytes in base64. Generate one with: openssl rand -base64 32");
  return k;
}
export function encrypt(plain: string, context: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv).setAAD(Buffer.from(context));
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), body.toString("base64")].join(".");
}
export function decrypt(sealed: string, context: string) {
  const [version, iv, tag, body] = sealed.split(".");
  if (version !== "v1") throw new Error("Unknown ciphertext version");
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"), { authTagLength: 16 })
    .setAAD(Buffer.from(context))
    .setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(body, "base64")), d.final()]).toString("utf8");
}

// ---- TOTP (RFC 6238, SHA-1, 6 digits, 30 s)
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function newTotpSecret() {
  return Array.from(randomBytes(32), (b) => B32[b & 31]).join("");
}
function totpAt(secret: string, step: number) {
  let bits = "";
  for (const ch of secret) bits += B32.indexOf(ch).toString(2).padStart(5, "0");
  const raw = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", raw).update(msg).digest();
  const o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
/** Returns the matched time step, or null. Steps up to `lastStep` are refused so a code works once. */
export function checkTotp(secret: string, code: string, lastStep = 0, now = Date.now()) {
  const step = Math.floor(now / 30_000);
  for (const s of [step, step - 1, step + 1]) if (s > lastStep && safeEqual(totpAt(secret, s), code)) return s;
  return null;
}
