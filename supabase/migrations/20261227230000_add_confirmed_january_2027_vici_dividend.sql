-- Seed VICI Properties' officially declared January 2027 common dividend.
-- The Board declared $0.46 per share on December 3, 2026, payable January 7, 2027.
-- The issuer's dividend history explicitly lists December 16, 2026 as both ex-date and record date.
-- Primary sources:
-- https://investors.viciproperties.com/news-releases/news-release-details/vici-properties-inc-declares-regular-quarterly-dividend-25
-- https://investors.viciproperties.com/stock-information/dividend-tax-info
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('VICI', DATE '2026-12-03', DATE '2026-12-16', DATE '2026-12-16', DATE '2027-01-07',
     0.46::numeric, 'USD', 'quarterly',
     'VICI Properties Inc. Declares Regular Quarterly Dividend · 03.12.2026',
     'https://investors.viciproperties.com/stock-information/dividend-tax-info')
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
