-- Tabela para armazenar tokens de Notificações Push (Expo Push Notifications) do App Mobile
CREATE TABLE IF NOT EXISTS public.mobile_push_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expo_push_token text NOT NULL UNIQUE,
  customer_phone text,
  platform text DEFAULT 'unknown',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mobile_push_tokens_phone ON public.mobile_push_tokens (customer_phone);

ALTER TABLE public.mobile_push_tokens ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'mobile_push_tokens' AND policyname = 'Allow public upsert push tokens'
  ) THEN
    CREATE POLICY "Allow public upsert push tokens"
      ON public.mobile_push_tokens
      FOR ALL
      TO public
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;
