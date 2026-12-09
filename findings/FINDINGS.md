## Findings

| id | observation | source | severity | one-line fix |
| --- | --- | --- | --- | --- |
| F-01 | Client HTML embeds Supabase project URL (`https://sgkytyavlalhqfwaxbpl.supabase.co`) and publishable key (`sb_publishable_ZzeSHJ6bNwdpMSp50_Y-8A_5f3I6HL5`). | `evidence/raw/index.html` | Low | Keep only publishable keys in client code and enforce server-side authorization and rate limits on exposed endpoints. |
| F-02 | Anonymous `INSERT` is permitted on `public.organizer_leads` without rate limiting or payload validation, allowing `300` rows to be written in `3.4s` (`201` responses). | `stress/leads-scale.mjs`, `findings/rls-organizer-leads.sql` | Low | Add `WITH CHECK` field constraints, enforce request rate limiting, and restrict anonymous writes to expected form inputs. |
| F-03 | Client read-back (`SELECT`) on `public.organizer_leads` returns `[]` (`SELECT` withheld from `anon`), preventing client-side row count verification and public lead enumeration. | `stress/sb-audit.mjs`, `findings/rls-organizer-leads.sql` | Low | Keep `SELECT` denied to `anon` and query counts or lead records only from an authenticated backend or service role. |
| F-04 | Supabase Auth settings (`/auth/v1/settings`) report `disable_signup: false`, `mailer_autoconfirm: false`, and email/Google/Apple providers enabled. | `stress/sb-audit.mjs` (`findings/sb-exposure-dump.json`) | Low | Keep email confirmation enabled and configure Auth rate limits and allowed redirect/provider settings. |
