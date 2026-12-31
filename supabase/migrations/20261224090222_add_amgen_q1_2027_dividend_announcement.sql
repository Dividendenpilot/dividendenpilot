-- Store Amgen's officially announced Q1 2027 dividend for a verified active MVP listing.
WITH seed AS (
  SELECT 'AMGN'::text AS ticker,
         DATE '2026-12-08' AS announcement_date,
         NULL::date AS ex_date,
         DATE '2027-02-12' AS record_date,
         DATE '2027-03-05' AS payment_date,
         2.64::numeric AS dividend_per_share,
         'USD'::text AS currency,
         'quarterly'::text AS frequency,
         'Amgen Q1 2027 dividend declaration 08.12.2026'::text AS source,
         'https://investors.amgen.com/news-releases/news-release-details/amgen-announces-2027-first-quarter-dividend'::text AS source_document_url
)
INSERT INTO public.company_dividend_announcements
  (company_id, announcement_date, ex_date, record_date, payment_date,
   dividend_per_share, currency, frequency, source, source_document_url)
SELECT DISTINCT
  s.company_id, d.announcement_date, d.ex_date, d.record_date, d.payment_date,
  d.dividend_per_share, d.currency, d.frequency, d.source, d.source_document_url
FROM seed d
JOIN public.securities s ON s.ticker = d.ticker AND s.active = true
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active = true
 AND ps.mapping_status = 'verified'
ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING;
