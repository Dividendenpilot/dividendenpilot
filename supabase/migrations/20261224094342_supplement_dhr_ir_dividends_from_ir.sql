-- Supplement two MVP dividend records using official company IR releases.
-- SEC CompanyFacts per-share series remain partial for these companies; do not
-- reclassify the SEC history status as complete.

WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('DHR', DATE '2026-12-08', NULL::date, DATE '2026-12-23', DATE '2027-01-29',
     0.40::numeric, 'USD', 'quarterly',
     'Danaher quarterly dividend declaration 08.12.2026 · official Investor Relations',
     'https://investors.danaher.com/2026-12-08-Danaher-Announces-Quarterly-Dividend'),
    ('IR', DATE '2026-10-22', NULL::date, DATE '2026-11-12', DATE '2026-12-03',
     0.02::numeric, 'USD', 'quarterly',
     'Ingersoll Rand quarterly dividend declaration 22.10.2026 · official Investor Relations',
     'https://investors.irco.com/news/news-details/2026/Ingersoll-Rand-Declares-Regular-Quarterly-Cash-Dividend-1a2c9481e/default.aspx')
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

UPDATE public.company_data_status
SET source = 'SEC CompanyFacts (partiell) + offizielle IR-Ankündigungen separat',
    error_message = CASE company_id
      WHEN (SELECT c.id FROM public.companies c JOIN public.securities s ON s.company_id=c.id WHERE s.ticker='DHR' AND s.active LIMIT 1)
      THEN 'SEC CompanyFacts liefert keine geeignete historische Dividendenangabe je Aktie. Eine aktuelle offizielle IR-Erklärung vom 08.12.2026 (0,40 USD je Aktie; Record Date 23.12.2026; Zahlung 29.01.2027) ist separat in company_dividend_announcements gespeichert. Die historische SEC-Dividendenserie bleibt unvollständig.'
      ELSE 'SEC CompanyFacts liefert keine geeignete historische Dividendenangabe je Aktie. Eine offizielle IR-Erklärung vom 22.10.2026 (0,02 USD je Aktie; Record Date 12.11.2026; Zahlung 03.12.2026) ist separat in company_dividend_announcements gespeichert. Die historische SEC-Dividendenserie bleibt unvollständig.'
    END,
    updated_at = now()
WHERE data_type = 'dividends'
  AND status = 'partial'
  AND company_id IN (
    SELECT c.id
    FROM public.companies c
    JOIN public.securities s ON s.company_id=c.id
    WHERE s.ticker IN ('DHR','IR') AND s.active
  );
