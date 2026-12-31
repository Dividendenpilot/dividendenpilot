-- Seed eight issuer-confirmed Q1 2027 common-share dividend payments plus
-- Crown Castle's confirmed Dec. 31, 2026 payment.
-- Use the confirmed cash amount and payment/record dates from the issuer release.
-- Ex-dates remain NULL unless the issuer explicitly confirmed one.
-- KMB is listed on Nasdaq; the security must still be active and exactly mapped.
-- Sources:
-- https://www.gd.com/news/press-release/general-dynamics-board-declares-dividend/
-- https://abbott.mediaroom.com/2026-12-11-Abbott-increases-quarterly-dividend-for-55th-consecutive-year
-- https://investors.generalmills.com/press-releases/press-release-details/2026/General-Mills-Quarterly-Dividend-Declared-183fb67d5/default.aspx
-- https://investors.thecloroxcompany.com/news/news-details/2026/Clorox-Declares-Regular-Quarterly-Dividend-of-1-25-Per-Share-553801cb4/default.aspx
-- https://investor.hormelfoods.com/news-and-events/news/news-details/2026/Hormel-Foods-Corporation-Announces-Increase-to-Quarterly-Dividend-Marking-61st-Consecutive-Year-with-a-Quarterly-Increase/default.aspx
-- https://newsroom.edison.com/releases/edison-international-raises-common-stock-dividend-6-23rd-consecutive-annual-increase
-- https://www.conagrabrands.com/news-room/news-conagra-brands-announces-quarterly-dividend-payment-prn-122977
-- https://www.investor.kimberly-clark.com/news-releases/news-release-details/kimberly-clark-declares-quarterly-dividend-72
-- https://investor.crowncastle.com/news-releases/news-release-details/crown-castle-declares-quarterly-common-stock-dividend-53

WITH seed(ticker, announcement_date, ex_date, record_date, payment_date,
          dividend_per_share, currency, frequency, source, source_document_url) AS (
  VALUES
    ('GIS', DATE '2026-11-16', NULL::date, DATE '2027-01-11', DATE '2027-02-01',
     0.61::numeric, 'USD', 'quarterly',
     'General Mills official quarterly dividend declaration · 16.11.2026',
     'https://investors.generalmills.com/press-releases/press-release-details/2026/General-Mills-Quarterly-Dividend-Declared-183fb67d5/default.aspx'),
    ('CLX', DATE '2026-11-17', NULL::date, DATE '2027-01-27', DATE '2027-02-12',
     1.25::numeric, 'USD', 'quarterly',
     'The Clorox Company official quarterly dividend declaration · 17.11.2026',
     'https://investors.thecloroxcompany.com/news/news-details/2026/Clorox-Declares-Regular-Quarterly-Dividend-of-1-25-Per-Share-553801cb4/default.aspx'),
    ('HRL', DATE '2026-11-23', NULL::date, DATE '2027-01-11', DATE '2027-02-16',
     0.295::numeric, 'USD', 'quarterly',
     'Hormel Foods official quarterly dividend increase and declaration · 23.11.2026',
     'https://investor.hormelfoods.com/news-and-events/news/news-details/2026/Hormel-Foods-Corporation-Announces-Increase-to-Quarterly-Dividend-Marking-61st-Consecutive-Year-with-a-Quarterly-Increase/default.aspx'),
    ('EIX', DATE '2026-12-10', NULL::date, DATE '2027-01-07', DATE '2027-01-31',
     0.93::numeric, 'USD', 'quarterly',
     'Edison International official quarterly dividend declaration · 10.12.2026',
     'https://newsroom.edison.com/releases/edison-international-raises-common-stock-dividend-6-23rd-consecutive-annual-increase'),
    ('CAG', DATE '2026-12-17', NULL::date, DATE '2027-01-26', DATE '2027-03-03',
     0.175::numeric, 'USD', 'quarterly',
     'Conagra Brands official quarterly dividend payment announcement · 17.12.2026',
     'https://www.conagrabrands.com/news-room/news-conagra-brands-announces-quarterly-dividend-payment-prn-122977'),
    ('KMB', DATE '2026-11-11', NULL::date, DATE '2026-12-04', DATE '2027-01-05',
     1.28::numeric, 'USD', 'quarterly',
     'Kimberly-Clark official quarterly dividend declaration · 11.11.2026',
     'https://www.investor.kimberly-clark.com/news-releases/news-release-details/kimberly-clark-declares-quarterly-dividend-72'),
    ('CCI', DATE '2026-11-05', DATE '2026-12-15', DATE '2026-12-15', DATE '2026-12-31',
     1.0625::numeric, 'USD', 'quarterly',
     'Crown Castle official quarterly common stock dividend declaration · 05.11.2026',
     'https://investor.crowncastle.com/news-releases/news-release-details/crown-castle-declares-quarterly-common-stock-dividend-53'),
    ('GD', DATE '2026-12-02', NULL::date, DATE '2027-01-15', DATE '2027-02-05',
     1.59::numeric, 'USD', 'quarterly',
     'General Dynamics official dividend declaration · 02.12.2026',
     'https://www.gd.com/news/press-release/general-dynamics-board-declares-dividend/'),
    ('ABT', DATE '2026-12-11', NULL::date, DATE '2027-01-15', DATE '2027-02-16',
     0.67::numeric, 'USD', 'quarterly',
     'Abbott official dividend increase and declaration · 11.12.2026',
     'https://abbott.mediaroom.com/2026-12-11-Abbott-increases-quarterly-dividend-for-55th-consecutive-year')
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
 AND s.currency = d.currency
 AND upper(s.exchange) IN ('NYSE', 'NASDAQ')
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active = true
 AND ps.mapping_status = 'verified'
ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING;
