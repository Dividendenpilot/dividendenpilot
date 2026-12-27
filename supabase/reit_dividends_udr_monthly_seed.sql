-- Dividendenpilot monthly REIT dividend seed – UDR, July–December 2026.
-- Source: UDR Q1 2026 and Q3 2026 official SEC earnings releases.
-- Monthly rate USD 0.145; Q2/Q3 aggregates remain in reit_dividends_quarterly_seed.sql.
-- Dates represent record months; idempotent on company_id + payment_month.

insert into public.reit_dividend_payments
  (company_id, payment_month, dividend_per_share, currency, source, source_document_url)
select '199fc86a-0903-4cdc-b775-52901f8e99ee'::uuid, v.payment_month::date, v.dividend_per_share::numeric,
       'USD', v.source, v.source_document_url
from (values
  ('2026-07-01','0.145','UDR Q2 2026 monthly common dividend; record date July 17, payable July 31','https://www.sec.gov/Archives/edgar/data/74208/000007420826000045/udr-20260429xex99d1.htm'),
  ('2026-08-01','0.145','UDR Q2 2026 monthly common dividend; record date August 17, payable August 31','https://www.sec.gov/Archives/edgar/data/74208/000007420826000045/udr-20260429xex99d1.htm'),
  ('2026-09-01','0.145','UDR Q2 2026 monthly common dividend; record date September 15, payable September 30','https://www.sec.gov/Archives/edgar/data/74208/000007420826000045/udr-20260429xex99d1.htm'),
  ('2026-10-01','0.145','UDR Q3 2026 monthly common dividend; record date October 19, payable November 2','https://www.sec.gov/Archives/edgar/data/74208/000007420826000084/udr-ex99d1.htm'),
  ('2026-11-01','0.145','UDR Q3 2026 monthly common dividend; record date November 16, payable November 30','https://www.sec.gov/Archives/edgar/data/74208/000007420826000084/udr-ex99d1.htm'),
  ('2026-12-01','0.145','UDR Q3 2026 monthly common dividend; record date December 15, payable December 31','https://www.sec.gov/Archives/edgar/data/74208/000007420826000084/udr-ex99d1.htm')
) as v(payment_month, dividend_per_share, source, source_document_url)
where not exists (
  select 1 from public.reit_dividend_payments existing
  where existing.company_id = '199fc86a-0903-4cdc-b775-52901f8e99ee'::uuid
    and existing.payment_month = v.payment_month::date
);

-- Expected current total after import: 45 monthly REIT payment rows.
