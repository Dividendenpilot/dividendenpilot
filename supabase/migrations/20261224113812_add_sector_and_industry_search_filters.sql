
create or replace function public.get_mvp_search_filter_options()
returns table(sector text, industry_de text)
language sql
stable
security definer
set search_path = ''
as $function$
  select distinct
    c.sector,
    c.industry_de
  from public.securities as s
  join public.provider_symbols as ps
    on ps.security_id = s.id
   and ps.provider = 'sparcero_iex'
   and ps.active is true
   and ps.mapping_status = 'verified'
  join public.companies as c
    on c.id = s.company_id
  where s.active is true
    and nullif(trim(c.sector), '') is not null
    and nullif(trim(c.industry_de), '') is not null
  order by c.sector, c.industry_de;
$function$;

revoke all on function public.get_mvp_search_filter_options() from public;
grant execute on function public.get_mvp_search_filter_options() to anon, authenticated, service_role;

create or replace function public.search_mvp_securities_with_filters(
  search_text text default null,
  sector_filter text default null,
  industry_filter text default null,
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
  industry_de text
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
    c.industry_de
  from public.securities as s
  join public.provider_symbols as ps
    on ps.security_id = s.id
   and ps.provider = 'sparcero_iex'
   and ps.active is true
   and ps.mapping_status = 'verified'
  left join public.companies as c
    on c.id = s.company_id
  where s.active is true
    and (
      nullif(trim(search_text), '') is null
      or s.ticker ilike '%' || trim(search_text) || '%'
      or s.name ilike '%' || trim(search_text) || '%'
      or c.name ilike '%' || trim(search_text) || '%'
    )
    and (
      nullif(trim(sector_filter), '') is null
      or c.sector = trim(sector_filter)
    )
    and (
      nullif(trim(industry_filter), '') is null
      or c.industry_de = trim(industry_filter)
    )
  order by
    case
      when nullif(trim(search_text), '') is not null
        and upper(s.ticker) = upper(trim(search_text)) then 0
      when nullif(trim(search_text), '') is not null
        and upper(s.ticker) like upper(trim(search_text)) || '%' then 1
      when nullif(trim(search_text), '') is not null
        and upper(c.name) = upper(trim(search_text)) then 2
      else 3
    end,
    s.ticker
  limit least(greatest(coalesce(result_limit, 20), 1), 50);
$function$;

revoke all on function public.search_mvp_securities_with_filters(text, text, text, integer) from public;
grant execute on function public.search_mvp_securities_with_filters(text, text, text, integer) to anon, authenticated, service_role;
