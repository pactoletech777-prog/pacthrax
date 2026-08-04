CREATE TABLE public.error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  area text NOT NULL,
  severity text NOT NULL DEFAULT 'error',
  message text NOT NULL,
  details jsonb,
  route text,
  user_agent text,
  app_version text
);

CREATE INDEX idx_error_logs_created_at ON public.error_logs (created_at DESC);
CREATE INDEX idx_error_logs_area ON public.error_logs (area, created_at DESC);

GRANT INSERT ON public.error_logs TO anon, authenticated;
GRANT SELECT ON public.error_logs TO authenticated;
GRANT ALL ON public.error_logs TO service_role;

ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can report an error"
ON public.error_logs FOR INSERT TO anon, authenticated
WITH CHECK (
  area IN ('upload','cart','admin','auth','payment','shop','app','network','other')
  AND severity IN ('warning','error','critical')
  AND length(message) BETWEEN 1 AND 2000
  AND (route IS NULL OR length(route) <= 500)
  AND (user_agent IS NULL OR length(user_agent) <= 500)
  AND (user_id IS NULL OR user_id = auth.uid())
);

CREATE POLICY "Admins can read error logs"
ON public.error_logs FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));