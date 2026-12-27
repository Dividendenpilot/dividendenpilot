-- Dividendenpilot REIT dividend seed – Agree Realty (ADC), FCPT and EPR Properties
-- Created: 2026-12-27
-- Verified against Agree Realty's Q3 2025, Q4 2025, Q1 2026, Q2 2026 and Q3 2026 releases.
-- Includes 15 monthly payments (Jul 2025–Sep 2026) for ADC and EPR; quarterly aggregates are stored separately.
-- Idempotent: existing company_id + payment_month / period_end rows are skipped.

insert into public.reit_dividend_payments
  (company_id, payment_month, dividend_per_share, currency, source, source_document_url)
select '8201d8ee-2eed-4816-a695-18877426a85d'::uuid, v.payment_month::date, v.dividend_per_share::numeric,
       'USD', v.source, v.source_document_url
from (values
  ('2025-07-01','0.256','Agree Realty Q3 2025 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2025/Agree-Realty-Corporation-Reports-Third-Quarter-2025-Results/'),
  ('2025-08-01','0.256','Agree Realty Q3 2025 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2025/Agree-Realty-Corporation-Reports-Third-Quarter-2025-Results/'),
  ('2025-09-01','0.256','Agree Realty Q3 2025 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2025/Agree-Realty-Corporation-Reports-Third-Quarter-2025-Results/'),
  ('2025-10-01','0.262','Agree Realty Q4 2025 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Fourth-Quarter-and-Full-Year-2025-Results/default.aspx'),
  ('2025-11-01','0.262','Agree Realty Q4 2025 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Fourth-Quarter-and-Full-Year-2025-Results/default.aspx'),
  ('2025-12-01','0.262','Agree Realty Q4 2025 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Fourth-Quarter-and-Full-Year-2025-Results/default.aspx'),
  ('2026-01-01','0.262','Agree Realty Q1 2026 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-First-Quarter-2026-Results/default.aspx'),
  ('2026-02-01','0.262','Agree Realty Q1 2026 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-First-Quarter-2026-Results/default.aspx'),
  ('2026-03-01','0.262','Agree Realty Q1 2026 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-First-Quarter-2026-Results/default.aspx'),
  ('2026-04-01','0.267','Agree Realty Q2 2026 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Second-Quarter-2026-Results/default.aspx'),
  ('2026-05-01','0.267','Agree Realty Q2 2026 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Second-Quarter-2026-Results/default.aspx'),
  ('2026-06-01','0.267','Agree Realty Q2 2026 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Second-Quarter-2026-Results/default.aspx'),
  ('2026-07-01','0.267','Agree Realty Q3 2026 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Third-Quarter-2026-Results/default.aspx'),
  ('2026-08-01','0.267','Agree Realty Q3 2026 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Third-Quarter-2026-Results/default.aspx'),
  ('2026-09-01','0.267','Agree Realty Q3 2026 declared monthly dividend','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Third-Quarter-2026-Results/default.aspx')
) as v(payment_month, dividend_per_share, source, source_document_url)
where not exists (
  select 1 from public.reit_dividend_payments existing
  where existing.company_id = '8201d8ee-2eed-4816-a695-18877426a85d'::uuid
    and existing.payment_month = v.payment_month::date
);

insert into public.reit_dividends
  (company_id, period_start, period_end, dividend_per_share, currency,
   payment_frequency, source, source_document_url, reported_at)
select '8201d8ee-2eed-4816-a695-18877426a85d'::uuid, v.period_start::date, v.period_end::date, v.dividend_per_share::numeric,
       'USD', 'monthly', v.source, v.source_document_url, v.reported_at::date
from (values
  ('2025-07-01','2025-09-30','0.768','Agree Realty Q3 2025 declared dividends','https://investors.agreerealty.com/press-releases/press-releases-details/2025/Agree-Realty-Corporation-Reports-Third-Quarter-2025-Results/','2025-10-21'),
  ('2025-10-01','2025-12-31','0.786','Agree Realty Q4 2025 declared dividends','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Fourth-Quarter-and-Full-Year-2025-Results/default.aspx','2026-02-10'),
  ('2026-01-01','2026-03-31','0.786','Agree Realty Q1 2026 declared dividends','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-First-Quarter-2026-Results/default.aspx','2026-04-21'),
  ('2026-04-01','2026-06-30','0.801','Agree Realty Q2 2026 declared dividends','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Second-Quarter-2026-Results/default.aspx','2026-07-30'),
  ('2026-07-01','2026-09-30','0.801','Agree Realty Q3 2026 declared dividends','https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Third-Quarter-2026-Results/default.aspx','2026-10-20')
) as v(period_start, period_end, dividend_per_share, source, source_document_url, reported_at)
where not exists (
  select 1 from public.reit_dividends existing
  where existing.company_id = '8201d8ee-2eed-4816-a695-18877426a85d'::uuid
    and existing.period_end = v.period_end::date
);

-- FCPT transition to monthly distributions in Q3 2026 (three payments at USD 0.1222).
insert into public.reit_dividend_payments
  (company_id, payment_month, dividend_per_share, currency, source, source_document_url)
select v.company_id, v.payment_month, v.dividend_per_share, 'USD', v.source, v.source_document_url
from (values
  ('1f2df433-b4a6-45f2-9bf4-f61fb1715a58'::uuid, '2026-07-01'::date, '.1222'::numeric, 'USD', 'FCPT Q3 2026 declared July 2026 monthly dividend', 'https://www.sec.gov/Archives/edgar/data/1650132/000119312526324153/fcpt-ex99_1.htm'),
  ('1f2df433-b4a6-45f2-9bf4-f61fb1715a58'::uuid, '2026-08-01'::date, '.1222'::numeric, 'USD', 'FCPT Q3 2026 declared August 2026 monthly dividend', 'https://www.sec.gov/Archives/edgar/data/1650132/000119312526324153/fcpt-ex99_1.htm'),
  ('1f2df433-b4a6-45f2-9bf4-f61fb1715a58'::uuid, '2026-09-01'::date, '.1222'::numeric, 'USD', 'FCPT Q3 2026 declared September 2026 monthly dividend', 'https://www.sec.gov/Archives/edgar/data/1650132/000119312526324153/fcpt-ex99_1.htm')
) as v(company_id, payment_month, dividend_per_share, source, source_document_url)
where not exists (
  select 1 from public.reit_dividend_payments existing
  where existing.company_id=v.company_id and existing.payment_month=v.payment_month
);

-- Expected result on the current database: zero inserted rows,
-- O/ADC monthly history plus three FCPT monthly payments remain stored.


-- EPR Properties individual common-share cash distributions, July 2025–September 2026.
-- These are monthly payments, not quarterly aggregates; quarterly declared totals are stored in reit_dividends.
insert into public.reit_dividend_payments
  (company_id, payment_month, dividend_per_share, currency, source, source_document_url)
select v.company_id, v.payment_month, v.dividend_per_share, 'USD', v.source, v.source_document_url
from (values
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2025-07-01'::date, '0.295000'::numeric, 'USD', 'EPR 2025 distribution paid July 15; annual tax distribution schedule', 'https://investors.eprkc.com/news/detail/594/epr-properties-announces-tax-status-of-2025-distributions'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2025-08-01'::date, '0.295000'::numeric, 'USD', 'EPR 2025 distribution paid August 15; annual tax distribution schedule', 'https://investors.eprkc.com/news/detail/594/epr-properties-announces-tax-status-of-2025-distributions'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2025-09-01'::date, '0.295000'::numeric, 'USD', 'EPR 2025 distribution paid September 15; annual tax distribution schedule', 'https://investors.eprkc.com/news/detail/594/epr-properties-announces-tax-status-of-2025-distributions'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2025-10-01'::date, '0.295000'::numeric, 'USD', 'EPR 2025 distribution paid October 15; annual tax distribution schedule', 'https://investors.eprkc.com/news/detail/594/epr-properties-announces-tax-status-of-2025-distributions'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2025-11-01'::date, '0.295000'::numeric, 'USD', 'EPR 2025 distribution paid November 17; annual tax distribution schedule', 'https://investors.eprkc.com/news/detail/594/epr-properties-announces-tax-status-of-2025-distributions'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2025-12-01'::date, '0.295000'::numeric, 'USD', 'EPR 2025 distribution paid December 15; annual tax distribution schedule', 'https://investors.eprkc.com/news/detail/594/epr-properties-announces-tax-status-of-2025-distributions'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2026-01-01'::date, '0.295000'::numeric, 'USD', 'EPR 2026 distribution paid January 15; official dividend announcement', 'https://investors.eprkc.com/news/detail/444/epr-properties-declares-monthly-dividend-for-common-shareholders-and-quarterly-dividends-for-preferred-shareholders'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2026-02-01'::date, '0.295000'::numeric, 'USD', 'EPR 2026 distribution paid February 17; official dividend announcement', 'https://investors.eprkc.com/news/detail/593/epr-properties-declares-monthly-dividend-for-common-shareholders'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2026-03-01'::date, '0.295000'::numeric, 'USD', 'EPR 2026 distribution paid March 16; official dividend announcement', 'https://investors.eprkc.com/news/detail/595/epr-properties-declares-monthly-dividend-for-common-shareholders'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2026-04-01'::date, '0.310000'::numeric, 'USD', 'EPR 2026 distribution paid April 15; official dividend history', 'https://investors.eprkc.com/stock-information/dividends'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2026-05-01'::date, '0.310000'::numeric, 'USD', 'EPR 2026 distribution paid May 15; official dividend history', 'https://investors.eprkc.com/stock-information/dividends'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2026-06-01'::date, '0.310000'::numeric, 'USD', 'EPR 2026 distribution paid June 15; official dividend history', 'https://investors.eprkc.com/stock-information/dividends'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2026-07-01'::date, '0.310000'::numeric, 'USD', 'EPR 2026 distribution paid July 15; official dividend history', 'https://investors.eprkc.com/stock-information/dividends'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2026-08-01'::date, '0.310000'::numeric, 'USD', 'EPR 2026 distribution paid August 17; official dividend history', 'https://investors.eprkc.com/stock-information/dividends'),
  ('5e077c22-c666-47c9-a5ca-a3ed910ba975'::uuid, '2026-09-01'::date, '0.310000'::numeric, 'USD', 'EPR 2026 distribution paid September 15; official dividend history', 'https://investors.eprkc.com/stock-information/dividends')
) as v(company_id, payment_month, dividend_per_share, source, source_document_url)
where not exists (
  select 1 from public.reit_dividend_payments existing
  where existing.company_id=v.company_id and existing.payment_month=v.payment_month
);

