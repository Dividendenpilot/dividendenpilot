create or replace function public.search_mvp_securities_with_sector(
  search_text text,
  result_limit integer default 20
)
returns table (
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
  industry text
)
language sql
stable
security definer
set search_path to ''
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
    c.industry
  from public.securities as s
  join public.provider_symbols as ps
    on ps.security_id = s.id
   and ps.provider = 'sparcero_iex'
   and ps.active is true
   and ps.mapping_status = 'verified'
  left join public.companies as c
    on c.id = s.company_id
  where s.active is true
    and nullif(trim(search_text), '') is not null
    and (
      s.ticker ilike '%' || trim(search_text) || '%'
      or s.name ilike '%' || trim(search_text) || '%'
      or c.name ilike '%' || trim(search_text) || '%'
    )
  order by
    case
      when upper(s.ticker) = upper(trim(search_text)) then 0
      when upper(s.ticker) like upper(trim(search_text)) || '%' then 1
      when upper(c.name) = upper(trim(search_text)) then 2
      else 3
    end,
    s.ticker
  limit least(greatest(coalesce(result_limit, 20), 1), 50);
$function$;

revoke all on function public.search_mvp_securities_with_sector(text, integer) from public;
grant execute on function public.search_mvp_securities_with_sector(text, integer) to anon, authenticated, service_role;
