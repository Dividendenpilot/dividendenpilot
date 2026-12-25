-- Import only three manually reviewed SEC dividend declarations.
-- Ex-dates remain NULL because the referenced releases do not state them explicitly.

WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('AVGO', DATE '2026-12-09', NULL::date, DATE '2026-12-21', DATE '2026-12-31',
     0.72::numeric, 'USD', 'quarterly',
     'Broadcom Q4/FY2026 results and quarterly dividend declaration 09.12.2026',
     'https://www.sec.gov/Archives/edgar/data/1730168/000173016826000089/avgo-11012026x8kxex99.htm'),
    ('HPQ', DATE '2026-11-24', NULL::date, DATE '2026-12-09', DATE '2027-01-06',
     0.31::numeric, 'USD', 'quarterly',
     'HP Inc. fiscal 2026 results and quarterly dividend increase 24.11.2026',
     'https://www.sec.gov/Archives/edgar/data/47217/000004721726000054/hp103126exhibit991q426.htm'),
    ('KDP', DATE '2026-12-09', NULL::date, DATE '2027-01-04', DATE '2027-01-15',
     0.23::numeric, 'USD', 'quarterly',
     'Keurig Dr Pepper quarterly dividend declaration 09.12.2026',
     'https://www.sec.gov/Archives/edgar/data/1418135/000141813526000071/exhibit991keurigdrpepperde.htm')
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

-- Mark reviewed SEC candidates as imported only after matching them to the
-- exact primary-source declaration or an already existing calendar row.
UPDATE public.sec_dividend_filing_candidates
SET event_type = CASE ticker
      WHEN 'HPQ' THEN 'increased'
      WHEN 'AVGO' THEN 'increased'
      WHEN 'LLY' THEN 'increased'
      ELSE event_type
    END,
    review_status = 'imported',
    reviewed_at = now(),
    review_notes = CASE ticker
      WHEN 'HPQ' THEN 'Manuell gegen SEC-Exhibit geprüft und in den Kalender übernommen: 0,31 USD je Aktie; Record Date 09.12.2026; Zahlung 06.01.2027. Ex-Tag nicht ausdrücklich angegeben.'
      WHEN 'KDP' THEN 'Manuell gegen SEC-Exhibit geprüft und in den Kalender übernommen: 0,23 USD je Aktie; Record Date 04.01.2027; Zahlung 15.01.2027. Ex-Tag nicht ausdrücklich angegeben.'
      WHEN 'AVGO' THEN 'Manuell gegen SEC-Exhibit geprüft und in den Kalender übernommen: 0,72 USD je Aktie; Record Date 21.12.2026; Zahlung 31.12.2026. Erhöhung gegenüber Vorquartal. Ex-Tag nicht ausdrücklich angegeben.'
      WHEN 'LLY' THEN 'Manuell gegen SEC-8-K geprüft. Erhöhung auf 1,99 USD je Aktie; Record Date 12.02.2027; Zahlung 10.03.2027. Bereits im Kalender vorhanden, daher kein Duplikat.'
      WHEN 'PM' THEN 'Manuell gegen SEC-8-K/Exhibit geprüft. 1,60 USD je Aktie; Record Date 24.12.2026; Zahlung 20.01.2027. Bereits im Kalender vorhanden, daher kein Duplikat.'
      ELSE review_notes
    END,
    updated_at = now()
WHERE ticker IN ('HPQ', 'KDP', 'AVGO', 'LLY', 'PM')
  AND review_status = 'review_required';

UPDATE public.sec_dividend_filing_candidates
SET review_status = 'confirmed',
    reviewed_at = now(),
    review_notes = 'Manuell gegen SEC-Exhibit geprüft: Aussetzung der Quartalsdividende bestätigt. Kein neuer Zahlungstermin erklärt; deshalb kein Zahlungsdatensatz im Kalender.',
    updated_at = now()
WHERE ticker = 'FMC'
  AND event_type = 'suspended'
  AND review_status = 'review_required';
