-- Oracle's dividend declaration is manually verified against its SEC Exhibit 99.1.
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('ORCL', DATE '2026-12-14', NULL::date, DATE '2027-01-08', DATE '2027-01-25',
     0.50::numeric, 'USD', 'quarterly',
     'Oracle Q2 FY2027 results and quarterly dividend declaration 14.12.2026',
     'https://www.sec.gov/Archives/edgar/data/1341439/000119312526495937/orcl-ex99_1.htm')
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

UPDATE public.sec_dividend_filing_candidates
SET review_status = 'imported',
    reviewed_at = now(),
    review_notes = 'Manuell gegen SEC-Exhibit geprüft und in den Kalender übernommen: 0,50 USD je Aktie; Record Date 08.01.2027; Zahlung 25.01.2027. Ex-Tag nicht ausdrücklich angegeben.',
    updated_at = now()
WHERE ticker = 'ORCL'
  AND review_status = 'review_required';

UPDATE public.sec_dividend_filing_candidates
SET review_status = 'dismissed',
    reviewed_at = now(),
    review_notes = 'Manuell geprüft: Folie zur erwarteten annualisierten Dividendenpolitik von etwa 60 Mio. USD ohne konkrete Erklärung je Aktie oder Zahlungstermin. Keine deklarierte Einzelausschüttung; als Kalendertermin verworfen.',
    updated_at = now()
WHERE ticker = 'GPC'
  AND event_type = 'other'
  AND review_status = 'review_required';
