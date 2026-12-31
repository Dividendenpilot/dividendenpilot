-- Seed Regency Centers' officially declared January 2027 common dividend.
-- The Board declared $0.80 per common share on November 3, 2026.
-- The issuer's dividend history records November 5, 2026 as the declaration date,
-- December 14, 2026 as both ex-date and record date, and January 5, 2027 as payment date.
-- Primary sources:
-- https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-reports-third-quarter-2026-results-and-increases
-- https://investors.regencycenters.com/stock-information/dividends-splits
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('REG', DATE '2026-11-05', DATE '2026-12-14', DATE '2026-12-14', DATE '2027-01-05',
     0.80::numeric, 'USD', 'quarterly',
     'Regency Centers Reports Third Quarter 2026 Results and Increases Common Stock Dividend · 05.11.2026',
     'https://investors.regencycenters.com/stock-information/dividends-splits')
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
 AND upper(s.exchange) = 'NASDAQ'
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active = true
 AND ps.mapping_status = 'verified'
ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING;
