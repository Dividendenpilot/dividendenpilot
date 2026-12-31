-- Seed officially declared 2027 common-share dividend payments for BBY, MDT, LOW and TJX.
-- Only issuer-confirmed announcement, record and payment dates are populated.
-- Ex-dates are left NULL where the reviewed issuer release did not explicitly state them.
-- Sources:
-- https://investors.bestbuy.com/News--Events/news/news-details/2026/Best-Buy-Announces-Regular-Quarterly-Cash-Dividend-bf0d2fad5/default.aspx
-- https://news.medtronic.com/2026-12-03-Medtronic-announces-cash-dividend-for-third-quarter-of-fiscal-year-2027
-- https://investorrelations.medtronic.com/dividend-history
-- https://corporate.lowes.com/newsroom/press-releases/lowes-companies-inc-declares-cash-dividend
-- https://investor.tjx.com/news-releases/news-release-details/tjx-companies-inc-announces-quarterly-common-stock-dividend-78
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('BBY', DATE '2026-11-25', NULL::date, DATE '2026-12-15', DATE '2027-01-05',
     0.96::numeric, 'USD', 'quarterly',
     'Best Buy official quarterly cash dividend declaration · 25.11.2026',
     'https://investors.bestbuy.com/News--Events/news/news-details/2026/Best-Buy-Announces-Regular-Quarterly-Cash-Dividend-bf0d2fad5/default.aspx'),
    ('MDT', DATE '2026-12-03', DATE '2026-12-23', DATE '2026-12-23', DATE '2027-01-15',
     0.72::numeric, 'USD', 'quarterly',
     'Medtronic official dividend history and Q3 FY2027 declaration · 03.12.2026',
     'https://investorrelations.medtronic.com/dividend-history'),
    ('LOW', DATE '2026-11-13', NULL::date, DATE '2027-01-20', DATE '2027-02-03',
     1.25::numeric, 'USD', 'quarterly',
     'Lowe''s official quarterly cash dividend declaration · 13.11.2026',
     'https://corporate.lowes.com/newsroom/press-releases/lowes-companies-inc-declares-cash-dividend'),
    ('TJX', DATE '2026-12-08', NULL::date, DATE '2027-02-11', DATE '2027-03-04',
     0.48::numeric, 'USD', 'quarterly',
     'TJX official quarterly common stock dividend declaration · 08.12.2026',
     'https://investor.tjx.com/news-releases/news-release-details/tjx-companies-inc-announces-quarterly-common-stock-dividend-78')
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
 AND s.exchange = 'NYSE'
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active = true
 AND ps.mapping_status = 'verified'
ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING;
