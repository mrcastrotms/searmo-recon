import { writeFile } from "node:fs/promises";

const target = new URL(process.env.TARGET_URL || "https://example.com");
const out = { target: target.origin, crawled: {}, headers: {} };
const queue = [target.href];
const seen = new Set();

while (queue.length && seen.size < 50) {
  const url = queue.shift();
  if (seen.has(url)) continue;
  seen.add(url);
  try {
    const res = await fetch(url, { redirect: "follow" });
    out.headers[url] = Object.fromEntries(res.headers.entries());
    const ct = res.headers.get("content-type") || "";
    const text = await res.text();
    out.crawled[url] = { status: res.status, bytes: text.length };
    if (ct.includes("text/html")) {
      for (const m of text.matchAll(/\b(?:href|src)=["']([^"'#]+)["']/gi)) {
        const next = new URL(m[1], url);
        if (next.origin === target.origin) {
          next.hash = "";
          if (!seen.has(next.href)) queue.push(next.href);
        }
      }
    }
  } catch (err) {
    out.crawled[url] = { error: String(err) };
  }
}

for (const path of ["/robots.txt", "/sitemap.xml", "/.well-known/security.txt", "/openapi.json"]) {
  const u = new URL(path, target.origin).href;
  try {
    const r = await fetch(u);
    out.crawled[u] = { status: r.status, body: (await r.text()).slice(0, 2000) };
  } catch (err) {
    out.crawled[u] = { error: String(err) };
  }
}

await writeFile("recon_out.json", JSON.stringify(out, null, 2));
console.log(`Saved recon_out.json (${seen.size} pages)`);
