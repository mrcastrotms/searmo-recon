import http from "k6/http";
import { check } from "k6";

const REF = __ENV.SB_REF || "sgkytyavlalhqfwaxbpl";
const BASE = __ENV.SB_URL || `https://${REF}.supabase.co`;
const KEY = __ENV.SUPABASE_ANON_KEY || "";
if (!KEY) throw new Error("Set SUPABASE_ANON_KEY");

const FIRST = ["Carlos", "Ana", "Diego", "Valeria", "Luis", "Sofía", "José", "Camila", "Mateo", "Fernanda", "Andrés", "Lucía"];
const LAST = ["Castro", "Mejía", "Flores", "Pineda", "Reyes", "Cruz", "Zelaya", "Varela", "Lagos", "Cáceres", "Herrera", "Martínez"];
const BIZ = [
  "Bar La Terraza", "Café Copán", "Comedia Club", "Rooftop 504",
  "Baleadas El Buen Gusto", "Sala de Karaoke TGUs", "Motagua Sports Bar",
  "Cervecería La Ceiba", "Brunch & Co", "Casa del Café", "Pizzería San Pedro", "Tributo Live"
];
const ROLE = ["Dueño", "Gerente", "Encargado", "Coordinador", "Propietario", "Administrador"];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const phone = () => "9" + String(Math.floor(Math.random() * 10000000)).padStart(7, "0");

export const options = {
  scenarios: {
    ramping_leads: {
      executor: "ramping-arrival-rate",
      startRate: 5,
      timeUnit: "1s",
      preAllocatedVUs: 25,
      maxVUs: 150,
      stages: [
        { duration: "15s", target: 10 },
        { duration: "15s", target: 25 },
        { duration: "15s", target: 50 },
        { duration: "15s", target: 80 },
        { duration: "15s", target: 120 },
      ],
    },
  },
  thresholds: {
    "http_req_duration{expected_response:true}": ["p(95)<800"],
  },
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
};

export default function () {
  const payload = JSON.stringify({
    full_name: `${pick(FIRST)} ${pick(LAST)}`,
    business: pick(BIZ),
    role_title: pick(ROLE),
    whatsapp: phone(),
    email: `k6_${__VU}_${__ITER}_${Date.now().toString(36)}@gmail.com`,
    accepted_terms: true,
    source: "teaser",
  });

  const res = http.post(`${BASE}/rest/v1/organizer_leads`, payload, {
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    tags: { name: "POST /rest/v1/organizer_leads" },
  });

  check(res, {
    "status is 201": (r) => r.status === 201,
  });
}
