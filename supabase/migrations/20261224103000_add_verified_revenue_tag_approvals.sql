-- Company-specific approval for a standardized SEC revenue tag where the
-- generic revenue view does not yet include the issuer's reporting pattern.
create table if not exists public.company_revenue_tag_approvals (
  company_id uuid not null references public.companies(id) on delete cascade,
  fact_tag text not null,
  metric_label text not null,
  approval_reason text not null,
  source_url text not null check (source_url ~ '^https://'),
  approved_at timestamptz not null default now(),
  primary key (company_id, fact_tag)
);

alter table public.company_revenue_tag_approvals enable row level security;
revoke all on table public.company_revenue_tag_approvals from public, anon, authenticated;
grant select, insert, update, delete on table public.company_revenue_tag_approvals to service_role;

insert into public.company_revenue_tag_approvals
  (company_id, fact_tag, metric_label, approval_reason, source_url)
select
  c.id,
  'RevenueFromContractWithCustomerIncludingAssessedTax',
  'Umsatz aus Kundenverträgen (einschließlich erhobener Steuern)',
  case s.ticker
    when 'SJM' then 'Aktuelle 10-Q/10-K-Fakten umfassen das konsolidierte Umsatzvolumen (z. B. 4,5025 Mrd. USD für die sechs Monate bis 31.10.2026 und 2,2832 Mrd. USD für das Quartal). Der ältere SalesRevenueGoodsNet-Tag ist deprecated und wird nicht als aktuelle Quelle bevorzugt.'
    when 'VLO' then 'Aktuelle 10-Q-Fakten umfassen den konsolidierten Umsatz (z. B. 122,955 Mrd. USD YTD bis 30.09.2026 und 46,098 Mrd. USD für das Quartal). Der historische RefiningAndMarketingRevenue-Tag ist deprecated und wird nicht verwendet.'
  end,
  case s.ticker
    when 'SJM' then 'https://data.sec.gov/api/xbrl/companyfacts/CIK0000091419.json'
    when 'VLO' then 'https://data.sec.gov/api/xbrl/companyfacts/CIK0001035002.json'
  end
from public.securities s
join public.companies c on c.id=s.company_id
where s.ticker in ('SJM','VLO') and s.active=true
on conflict (company_id, fact_tag) do update
set metric_label=excluded.metric_label,
    approval_reason=excluded.approval_reason,
    source_url=excluded.source_url,
    approved_at=now();

create or replace view public.company_fundamental_quarters
with (security_invoker = true)
as
WITH ranked AS (
         SELECT cf.id,
            cf.company_id,
            c.name AS company_name,
            c.sec_cik,
            cf.taxonomy,
            cf.fact_tag,
            cf.label,
            cf.unit,
            cf.period_start,
            cf.period_end,
            cf.fact_value,
            cf.fiscal_year,
            cf.fiscal_period,
            cf.form,
            cf.filed,
            cf.accession_number,
            cf.fetched_at,
            row_number() OVER (PARTITION BY cf.company_id, cf.taxonomy, cf.fact_tag, cf.unit, cf.period_start_key, cf.period_end ORDER BY cf.filed DESC NULLS LAST, cf.fetched_at DESC, cf.id DESC) AS version_rank
           FROM company_facts cf
             JOIN companies c ON c.id = cf.company_id
          WHERE (cf.fact_tag = ANY (ARRAY['Revenues'::text, 'RevenueFromContractWithCustomerExcludingAssessedTax'::text, 'RevenueFromContractWithCustomerIncludingAssessedTax'::text, 'SalesRevenueNet'::text, 'NetIncomeLoss'::text, 'NetCashProvidedByUsedInOperatingActivities'::text, 'NetCashProvidedByUsedInInvestingActivities'::text, 'ProfitLoss'::text, 'ProfitLossAttributableToOwnersOfParent'::text, 'CashFlowsFromUsedInOperatingActivities'::text, 'CashFlowsFromUsedInInvestingActivities'::text, 'Revenue'::text, 'RevenueFromContractsWithCustomers'::text])) AND cf.period_start IS NOT NULL
        ), clean AS (
         SELECT ranked.id,
            ranked.company_id,
            ranked.company_name,
            ranked.sec_cik,
            ranked.taxonomy,
            ranked.fact_tag,
            ranked.label,
            ranked.unit,
            ranked.period_start,
            ranked.period_end,
            ranked.fact_value,
            ranked.fiscal_year,
            ranked.fiscal_period,
            ranked.form,
            ranked.filed,
            ranked.accession_number,
            ranked.fetched_at,
            ranked.version_rank
           FROM ranked
          WHERE ranked.version_rank = 1
        ), direct_quarters AS (
         SELECT clean.company_id,
            clean.company_name,
            clean.sec_cik,
            clean.taxonomy,
            clean.fact_tag,
            clean.label,
            clean.unit,
            clean.period_start AS quarter_start,
            clean.period_end AS quarter_end,
            clean.fact_value,
            clean.fiscal_year AS source_fiscal_year,
            clean.fiscal_period AS source_fiscal_period,
            clean.form AS source_form,
            clean.filed AS source_filed,
            clean.accession_number AS source_accession_number,
                CASE
                    WHEN (clean.period_end - clean.period_start + 1) >= 350 AND (clean.period_end - clean.period_start + 1) <= 380 THEN 'reported_annual'::text
                    ELSE 'reported_quarter'::text
                END AS calculation_method
           FROM clean
          WHERE (clean.period_end - clean.period_start + 1) >= 70 AND (clean.period_end - clean.period_start + 1) <= 110 OR (clean.period_end - clean.period_start + 1) >= 350 AND (clean.period_end - clean.period_start + 1) <= 380
        ), sequenced AS (
         SELECT clean.id,
            clean.company_id,
            clean.company_name,
            clean.sec_cik,
            clean.taxonomy,
            clean.fact_tag,
            clean.label,
            clean.unit,
            clean.period_start,
            clean.period_end,
            clean.fact_value,
            clean.fiscal_year,
            clean.fiscal_period,
            clean.form,
            clean.filed,
            clean.accession_number,
            clean.fetched_at,
            clean.version_rank,
            lag(clean.fact_value) OVER (PARTITION BY clean.company_id, clean.taxonomy, clean.fact_tag, clean.unit, clean.period_start ORDER BY clean.period_end) AS previous_value,
            lag(clean.period_end) OVER (PARTITION BY clean.company_id, clean.taxonomy, clean.fact_tag, clean.unit, clean.period_start ORDER BY clean.period_end) AS previous_end
           FROM clean
        ), derived_quarters AS (
         SELECT sequenced.company_id,
            sequenced.company_name,
            sequenced.sec_cik,
            sequenced.taxonomy,
            sequenced.fact_tag,
            sequenced.label,
            sequenced.unit,
            sequenced.previous_end + 1 AS quarter_start,
            sequenced.period_end AS quarter_end,
            sequenced.fact_value - sequenced.previous_value AS fact_value,
            sequenced.fiscal_year AS source_fiscal_year,
            sequenced.fiscal_period AS source_fiscal_period,
            sequenced.form AS source_form,
            sequenced.filed AS source_filed,
            sequenced.accession_number AS source_accession_number,
            'derived_from_ytd'::text AS calculation_method
           FROM sequenced
          WHERE sequenced.previous_end IS NOT NULL AND (sequenced.period_end - sequenced.previous_end) >= 70 AND (sequenced.period_end - sequenced.previous_end) <= 110 AND (sequenced.period_end - sequenced.period_start + 1) > 110
        ), all_quarters AS (
         SELECT direct_quarters.company_id,
            direct_quarters.company_name,
            direct_quarters.sec_cik,
            direct_quarters.taxonomy,
            direct_quarters.fact_tag,
            direct_quarters.label,
            direct_quarters.unit,
            direct_quarters.quarter_start,
            direct_quarters.quarter_end,
            direct_quarters.fact_value,
            direct_quarters.source_fiscal_year,
            direct_quarters.source_fiscal_period,
            direct_quarters.source_form,
            direct_quarters.source_filed,
            direct_quarters.source_accession_number,
            direct_quarters.calculation_method
           FROM direct_quarters
        UNION ALL
         SELECT d.company_id,
            d.company_name,
            d.sec_cik,
            d.taxonomy,
            d.fact_tag,
            d.label,
            d.unit,
            d.quarter_start,
            d.quarter_end,
            d.fact_value,
            d.source_fiscal_year,
            d.source_fiscal_period,
            d.source_form,
            d.source_filed,
            d.source_accession_number,
            d.calculation_method
           FROM derived_quarters d
          WHERE NOT (EXISTS ( SELECT 1
                   FROM direct_quarters q
                  WHERE q.company_id = d.company_id AND q.taxonomy = d.taxonomy AND q.fact_tag = d.fact_tag AND q.unit = d.unit AND q.quarter_start = d.quarter_start AND q.quarter_end = d.quarter_end))
        )
 SELECT company_id,
    company_name,
    sec_cik,
    taxonomy,
    fact_tag,
    label,
    unit,
    quarter_start,
    quarter_end,
    fact_value,
    source_fiscal_year,
    source_fiscal_period,
    source_form,
    source_filed,
    source_accession_number,
    calculation_method
   FROM all_quarters;;

create or replace view public.company_revenue_quarters
with (security_invoker = true)
as
WITH candidates AS (
         SELECT q.company_id,
            q.company_name,
            q.sec_cik,
            q.fact_tag,
            q.label,
            q.unit,
            q.quarter_start,
            q.quarter_end,
            q.fact_value,
            q.calculation_method,
            q.source_fiscal_year,
            q.source_fiscal_period,
            q.source_form,
            q.source_filed,
            q.source_accession_number,
                CASE q.fact_tag
                    WHEN 'RevenueFromContractWithCustomerExcludingAssessedTax'::text THEN 1
                    WHEN 'Revenues'::text THEN 2
                    WHEN 'SalesRevenueNet'::text THEN 3
                    WHEN 'RevenueFromContractsWithCustomers'::text THEN 4
                    WHEN 'Revenue'::text THEN 5
                    WHEN 'RevenueFromContractWithCustomerIncludingAssessedTax'::text THEN 6
                    ELSE 99
                END AS tag_priority
           FROM company_fundamental_quarters q
          WHERE (q.fact_tag = ANY (ARRAY['RevenueFromContractWithCustomerExcludingAssessedTax'::text, 'Revenues'::text, 'SalesRevenueNet'::text, 'RevenueFromContractsWithCustomers'::text, 'Revenue'::text]) OR EXISTS ( SELECT 1 FROM company_revenue_tag_approvals a WHERE a.company_id = q.company_id AND a.fact_tag = q.fact_tag))
        ), audited AS (
         SELECT candidates.company_id,
            candidates.company_name,
            candidates.sec_cik,
            candidates.fact_tag,
            candidates.label,
            candidates.unit,
            candidates.quarter_start,
            candidates.quarter_end,
            candidates.fact_value,
            candidates.calculation_method,
            candidates.source_fiscal_year,
            candidates.source_fiscal_period,
            candidates.source_form,
            candidates.source_filed,
            candidates.source_accession_number,
            candidates.tag_priority,
            count(*) OVER (PARTITION BY candidates.company_id, candidates.quarter_start, candidates.quarter_end, candidates.unit) AS source_tag_count,
            min(candidates.fact_value) OVER (PARTITION BY candidates.company_id, candidates.quarter_start, candidates.quarter_end, candidates.unit) AS minimum_reported_value,
            max(candidates.fact_value) OVER (PARTITION BY candidates.company_id, candidates.quarter_start, candidates.quarter_end, candidates.unit) AS maximum_reported_value,
            row_number() OVER (PARTITION BY candidates.company_id, candidates.quarter_start, candidates.quarter_end, candidates.unit ORDER BY candidates.tag_priority, candidates.source_filed DESC NULLS LAST) AS selection_rank
           FROM candidates
        )
 SELECT company_id,
    company_name,
    sec_cik,
    quarter_start,
    quarter_end,
    fact_value AS revenue_value,
    unit,
    fact_tag AS source_fact_tag,
    label AS source_label,
    calculation_method,
    source_fiscal_year,
    source_fiscal_period,
    source_form,
    source_filed,
    source_accession_number,
    source_tag_count,
    maximum_reported_value - minimum_reported_value AS alternate_tag_difference,
    maximum_reported_value <> minimum_reported_value AS has_accounting_basis_difference
   FROM audited
  WHERE selection_rank = 1;;
