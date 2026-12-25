-- Separate, issuer-approved banking metrics for FITB, GS and RF.
-- These are industry metrics and are deliberately NOT added to the generic
-- company revenue view or used to clear the generic revenue data-quality flag.

create table if not exists public.company_bank_metric_approvals (
  company_id uuid not null references public.companies(id) on delete cascade,
  fact_tag text not null,
  metric_code text not null check (
    metric_code in (
      'net_interest_income',
      'noninterest_income',
      'noninterest_expense',
      'credit_loss_provision',
      'net_income'
    )
  ),
  metric_label text not null,
  approval_reason text not null,
  source_url text not null check (source_url ~ '^https://'),
  approved_at timestamptz not null default now(),
  primary key (company_id, fact_tag),
  unique (company_id, metric_code)
);

alter table public.company_bank_metric_approvals enable row level security;
revoke all on table public.company_bank_metric_approvals from public, anon, authenticated;
grant select, insert, update, delete on table public.company_bank_metric_approvals to service_role;

insert into public.company_bank_metric_approvals
  (company_id,fact_tag,metric_code,metric_label,approval_reason,source_url)
select distinct
  c.id,
  metric.fact_tag,
  metric.metric_code,
  metric.metric_label,
  metric.approval_reason,
  case s.ticker
    when 'FITB' then 'https://ir.53.com/news/news-details/2026/Fifth-Third-Bancorp-Reports-Third-Quarter-2026-Earnings/default.aspx'
    when 'GS' then 'https://www.sec.gov/Archives/edgar/data/886982/'
    when 'RF' then 'https://ir.regions.com/news-events/press-releases/news-details/2026/Regions-Reports-Earnings-of-611-Million-and-EPS-of-0-71-in-3Q-2026/default.aspx'
  end
from public.securities s
join public.companies c on c.id=s.company_id
cross join (values
  (
    'InterestIncomeExpenseNet',
    'net_interest_income',
    'Nettozinsertrag',
    'Standardisierter US-GAAP-Wert für Nettozinsertrag (operativer Zinsertrag abzüglich Zinsaufwand).'
  ),
  (
    'NoninterestIncome',
    'noninterest_income',
    'Zinsunabhängige Erträge',
    'Standardisierter US-GAAP-Wert für Erträge außerhalb des Zinsgeschäfts.'
  ),
  (
    'NoninterestExpense',
    'noninterest_expense',
    'Zinsunabhängige Aufwendungen',
    'Standardisierter US-GAAP-Wert für Aufwendungen außerhalb des Zinsgeschäfts.'
  ),
  (
    'ProvisionForLoanLeaseAndOtherLosses',
    'credit_loss_provision',
    'Kredit- und sonstige Risikovorsorge',
    'Standardisierter US-GAAP-Aufwand für erwartete Verluste aus Krediten, Leasing und weiteren Forderungen.'
  ),
  (
    'NetIncomeLoss',
    'net_income',
    'Nettogewinn',
    'Standardisierter US-GAAP-Nettogewinn; wird zusätzlich zur bestehenden allgemeinen Fundamentalanalyse separat für den Bankkennzahlen-Block bereitgestellt.'
  )
) as metric(fact_tag,metric_code,metric_label,approval_reason)
where s.ticker in ('FITB','GS','RF')
  and s.exchange='NYSE'
  and s.active=true
on conflict (company_id,fact_tag) do update
set metric_code=excluded.metric_code,
    metric_label=excluded.metric_label,
    approval_reason=excluded.approval_reason,
    source_url=excluded.source_url,
    approved_at=now();

create or replace view public.company_bank_metric_quarters
with (security_invoker = true)
as
with ranked as (
  select
    f.id,
    f.company_id,
    c.name as company_name,
    c.sec_cik,
    s.ticker,
    f.taxonomy,
    f.fact_tag,
    a.metric_code,
    a.metric_label,
    f.label as source_label,
    f.unit,
    f.period_start,
    f.period_end,
    f.fact_value,
    f.fiscal_year,
    f.fiscal_period,
    f.form,
    f.filed,
    f.accession_number,
    row_number() over (
      partition by f.company_id,f.taxonomy,f.fact_tag,f.unit,
                   f.period_start_key,f.period_end
      order by f.filed desc nulls last,f.fetched_at desc,f.id desc
    ) as version_rank
  from public.company_facts f
  join public.company_bank_metric_approvals a
    on a.company_id=f.company_id and a.fact_tag=f.fact_tag
  join public.companies c on c.id=f.company_id
  join public.securities s on s.company_id=f.company_id
    and s.ticker in ('FITB','GS','RF')
    and s.exchange='NYSE'
    and s.active=true
  where f.taxonomy='us-gaap'
    and f.unit='USD'
    and f.period_start is not null
),
clean as (
  select * from ranked where version_rank=1
),
direct_quarters as (
  select
    company_id,company_name,sec_cik,ticker,taxonomy,fact_tag,
    metric_code,metric_label,source_label,unit,
    period_start as quarter_start,
    period_end as quarter_end,
    fact_value,
    fiscal_year as source_fiscal_year,
    fiscal_period as source_fiscal_period,
    form as source_form,
    filed as source_filed,
    accession_number as source_accession_number,
    case
      when (period_end-period_start+1) between 350 and 380
        then 'reported_annual'
      else 'reported_quarter'
    end as calculation_method
  from clean
  where (period_end-period_start+1) between 70 and 110
     or (period_end-period_start+1) between 350 and 380
),
sequenced as (
  select
    clean.*,
    lag(fact_value) over (
      partition by company_id,taxonomy,fact_tag,unit,period_start
      order by period_end
    ) as previous_value,
    lag(period_end) over (
      partition by company_id,taxonomy,fact_tag,unit,period_start
      order by period_end
    ) as previous_end
  from clean
),
derived_quarters as (
  select
    company_id,company_name,sec_cik,ticker,taxonomy,fact_tag,
    metric_code,metric_label,source_label,unit,
    previous_end+1 as quarter_start,
    period_end as quarter_end,
    fact_value-previous_value as fact_value,
    fiscal_year as source_fiscal_year,
    fiscal_period as source_fiscal_period,
    form as source_form,
    filed as source_filed,
    accession_number as source_accession_number,
    'derived_from_ytd'::text as calculation_method
  from sequenced
  where previous_end is not null
    and (period_end-previous_end) between 70 and 110
    and (period_end-period_start+1)>110
),
all_quarters as (
  select * from direct_quarters
  union all
  select d.*
  from derived_quarters d
  where not exists (
    select 1 from direct_quarters q
    where q.company_id=d.company_id
      and q.taxonomy=d.taxonomy
      and q.fact_tag=d.fact_tag
      and q.unit=d.unit
      and q.quarter_start=d.quarter_start
      and q.quarter_end=d.quarter_end
  )
),
reported_metrics as (
  select
    company_id,company_name,sec_cik,ticker,
    quarter_start,quarter_end,metric_code,metric_label,
    fact_value as metric_value,unit,calculation_method,
    fact_tag as source_fact_tags,
    source_form,source_filed,source_accession_number
  from all_quarters
),
derived_total_net_revenue as (
  select
    nii.company_id,nii.company_name,nii.sec_cik,nii.ticker,
    nii.quarter_start,nii.quarter_end,
    'total_net_revenue'::text as metric_code,
    'Gesamtertrag (Nettozinsertrag + zinsunabhängige Erträge)'::text as metric_label,
    nii.metric_value+fee.metric_value as metric_value,
    nii.unit,
    'derived_from_reported_components'::text as calculation_method,
    nii.source_fact_tags||' + '||fee.source_fact_tags as source_fact_tags,
    case when nii.source_form=fee.source_form then nii.source_form else '10-Q/10-K' end as source_form,
    greatest(nii.source_filed,fee.source_filed) as source_filed,
    nii.source_accession_number||' + '||fee.source_accession_number as source_accession_number
  from reported_metrics nii
  join reported_metrics fee
    on fee.company_id=nii.company_id
   and fee.quarter_start=nii.quarter_start
   and fee.quarter_end=nii.quarter_end
   and fee.metric_code='noninterest_income'
  where nii.metric_code='net_interest_income'
)
select * from reported_metrics
union all
select * from derived_total_net_revenue;

revoke all on table public.company_bank_metric_quarters from public, anon, authenticated;
grant select on table public.company_bank_metric_quarters to service_role;
