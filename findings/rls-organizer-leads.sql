ALTER TABLE public.organizer_leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_insert_organizer_leads" ON public.organizer_leads;
REVOKE ALL ON TABLE public.organizer_leads FROM anon;
GRANT INSERT ON TABLE public.organizer_leads TO anon;

CREATE POLICY "anon_insert_organizer_leads"
ON public.organizer_leads
FOR INSERT
TO anon
WITH CHECK (
  length(trim(full_name)) BETWEEN 1 AND 120
  AND length(trim(business)) BETWEEN 1 AND 120
  AND length(trim(role_title)) BETWEEN 1 AND 80
  AND whatsapp ~ '^[0-9]{7,15}$'
  AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  AND length(email) <= 180
  AND accepted_terms IS TRUE
  AND source IN ('teaser')
);
