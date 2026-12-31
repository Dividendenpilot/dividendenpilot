-- P/E uses the latest eligible annual EPS (including zero or negative EPS), matching the latest daily close currency.
-- Dividend yields prefer current issuer declarations and suppress implausible SEC recurring rates above 100% of the latest share price.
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
   when dividend_status_event.event_type='suspended' then null
   when announced_dividend.annualized_current_rate is not null
    and announced_dividend.annualized_current_rate<=price.close_price
    and announced_dividend.unit=price.currency||'/shares'
    and price.currency=s.currency and price.close_price>0
   then announced_dividend.annualized_current_rate
   when dividend.annualized_current_rate>0
    and dividend.annualized_current_rate<=price.close_price
    and dividend.unit=price.currency||'/shares'
    and dividend_status.status='current'
    and price.currency=s.currency and price.close_price>0
    and price.price_date>=current_date-7 and dividend.filed>=current_date-548
   then dividend.annualized_current_rate
   else null end annualized_dividend_per_share,
  case
   when dividend_status_event.event_type='suspended' then null
   when announced_dividend.annualized_current_rate is not null
    and announced_dividend.annualized_current_rate<=price.close_price
    and announced_dividend.unit=price.currency||'/shares'
    and price.currency=s.currency and price.close_price>0 and price.price_date>=current_date-7
   then round(100*announced_dividend.annualized_current_rate/price.close_price,2)
   when dividend.annualized_current_rate>0 and dividend.annualized_current_rate<=price.close_price
    and dividend.unit=price.currency||'/shares' and dividend_status.status='current'
    and price.price_date>=current_date-7 and dividend.filed>=current_date-548 and price.currency=s.currency
   then round(100*dividend.annualized_current_rate/price.close_price,2)
   else null end dividend_yield_annualized_pct,
  case when dividend_status_event.event_type='suspended' then dividend_status_event.announcement_date else coalesce(announced_dividend.filed,dividend.filed) end dividend_filed,
  case
   when dividend_status_event.event_type='suspended' then 'suspended'
   when announced_dividend.annualized_current_rate is not null and announced_dividend.annualized_current_rate<=price.close_price then 'current'
   when announced_dividend.annualized_current_rate>price.close_price and price.close_price>0 then 'outlier'
   when dividend.annualized_current_rate>price.close_price and price.close_price>0 then 'outlier'
   else coalesce(dividend_status.status,'unknown')
  end dividend_data_status,
  case
   when (lower(coalesce(c.industry,'')) = 'real estate investment trusts'
    or lower(coalesce(c.industry_de,'')) = 'immobiliengesellschaften (reits)'
    or exists (
      select 1 from public.reit_metrics rm
      where rm.company_id = s.company_id
    )) then null
   when eps.fact_value>0 and eps.unit=price.currency||'/shares' and price.price_date>=current_date-7
    and price.currency=s.currency and eps.filed>=current_date-548 and eps.period_end>=current_date-548
   then round(price.close_price/eps.fact_value,2)
   else null
  end pe_ratio,
  case
   when (lower(coalesce(c.industry,'')) = 'real estate investment trusts'
    or lower(coalesce(c.industry_de,'')) = 'immobiliengesellschaften (reits)'
    or exists (
      select 1 from public.reit_metrics rm
      where rm.company_id = s.company_id
    )) then 'not_applicable_reit'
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
revoke all on function public.search_mvp_securities_with_valuation_filters_v4(text,text,text,numeric,numeric,numeric,integer,text) from public, anon, authenticated;
grant execute on function public.search_mvp_securities_with_valuation_filters_v4(text,text,text,numeric,numeric,numeric,integer,text) to service_role;


-- Apply the same EPS-based KGV exception to the live v5 RPC used by the website.
-- REITs use FFO/AFFO instead of EPS-based P/E. Old dividend rates are not current data.
CREATE OR REPLACE FUNCTION public.search_mvp_securities_with_valuation_filters_v5(search_text text DEFAULT NULL::text, sector_filter text DEFAULT NULL::text, industry_filter text DEFAULT NULL::text, min_dividend_yield numeric DEFAULT NULL::numeric, min_pe_ratio numeric DEFAULT NULL::numeric, max_pe_ratio numeric DEFAULT NULL::numeric, result_limit integer DEFAULT 20, sort_by text DEFAULT 'relevance'::text)
 RETURNS TABLE(security_id uuid, ticker text, exchange text, security_name text, company_name text, country text, currency text, listing_type text, data_source text, sector text, industry text, industry_de text, market_price numeric, market_price_currency text, market_price_date date, annualized_dividend_per_share numeric, dividend_yield_annualized_pct numeric, dividend_filed date, dividend_data_status text, pe_ratio numeric, pe_data_status text, pe_eps_period_end date, pe_eps_filed date, pe_eps_fact_tag text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with candidate_rows as (
  select
    s.id as security_id,
    s.ticker,
    s.exchange,
    s.name as security_name,
    c.name as company_name,
    c.country,
    s.currency,
    s.listing_type,
    s.data_source,
    c.sector,
    c.industry,
    c.industry_de,
    price.close_price as market_price,
    price.currency as market_price_currency,
    price.price_date as market_price_date,
    case
      when dividend_status_event.event_type = 'suspended' then null
      when announced_dividend.annualized_current_rate is not null then
        case
          when announced_dividend.dividend_per_share > 25
            or announced_dividend.annualized_current_rate > 100
            or (
              prior_announced_dividend.annualized_current_rate > 0
              and announced_dividend.annualized_current_rate >
                prior_announced_dividend.annualized_current_rate * 1.5
            )
            or (
              price.close_price > 0
              and announced_dividend.unit = price.currency || '/shares'
              and price.currency = s.currency
              and announced_dividend.annualized_current_rate > price.close_price
            )
          then null
          else announced_dividend.annualized_current_rate
        end
      when dividend.filed is not null
        and dividend.filed < current_date - 548
      then null
      when dividend.declared_dividend_per_share > 25
        or dividend.annualized_current_rate > 100
        or (
          prior_dividend.declared_dividend_per_share > 0
          and dividend.declared_dividend_per_share >
            prior_dividend.declared_dividend_per_share * 1.5
        )
        or (
          price.close_price > 0
          and dividend.unit = price.currency || '/shares'
          and price.currency = s.currency
          and dividend.annualized_current_rate > price.close_price
        )
      then null
      else dividend.annualized_current_rate
    end as annualized_dividend_per_share,
    case
      when dividend_status_event.event_type = 'suspended' then null
      when announced_dividend.annualized_current_rate is not null
        and announced_dividend.dividend_per_share > 0
        and announced_dividend.dividend_per_share <= 25
        and announced_dividend.annualized_current_rate <= 100
        and (
          prior_announced_dividend.annualized_current_rate is null
          or prior_announced_dividend.annualized_current_rate <= 0
          or announced_dividend.annualized_current_rate <=
             prior_announced_dividend.annualized_current_rate * 1.5
        )
        and price.close_price > 0
        and announced_dividend.unit = price.currency || '/shares'
        and announced_dividend.annualized_current_rate <= price.close_price
        and price.price_date >= current_date - 7
        and price.currency = s.currency
      then round(100 * announced_dividend.annualized_current_rate / price.close_price, 2)
      when dividend.annualized_current_rate is not null
        and announced_dividend.annualized_current_rate is null
        and dividend.annualized_current_rate > 0
        and dividend.declared_dividend_per_share <= 25
        and dividend.annualized_current_rate <= 100
        and (
          prior_dividend.declared_dividend_per_share is null
          or prior_dividend.declared_dividend_per_share <= 0
          or dividend.declared_dividend_per_share <=
             prior_dividend.declared_dividend_per_share * 1.5
        )
        and price.close_price > 0
        and dividend.unit = price.currency || '/shares'
        and dividend_status.status = 'current'
        and dividend.filed >= current_date - 548
        and dividend.annualized_current_rate <= price.close_price
        and price.price_date >= current_date - 7
        and price.currency = s.currency
      then round(100 * dividend.annualized_current_rate / price.close_price, 2)
      else null
    end as dividend_yield_annualized_pct,
    case when dividend_status_event.event_type = 'suspended' then dividend_status_event.announcement_date
      else coalesce(announced_dividend.filed, dividend.filed) end as dividend_filed,
    case
      when dividend_status_event.event_type = 'suspended' then 'suspended'
      when announced_dividend.annualized_current_rate is not null
        and (
          announced_dividend.dividend_per_share > 25
          or announced_dividend.annualized_current_rate > 100
          or (
            price.close_price > 0
            and announced_dividend.unit = price.currency || '/shares'
            and price.currency = s.currency
            and announced_dividend.annualized_current_rate > price.close_price
          )
        )
      then 'review_scale'
      when announced_dividend.annualized_current_rate is not null
        and prior_announced_dividend.annualized_current_rate > 0
        and announced_dividend.annualized_current_rate >
          prior_announced_dividend.annualized_current_rate * 1.5
      then 'review_change'
      when announced_dividend.annualized_current_rate is not null
      then 'current'
      when dividend.declared_dividend_per_share > 25
        or dividend.annualized_current_rate > 100
        or (
          price.close_price > 0
          and dividend.unit = price.currency || '/shares'
          and price.currency = s.currency
          and dividend.annualized_current_rate > price.close_price
        )
      then 'review_scale'
      when prior_dividend.declared_dividend_per_share > 0
        and dividend.declared_dividend_per_share >
          prior_dividend.declared_dividend_per_share * 1.5
      then 'review_change'
      when dividend.filed is not null
        and dividend.filed < current_date - 548
      then 'stale'
      else coalesce(dividend_status.status, 'unknown')
    end::text as dividend_data_status,
    case
      when (
        lower(coalesce(c.industry, '')) = 'real estate investment trusts'
        or lower(coalesce(c.industry_de, '')) = 'immobiliengesellschaften (reits)'
        or exists (
          select 1
          from public.reit_metrics rm
          where rm.company_id = s.company_id
        )
      ) then null
      when eps.fact_value > 0
        and eps.unit = price.currency || '/shares'
        and price.price_date >= current_date - 7
        and price.currency = s.currency
        and eps.filed >= current_date - 548
        and eps.period_end >= current_date - 548
      then round(price.close_price / eps.fact_value, 2)
      else null
    end as pe_ratio,
    case
      when (
        lower(coalesce(c.industry, '')) = 'real estate investment trusts'
        or lower(coalesce(c.industry_de, '')) = 'immobiliengesellschaften (reits)'
        or exists (
          select 1
          from public.reit_metrics rm
          where rm.company_id = s.company_id
        )
      ) then 'not_applicable_reit'
      when eps.fact_value > 0
        and eps.unit = price.currency || '/shares'
        and price.price_date >= current_date - 7
        and price.currency = s.currency
        and eps.filed >= current_date - 548
        and eps.period_end >= current_date - 548
      then 'current'
      when eps.fact_value <= 0
        and price.close_price > 0
        and eps.unit = price.currency || '/shares'
        and price.price_date >= current_date - 7
        and price.currency = s.currency
        and eps.filed >= current_date - 548
        and eps.period_end >= current_date - 548
      then 'non_positive_eps'
      else 'not_available'
    end::text as pe_data_status,
    eps.period_end as pe_eps_period_end,
    eps.filed as pe_eps_filed,
    eps.fact_tag as pe_eps_fact_tag
  from public.securities s
  join public.provider_symbols ps
    on ps.security_id = s.id
   and ps.provider = 'sparcero_iex'
   and ps.active is true
   and ps.mapping_status = 'verified'
  left join public.companies c on c.id = s.company_id
  left join public.company_data_status dividend_status
    on dividend_status.company_id = s.company_id
   and dividend_status.data_type = 'dividends'
  left join lateral (
    select e.event_type, e.announcement_date
    from public.company_dividend_status_events e
    where e.company_id = s.company_id
      and e.effective_date <= current_date
    order by e.effective_date desc, e.announcement_date desc
    limit 1
  ) dividend_status_event on true
  left join lateral (
    select p.close_price, p.currency, p.price_date
    from public.daily_prices p
    where p.security_id = s.id
    order by p.price_date desc
    limit 1
  ) price on true
  left join lateral (
    select
      a.dividend_per_share,
      a.dividend_per_share * case lower(a.frequency)
        when 'monthly' then 12::numeric
        when 'quarterly' then 4::numeric
        when 'semiannual' then 2::numeric
        when 'annual' then 1::numeric
      end as annualized_current_rate,
      a.currency,
      a.currency || '/shares' as unit,
      a.announcement_date as filed
    from public.company_dividend_announcements a
    where a.company_id = s.company_id
      and a.frequency in ('monthly','quarterly','semiannual','annual')
      and a.announcement_date >= current_date - 548
      and a.dividend_per_share > 0
      and a.currency = s.currency
    order by a.announcement_date desc, a.payment_date desc
    limit 1
  ) announced_dividend on true
  left join lateral (
    select
      a.dividend_per_share * case lower(a.frequency)
        when 'monthly' then 12::numeric
        when 'quarterly' then 4::numeric
        when 'semiannual' then 2::numeric
        when 'annual' then 1::numeric
      end as annualized_current_rate
    from public.company_dividend_announcements a
    where a.company_id = s.company_id
      and a.announcement_date < announced_dividend.filed
      and a.currency = announced_dividend.currency
      and a.frequency in ('monthly','quarterly','semiannual','annual')
      and a.dividend_per_share > 0
    order by a.announcement_date desc, a.payment_date desc
    limit 1
  ) prior_announced_dividend on true
  left join lateral (
    select
      d.declared_dividend_per_share,
      d.annualized_current_rate,
      d.unit,
      d.filed,
      d.quarter_end
    from public.company_dividend_analysis d
    where d.company_id = s.company_id
      and d.annualized_current_rate > 0
      and d.filed is not null
    order by d.quarter_end desc, d.filed desc
    limit 1
  ) dividend on true
  left join lateral (
    select d.declared_dividend_per_share
    from public.company_dividend_analysis d
    where d.company_id = s.company_id
      and d.quarter_end < dividend.quarter_end
      and d.unit = dividend.unit
      and d.filed is not null
      and d.declared_dividend_per_share > 0
    order by d.quarter_end desc, d.filed desc
    limit 1
  ) prior_dividend on true
  left join lateral (
    select f.fact_value, f.unit, f.period_end, f.filed, f.fact_tag
    from public.company_facts f
    where f.company_id = s.company_id
      and f.fact_tag in (
        'EarningsPerShareDiluted',
        'DilutedEarningsLossPerShare',
        'EarningsPerShareBasic',
        'BasicEarningsLossPerShare'
      )
      and f.unit = price.currency || '/shares'
      and f.period_start is not null
      and (f.period_end - f.period_start + 1) between 350 and 380
      and f.fact_value is not null
      and f.filed is not null
      and f.filed >= current_date - 548
      and f.period_end >= current_date - 548
    order by f.period_end desc, f.filed desc,
      case
        when f.fact_tag in ('EarningsPerShareDiluted', 'DilutedEarningsLossPerShare') then 0
        else 1
      end
    limit 1
  ) eps on true
  where s.active is true
    and coalesce(length(trim(search_text)), 0) <= 80
    and coalesce(length(trim(sector_filter)), 0) <= 120
    and coalesce(length(trim(industry_filter)), 0) <= 160
    and (
      nullif(trim(search_text), '') is null
      or s.ticker ilike '%' || trim(search_text) || '%'
      or s.name ilike '%' || trim(search_text) || '%'
      or c.name ilike '%' || trim(search_text) || '%'
    )
    and (nullif(trim(sector_filter), '') is null or c.sector = trim(sector_filter))
    and (nullif(trim(industry_filter), '') is null or c.industry_de = trim(industry_filter))
)
select
  candidate_rows.security_id,
  candidate_rows.ticker,
  candidate_rows.exchange,
  candidate_rows.security_name,
  candidate_rows.company_name,
  candidate_rows.country,
  candidate_rows.currency,
  candidate_rows.listing_type,
  candidate_rows.data_source,
  candidate_rows.sector,
  candidate_rows.industry,
  candidate_rows.industry_de,
  candidate_rows.market_price,
  candidate_rows.market_price_currency,
  candidate_rows.market_price_date,
  candidate_rows.annualized_dividend_per_share,
  candidate_rows.dividend_yield_annualized_pct,
  candidate_rows.dividend_filed,
  candidate_rows.dividend_data_status,
  candidate_rows.pe_ratio,
  candidate_rows.pe_data_status,
  candidate_rows.pe_eps_period_end,
  candidate_rows.pe_eps_filed,
  candidate_rows.pe_eps_fact_tag
from candidate_rows
where (
  min_dividend_yield is null
  or (
    candidate_rows.dividend_data_status = 'current'
    and candidate_rows.dividend_filed >= current_date - 548
    and candidate_rows.market_price_date >= current_date - 7
    and candidate_rows.market_price > 0
    and candidate_rows.market_price_currency = candidate_rows.currency
    and candidate_rows.annualized_dividend_per_share > 0
    and candidate_rows.annualized_dividend_per_share <= candidate_rows.market_price
    and candidate_rows.dividend_yield_annualized_pct <= 100
    and candidate_rows.dividend_yield_annualized_pct >= min_dividend_yield
  )
)
and (min_pe_ratio is null or (
  candidate_rows.pe_ratio is not null
  and candidate_rows.pe_ratio >= min_pe_ratio
))
and (max_pe_ratio is null or (
  candidate_rows.pe_ratio is not null
  and candidate_rows.pe_ratio <= max_pe_ratio
))
order by
  case when lower(coalesce(sort_by, 'relevance')) = 'yield'
    then candidate_rows.dividend_yield_annualized_pct end desc nulls last,
  case when lower(coalesce(sort_by, 'relevance')) = 'pe'
    then candidate_rows.pe_ratio end asc nulls last,
  case when lower(coalesce(sort_by, 'relevance')) = 'name'
    then lower(coalesce(candidate_rows.company_name, candidate_rows.security_name)) end asc nulls last,
  case when lower(coalesce(sort_by, 'relevance')) = 'ticker'
    then upper(candidate_rows.ticker) end asc nulls last,
  case
    when lower(coalesce(sort_by, 'relevance')) not in ('name', 'ticker', 'yield', 'pe')
      and nullif(trim(search_text), '') is not null
      and upper(candidate_rows.ticker) = upper(trim(search_text)) then 0
    when lower(coalesce(sort_by, 'relevance')) not in ('name', 'ticker', 'yield', 'pe')
      and nullif(trim(search_text), '') is not null
      and upper(candidate_rows.ticker) like upper(trim(search_text)) || '%' then 1
    when lower(coalesce(sort_by, 'relevance')) not in ('name', 'ticker', 'yield', 'pe')
      and nullif(trim(search_text), '') is not null
      and upper(candidate_rows.company_name) = upper(trim(search_text)) then 2
    else 3
  end,
  candidate_rows.ticker
limit least(greatest(coalesce(result_limit, 20), 1), 50);
$function$;

revoke all on function public.search_mvp_securities_with_valuation_filters_v5(text,text,text,numeric,numeric,numeric,integer,text) from public;
grant execute on function public.search_mvp_securities_with_valuation_filters_v5(text,text,text,numeric,numeric,numeric,integer,text) to anon, authenticated, service_role;


-- Keep the public portfolio resolver bounded even when callers bypass the browser client.
CREATE OR REPLACE FUNCTION public.resolve_mvp_portfolio_positions(isin_values text[], name_values text[])
 RETURNS TABLE(input_isin text, input_name text, security_id uuid, company_id uuid, ticker text, exchange text, security_name text, verified_isin text, currency text, asset_type text, match_status text, match_count integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with inputs as (
  select
    case
      when length(trim(coalesce(isin_values[i.ordinality],''))) between 1 and 32
        then upper(trim(isin_values[i.ordinality]))
      else null
    end as input_isin,
    case
      when length(trim(coalesce(name_values[i.ordinality],''))) between 1 and 256
        then nullif(trim(name_values[i.ordinality]),'')
      else null
    end as input_name,
    i.ordinality
  from generate_series(
    1,
    case
      when coalesce(cardinality(name_values),0) <= 50
        then least(coalesce(cardinality(isin_values),0),50)
      else 0
    end
  ) as i(ordinality)
),
normalized_inputs as (
  select *,
    regexp_replace(
      regexp_replace(
        regexp_replace(lower(regexp_replace(coalesce(input_name,''),'[^a-zA-Z0-9]','','g')),'^(the)',''),
        '(incorporated|corporation|company|limited|inc|corp|plc|ltd|co)$',''
      ),
      '(classa|classb)$',''
    ) as normalized_name
  from inputs
),
candidates as (
  select
    i.ordinal,
    i.input_isin,
    i.input_name,
    s.id as security_id,
    s.company_id,
    s.ticker,
    s.exchange,
    s.name as security_name,
    p.isin as verified_isin,
    s.currency,
    s.asset_type,
    case
      when i.input_isin is not null and upper(trim(p.isin)) = i.input_isin then 'matched_isin'
      else 'matched_name'
    end as match_method,
    case
      when i.input_isin is not null and upper(trim(p.isin)) = i.input_isin then 0
      else 1
    end as match_priority,
    case
      when upper(coalesce(s.exchange,'')) = 'NYSE' then 0
      when upper(coalesce(s.exchange,'')) like 'NASDAQ%' then 1
      else 2
    end as exchange_priority
  from normalized_inputs i
  join public.provider_symbols p
    on p.provider = 'sparcero_iex'
   and p.active is true
   and p.mapping_status = 'verified'
  join public.securities s
    on s.id = p.security_id
   and s.active is true
  left join public.companies c on c.id = s.company_id
  where s.company_id is not null
    and (
      (i.input_isin is not null and p.isin is not null and upper(trim(p.isin)) = i.input_isin)
      or (
        i.normalized_name <> ''
        and i.normalized_name = regexp_replace(
          regexp_replace(
            regexp_replace(lower(regexp_replace(coalesce(s.name,''),'[^a-zA-Z0-9]','','g')),'^(the)',''),
            '(incorporated|corporation|company|limited|inc|corp|plc|ltd|co)$',''
          ),
          '(classa|classb)$',''
        )
      )
      or (
        i.normalized_name <> ''
        and i.normalized_name = regexp_replace(
          regexp_replace(
            regexp_replace(lower(regexp_replace(coalesce(c.name,''),'[^a-zA-Z0-9]','','g')),'^(the)',''),
            '(incorporated|corporation|company|limited|inc|corp|plc|ltd|co)$',''
          ),
          '(classa|classb)$',''
        )
      )
    )
),
candidate_counts as (
  select ordinal,count(distinct company_id)::integer as company_count
  from candidates
  group by ordinal
),
ranked as (
  select c.*,
    row_number() over (
      partition by c.ordinal
      order by c.match_priority,c.exchange_priority,c.ticker
    ) as row_rank
  from candidates c
)
select
  i.input_isin,
  i.input_name,
  case when coalesce(cc.company_count,0)=1 then r.security_id else null end as security_id,
  case when coalesce(cc.company_count,0)=1 then r.company_id else null end as company_id,
  case when coalesce(cc.company_count,0)=1 then r.ticker else null end as ticker,
  case when coalesce(cc.company_count,0)=1 then r.exchange else null end as exchange,
  case when coalesce(cc.company_count,0)=1 then r.security_name else null end as security_name,
  case when coalesce(cc.company_count,0)=1 then r.verified_isin else null end as verified_isin,
  case when coalesce(cc.company_count,0)=1 then r.currency else null end as currency,
  case when coalesce(cc.company_count,0)=1 then r.asset_type else null end as asset_type,
  case
    when coalesce(cc.company_count,0)>1 then 'ambiguous'
    when coalesce(cc.company_count,0)=0 then 'unmatched'
    else r.match_method
  end as match_status,
  coalesce(cc.company_count,0)::integer as match_count
from normalized_inputs i
left join candidate_counts cc on cc.ordinal=i.ordinal
left join ranked r on r.ordinal=i.ordinal and r.row_rank=1
order by i.ordinal;
$function$;

revoke all on function public.resolve_mvp_portfolio_positions(text[], text[]) from public;
grant execute on function public.resolve_mvp_portfolio_positions(text[], text[]) to anon, authenticated, service_role;
comment on function public.resolve_mvp_portfolio_positions(text[], text[]) is
  'Resolves at most the first 50 ordered ISIN/name pairs per request at the database level. ISIN input is limited to 32 characters and name input to 256 characters; only active, verified MVP mappings can resolve.';
