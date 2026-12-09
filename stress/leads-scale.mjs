const REF = process.env.SB_REF || "sgkytyavlalhqfwaxbpl";
const BASE = `https://${REF}.supabase.co`;
const KEY = process.env.SUPABASE_ANON_KEY;
if (!KEY) throw new Error("set SUPABASE_ANON_KEY");

const TOTAL = Number(process.env.TOTAL || 300);
const RPS = Number(process.env.RPS || 20);
const CONC = Number(process.env.CONC || 20);
const STOP_AT = Number(process.env.STOP_AT || 0.25);

const H = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  "content-type": "application/json",
  Prefer: "return=minimal"
};

const FIRST = ["Carlos", "Ana", "Diego", "Valeria", "Luis", "Sofía", "José", "Camila", "Mateo", "Fernanda", "Andrés", "Lucía"];
const LAST = ["Castro", "Mejía", "Flores", "Pineda", "Reyes", "Cruz", "Zelaya", "Varela", "Lagos", "Cáceres", "Herrera", "Martínez"];
const BIZ = [
  "Bar La Terraza", "Café Copán", "Comedia Club", "Rooftop 504",
  "Baleadas El Buen Gusto", "Sala de Karaoke TGUs", "Motagua Sports Bar",
  "Cervecería La Ceiba", "Brunch & Co", "Casa del Café", "Pizzería San Pedro", "Tributo Live"
];
const ROLE = ["Dueño", "Gerente", "Encargado", "Coordinador", "Propietario", "Administrador"];

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const phone = () => "9" + String(Math.floor(Math.random() * 10000000)).padStart(7, "0");

const lat = [];
const statuses = {};
let sent = 0, done = 0, failed = 0, aborted = false;

const pct = (p) => {
  const s = [...lat].sort((a, b) => a - b);
  return Math.round(s[Math.min(s.length - 1, Math.floor((s.length * p) / 100))] || 0);
};

async function one() {
  const t = performance.now();
  const payload = {
    full_name: `${rnd(FIRST)} ${rnd(LAST)}`,
    business: rnd(BIZ),
    role_title: rnd(ROLE),
    whatsapp: phone(),
    email: `lead${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@gmail.com`,
    accepted_terms: true,
    source: "teaser"
  };
  try {
    const r = await fetch(`${BASE}/rest/v1/organizer_leads`, {
      method: "POST",
      headers: H,
      body: JSON.stringify(payload)
    });
    await r.text().catch(() => {});
    statuses[r.status] = (statuses[r.status] || 0) + 1;
    if (r.status >= 400) failed++;
  } catch {
    statuses.err = (statuses.err || 0) + 1;
    failed++;
  }
  lat.push(performance.now() - t);
  done++;
  if (done % 50 === 0) {
    console.log(`${done}/${TOTAL} sent=${sent} failed=${failed} p50=${pct(50)}ms`);
    if (done > 0 && failed / done > STOP_AT) {
      console.log("error threshold hit, aborting");
      aborted = true;
    }
  }
}

const inflight = new Set();
const t0 = Date.now();
const timer = setInterval(() => {
  if (aborted) return;
  while (inflight.size < CONC && sent < TOTAL && !aborted) {
    sent++;
    const p = one().finally(() => inflight.delete(p));
    inflight.add(p);
  }
  if (sent >= TOTAL && inflight.size === 0) clearInterval(timer);
}, Math.max(1, Math.floor(1000 / RPS)));

await new Promise((res) => {
  const iv = setInterval(() => {
    if ((sent >= TOTAL && inflight.size === 0) || aborted) {
      clearInterval(iv);
      clearInterval(timer);
      res();
    }
  }, 200);
});

console.log("\n--- result ---");
console.log("statuses", statuses);
console.log(`created ${(statuses[201] || 0)} of ${sent} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
console.log(`p50=${pct(50)}ms p95=${pct(95)}ms p99=${pct(99)}ms`);
