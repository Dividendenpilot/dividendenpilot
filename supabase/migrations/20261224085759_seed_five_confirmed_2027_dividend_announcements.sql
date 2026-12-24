-- Add five newly verified 2027 dividend declarations for active, verified MVP listings.
-- Ex-dates are intentionally NULL unless they are explicitly supplied by the primary source.
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('BMY', DATE '2026-12-08', NULL::date, DATE '2026-12-31', DATE '2027-02-01',
     0.635::numeric, 'USD', 'quarterly',
     'Bristol Myers Squibb dividend declaration 08.12.2026',
     'https://investors.bms.com/iframes/press-releases/press-release-details/2026/Bristol-Myers-Squibb-Announces-Dividend-Increase/default.aspx'),
    ('T', DATE '2026-12-14', NULL::date, DATE '2027-01-11', DATE '2027-02-01',
     0.2775::numeric, 'USD', 'quarterly',
     'AT&T dividend declaration 14.12.2026',
     'https://about.att.com/story/2026/february-stock-dividend-2027.html'),
    ('ECL', DATE '2026-12-03', NULL::date, DATE '2026-12-15', DATE '2027-01-15',
     0.83::numeric, 'USD', 'quarterly',
     'Ecolab dividend declaration 03.12.2026',
     'https://www.investor.ecolab.com/news/news-details/2026/Ecolab-Increases-Cash-Dividend-14/default.aspx'),
    ('STT', DATE '2026-12-17', NULL::date, DATE '2027-01-04', DATE '2027-01-14',
     0.92::numeric, 'USD', 'quarterly',
     'State Street dividend declaration 17.12.2026',
     'https://investors.statestreet.com/investor-news-events/press-releases/news-details/2026/State-Street-Corporation-Declares-Common-Stock-Dividend/default.aspx'),
    ('FE', DATE '2026-12-16', NULL::date, DATE '2027-02-05', DATE '2027-03-01',
     0.465::numeric, 'USD', 'quarterly',
     'FirstEnergy dividend declaration 16.12.2026',
     'https://investors.firstenergycorp.com/investor-materials/news-releases/news-details/2026/FIRSTENERGY-CORP--DECLARES-COMMON-STOCK-DIVIDEND-OF-46-5-CENTS-PER-SHARE-377dd004c/default.aspx')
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
