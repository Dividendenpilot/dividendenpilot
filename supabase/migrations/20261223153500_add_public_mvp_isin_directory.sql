-- Public, read-only directory for the verified 200-security MVP.
-- Exposes only the identifiers already represented in the public MVP search,
-- so broker CSV files can be matched locally by ISIN without uploading holdings.
create or replace function public.list_mvp_securities()
returns table (
  security_id uuid,
  company_id uuid,
  isin text,
  ticker text,
  exchange text,
  security_name text,
  company_name text,
  currency text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select distinct on (s.id)
    s.id,
    s.company_id,
    coalesce(nullif(upper(trim(ps.isin)), ''), nullif(upper(trim(s.isin)), '')) as isin,
    s.ticker,
    s.exchange,
    s.name as security_name,
    c.name as company_name,
    s.currency
  from public.securities as s
  join public.provider_symbols as ps
    on ps.security_id = s.id
   and ps.provider = 'sparcero_iex'
   and ps.active is true
   and ps.mapping_status = 'verified'
  left join public.companies as c
    on c.id = s.company_id
  where s.active is true
    and coalesce(nullif(trim(ps.isin), ''), nullif(trim(s.isin), '')) is not null
  order by s.id, ps.verified_at desc nulls last, ps.imported_at desc nulls last
  limit 250;
$function$;

revoke all on function public.list_mvp_securities() from public;
grant execute on function public.list_mvp_securities() to anon, authenticated, service_role;
