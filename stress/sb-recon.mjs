const REF = process.env.SB_REF || "sgkytyavlalhqfwaxbpl";
const BASE = `https://${REF}.supabase.co`;
const KEY = process.env.SUPABASE_ANON_KEY;
if (!KEY) throw new Error("set SUPABASE_ANON_KEY");

const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };

const call = async (p, extra = {}) => {
  const r = await fetch(BASE + p, { headers: { ...H, ...(extra.headers || {}) }, ...extra });
  return { s: r.status, cr: r.headers.get("content-range"), t: await r.text() };
};

const settings = await call("/auth/v1/settings");
console.log("AUTH SETTINGS", settings.s, settings.t);

const schema = await call("/rest/v1/");
console.log("SCHEMA", schema.s, schema.t.slice(0, 6000));

const sample = await call("/rest/v1/organizer_leads?select=*&limit=3");
console.log("LEADS SELECT", sample.s, sample.t.slice(0, 1500));

const count = await call("/rest/v1/organizer_leads?select=id", {
  headers: { Prefer: "count=exact", Range: "0-0" }
});
console.log("LEADS COUNT", count.s, count.cr);

const buckets = await call("/storage/v1/bucket");
console.log("BUCKETS", buckets.s, buckets.t.slice(0, 500));
