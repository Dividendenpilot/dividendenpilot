INSERT INTO public.company_dividend_announcements (
  company_id, announcement_date, ex_date, record_date, payment_date,
  dividend_per_share, currency, frequency, source, source_document_url
)
SELECT s.company_id, DATE '2026-11-17', NULL, DATE '2026-12-15', DATE '2027-01-08',
  0.88, 'USD', 'quarterly',
  'Merck First-Quarter 2027 Dividend · 17.11.2026',
  'https://www.merck.com/news/merck-announces-first-quarter-2027-dividend/'
FROM public.securities s
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active IS TRUE
 AND ps.mapping_status = 'verified'
WHERE s.ticker = 'MRK'
  AND s.exchange = 'NYSE'
  AND s.active IS TRUE
  AND s.company_id IS NOT NULL
ON CONFLICT (company_id, announcement_date, payment_date, frequency)
DO UPDATE SET
  ex_date = EXCLUDED.ex_date,
  record_date = EXCLUDED.record_date,
  dividend_per_share = EXCLUDED.dividend_per_share,
  currency = EXCLUDED.currency,
  source = EXCLUDED.source,
  source_document_url = EXCLUDED.source_document_url;
