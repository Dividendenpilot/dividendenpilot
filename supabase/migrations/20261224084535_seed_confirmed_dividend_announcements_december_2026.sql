-- Confirmed 2027 dividend announcements from issuer or SEC-hosted primary sources.
-- Only verified MVP listings are eligible. Missing ex-dates are intentionally NULL.
INSERT INTO public.company_dividend_announcements (
  company_id, announcement_date, ex_date, record_date, payment_date,
  dividend_per_share, currency, frequency, source, source_document_url
)
SELECT DISTINCT ON (s.company_id)
  s.company_id, v.announcement_date::date, v.ex_date::date, v.record_date::date,
  v.payment_date::date, v.dividend_per_share::numeric, 'USD', v.frequency,
  v.source, v.source_document_url
FROM (VALUES
  ('AXP','NYSE','2026-12-03',NULL,'2027-01-08','2027-02-10',0.95,'quarterly',
   'American Express dividend declaration 03.12.2026',
   'https://www.americanexpress.com/en-us/newsroom/company-financial-news/regular-quarterly-dividend-q1-2027/'),
  ('USB','NYSE','2026-12-08',NULL,'2026-12-31','2027-01-15',0.54,'quarterly',
   'U.S. Bancorp dividend declaration 08.12.2026',
   'https://ir.usbank.com/news-events/news/news-details/2026/U-S--Bancorp-Announces-Quarterly-Dividends-46e1cb7af/default.aspx'),
  ('PM','NYSE','2026-12-10','2026-12-24','2026-12-24','2027-01-20',1.60,'quarterly',
   'Philip Morris International dividend declaration 10.12.2026',
   'https://www.sec.gov/Archives/edgar/data/1413329/000162828026078322/december2026dividend.htm'),
  ('DE','NYSE','2026-12-02',NULL,'2026-12-31','2027-02-08',1.70,'quarterly',
   'Deere & Company dividend declaration 02.12.2026',
   'https://www.sec.gov/Archives/edgar/data/315189/000110465926133683/de-ex99d1.htm'),
  ('MSFT','Nasdaq','2026-12-02','2027-02-18','2027-02-18','2027-03-11',0.98,'quarterly',
   'Microsoft dividend declaration 02.12.2026',
   'https://news.microsoft.com/source/2026/12/02/microsoft-announces-quarterly-dividend-30/'),
  ('OXY','NYSE','2026-10-26',NULL,'2026-12-10','2027-01-15',0.28,'quarterly',
   'Occidental dividend declaration 26.10.2026',
   'https://www.oxy.com/siteassets/documents/news-releases/pr-102626_occidental-announces-dividend.pdf?v=1794231355')
) AS v(ticker,exchange,announcement_date,ex_date,record_date,payment_date,dividend_per_share,frequency,source,source_document_url)
JOIN public.securities s
  ON s.ticker = v.ticker
 AND s.exchange = v.exchange
 AND s.active IS TRUE
 AND s.company_id IS NOT NULL
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active IS TRUE
 AND ps.mapping_status = 'verified'
ORDER BY s.company_id, s.id
ON CONFLICT (company_id, announcement_date, payment_date, frequency)
DO UPDATE SET
  ex_date = EXCLUDED.ex_date,
  record_date = EXCLUDED.record_date,
  dividend_per_share = EXCLUDED.dividend_per_share,
  currency = EXCLUDED.currency,
  source = EXCLUDED.source,
  source_document_url = EXCLUDED.source_document_url;
