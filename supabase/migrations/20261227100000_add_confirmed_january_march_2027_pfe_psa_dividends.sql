-- Seed two issuer-confirmed common-share dividend payments in calendar year 2027.
-- Pfizer declared $0.43 per share for payment on March 5, 2027, record January 22.
-- Public Storage declared $3.00 per common share for payment on January 8, 2027,
-- record December 15, 2026. Public Storage's reviewed issuer release does not publish an ex-date.
-- Pfizer's official dividend history explicitly confirms ex-date and record date January 22, 2027.
-- Keep only genuinely unpublished ex-dates NULL; do not infer them from record dates.
-- Sources:
-- https://www.pfizer.com/print/pdf/node/563840
-- https://investors.pfizer.com/Investors/stock-dividend/dividend-split-history/default.aspx
-- https://investors.publicstorage.com/news-events/press-releases/news-details/2026/Public-Storage-Declares-Fourth-Quarter-2026-Dividends/default.aspx
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('PSA', DATE '2026-11-03', NULL::date, DATE '2026-12-15', DATE '2027-01-08',
     3.00::numeric, 'USD', 'quarterly',
     'Public Storage official fourth-quarter 2026 common dividend declaration · 03.11.2026',
     'https://investors.publicstorage.com/news-events/press-releases/news-details/2026/Public-Storage-Declares-Fourth-Quarter-2026-Dividends/default.aspx'),
    ('PFE', DATE '2026-12-10', DATE '2027-01-22', DATE '2027-01-22', DATE '2027-03-05',
     0.43::numeric, 'USD', 'quarterly',
     'Pfizer official first-quarter 2027 common dividend declaration; dividend history confirms ex-date · 10.12.2026',
     'https://www.pfizer.com/print/pdf/node/563840')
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
 AND upper(s.exchange) IN ('NYSE', 'NASDAQ')
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active = true
 AND ps.mapping_status = 'verified'
ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING;
