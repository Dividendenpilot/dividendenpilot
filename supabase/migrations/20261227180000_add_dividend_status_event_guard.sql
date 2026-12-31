-- Store issuer-confirmed dividend-policy events so a suspension or later reinstatement
-- can override stale SEC-derived annualized recurring dividend rates without mutating raw facts.
create table public.company_dividend_status_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  event_type text not null check (event_type in ('suspended','reinstated')),
  announcement_date date not null,
  effective_date date not null,
  source text not null,
  source_document_url text not null,
  created_at timestamptz not null default now(),
  unique (company_id,event_type,announcement_date)
);
create index company_dividend_status_events_latest_idx
  on public.company_dividend_status_events(company_id,effective_date desc,announcement_date desc);

-- This table lives in the exposed public schema but is backend-only.
-- RLS is defense in depth; only service_role receives table privileges below.
alter table public.company_dividend_status_events enable row level security;

revoke all on table public.company_dividend_status_events from public, anon, authenticated;
grant select,insert,update,delete on table public.company_dividend_status_events to service_role;

-- FMC Corporation suspended its regular quarterly dividend with immediate effect on Dec 21, 2026.
-- An active, verified MVP NYSE mapping is required; the event only changes the derived stock-finder yield.
insert into public.company_dividend_status_events
  (company_id,event_type,announcement_date,effective_date,source,source_document_url)
select distinct
  s.company_id,'suspended',date '2026-12-21',date '2026-12-21',
  'FMC Corporation Suspends Quarterly Dividend to Reinforce Liquidity · 21.12.2026',
  'https://investors.fmc.com/news/news-details/2026/FMC-Corporation-Suspends-Quarterly-Dividend-to-Reinforce-Liquidity-Reaffirms-Fourth-Quarter-2026-Adjusted-EBITDA-Outlook/default.aspx'
from public.securities s
join public.provider_symbols ps
  on ps.security_id=s.id
 and ps.provider='sparcero_iex'
 and ps.active=true
 and ps.mapping_status='verified'
where s.ticker='FMC'
  and s.exchange='NYSE'
  and s.currency='USD'
  and s.asset_type='stock'
  and s.active=true
on conflict (company_id,event_type,announcement_date) do nothing;

create or replace function public.search_mvp_securities_with_valuation_filters_v4(
  search_text text default null,sector_filter text default null,industry_filter text default null,
  min_dividend_yield numeric default null,min_pe_ratio numeric default null,max_pe_ratio numeric default null,
  result_limit integer default 20,sort_by text default 'relevance'
)
returns table(
  security_id uuid,ticker text,exchange text,security_name text,company_name text,country text,
  currency text,listing_type text,data_source text,sector text,industry text,industry_de text,
  market_price numeric,market_price_currency text,market_price_date date,
  annualized_dividend_per_share numeric,dividend_yield_annualized_pct numeric,dividend_filed date,
  dividend_data_status text,pe_ratio numeric,pe_data_status text,pe_eps_period_end date,pe_eps_filed date,pe_eps_fact_tag text
)
language sql stable security definer set search_path = ''
as $function$
with candidate_rows as (
 select s.id security_id,s.ticker,s.exchange,s.name security_name,c.name company_name,c.country,
  s.currency,s.listing_type,s.data_source,c.sector,c.industry,c.industry_de,
  price.close_price market_price,price.currency market_price_currency,price.price_date market_price_date,
  case
   when dividend_status_event.event_type is distinct from 'suspended' and announced_dividend.annualized_current_rate is not null
    and announced_dividend.annualized_current_rate<=price.close_price
    and announced_dividend.unit=price.currency||'/shares'
    and price.currency=s.currency and price.close_price>0
   then announced_dividend.annualized_current_rate
   when dividend_status_event.event_type is distinct from 'suspended' and dividend.annualized_current_rate>0
    and dividend.annualized_current_rate<=price.close_price
    and dividend.unit=price.currency||'/shares'
    and dividend_status.status='current'
    and price.currency=s.currency and price.close_price>0
    and price.price_date>=current_date-7 and dividend.filed>=current_date-548
   then dividend.annualized_current_rate
   else null end annualized_dividend_per_share,
  case
   when dividend_status_event.event_type is distinct from 'suspended' and announced_dividend.annualized_current_rate is not null
    and announced_dividend.annualized_current_rate<=price.close_price
    and announced_dividend.unit=price.currency||'/shares'
    and price.currency=s.currency and price.close_price>0 and price.price_date>=current_date-7
   then round(100*announced_dividend.annualized_current_rate/price.close_price,2)
   when dividend_status_event.event_type is distinct from 'suspended' and dividend.annualized_current_rate>0 and dividend.annualized_current_rate<=price.close_price
    and dividend.unit=price.currency||'/shares' and dividend_status.status='current'
    and price.price_date>=current_date-7 and dividend.filed>=current_date-548 and price.currency=s.currency
   then round(100*dividend.annualized_current_rate/price.close_price,2)
   else null end dividend_yield_annualized_pct,
  case when dividend_status_event.event_type='suspended' then dividend_status_event.announcement_date else coalesce(announced_dividend.filed,dividend.filed) end dividend_filed,
  case
   when dividend_status_event.event_type='suspended' then 'suspended'
   when dividend_status_event.event_type is distinct from 'suspended' and announced_dividend.annualized_current_rate is not null and announced_dividend.annualized_current_rate<=price.close_price then 'current'
   when announced_dividend.annualized_current_rate>price.close_price and price.close_price>0 then 'outlier'
   when dividend.annualized_current_rate>price.close_price and price.close_price>0 then 'outlier'
   else coalesce(dividend_status.status,'unknown')
  end dividend_data_status,
  case when eps.fact_value>0 and eps.unit=price.currency||'/shares' and price.price_date>=current_date-7
   and price.currency=s.currency and eps.filed>=current_date-548 and eps.period_end>=current_date-548
   then round(price.close_price/eps.fact_value,2) else null end pe_ratio,
  case
   when eps.fact_value>0 and eps.unit=price.currency||'/shares' and price.price_date>=current_date-7
    and price.currency=s.currency and eps.filed>=current_date-548 and eps.period_end>=current_date-548
   then 'current'
   when eps.fact_value<=0 and price.close_price>0 and eps.unit=price.currency||'/shares' and price.price_date>=current_date-7
    and price.currency=s.currency and eps.filed>=current_date-548 and eps.period_end>=current_date-548
   then 'non_positive_eps'
   else 'not_available' end::text pe_data_status,
  eps.period_end pe_eps_period_end,eps.filed pe_eps_filed,eps.fact_tag pe_eps_fact_tag
 from public.securities s
 join public.provider_symbols ps on ps.security_id=s.id and ps.provider='sparcero_iex' and ps.active is true and ps.mapping_status='verified'
 left join public.companies c on c.id=s.company_id
 left join public.company_data_status dividend_status on dividend_status.company_id=s.company_id and dividend_status.data_type='dividends'
 left join lateral (
  select e.event_type,e.announcement_date
  from public.company_dividend_status_events e
  where e.company_id=s.company_id
    and e.effective_date<=current_date
  order by e.effective_date desc,e.announcement_date desc
  limit 1
 ) dividend_status_event on true
 left join lateral (select p.close_price,p.currency,p.price_date from public.daily_prices p where p.security_id=s.id order by p.price_date desc limit 1) price on true
 left join lateral (
  select a.dividend_per_share *
    case lower(a.frequency)
      when 'monthly' then 12::numeric
      when 'quarterly' then 4::numeric
      when 'semiannual' then 2::numeric
      when 'annual' then 1::numeric
    end annualized_current_rate,
    a.currency || '/shares' unit,
    a.announcement_date filed
  from public.company_dividend_announcements a
  where a.company_id=s.company_id
    and a.frequency in ('monthly','quarterly','semiannual','annual')
    and a.announcement_date>=current_date-548
    and a.dividend_per_share>0
    and a.currency=s.currency
  order by a.announcement_date desc,a.payment_date desc
  limit 1
 ) announced_dividend on true
 left join lateral (
  select d.annualized_current_rate,d.unit,d.filed
  from public.company_dividend_analysis d
  where d.company_id=s.company_id and d.annualized_current_rate>0 and d.filed is not null
  order by d.quarter_end desc,d.filed desc limit 1
 ) dividend on true
 left join lateral (
  select f.fact_value,f.unit,f.period_end,f.filed,f.fact_tag from public.company_facts f
  where f.company_id=s.company_id
   and f.fact_tag in ('EarningsPerShareDiluted','DilutedEarningsLossPerShare','EarningsPerShareBasic','BasicEarningsLossPerShare')
   and f.unit=price.currency||'/shares' and f.period_start is not null
   and (f.period_end-f.period_start+1) between 350 and 380 and f.fact_value is not null
   and f.filed is not null and f.filed>=current_date-548 and f.period_end>=current_date-548
  order by f.period_end desc,f.filed desc,case when f.fact_tag in ('EarningsPerShareDiluted','DilutedEarningsLossPerShare') then 0 else 1 end limit 1
 ) eps on true
 where s.active is true
  and (nullif(trim(search_text),'') is null or s.ticker ilike '%'||trim(search_text)||'%' or s.name ilike '%'||trim(search_text)||'%' or c.name ilike '%'||trim(search_text)||'%')
  and (nullif(trim(sector_filter),'') is null or c.sector=trim(sector_filter))
  and (nullif(trim(industry_filter),'') is null or c.industry_de=trim(industry_filter))
)
select candidate_rows.security_id,candidate_rows.ticker,candidate_rows.exchange,candidate_rows.security_name,candidate_rows.company_name,candidate_rows.country,
 candidate_rows.currency,candidate_rows.listing_type,candidate_rows.data_source,candidate_rows.sector,candidate_rows.industry,candidate_rows.industry_de,
 candidate_rows.market_price,candidate_rows.market_price_currency,candidate_rows.market_price_date,candidate_rows.annualized_dividend_per_share,
 candidate_rows.dividend_yield_annualized_pct,candidate_rows.dividend_filed,candidate_rows.dividend_data_status,candidate_rows.pe_ratio,
 candidate_rows.pe_data_status,candidate_rows.pe_eps_period_end,candidate_rows.pe_eps_filed,candidate_rows.pe_eps_fact_tag
from candidate_rows
where (min_dividend_yield is null or (candidate_rows.dividend_data_status='current' and candidate_rows.dividend_filed>=current_date-548
 and candidate_rows.market_price_date>=current_date-7 and candidate_rows.market_price>0
 and candidate_rows.market_price_currency=candidate_rows.currency and candidate_rows.annualized_dividend_per_share>0
 and candidate_rows.annualized_dividend_per_share<=candidate_rows.market_price
 and candidate_rows.dividend_yield_annualized_pct<=100
 and candidate_rows.dividend_yield_annualized_pct>=min_dividend_yield))
 and (min_pe_ratio is null or (candidate_rows.pe_ratio is not null and candidate_rows.pe_ratio>=min_pe_ratio))
 and (max_pe_ratio is null or (candidate_rows.pe_ratio is not null and candidate_rows.pe_ratio<=max_pe_ratio))
order by
 case when lower(coalesce(sort_by,'relevance'))='yield' then candidate_rows.dividend_yield_annualized_pct end desc nulls last,
 case when lower(coalesce(sort_by,'relevance'))='pe' then candidate_rows.pe_ratio end asc nulls last,
 case when lower(coalesce(sort_by,'relevance'))='name' then lower(coalesce(candidate_rows.company_name,candidate_rows.security_name)) end asc nulls last,
 case when lower(coalesce(sort_by,'relevance'))='ticker' then upper(candidate_rows.ticker) end asc nulls last,
 case when lower(coalesce(sort_by,'relevance')) not in ('name','ticker','yield','pe')
   and nullif(trim(search_text),'') is not null and upper(candidate_rows.ticker)=upper(trim(search_text)) then 0
 when lower(coalesce(sort_by,'relevance')) not in ('name','ticker','yield','pe')
   and nullif(trim(search_text),'') is not null and upper(candidate_rows.ticker) like upper(trim(search_text))||'%' then 1
 when lower(coalesce(sort_by,'relevance')) not in ('name','ticker','yield','pe')
   and nullif(trim(search_text),'') is not null and upper(candidate_rows.company_name)=upper(trim(search_text)) then 2
 else 3 end,
 candidate_rows.ticker
limit least(greatest(coalesce(result_limit,20),1),50);
$function$;
revoke all on function public.search_mvp_securities_with_valuation_filters_v4(text,text,text,numeric,numeric,numeric,integer,text) from public;
grant execute on function public.search_mvp_securities_with_valuation_filters_v4(text,text,text,numeric,numeric,numeric,integer,text) to anon,authenticated,service_role;
