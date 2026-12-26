-- Seed Aflac's officially declared first-quarter 2027 common dividend.
-- The issuer's November 12, 2026 release confirms the declaration, amount,
-- record date and payment date. Aflac's official cash-dividend history also
-- explicitly lists February 17, 2027 as the ex-dividend date.
-- Sources:
-- https://investors.aflac.com/press-releases/press-release-details/2026/Aflac-Incorporated-Announces-4-9-Increase-in-the-First-Quarter-2027-Dividend/default.aspx
-- https://investors.aflac.com/stock/cash-dividend-history/default.aspx
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('AFL', DATE '2026-11-12', DATE '2027-02-17', DATE '2027-02-17', DATE '2027-03-01',
     0.64::numeric, 'USD', 'quarterly',
     'Aflac Incorporated Announces 4.9% Increase in the First Quarter 2027 Dividend · 12.11.2026',
     'https://investors.aflac.com/stock/cash-dividend-history/default.aspx')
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
