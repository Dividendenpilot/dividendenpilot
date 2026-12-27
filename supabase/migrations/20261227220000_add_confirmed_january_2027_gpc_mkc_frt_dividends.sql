-- Seed officially declared January 2027 dividends for Genuine Parts, McCormick and Federal Realty.
-- GPC declared $1.0625/share on Nov 9, 2026; record Dec 4, pay Jan 5, 2027.
-- MKC declared $0.51/share on Nov 17, 2026; record Dec 28, pay Jan 11, 2027.
-- FRT declared $1.16/share on Oct 30, 2026; ex/record Jan 4, pay Jan 15, 2027.
-- The reviewed issuer sources do not publish ex-dates for GPC and MKC; those remain NULL.
-- Federal Realty's official dividend history explicitly lists ex-date Jan 4, 2027.
--
-- Sources:
-- https://www.genpt.com/2026-11-09-Genuine-Parts-Company-Declares-Regular-Quarterly-Dividend
-- https://www.genpt.com/dividends
-- https://mccormickcorporation.gcs-web.com/node/34116
-- https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter
-- https://ir.federalrealty.com/dividend-information

WITH seed(
  ticker, announcement_date, ex_date, record_date, payment_date,
  dividend_per_share, currency, frequency, source, source_document_url
) AS (
  VALUES
    (
      'GPC', DATE '2026-11-09', NULL::date, DATE '2026-12-04', DATE '2027-01-05',
      1.0625::numeric, 'USD', 'quarterly',
      'Genuine Parts Company Declares Regular Quarterly Dividend · 09.11.2026',
      'https://www.genpt.com/2026-11-09-Genuine-Parts-Company-Declares-Regular-Quarterly-Dividend'
    ),
    (
      'MKC', DATE '2026-11-17', NULL::date, DATE '2026-12-28', DATE '2027-01-11',
      0.51::numeric, 'USD', 'quarterly',
      'McCormick Announces Increase in Quarterly Dividend · 17.11.2026',
      'https://mccormickcorporation.gcs-web.com/node/34116'
    ),
    (
      'FRT', DATE '2026-10-30', DATE '2027-01-04', DATE '2027-01-04', DATE '2027-01-15',
      1.16::numeric, 'USD', 'quarterly',
      'Federal Realty Investment Trust Reports Strong Third Quarter 2026 Results and Guidance Raise · 30.10.2026',
      'https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter'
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
