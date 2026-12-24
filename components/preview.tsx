/** Only in the look-only copy for static hosting, see scripts/preview.ts. */
export function Preview({ base }: { base: string }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `(${boot})(${JSON.stringify(base)})` }} />
      <p className="bg-raised px-4 py-2 text-center text-[13px] leading-5 text-soft">Preview with sample accounts. Nothing here is for sale</p>
    </>
  );
}

// Plain ES5-safe source, not a function, so the build cannot rewrite it. A static host ignores headers and queries,
// so page data is read from the .txt file next to each page, and anything that needs the server says so.
const boot = `function (base) {
  var real = window.fetch;
  window.fetch = async function (input, init) {
    var url = new URL(input.url || input, location.href);
    if (!url.searchParams.has("_rsc")) return real.call(window, input, init);
    if (new Headers(init && init.headers).has("next-router-prefetch")) return new Response(null, { status: 404 });
    var res = await real.call(window, base + (url.pathname.slice(base.length).replace(/\\/$/, "") || "/index") + ".txt");
    var out = new Response(res.body, { status: res.status, headers: { "content-type": res.ok ? "text/x-component" : "text/html" } });
    url.searchParams.delete("_rsc");
    return Object.defineProperty(out, "url", { value: url.href });
  };
  function stop(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    window.dispatchEvent(new CustomEvent("toast", { detail: { text: "This part works on the full site" } }));
  }
  window.addEventListener("submit", stop, true);
  // Live search and filters need the server too. Search waits for a pause, so say it once.
  window.addEventListener("input", function (e) { if (e.target.type === "search") { e.stopImmediatePropagation(); clearTimeout(window.t); window.t = setTimeout(function () { stop(e); }, 700); } }, true);
  window.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a || a.origin !== location.origin) return;
    if (/^\\/(checkout|wishlist|dashboard|orders|pay|admin|forgot|login\\/)/.test(a.pathname.slice(base.length)) || (a.search && !/^\\?sort=/.test(a.search))) stop(e);
  }, true);
}`;
