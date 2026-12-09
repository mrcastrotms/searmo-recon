# TODO: Continue Audit and Stress Testing

## Audit Tasks
- [ ] Run and archive full DNS outputs (`A`, `AAAA`, `CNAME`, `MX`, `NS`, `TXT`, `SOA`, `CAA`, `_dmarc`, DKIM selectors) via `recon/dns-enum.sh`.
- [ ] Verify HTTP headers, CORS, `/api/me` methods, and dotfile/well-known paths via `recon/headers.sh`.
- [ ] Run `recon/client-secrets.sh` and inspect JS bundles/source maps for endpoints, keys, and route definitions.
- [ ] Capture browser network/API traffic with `recon/capture-api.js` and `recon/capture-api.mjs` across `/`, `/u/?n=...`, and auth/profile flows.
- [ ] Confirm whether QR scanning uses browser camera APIs (`getUserMedia`) and check exact `Permissions-Policy` header values.
- [ ] Verify `/auth/v1/settings`, allowed redirect URLs, and account creation behavior across throwaway accounts.
- [ ] Confirm exact `CNAME` / `A` / `AAAA` / `ALIAS` records for both `searmoapp.com` and `www.searmoapp.com` vs `ornate-axolotl-b11005.netlify.app`.

## Stress & Load Testing Tasks
- [ ] Run `stress/leads-probe.mjs` with bounded concurrency (`COUNT`, `CONCURRENCY`, `MAIL_DOMAIN`) to record exact status codes (`201`, `400`, `401`, `403`, `429`).
- [ ] Run `stress/leads-scale.mjs` with `TOTAL`, `RPS`, `CONC`, and `STOP_AT` to measure latency percentiles and error thresholds.
- [ ] Run `stress/leads-k6.js` (`k6 run stress/leads-k6.js`) with `SUPABASE_ANON_KEY` set and log full summary metrics (`avg`, `min`, `med`, `max`, `p(90)`, `p(95)`, `p(99)`).
- [ ] Test rapid requests on `/u/?n=` and `/api/me` to check if any `429` or WAF throttling triggers at higher rates.
- [ ] Record timestamps, request counts, and throwaway test identifiers for cleanup and correlation.
