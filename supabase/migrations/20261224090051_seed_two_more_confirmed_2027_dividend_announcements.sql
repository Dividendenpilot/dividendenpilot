-- Add two additional 2027 dividend declarations, guarded by verified active MVP mappings.
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('ADP', DATE '2026-11-11', NULL::date, DATE '2026-12-11', DATE '2027-01-01',
     1.90::numeric, 'USD', 'quarterly',
     'ADP dividend declaration 11.11.2026',
     'https://investors.adp.com/news/news-details/2026/ADP-Increases-Cash-Dividend-Marks-52nd-Consecutive-Year-of-Dividend-Increases/default.aspx'),
    ('XEL', DATE '2026-12-16', NULL::date, DATE '2026-12-28', DATE '2027-01-20',
     0.5925::numeric, 'USD', 'quarterly',
     'Xcel Energy dividend declaration 16.12.2026',
     'https://investors.xcelenergy.com/news-events/news-releases/news-details/2026/Xcel-Energy-Inc--Board-Declares-Dividend-on-Common-Stock-fc40dfd90/default.aspx')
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
