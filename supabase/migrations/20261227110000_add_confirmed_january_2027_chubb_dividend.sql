-- Seed Chubb's officially declared first-quarter 2027 common dividend.
-- The issuer declared $1.02 per share on November 19, 2026.
-- The payment date is January 5, 2027, for shareholders of record December 11, 2026.
-- Neither the issuer release nor its dividend-history table lists an ex-date.
-- Keep ex_date NULL; do not infer it from the record date.
-- Sources:
-- https://investors.chubb.com/News--Events/news/news-details/2026/Chubb-Limited-Board-Declares-Quarterly-Dividend-c7896a601/default.aspx
-- https://investors.chubb.com/stock-info/Dividends/default.aspx
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('CB', DATE '2026-11-19', NULL::date, DATE '2026-12-11', DATE '2027-01-05',
     1.02::numeric, 'USD', 'quarterly',
     'Chubb Limited Board Declares Quarterly Dividend · 19.11.2026',
     'https://investors.chubb.com/News--Events/news/news-details/2026/Chubb-Limited-Board-Declares-Quarterly-Dividend-c7896a601/default.aspx')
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
