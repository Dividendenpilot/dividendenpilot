-- Seed American Tower's officially declared February 2027 common-stock distribution.
-- The Board declared $1.79/share on Dec 3, 2026; record date Dec 29, 2026;
-- payment date Feb 1, 2027. The SEC filing does not state an ex-date, so keep it NULL.
-- SEC 8-K: https://www.sec.gov/Archives/edgar/data/1053507/000105350726000175/amt-20261203.htm
-- SEC Exhibit 99.1: https://www.sec.gov/Archives/edgar/data/1053507/000105350726000175/exhibit9912026q4dividend.htm
-- Issuer press-release index: https://americantower.gcs-web.com/press-releases

WITH seed(
  ticker, announcement_date, ex_date, record_date, payment_date,
  dividend_per_share, currency, frequency, source, source_document_url
) AS (
  VALUES (
    'AMT', DATE '2026-12-03', NULL::date, DATE '2026-12-29', DATE '2027-02-01',
    1.79::numeric, 'USD', 'quarterly',
    'American Tower Corporation Announces Board Leadership Transition and Declares Quarterly Distribution · 04.12.2026',
    'https://www.sec.gov/Archives/edgar/data/1053507/000105350726000175/exhibit9912026q4dividend.htm'
  )
)
INSERT INTO public.company_dividend_announcements (
  company_id, announcement_date, ex_date, record_date, payment_date,
  dividend_per_share, currency, frequency, source, source_document_url
)
SELECT DISTINCT
  s.company_id, d.announcement_date, d.ex_date, d.record_date, d.payment_date,
  d.dividend_per_share, d.currency, d.frequency, d.source, d.source_document_url
FROM seed d
JOIN public.securities s
  ON s.ticker = d.ticker
 AND s.active IS TRUE
 AND s.asset_type = 'stock'
 AND s.currency = d.currency
 AND upper(s.exchange) = 'NYSE'
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active IS TRUE
 AND ps.mapping_status = 'verified'
ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING;
