import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const args = process.argv.slice(2);
function getArg(name, fallback) {
  const idx = args.indexOf(name);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
}

const count = Math.max(0, Number(getArg("--count", "50")) || 50);
const base = getArg("--base", "me@example.com");
const atIdx = base.indexOf("@");
if (atIdx <= 0 || atIdx === base.length - 1) {
  console.error("Invalid --base email:", base);
  process.exit(1);
}
const local = base.slice(0, atIdx);
const domain = base.slice(atIdx + 1);

const supabaseUrl = (process.env.SUPABASE_URL || "https://sgkytyavlalhqfwaxbpl.supabase.co").replace(/\/+$/, "");
const apiKey = process.env.SUPABASE_ANON_KEY || process.env.ANON_KEY || "";
const endpoint = `${supabaseUrl}/auth/v1/signup`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function randomPassword() {
  const raw = crypto.randomBytes(18).toString("base64url");
  return `P!9aA${raw}`;
}

function csvEscape(val) {
  const s = String(val ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const runId = `${Date.now().toString(36)}${crypto.randomBytes(2).toString("hex")}`;
const rows = [];
let succeeded = 0;

for (let i = 1; i <= count; i++) {
  const email = `${local}+${runId}-${i}@${domain}`;
  const password = randomPassword();
  let ok = false;
  let token = "";
  let error = "";
  let rateLimited = false;
  let backoffMs = 500;

  while (true) {
    try {
      const headers = {
        "content-type": "application/json",
        ...(apiKey ? { apikey: apiKey, authorization: `Bearer ${apiKey}` } : {}),
      };
      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({ email, password }),
      });

      const rawText = await res.text();
      let data = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      const msg =
        (data && (data.msg || data.message || data.error_description || data.error)) ||
        rawText.slice(0, 200) ||
        `HTTP ${res.status}`;

      if (res.status === 429) {
        error = String(msg);
        await sleep(backoffMs);
        backoffMs = Math.min(backoffMs * 2, 16000);
        if (backoffMs >= 16000) {
          rateLimited = true;
          break;
        }
        continue;
      }

      if (res.ok) {
        ok = true;
        token = data?.access_token || data?.session?.access_token || "";
      } else {
        error = String(msg);
        if (/rate limit|too many requests|over_email_send_rate_limit|429/i.test(error)) {
          rateLimited = true;
        }
      }
      break;
    } catch (err) {
      error = err?.message || String(err);
      break;
    }
  }

  rows.push({ email, password, ok, token, error });
  if (ok) succeeded += 1;

  if (rateLimited) {
    break;
  }

  if (i < count) {
    await sleep(250);
  }
}

const outDir = path.join("evidence", "raw");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "accounts.csv");

const header = "email,password,ok,token,error\n";
const lines = rows.map((r) =>
  [csvEscape(r.email), csvEscape(r.password), csvEscape(r.ok), csvEscape(r.token), csvEscape(r.error)].join(",")
);
fs.writeFileSync(outPath, header + lines.join("\n") + (lines.length ? "\n" : ""), "utf8");

console.log(`${succeeded} succeeded (${rows.length} attempted) -> ${outPath}`);
