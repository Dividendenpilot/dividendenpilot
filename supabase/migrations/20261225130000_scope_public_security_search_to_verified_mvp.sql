-- Keep the public Aktienfinder search inside the curated, verified MVP universe.
-- This function is called by the public website and must not expose the full SEC import universe.
create or replace function public.search_securities(
  search_text text,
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
  data_source text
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
    s.data_source
  from public.securities as s
  left join public.companies as c
    on c.id = s.company_id
  where s.active is true
    and nullif(trim(search_text), '') is not null
    and length(trim(search_text)) <= 80
    and exists (
      select 1
      from public.provider_symbols as ps
      where ps.security_id = s.id
        and ps.provider = 'sparcero_iex'
        and ps.active is true
        and ps.mapping_status = 'verified'
    )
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

-- This legacy RPC is not used by the current browser client.
-- Keep it server-only after the out-of-order remote hardening migration; do not restore anon/authenticated access.
revoke all on function public.search_securities(text, integer) from public, anon, authenticated;
grant execute on function public.search_securities(text, integer) to service_role;

comment on function public.search_securities(text, integer) is
  'Legacy server-only security search, bounded to active securities with an active verified Sparcero IEX MVP mapping.';
