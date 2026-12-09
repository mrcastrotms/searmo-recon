# Findings

## Summary

Observations from public HTTP, TLS, DNS, Supabase endpoint, and load checks against `searmoapp.com` and `ornate-axolotl-b11005.netlify.app`. Severity ratings are `low`, `medium`, or `high`.

## Confirmed Observations

| id | observation | source |
| :--- | :--- | :--- |
| F-01 | Anonymous `SELECT` on `public.organizer_leads` returns `[]`. | FINDINGS.md |
| F-02 | `/auth/v1/settings` reports `disable_signup: false`, `mailer_autoconfirm: false`, and email, Google, and Apple providers enabled. | FINDINGS.md |
| F-03 | Response headers include `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`. | FINDINGS.md |
| F-04 | `Strict-Transport-Security` on `https://searmoapp.com/` omits `includeSubDomains` and `preload`, while `https://ornate-axolotl-b11005.netlify.app/` returns `max-age=31536000; includeSubDomains; preload`; `Content-Security-Policy` is absent in the observed headers. | FINDINGS.md, curl output |
| F-05 | `k6` load test up to `~119.98 iters/s` (`3,412` requests, `45.42 req/s` average) returned `100.00%` HTTP `201`, `0.00%` failed requests, `p(95)=123.99ms`, `p(99)=175.33ms`, and `max=886.73ms`. | FINDINGS.md |
| F-06 | `ornate-axolotl-b11005.netlify.app` resolves to `98.84.224.111`, `18.208.88.157`, `2600:1f18:16e:df01::258`, and `2600:1f18:16e:df01::259`, serves HTTP `200` (`23517` bytes, `etag: "eab6fa450aa963a87149d4a510d81d9d-ssl"`), and differs from `https://searmoapp.com/` (`32334` bytes, `etag: "5e25622ced9ea7ee3261c3b2bdfa6f2c-ssl"`). | FINDINGS.md, SUBDOMAIN-WALKTHROUGH.md, dig/curl output |
| F-07 | Correspondence draft notes DMARC `p=none` without `rua`, missing CAA record, `permissions-policy` blocking camera while QR scanning is offered, and missing rate limiting on public routes. | CORRESPONDENCE.md |

## Impact

- **F-01** (`low`): Anonymous callers cannot read rows from `public.organizer_leads` via `SELECT`.
- **F-02** (`medium`): Public sign-up is enabled with email, Google, and Apple providers; unthrottled auth or sign-up endpoints can increase account creation or verification traffic.
- **F-03** (`low`): Framing, MIME-type sniffing, referrer leakage, and feature restrictions are set on observed responses.
- **F-04** (`medium`): Missing `includeSubDomains` on apex HSTS and absence of `Content-Security-Policy` leave subdomain transport enforcement and script/resource origin restrictions incomplete.
- **F-05** (`medium`): Under the tested load profile, `0` errors occurred below `800ms` at `p(99)`, but lack of rate limiting on public write endpoints permits high-volume requests.
- **F-06** (`medium`): The default `.netlify.app` subdomain is active and distinct from the apex deployment; if renamed or deleted and claimed by another party while referenced via `CNAME`, traffic to that host would resolve to the new owner's Netlify site.
- **F-07** (`medium`): DMARC `p=none` without `rua`, missing CAA, camera blocking in `Permissions-Policy`, and missing rate limits on public routes reduce reporting visibility, certificate issuer restriction, camera access for QR features, and request throttling.

## Reproduce

- **F-01:** `curl -s -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $SUPABASE_ANON_KEY" "$SUPABASE_URL/rest/v1/organizer_leads?select=*"`
- **F-02:** `curl -s -H "apikey: $SUPABASE_ANON_KEY" "$SUPABASE_URL/auth/v1/settings"`
- **F-03:** `curl -sI "https://searmoapp.com/" | grep -iE '^(x-frame-options|x-content-type-options|referrer-policy|permissions-policy):'`
- **F-04:** `curl -sI "https://searmoapp.com/" | grep -iE '^(strict-transport-security|content-security-policy):'`
- **F-05:** `k6 run script.js`
- **F-06:** `dig +short A ornate-axolotl-b11005.netlify.app AAAA ornate-axolotl-b11005.netlify.app && curl -sI "https://ornate-axolotl-b11005.netlify.app/" | grep -iE '^(etag|content-length|server):'`
- **F-07:** `dig +short TXT _dmarc.searmoapp.com CAA searmoapp.com && curl -sI "https://searmoapp.com/" | grep -i '^permissions-policy:'`

## Remediation

- **F-01:** Keep `SELECT` denied to `anon` on `public.organizer_leads`; access records via authenticated backend or service role.
- **F-02:** Keep `mailer_autoconfirm: false`, restrict allowed redirect URLs, and enforce rate limits on authentication endpoints.
- **F-03:** Retain `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy` across deployments.
- **F-04:** Set `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` on `searmoapp.com` and configure a `Content-Security-Policy` header.
- **F-05:** Apply rate limiting and abuse controls to anonymous write endpoints such as `organizer_leads`.
- **F-06:** Keep `ornate-axolotl-b11005.netlify.app` assigned while referenced, remove any stale `CNAME` targets pointing to released `.netlify.app` names, and verify `www.searmoapp.com` DNS records (`dig +short ANY www.searmoapp.com`).
- **F-07:** Publish a `CAA` record, move DMARC from `p=none` to enforcement with an aggregate `rua` address, allow camera on required origins in `Permissions-Policy` if QR scanning uses the browser camera, and add rate limiting on public routes.
