-- Seed Air Products' officially declared February 2027 common dividend.
-- The issuer's dividend history records the declaration on October 22, 2026,
-- an ex-date and record date of January 4, 2027, and payment on February 8, 2027.
-- Source:
-- https://investors.airproducts.com/stock-information
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('APD', DATE '2026-10-22', DATE '2027-01-04', DATE '2027-01-04', DATE '2027-02-08',
     1.81::numeric, 'USD', 'quarterly',
     'Air Products Stock Information – Dividend History · 22.10.2026',
     'https://investors.airproducts.com/stock-information')
)
INSERT INTO public.company_dividend_announcements
  (company_id, announcement_date, ex_date, record_date, payment_date,
   dividend_per_share, currency, frequency, source, source_document_url)
SELECT DISTINCT
  s.company_id, d.announcement_date, d.ex_date, d.record_date, d.payment_date,
  d.dividend_per_share, d.currency, d.frequency, d.source, d.source_document_url
FROM seed d
JOIN public.securities s
  ON s.ticker = d.ticker
 AND s.active = true
 AND s.asset_type = 'stock'
 AND s.currency = d.currency
 AND upper(s.exchange) = 'NYSE'
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active = true
 AND ps.mapping_status = 'verified'
ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING;
