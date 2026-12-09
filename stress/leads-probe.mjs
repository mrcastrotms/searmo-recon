const url = process.env.LEADS_URL || "https://sgkytyavlalhqfwaxbpl.supabase.co/rest/v1/organizer_leads"\;
const apikey = process.env.SUPABASE_ANON_KEY || "";
const domain = process.env.MAIL_DOMAIN || "example.invalid";
const count = Number(process.env.COUNT || "200");
const concurrency = Number(process.env.CONCURRENCY || "5");

const headers = {
  "content-type": "application/json",
  "accept": "application/json",
  ...(apikey ? { apikey, authorization: `Bearer ${apikey}` } : {}),
};

let idx = 0;
const counts = {};

async function worker() {
  while (idx < count) {
    const i = idx++;
    const payload = {
      full_name: `Probe ${i}`,
      business: `ProbeBiz ${i}`,
      role_title: "Tester",
      whatsapp: "12345678",
      email: `probe-${Date.now()}-${i}@${domain}`,
      accepted_terms: true,
      source: "teaser",
    };
    const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(payload) });
    const k = String(r.status);
    counts[k] = (counts[k] || 0) + 1;
    await r.text().catch(() => {});
  }
}

await Promise.all(Array.from({ length: concurrency }, worker));
console.log("Status breakdown:", counts);
