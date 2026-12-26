-- Add NIKE's officially declared January 2027 quarterly payment.
-- The official NIKE IR dividend-history table confirms the ex-date, amount,
-- payment date, record date and announcement date. The declaration release
-- independently confirms the $0.41 quarterly amount and payment/record dates.
-- Ex-date is copied from the IR history table, not inferred from record date.
-- IR dividend history: https://investors.nike.com/stock-info/dividends
-- Declaration: https://investors.nike.com/news-events/press-releases/detail/579/nike-inc-declares-0-41-quarterly-dividend
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('NKE', DATE '2026-11-19', DATE '2026-12-01', DATE '2026-12-01', DATE '2027-01-04',
     0.41::numeric, 'USD', 'quarterly',
     'NIKE, Inc. Investor Relations – Dividend History · announcement 19.11.2026 · quarterly',
     'https://investors.nike.com/stock-info/dividends')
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
