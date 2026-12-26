-- Five additional 2027 dividend declarations verified against company primary sources.
-- Only Verizon's source explicitly states an ex-dividend date in the retrieved declaration/history.
WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('VZ', DATE '2026-12-03', DATE '2027-01-08', DATE '2027-01-08', DATE '2027-02-01',
     0.7075::numeric, 'USD', 'quarterly',
     'Verizon dividend declaration and dividend history · 03.12.2026',
     'https://www.verizon.com/about/news/verizon-declares-quarterly-dividend-december-3-2026'),
    ('MA', DATE '2026-12-01', NULL::date, DATE '2027-01-08', DATE '2027-02-09',
     1.00::numeric, 'USD', 'quarterly',
     'Mastercard dividend declaration 01.12.2026',
     'https://investor.mastercard.com/investor-news/investor-news-details/2026/Mastercard-Board-of-Directors-Announces-Quarterly-Dividend-and-16-Billion-Share-Repurchase-Program/default.aspx'),
    ('ACN', DATE '2026-12-16', NULL::date, DATE '2027-01-13', DATE '2027-02-12',
     1.71::numeric, 'USD', 'quarterly',
     'Accenture Q1 FY2027 Form 10-Q subsequent event · 16.12.2026',
     'https://investor.accenture.com/~/media/Files/A/accenture-v4/investors/earnings-reports/2027/accenture-form10-q-12172026.pdf'),
    ('PEP', DATE '2026-11-18', NULL::date, DATE '2026-12-04', DATE '2027-01-06',
     1.48::numeric, 'USD', 'quarterly',
     'PepsiCo dividend declaration 18.11.2026',
     'https://www.pepsico.com/newsroom/press-releases/2026/pepsico-declares-quarterly-dividend-1126'),
    ('SRE', DATE '2026-11-11', NULL::date, DATE '2026-12-10', DATE '2027-01-15',
     0.6575::numeric, 'USD', 'quarterly',
     'Sempra dividend declaration 11.11.2026',
     'https://www.sempra.com/newsroom/press-releases/sempra-declares-common-dividend-7?page=3')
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
