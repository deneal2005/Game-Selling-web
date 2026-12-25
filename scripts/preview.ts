import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

/**
 * Writes a look-only copy of the shop to docs/, for GitHub Pages or any static host. No cart, sign-in, payment or admin.
 *   npm run preview -- https://name.github.io/repository/docs
 * Use a database that holds only sample accounts: npm run db:seed -- --demo. Every picture in it becomes public
 */
const site = new URL(process.argv[2] ?? "");
const base = site.pathname.replace(/\/$/, "");
if (!base) throw new Error("Give the full address, such as https://name.github.io/repository/docs");
const env = { ...process.env, PREVIEW_PATH: base, SITE_URL: site.origin + base };
const origin = "http://localhost:3210";

execFileSync("npx", ["next", "build"], { env, stdio: "inherit" });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3210"], { env, stdio: "ignore" });
try {
  for (let i = 0; !(await fetch(origin + base).catch(() => null))?.ok; i++) {
    if (i > 40) throw new Error("The shop did not start");
    await new Promise((r) => setTimeout(r, 250));
  }
  rmSync("docs", { recursive: true, force: true });
  const put = (file: string, body: string) => { mkdirSync(dirname(`docs/${file}`), { recursive: true }); writeFileSync(`docs/${file}`, body); };
  const queue = ["/", "/cart", "/login", "/register"];
  const seen = new Set(queue);
  const pictures = new Set<string>();
  for (const path of queue) {
    const url = origin + base + (path === "/" ? "" : path);
    const res = await fetch(url, { redirect: "manual" });
    if (res.status !== 200) { console.log(`Skipped ${path}, ${res.status}`); continue; }
    const html = (await res.text()).replace("<head>", '<head><meta name="robots" content="noindex"/>');
    const name = path === "/" ? "index" : path.slice(1);
    put(`${name}.html`, html);
    if (path !== "/") put(`${name}/index.html`, html); // hosts differ in which of the two they serve
    put(`${name}.txt`, await (await fetch(url, { headers: { RSC: "1" } })).text());
    for (const [, name] of html.matchAll(/\/img\/([\w-]+\.webp)/g)) pictures.add(name);
    for (const [, link] of html.matchAll(/href="([^"?#]+)/g)) {
      const to = link.startsWith(base) ? link.slice(base.length) || "/" : "";
      if (/^\/(accounts|category|faq|contact|about|terms|privacy|refunds)\b/.test(to) && !seen.has(to)) { seen.add(to); queue.push(to); }
    }
  }
  put("404.html", await (await fetch(`${origin}${base}/missing`)).text());
  put(".nojekyll", ""); // GitHub would otherwise drop the _next folder
  // shortcut: pictures are copied at full size, a static host cannot make smaller ones
  mkdirSync("docs/img", { recursive: true });
  for (const name of pictures) writeFileSync(`docs/img/${name}`, Buffer.from(await (await fetch(`${origin}${base}/img/${name}`)).arrayBuffer()));
  cpSync(".next/static", "docs/_next/static", { recursive: true });
  cpSync("public", "docs", { recursive: true });
  console.log(`${seen.size} pages in docs/`);
} finally {
  server.kill();
}
