CREATE TABLE IF NOT EXISTS public.company_dividend_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  announcement_date date NOT NULL,
  record_date date,
  payment_date date,
  dividend_per_share numeric(20, 8) NOT NULL CHECK (dividend_per_share > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  frequency text NOT NULL CHECK (frequency IN ('monthly', 'quarterly', 'semiannual', 'annual', 'special')),
  source text NOT NULL,
  source_document_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, announcement_date, payment_date, frequency)
);

CREATE INDEX IF NOT EXISTS idx_company_dividend_announcements_latest
  ON public.company_dividend_announcements (company_id, announcement_date DESC);

ALTER TABLE public.company_dividend_announcements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.company_dividend_announcements FROM anon, authenticated;
GRANT ALL ON TABLE public.company_dividend_announcements TO service_role;

INSERT INTO public.company_dividend_announcements (
  company_id,
  announcement_date,
  record_date,
  payment_date,
  dividend_per_share,
  currency,
  frequency,
  source,
  source_document_url
)
SELECT
  s.company_id,
  DATE '2026-12-08',
  DATE '2026-12-31',
  DATE '2027-01-15',
  0.2745,
  'USD',
  'monthly',
  'Realty Income Press Release 08.12.2026',
  'https://www.realtyincome.com/sites/realty-income/files/realty-income/press-releases/12%2008%2026%20138th%20Common%20Stock%20Monthly%20Dividend%20Increase%20Declared%20by%20Realty%20Income.pdf'
FROM public.securities s
WHERE s.ticker = 'O'
  AND s.exchange = 'NYSE'
  AND s.active = true
ON CONFLICT (company_id, announcement_date, payment_date, frequency)
DO UPDATE SET
  record_date = EXCLUDED.record_date,
  dividend_per_share = EXCLUDED.dividend_per_share,
  currency = EXCLUDED.currency,
  source = EXCLUDED.source,
  source_document_url = EXCLUDED.source_document_url;
