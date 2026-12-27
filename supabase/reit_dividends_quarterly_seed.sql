-- Dividendenpilot quarterly REIT dividend seed (2026-12-27 snapshot)
-- Contains 29 quarterly dividend aggregates for O, ADC, REG, FRT, BXP and UDR.
-- UDR aggregates Q2/Q3 2026 three monthly installments per quarter.
-- Idempotent: existing company_id + period_end rows are skipped.
-- Monthly payment rows are maintained separately in reit_dividends_monthly_seed.sql.

insert into public.reit_dividends
  (company_id, period_start, period_end, dividend_per_share, currency,
   payment_frequency, source, source_document_url, reported_at)
select
  v.company_id, v.period_start, v.period_end, v.dividend_per_share, v.currency,
  v.payment_frequency, v.source, v.source_document_url, v.reported_at
from (values
  ('0102952e-e819-4051-91c4-3e102f6f3a80'::uuid, '2025-07-01'::date, '2025-09-30'::date, '1.130000'::numeric, 'USD', 'quarterly', 'Federal Realty Q3 2025 common dividend', 'https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-third-quarter-2025', '2025-10-31'::date),
  ('0102952e-e819-4051-91c4-3e102f6f3a80'::uuid, '2025-10-01'::date, '2025-12-31'::date, '1.130000'::numeric, 'USD', 'quarterly', 'Federal Realty Q4 2025 common dividend', 'https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-fourth-quarter-and-full', '2026-02-12'::date),
  ('0102952e-e819-4051-91c4-3e102f6f3a80'::uuid, '2026-01-01'::date, '2026-03-31'::date, '1.130000'::numeric, 'USD', 'quarterly', 'Federal Realty Q1 2026 common dividend', 'https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-first-quarter-2026', '2026-05-01'::date),
  ('0102952e-e819-4051-91c4-3e102f6f3a80'::uuid, '2026-04-01'::date, '2026-06-30'::date, '1.160000'::numeric, 'USD', 'quarterly', 'Federal Realty Q2 2026 common dividend', 'https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-second-quarter-2026', '2026-07-31'::date),
  ('0102952e-e819-4051-91c4-3e102f6f3a80'::uuid, '2026-07-01'::date, '2026-09-30'::date, '1.160000'::numeric, 'USD', 'quarterly', 'Federal Realty Q3 2026 common dividend', 'https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter', '2026-10-30'::date),
  ('8201d8ee-2eed-4816-a695-18877426a85d'::uuid, '2025-07-01'::date, '2025-09-30'::date, '0.768000'::numeric, 'USD', 'monthly', 'Agree Realty Q3 2025 declared dividends', 'https://investors.agreerealty.com/press-releases/press-releases-details/2025/Agree-Realty-Corporation-Reports-Third-Quarter-2025-Results/', '2025-10-21'::date),
  ('8201d8ee-2eed-4816-a695-18877426a85d'::uuid, '2025-10-01'::date, '2025-12-31'::date, '0.786000'::numeric, 'USD', 'monthly', 'Agree Realty Q4 2025 declared dividends', 'https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Fourth-Quarter-and-Full-Year-2025-Results/default.aspx', '2026-02-10'::date),
  ('8201d8ee-2eed-4816-a695-18877426a85d'::uuid, '2026-01-01'::date, '2026-03-31'::date, '0.786000'::numeric, 'USD', 'monthly', 'Agree Realty Q1 2026 declared dividends', 'https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-First-Quarter-2026-Results/default.aspx', '2026-04-21'::date),
  ('8201d8ee-2eed-4816-a695-18877426a85d'::uuid, '2026-04-01'::date, '2026-06-30'::date, '0.801000'::numeric, 'USD', 'monthly', 'Agree Realty Q2 2026 declared dividends', 'https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Second-Quarter-2026-Results/default.aspx', '2026-07-30'::date),
  ('8201d8ee-2eed-4816-a695-18877426a85d'::uuid, '2026-07-01'::date, '2026-09-30'::date, '0.801000'::numeric, 'USD', 'monthly', 'Agree Realty Q3 2026 declared dividends', 'https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Third-Quarter-2026-Results/default.aspx', '2026-10-20'::date),
  ('dcce7b31-d533-459a-864b-e44b8d818fc6'::uuid, '2025-07-01'::date, '2025-09-30'::date, '0.705000'::numeric, 'USD', 'quarterly', 'Regency Centers declared common dividend Aug 5 2025', 'https://www.sec.gov/Archives/edgar/data/910606/000095017025103559/reg-ex99_1.htm', '2025-08-06'::date),
  ('dcce7b31-d533-459a-864b-e44b8d818fc6'::uuid, '2025-10-01'::date, '2025-12-31'::date, '0.755000'::numeric, 'USD', 'quarterly', 'Regency Centers declared common dividend Oct 28 2025', 'https://investors.regencycenters.com/stock-information/dividends-splits', '2025-10-28'::date),
  ('dcce7b31-d533-459a-864b-e44b8d818fc6'::uuid, '2026-01-01'::date, '2026-03-31'::date, '0.755000'::numeric, 'USD', 'quarterly', 'Regency Centers declared common dividend Feb 4 2026', 'https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-reports-fourth-quarter-and-full-year-2025?rp=1782275079', '2026-02-04'::date),
  ('dcce7b31-d533-459a-864b-e44b8d818fc6'::uuid, '2026-04-01'::date, '2026-06-30'::date, '0.755000'::numeric, 'USD', 'quarterly', 'Regency Centers declared common dividend May 6 2026', 'https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-declares-quarterly-dividends-1', '2026-05-07'::date),
  ('dcce7b31-d533-459a-864b-e44b8d818fc6'::uuid, '2026-07-01'::date, '2026-09-30'::date, '0.755000'::numeric, 'USD', 'quarterly', 'Regency Centers declared common dividend Aug 5 2026', 'https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-declares-quarterly-dividends-2', '2026-08-06'::date),
  ('f7fd145c-95f1-49ab-a57e-dbc49839acc2'::uuid, '2025-10-01'::date, '2025-12-31'::date, '0.808500'::numeric, 'USD', 'monthly', 'Realty Income 2025 Annual Report', 'https://www.realtyincome.com/sites/realty-income/files/realty-income/investors/quartely-and-annual-result/2025-annual-report.pdf', '2026-02-25'::date),
  ('f7fd145c-95f1-49ab-a57e-dbc49839acc2'::uuid, '2026-01-01'::date, '2026-03-31'::date, '0.810000'::numeric, 'USD', 'monthly', 'Realty Income Q3 2026 10-Q', 'https://www.realtyincome.com/sites/realty-income/files/2026-11/realty-income-q3-2026-10q.pdf', '2026-11-02'::date),
  ('f7fd145c-95f1-49ab-a57e-dbc49839acc2'::uuid, '2026-04-01'::date, '2026-06-30'::date, '0.811500'::numeric, 'USD', 'monthly', 'Realty Income Q3 2026 10-Q', 'https://www.realtyincome.com/sites/realty-income/files/2026-11/realty-income-q3-2026-10q.pdf', '2026-11-02'::date),
  ('f7fd145c-95f1-49ab-a57e-dbc49839acc2'::uuid, '2026-07-01'::date, '2026-09-30'::date, '0.813000'::numeric, 'USD', 'monthly', 'Realty Income Q3 2026 10-Q', 'https://www.realtyincome.com/sites/realty-income/files/2026-11/realty-income-q3-2026-10q.pdf', '2026-11-02'::date),

  ('4d9a5bfe-8883-4b7e-abd9-f06298c66a67'::uuid, '2025-07-01'::date, '2025-09-30'::date, '0.700000'::numeric, 'USD', 'quarterly', 'BXP declared Q3 2025 regular dividend – record date 2025-09-30', 'https://bostonproperties.gcs-web.com/stock-information/dividend-history', '2025-09-08'::date),
  ('4d9a5bfe-8883-4b7e-abd9-f06298c66a67'::uuid, '2025-10-01'::date, '2025-12-31'::date, '0.700000'::numeric, 'USD', 'quarterly', 'BXP declared Q4 2025 regular dividend – record date 2025-12-31', 'https://bostonproperties.gcs-web.com/stock-information/dividend-history', '2025-12-18'::date),
  ('4d9a5bfe-8883-4b7e-abd9-f06298c66a67'::uuid, '2026-01-01'::date, '2026-03-31'::date, '0.700000'::numeric, 'USD', 'quarterly', 'BXP declared Q1 2026 regular dividend – record date 2026-03-31', 'https://bostonproperties.gcs-web.com/stock-information/dividend-history', '2026-03-18'::date),
  ('4d9a5bfe-8883-4b7e-abd9-f06298c66a67'::uuid, '2026-04-01'::date, '2026-06-30'::date, '0.700000'::numeric, 'USD', 'quarterly', 'BXP declared Q2 2026 regular dividend – record date 2026-06-30', 'https://bostonproperties.gcs-web.com/stock-information/dividend-history', '2026-06-17'::date),
  ('4d9a5bfe-8883-4b7e-abd9-f06298c66a67'::uuid, '2026-07-01'::date, '2026-09-30'::date, '0.700000'::numeric, 'USD', 'quarterly', 'BXP declared Q3 2026 regular dividend – record date 2026-09-30', 'https://bostonproperties.gcs-web.com/stock-information/dividend-history', '2026-09-16'::date),
  ('199fc86a-0903-4cdc-b775-52901f8e99ee'::uuid, '2025-07-01'::date, '2025-09-30'::date, '0.430000'::numeric, 'USD', 'quarterly', 'UDR declared Q3 2025 quarterly common dividend', 'https://www.nasdaq.com/press-release/udr-declares-quarterly-dividends-2025-09-18', '2025-09-18'::date),
  ('199fc86a-0903-4cdc-b775-52901f8e99ee'::uuid, '2025-10-01'::date, '2025-12-31'::date, '0.430000'::numeric, 'USD', 'quarterly', 'UDR Q4 2025 quarterly common dividend', 'https://www.sec.gov/Archives/edgar/data/74208/000007420826000009/udr-20260209xex99d1.htm', '2026-02-09'::date),
  ('199fc86a-0903-4cdc-b775-52901f8e99ee'::uuid, '2026-01-01'::date, '2026-03-31'::date, '0.435000'::numeric, 'USD', 'quarterly', 'UDR Q1 2026 quarterly common dividend', 'https://www.sec.gov/Archives/edgar/data/74208/000007420826000045/udr-20260429xex99d1.htm', '2026-04-29'::date),
  ('199fc86a-0903-4cdc-b775-52901f8e99ee'::uuid, '2026-04-01'::date, '2026-06-30'::date, '0.435000'::numeric, 'USD', 'monthly', 'UDR Q2 2026 aggregate of three monthly common dividends at USD 0.145', 'https://www.sec.gov/Archives/edgar/data/74208/000007420826000045/udr-20260429xex99d1.htm', '2026-04-29'::date),
  ('199fc86a-0903-4cdc-b775-52901f8e99ee'::uuid, '2026-07-01'::date, '2026-09-30'::date, '0.435000'::numeric, 'USD', 'monthly', 'UDR Q3 2026 aggregate of three monthly common dividends at USD 0.145', 'https://www.sec.gov/Archives/edgar/data/74208/000007420826000084/udr-ex99d1.htm', '2026-11-02'::date)
) as v(company_id, period_start, period_end, dividend_per_share, currency,
       payment_frequency, source, source_document_url, reported_at)
where not exists (
  select 1 from public.reit_dividends existing
  where existing.company_id = v.company_id
    and existing.period_end = v.period_end
);

-- Expected result on the current database: zero inserted rows, 29 total rows.
