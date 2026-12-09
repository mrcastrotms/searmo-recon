## Findings

| id | category | status | finding | fix |
| --- | --- | --- | --- | --- |
| F-01 | Client config | Delicate | Public HTML exposes Supabase URL (`https://sgkytyavlalhqfwaxbpl.supabase.co`) and publishable key (`sb_publishable_ZzeSHJ6bNwdpMSp50_Y-8A_5f3I6HL5`). | Keep only publishable client keys in frontend code; enforce authorization, validation, and rate limits server-side. |
| F-02 | Lead writes | Weak | Anonymous `INSERT` to `public.organizer_leads` lacks rate limiting and `WITH CHECK` constraints (`300` rows in `3.4s`, HTTP `201`). | Apply RLS `WITH CHECK` field constraints and add rate limiting / bot protection on lead submissions. |
| F-03 | Lead reads | Good | Anonymous `SELECT` on `public.organizer_leads` returns `[]` (withheld), blocking public lead enumeration. | Keep `SELECT` denied to `anon`; read leads or counts only via authenticated backend or service role. |
| F-04 | Auth config | Delicate | `/auth/v1/settings` shows `disable_signup: false`, `mailer_autoconfirm: false`, and email/Google/Apple providers active. | Keep email confirmation enabled and review Auth rate limits and allowed redirect URLs. |
| F-05 | HTTP headers | Good | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` are present. | Retain these headers across deployments. |
| F-06 | Transport / CSP | Partial / Weak | `Strict-Transport-Security` lacks `includeSubDomains` and `preload`, and `Content-Security-Policy` is absent. | Add `includeSubDomains; preload` to HSTS and deploy a `Content-Security-Policy` header in Netlify config. |
