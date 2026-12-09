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
| F-08 | DNS / Subdomain | Delicate | `www.searmoapp.com` is a `CNAME` to default Netlify subdomain `ornate-axolotl-b11005.netlify.app`, while apex `searmoapp.com` is served by a different Netlify site on the same custom domain. | Rename the default `.netlify.app` slug to an intentional name, verify `www` routing, and ensure the subdomain is never abandoned while a `CNAME` points to it. |

## Subdomain Binding & Apex Separation Walkthrough

1. **DNS check (`dig`):** Query `CNAME www.searmoapp.com` and `A`/`AAAA ornate-axolotl-b11005.netlify.app` to confirm `www` points to `ornate-axolotl-b11005.netlify.app` and the target resolves to Netlify edge IPs.
2. **HTTP & TLS check (`curl` / `openssl`):** Request `https://ornate-axolotl-b11005.netlify.app/` and inspect its TLS certificate to confirm whether an active Netlify site responds (`200`/app response) versus an unbound/missing site (`404` Netlify Not Found).
3. **Claimability threshold:** `ornate-axolotl-b11005.netlify.app` becomes claimable by a third party only after the current project renames away from or deletes that `.netlify.app` subdomain and Netlify releases the name for registration; a `CNAME` from `www` to a released/claimed `.netlify.app` name would route `www` traffic to the new owner's site.
4. **Signals proving apex is not served by the same site:** (a) Different `etag` / `content-length` / response content between `https://searmoapp.com/` and `https://ornate-axolotl-b11005.netlify.app/`, and (b) separate DNS resolution (`CNAME` to `ornate-axolotl-b11005.netlify.app` on `www` vs. apex zone records on `searmoapp.com`).
