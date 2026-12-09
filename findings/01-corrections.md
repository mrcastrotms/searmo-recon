# Corrections to initial write-up

- Apex is Netlify-hosted (server: Netlify, x-nf-request-id, cache-status:
  "Netlify Edge"). Not a bare EC2. 99.83.x / 75.2.x are Netlify anycast.
- Origin does not autoscale-avoid: Netlify scales. Severity of the volumetric
  case revised DOWN. cache-control max-age=0,must-revalidate means the edge
  revalidates every request, so cache-busting still costs origin work.
- Mail is Google Workspace; DKIM selector "google" is published. Only the
  DMARC policy is weak (p=none, no rua).
- permissions-policy sets camera=() while the product advertises QR add-by-QR.
  Camera-based scanning is broken on web.
- /u/ is a SPA rewrite: every ?n= returns 200 + 9857 bytes. Username
  resolution happens client-side against an API.
- No rate limit: 120/120 requests returned 200.
