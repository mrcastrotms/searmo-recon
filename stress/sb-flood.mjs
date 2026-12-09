const REF = process.env.SB_REF || "sgkytyavlalhqfwaxbpl";
const BASE = `https://${REF}.supabase.co`;
const KEY = process.env.SUPABASE_ANON_KEY;
if (!KEY) throw new Error("set SUPABASE_ANON_KEY");

const mode = process.env.MODE || "leads";
const count = Number(process.env.COUNT || 50);
const conc = Number(process.env.CONCURRENCY || 5);
const domain = process.env.MAIL_DOMAIN || "example.invalid";
const tag = Date.now().toString(36);

const auth = { apikey: KEY, Authorization: `Bearer ${KEY}`, "content-type": "application/json" };
const counts = {};

const lead = async (i) => {
  const r = await fetch(`${BASE}/rest/v1/organizer_leads`, {
    method: "POST",
    headers: auth,
    body: JSON.stringify({
      full_name: `Probe ${i}`,
      business: `Biz ${i}`,
      role_title: "Tester",
      whatsapp: "12345678",
      email: `probe-${tag}-${i}@${domain}`,
      accepted_terms: true,
      source: "teaser"
    })
  });
  await r.text().catch(() => {});
  counts[r.status] = (counts[r.status] || 0) + 1;
};

const signup = async (i) => {
  const r = await fetch(`${BASE}/auth/v1/signup`, {
    method: "POST",
    headers: auth,
    body: JSON.stringify({ email: `me+${tag}-${i}@${domain}`, password: `Pw!${tag}${i}Xq9` })
  });
  const t = await r.text();
  counts[r.status] = (counts[r.status] || 0) + 1;
  if (r.status === 429) console.log("429", t.slice(0, 120));
};

if (mode === "leads") {
  let n = 0;
  await Promise.all(Array.from({ length: conc }, async () => {
    while (n < count) await lead(n++);
  }));
} else {
  for (let i = 0; i < count; i++) {
    await signup(i);
    await new Promise((r) => setTimeout(r, 400));
  }
}

console.log(mode, counts);
