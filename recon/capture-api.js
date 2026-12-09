import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const targetUrl = process.env.TARGET_URL || "https://searmoapp.com"
const outFile = process.env.OUT_FILE || "capture.json";
const entries = [];

function sanitizeBody(raw) {
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    return JSON.stringify(parsed, (k, v) =>
      /pass(word)?|token|secret|authorization|key|cookie/i.test(k) ? "[REDACTED]" : v
    ).slice(0, 1000);
  } catch {
    return raw.replace(/(password|token|secret|key)=[^&\s]+/gi, "$1=[REDACTED]").slice(0, 1000);
  }
}

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext();
const page = await context.newPage();

page.on("request", (req) => {
  const url = req.url();
  if (!url.startsWith("http")) return;
  entries.push({
    phase: "req",
    method: req.method(),
    url,
    status: null,
    allow: null,
    body: sanitizeBody(req.postData() || ""),
  });
});

page.on("response", async (res) => {
  const url = res.url();
  if (!url.startsWith("http")) return;
  let text = "";
  try {
    text = await res.text();
  } catch {
    text = "";
  }
  entries.push({
    phase: "res",
    method: res.request().method(),
    url,
    status: res.status(),
    allow: res.headers()["allow"] || null,
    body: sanitizeBody(text),
  });
});

await page.goto(targetUrl, { waitUntil: "domcontentloaded" });
console.log(`Capturing traffic for ${targetUrl}. Close the browser window when done.`);

await page.waitForEvent("close", { timeout: 0 }).catch(() => {});
await mkdir("evidence/raw", { recursive: true });
await writeFile(outFile, JSON.stringify(entries, null, 2));
await writeFile("evidence/raw/capture.json", JSON.stringify(entries, null, 2));
console.log(`Saved ${entries.length} entries to ${outFile}`);
await browser.close();
