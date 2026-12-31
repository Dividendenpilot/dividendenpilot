-- Store four additional officially confirmed 2027 dividend payment events.
-- Ex-dates remain NULL where the company's primary source does not publish one.
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('ABBV', DATE '2026-10-29', DATE '2027-01-15', DATE '2027-01-15', DATE '2027-02-16',
     1.82::numeric, 'USD', 'quarterly',
     'AbbVie dividend history · declared 29.10.2026',
     'https://investors.abbvie.com/stock-dividends'),
    ('JPM', DATE '2026-12-08', NULL::date, DATE '2027-01-06', DATE '2027-01-31',
     1.65::numeric, 'USD', 'quarterly',
     'JPMorganChase dividend declaration 08.12.2026',
     'https://www.jpmorganchase.com/ir/news/2026/jpmc-declares-common-stock-dividend-12-08'),
    ('WMT', DATE '2026-02-19', NULL::date, DATE '2026-12-11', DATE '2027-01-04',
     0.2475::numeric, 'USD', 'quarterly',
     'Walmart FY2027 annual dividend schedule · 19.02.2026',
     'https://corporate.walmart.com/news/2026/02/19/walmart-raises-annual-dividend-to-0-99-per-share-marking-53rd-consecutive-year-of-dividend-increases'),
    ('CSCO', DATE '2026-11-12', NULL::date, DATE '2027-01-04', DATE '2027-01-20',
     0.42::numeric, 'USD', 'quarterly',
     'Cisco Q1 FY2027 dividend declaration · 12.11.2026',
     'https://www.sec.gov/Archives/edgar/data/858877/000085887726000185/csco-20261024.htm')
)
INSERT INTO public.company_dividend_announcements
  (company_id, announcement_date, ex_date, record_date, payment_date,
   dividend_per_share, currency, frequency, source, source_document_url)
SELECT DISTINCT
  s.company_id, d.announcement_date, d.ex_date, d.record_date, d.payment_date,
  d.dividend_per_share, d.currency, d.frequency, d.source, d.source_document_url
FROM seed d
JOIN public.securities s ON s.ticker = d.ticker AND s.active = true
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active = true
 AND ps.mapping_status = 'verified'
ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING;
