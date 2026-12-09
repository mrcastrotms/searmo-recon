import { writeFile } from "node:fs/promises";

const REF = process.env.SB_REF || "sgkytyavlalhqfwaxbpl";
const BASE = process.env.SB_URL || `https://${REF}.supabase.co`;
const KEY = process.env.SUPABASE_ANON_KEY || process.env.SB_KEY || "";
if (!KEY) throw new Error("Set SUPABASE_ANON_KEY");

const headers = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  "Content-Type": "application/json",
};

const authRes = await fetch(`${BASE}/auth/v1/settings`, { headers });
const authText = await authRes.text();
let authSettings = authText;
try { authSettings = JSON.parse(authText); } catch {}

const specRes = await fetch(`${BASE}/rest/v1/`, {
  headers: { ...headers, Accept: "application/openapi+json" },
});
const specText = await specRes.text();
let spec = null;
try { spec = JSON.parse(specText); } catch {}

const paths = spec && spec.paths ? Object.keys(spec.paths) : [];
const tables = paths
  .map((p) => p.replace(/^\//, ""))
  .filter((name) => name && !name.startsWith("rpc/") && !name.includes("/"));

const tableResults = [];
for (const table of tables) {
  const selRes = await fetch(`${BASE}/rest/v1/${encodeURIComponent(table)}?select=*&limit=5`, {
    headers: { ...headers, Prefer: "count=exact" },
  });
  const selBody = await selRes.text();
  let sampleRows = null;
  try { sampleRows = JSON.parse(selBody); } catch { sampleRows = selBody.slice(0, 300); }

  const insRes = await fetch(`${BASE}/rest/v1/${encodeURIComponent(table)}`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify({}),
  });
  const insBody = await insRes.text();

  tableResults.push({
    table,
    selectStatus: selRes.status,
    canSelect: selRes.ok,
    contentRange: selRes.headers.get("content-range"),
    exactRowCount: selRes.ok ? selRes.headers.get("content-range") : null,
    sampleRows: selRes.ok ? sampleRows : undefined,
    insertProbeStatus: insRes.status,
    acceptsInsertOrRequiredFields: insRes.status === 201 || insRes.status === 400 || insRes.status === 409,
    insertProbeSnippet: insBody.slice(0, 200),
  });
}

const dump = {
  projectBase: BASE,
  capturedAt: new Date().toISOString(),
  auth: {
    status: authRes.status,
    settings: authSettings,
  },
  tables: tableResults,
};

await writeFile("findings/sb-exposure-dump.json", JSON.stringify(dump, null, 2));
console.log(JSON.stringify(dump, null, 2));
