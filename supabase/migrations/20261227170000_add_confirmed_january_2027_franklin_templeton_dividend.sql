-- Seed Franklin Templeton's officially declared January 2027 common dividend.
-- The issuer announced $0.34 per share on December 18, 2026, payable January 8, 2027,
-- to stockholders of record on December 30, 2026.
-- The issuer's dividend history does not publish an ex-date; keep ex_date NULL.
-- Source:
-- https://investors.franklintempleton.com/news-center/press-releases/press-release-details/2026/Franklin-Templeton-Inc--Announces-Quarterly-Dividend-7441857ed/default.aspx
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('BEN', DATE '2026-12-18', NULL::date, DATE '2026-12-30', DATE '2027-01-08',
     0.34::numeric, 'USD', 'quarterly',
     'Franklin Templeton Inc. Announces Quarterly Dividend · 18.12.2026',
     'https://investors.franklintempleton.com/news-center/press-releases/press-release-details/2026/Franklin-Templeton-Inc--Announces-Quarterly-Dividend-7441857ed/default.aspx')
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
