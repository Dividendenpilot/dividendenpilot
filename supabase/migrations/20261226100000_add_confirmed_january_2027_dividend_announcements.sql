-- Seed three additional January 2027 common-share dividend declarations.
-- Dates and amounts are limited to official issuer disclosures.
-- Ex-dates are left NULL where the reviewed issuer release did not explicitly confirm them.
-- VICI's official dividend history explicitly lists December 16, 2026 as both ex-date and record date;
-- its Dec 3, 2026 declaration confirms the $0.46 amount and Jan 7, 2027 payment.
-- https://investors.viciproperties.com/news-releases/news-release-details/vici-properties-inc-declares-regular-quarterly-dividend-25
-- https://investors.viciproperties.com/stock-information/dividend-tax-info
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('VICI', DATE '2026-12-03', DATE '2026-12-16', DATE '2026-12-16', DATE '2027-01-07',
     0.46::numeric, 'USD', 'quarterly',
     'VICI Properties Inc. Declares Regular Quarterly Dividend · 03.12.2026',
     'https://investors.viciproperties.com/stock-information/dividend-tax-info'),
    ('RF', DATE '2026-10-14', NULL::date, DATE '2026-12-01', DATE '2027-01-04',
     0.30::numeric, 'USD', 'quarterly',
     'Regions Financial Corp. official common dividend declaration · 14.10.2026',
     'https://ir.regions.com/news-events/press-releases/news-details/2026/Regions-Financial-Corp--Declares-Quarterly-Common-and-Preferred-Stock-Dividends-99c582f64/default.aspx'),
    ('FITB', DATE '2026-12-08', NULL::date, DATE '2026-12-31', DATE '2027-01-15',
     0.42::numeric, 'USD', 'quarterly',
     'Fifth Third Bancorp official common dividend declaration · 08.12.2026',
     'https://ir.53.com/news/news-details/2026/Fifth-Third-Bancorp-Announces-Cash-Dividends-8693e4ba1/default.aspx')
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
