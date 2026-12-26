-- Dividend yield filters based only on fresh reported annualized dividend rates and fresh matching-currency daily closes.
-- P/E remains unavailable until verified EPS facts are imported; do not infer it from incomplete net income data.
create or replace function public.search_mvp_securities_with_valuation_filters(
  search_text text default null,
  sector_filter text default null,
  industry_filter text default null,
  min_dividend_yield numeric default null,
  result_limit integer default 20
)
returns table(
  security_id uuid,
  ticker text,
  exchange text,
  security_name text,
  company_name text,
  country text,
  currency text,
  listing_type text,
  data_source text,
  sector text,
  industry text,
  industry_de text,
  market_price numeric,
  market_price_currency text,
  market_price_date date,
  annualized_dividend_per_share numeric,
  dividend_yield_annualized_pct numeric,
  dividend_filed date,
  dividend_data_status text,
  pe_ratio numeric,
  pe_data_status text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    s.id,
    s.ticker,
    s.exchange,
    s.name,
    c.name,
    c.country,
    s.currency,
    s.listing_type,
    s.data_source,
    c.sector,
    c.industry,
    c.industry_de,
    price.close_price,
    price.currency,
    price.price_date,
    dividend.annualized_current_rate,
    case
      when dividend.annualized_current_rate is not null
       and price.close_price > 0
       and dividend.unit = price.currency || '/shares'
       and dividend_status.status = 'current'
       and price.price_date >= current_date - 7
       and dividend.filed >= current_date - 548
      then round(100 * dividend.annualized_current_rate / price.close_price, 2)
      else null
    end,
    dividend.filed,
    coalesce(dividend_status.status, 'unknown'),
    null::numeric,
    'eps_not_available'::text
  from public.securities as s
  join public.provider_symbols as ps
    on ps.security_id = s.id
   and ps.provider = 'sparcero_iex'
   and ps.active is true
   and ps.mapping_status = 'verified'
  left join public.companies as c on c.id = s.company_id
  left join public.company_data_status as dividend_status
    on dividend_status.company_id = s.company_id
   and dividend_status.data_type = 'dividends'
  left join lateral (
    select p.close_price, p.currency, p.price_date
    from public.daily_prices as p
    where p.security_id = s.id
    order by p.price_date desc
    limit 1
  ) as price on true
  left join lateral (
    select d.annualized_current_rate, d.unit, d.filed
    from public.company_dividend_analysis as d
    where d.company_id = s.company_id
      and d.annualized_current_rate > 0
      and d.filed is not null
    order by d.quarter_end desc, d.filed desc
    limit 1
  ) as dividend on true
  where s.active is true
    and (nullif(trim(search_text), '') is null
      or s.ticker ilike '%' || trim(search_text) || '%'
      or s.name ilike '%' || trim(search_text) || '%'
      or c.name ilike '%' || trim(search_text) || '%')
    and (nullif(trim(sector_filter), '') is null or c.sector = trim(sector_filter))
    and (nullif(trim(industry_filter), '') is null or c.industry_de = trim(industry_filter))
    and (
      min_dividend_yield is null
      or (
        dividend_status.status = 'current'
        and dividend.filed >= current_date - 548
        and price.price_date >= current_date - 7
        and price.close_price > 0
        and price.currency = s.currency
        and dividend.unit = price.currency || '/shares'
        and dividend.annualized_current_rate > 0
        and (100 * dividend.annualized_current_rate / price.close_price) >= min_dividend_yield
      )
    )
  order by
    case
      when nullif(trim(search_text), '') is not null and upper(s.ticker) = upper(trim(search_text)) then 0
      when nullif(trim(search_text), '') is not null and upper(s.ticker) like upper(trim(search_text)) || '%' then 1
      when nullif(trim(search_text), '') is not null and upper(c.name) = upper(trim(search_text)) then 2
      else 3
    end,
    s.ticker
  limit least(greatest(coalesce(result_limit, 20), 1), 50);
$function$;

revoke all on function public.search_mvp_securities_with_valuation_filters(text, text, text, numeric, integer) from public;
grant execute on function public.search_mvp_securities_with_valuation_filters(text, text, text, numeric, integer) to anon, authenticated, service_role;
