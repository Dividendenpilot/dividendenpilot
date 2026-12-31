-- Seed officially declared Comcast and Campbell's Q1 2027 common dividends.
-- Comcast declared $0.33/share; its investor release was published Oct 22, 2026.
-- The issuer's dividend history identifies Jan 6, 2027 as record date and Jan 27 as payment.
-- Campbell's declared $0.25/share on Nov 17, 2026, payable Feb 8, 2027 to Jan 14 record holders.
-- Neither reviewed issuer source publishes an ex-date; keep both ex_date values NULL.
--
-- Sources:
-- https://cmcsa.gcs-web.com/news-releases/news-release-details/comcast-declares-quarterly-dividend-57
-- https://www.cmcsa.com/stock-performance/dividends-and-stock-splits
-- https://investor.thecampbellscompany.com/news-releases/news-release-details/campbells-company-declares-quarterly-dividend-5

WITH seed(
  ticker, announcement_date, ex_date, record_date, payment_date,
  dividend_per_share, currency, frequency, source, source_document_url
) AS (
  VALUES
    (
      'CMCSA', DATE '2026-10-22', NULL::date, DATE '2027-01-06', DATE '2027-01-27',
      0.33::numeric, 'USD', 'quarterly',
      'Comcast Declares Quarterly Dividend · 22.10.2026',
      'https://cmcsa.gcs-web.com/news-releases/news-release-details/comcast-declares-quarterly-dividend-57'
    ),
    (
      'CPB', DATE '2026-11-17', NULL::date, DATE '2027-01-14', DATE '2027-02-08',
      0.25::numeric, 'USD', 'quarterly',
      'The Campbell''s Company Declares Quarterly Dividend · 17.11.2026',
      'https://investor.thecampbellscompany.com/news-releases/news-release-details/campbells-company-declares-quarterly-dividend-5'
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
 AND upper(s.exchange) = 'NASDAQ'
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active IS TRUE
 AND ps.mapping_status = 'verified'
ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING;
