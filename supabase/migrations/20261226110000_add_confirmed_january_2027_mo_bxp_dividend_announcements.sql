-- Seed officially declared January 2027 common-share dividends for Altria and BXP.
-- Only issuer-confirmed dates are populated; BXP's reviewed release does not state an ex-date.
-- Sources:
-- https://investor.altria.com/press-releases/news-details/2026/Altria-Declares-Regular-Quarterly-Dividend-of-1-11-Per-Share/default.aspx
-- https://investors.bxp.com/news-releases/news-release-details/bxp-declares-regular-quarterly-dividend-16
-- https://investors.bxp.com/stock-information/dividend-history/
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('MO', DATE '2026-12-16', DATE '2026-12-28', DATE '2026-12-28', DATE '2027-01-11',
     1.11::numeric, 'USD', 'quarterly',
     'Altria Group, Inc. official quarterly dividend declaration · 16.12.2026',
     'https://investor.altria.com/press-releases/news-details/2026/Altria-Declares-Regular-Quarterly-Dividend-of-1-11-Per-Share/default.aspx'),
    ('BXP', DATE '2026-12-17', NULL::date, DATE '2026-12-31', DATE '2027-01-28',
     0.70::numeric, 'USD', 'quarterly',
     'BXP, Inc. official regular quarterly dividend declaration · 17.12.2026',
     'https://investors.bxp.com/news-releases/news-release-details/bxp-declares-regular-quarterly-dividend-16')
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
