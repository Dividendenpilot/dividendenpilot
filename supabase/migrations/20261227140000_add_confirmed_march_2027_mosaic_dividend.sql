-- Seed Mosaic's officially declared March 2027 common dividend.
-- The issuer announced the $0.22/share quarterly dividend on December 18, 2026.
-- Payment is March 18, 2027, to holders of record on March 8, 2027.
-- The issuer's release does not publish an ex-date; keep ex_date NULL.
-- Source:
-- https://investors.mosaicco.com/press-releases/news-details/2026/Mosaic-Announces-Quarterly-Dividend-of-0-22-Per-Share-d5a51834b/default.aspx
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('MOS', DATE '2026-12-18', NULL::date, DATE '2027-03-08', DATE '2027-03-18',
     0.22::numeric, 'USD', 'quarterly',
     'Mosaic Announces Quarterly Dividend of $0.22 Per Share · 18.12.2026',
     'https://investors.mosaicco.com/press-releases/news-details/2026/Mosaic-Announces-Quarterly-Dividend-of-0-22-Per-Share-d5a51834b/default.aspx')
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
