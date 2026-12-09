## Findings

| id | category | status | finding | fix |
| --- | --- | --- | --- | --- |
| F-01 | Client config | Delicate | Public HTML exposes Supabase URL (`https://sgkytyavlalhqfwaxbpl.supabase.co`) and publishable key (`sb_publishable_ZzeSHJ6bNwdpMSp50_Y-8A_5f3I6HL5`). | Keep only publishable client keys in frontend code; enforce authorization, validation, and rate limits server-side. |
| F-02 | Lead writes | Weak | Anonymous `INSERT` to `public.organizer_leads` lacks rate limiting and `WITH CHECK` constraints (`300` rows in `3.4s`, HTTP `201`). | Apply RLS `WITH CHECK` field constraints and add rate limiting / bot protection on lead submissions. |
| F-03 | Lead reads | Good | Anonymous `SELECT` on `public.organizer_leads` returns `[]` (withheld), blocking public lead enumeration. | Keep `SELECT` denied to `anon`; read leads or counts only via authenticated backend or service role. |
| F-04 | Auth config | Delicate | `/auth/v1/settings` shows `disable_signup: false`, `mailer_autoconfirm: false`, and email/Google/Apple providers active. | Keep email confirmation enabled and review Auth rate limits and allowed redirect URLs. |
| F-05 | HTTP headers | Good | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` are present. | Retain these headers across deployments. |
| F-06 | Transport / CSP | Partial / Weak | `Strict-Transport-Security` lacks `includeSubDomains` and `preload`, and `Content-Security-Policy` is absent. | Add `includeSubDomains; preload` to HSTS and deploy a `Content-Security-Policy` header in Netlify config. |
| F-07 | Load / stress | Good | `k6` ramp up to `~119.98 iters/s` (`3,412` requests, `45.42 req/s` avg) returned `100.00%` HTTP `201` with `0.00%` failed requests; `p(95)=123.99ms` and `p(99)=175.33ms` did not cross the `800ms` knee (`max=886.73ms`), showing no edge, origin, or uplink bottleneck at tested load. | Add rate limiting and abuse controls on anonymous `organizer_leads` writes even though baseline throughput held without errors. |
| F-08 | DNS / Subdomain | Delicate | `ornate-axolotl-b11005.netlify.app` resolves to Netlify IPs (`98.84.224.111`, `18.208.88.157`, `2600:1f18:16e:df01::258/259`) with a valid `*.netlify.app` cert and serves a `23517`-byte `Se armó` HTML response (`etag: "eab6fa450aa963a87149d4a510d81d9d-ssl"`), distinct from `https://searmoapp.com/` (`32334` bytes, `etag: "5e25622ced9ea7ee3261c3b2bdfa6f2c-ssl"`). | Rename the default `.netlify.app` slug to an intentional name, confirm `www.searmoapp.com` DNS records (`dig +short ANY www.searmoapp.com`), and keep the `.netlify.app` name occupied while referenced. |

## Subdomain Binding & Apex Separation Walkthrough

1. **DNS check (`dig`):** Query `www.searmoapp.com` and `A`/`AAAA ornate-axolotl-b11005.netlify.app` to confirm `www` routing and verify `ornate-axolotl-b11005.netlify.app` resolves to Netlify edge addresses.
2. **HTTP & TLS check (`curl` / `openssl`):** Request `https://ornate-axolotl-b11005.netlify.app/` and inspect its TLS certificate; active binding is confirmed by `HTTP/2 200`, `server: Netlify`, `x-nf-request-id`, and a valid `CN=*.netlify.app` certificate (whereas an unbound/deleted site returns `404` Netlify Not Found).
3. **Claimability threshold:** `ornate-axolotl-b11005.netlify.app` becomes claimable by a third party only after the current project renames away from or deletes that `.netlify.app` subdomain and Netlify releases the name for registration; any `CNAME` pointing to a released/claimed `.netlify.app` host would route traffic to the new owner's site.
4. **Signals proving apex is not served by the same site:** (a) Different `etag` (`"eab6fa450aa963a87149d4a510d81d9d-ssl"` vs. `"5e25622ced9ea7ee3261c3b2bdfa6f2c-ssl"`) and `content-length` (`23517` vs. `32334` bytes) between `https://ornate-axolotl-b11005.netlify.app/` and `https://searmoapp.com/`, and (b) separate DNS/routing configuration between `www` and the apex host.

## Unverified Claims (Pending Direct Proof)

| id | category | status | claim | missing_proof |
| --- | --- | --- | --- | --- |
| U-01 | RLS / DB | Unverified | Anonymous `INSERT` on `public.organizer_leads` lacks `WITH CHECK` constraints. | Postgres `pg_policies` definition is not inspected from HTTP `201` alone. |
| U-02 | DNS / Routing | Unverified | `www.searmoapp.com` routes through a separate deployment or active `CNAME` to `ornate-axolotl-b11005.netlify.app`. | `dig +short CNAME www.searmoapp.com` returned empty in captured output. |
| U-03 | Frontend / QR | Unverified | `Permissions-Policy` blocks camera access while the live app offers browser QR scanning. | Header value and active QR camera code path are not shown in captured artifacts. |
| U-04 | Mail / DNS | Unverified | DMARC is `p=none` without `rua` and `CAA` is absent on `searmoapp.com`. | Raw `dig` output for `_dmarc.searmoapp.com` and `CAA searmoapp.com` is not in the repo. |
| U-05 | Rate limiting | Unverified | Public routes lack rate limiting across all endpoints. | Only `120` `/u/?n=` requests and `organizer_leads` runs were tested, not full route matrix or sustained bursts. |
| U-06 | Performance | Unverified | Zero edge, origin, or uplink bottleneck exists under load. | `max=886.73ms` exceeded the `800ms` knee cited alongside `p(95)` and `p(99)`. |
