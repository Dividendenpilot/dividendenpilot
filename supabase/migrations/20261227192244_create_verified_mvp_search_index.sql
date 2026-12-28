-- Curated public search index for the 200 verified MVP listings.
-- Provider mapping data stays private; the browser can read only security IDs
-- from this deliberately public, read-only index.
create schema if not exists private;

create table if not exists public.mvp_search_index (
  security_id uuid primary key references public.securities(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.mvp_search_index enable row level security;
revoke all on table public.mvp_search_index from anon, authenticated;
grant select on table public.mvp_search_index to anon, authenticated;
drop policy if exists "Public can read curated MVP search index" on public.mvp_search_index;
create policy "Public can read curated MVP search index"
  on public.mvp_search_index
  for select
  to anon, authenticated
  using (true);

-- Rebuild the index from active, manually verified Sparcero IEX mappings.
delete from public.mvp_search_index i
where not exists (
  select 1
  from public.provider_symbols p
  join public.securities s on s.id = p.security_id
  where p.security_id = i.security_id
    and p.provider = 'sparcero_iex'
    and p.active is true
    and p.mapping_status = 'verified'
    and s.active is true
);

insert into public.mvp_search_index (security_id)
select distinct p.security_id
from public.provider_symbols p
join public.securities s on s.id = p.security_id
where p.provider = 'sparcero_iex'
  and p.active is true
  and p.mapping_status = 'verified'
  and s.active is true
on conflict (security_id) do nothing;

-- Keep the public index synchronized while provider mappings are maintained
-- by trusted backend jobs. The trigger implementation is private and cannot
-- be called as an ordinary RPC.
create or replace function private.sync_mvp_search_index()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op <> 'INSERT' and old.security_id is not null then
    delete from public.mvp_search_index i
    where i.security_id = old.security_id
      and not exists (
        select 1
        from public.provider_symbols p
        join public.securities s on s.id = p.security_id
        where p.security_id = old.security_id
          and p.provider = 'sparcero_iex'
          and p.active is true
          and p.mapping_status = 'verified'
          and s.active is true
      );
  end if;

  if tg_op <> 'DELETE'
    and new.security_id is not null
    and new.provider = 'sparcero_iex'
    and new.active is true
    and new.mapping_status = 'verified'
  then
    insert into public.mvp_search_index (security_id)
    select new.security_id
    where exists (
      select 1 from public.securities s
      where s.id = new.security_id and s.active is true
    )
    on conflict (security_id) do nothing;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$function$;

revoke all on function private.sync_mvp_search_index() from public, anon, authenticated;

drop trigger if exists sync_mvp_search_index_after_mapping_change on public.provider_symbols;
create trigger sync_mvp_search_index_after_mapping_change
after insert or update or delete on public.provider_symbols
for each row execute function private.sync_mvp_search_index();

-- Search RPC is SECURITY INVOKER: all client-visible reads remain governed by
-- table grants and RLS. Provider mapping details never leave the private table.
create or replace function public.search_mvp_securities(
  search_text text,
  result_limit integer default 20,
  filter_sector text default null,
  filter_asset_type text default null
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
  industry text,
  asset_type text
)
language sql
stable
security invoker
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
    coalesce(nullif(s.sector, ''), nullif(c.sector, ''), c.industry_de, c.industry),
    coalesce(c.industry_de, c.industry),
    s.asset_type
  from public.mvp_search_index m
  join public.securities s on s.id = m.security_id
  left join public.companies c on c.id = s.company_id
  where s.active is true
    and nullif(trim(search_text), '') is not null
    and length(trim(search_text)) <= 80
    and (
      s.ticker ilike '%' || trim(search_text) || '%'
      or s.name ilike '%' || trim(search_text) || '%'
      or c.name ilike '%' || trim(search_text) || '%'
    )
    and (
      nullif(trim(filter_sector), '') is null
      or lower(coalesce(nullif(s.sector, ''), nullif(c.sector, ''), c.industry_de, c.industry)) = lower(trim(filter_sector))
    )
    and (
      nullif(trim(filter_asset_type), '') is null
      or lower(coalesce(s.asset_type, '')) = lower(trim(filter_asset_type))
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

revoke all on function public.search_mvp_securities(text, integer, text, text) from public;
grant execute on function public.search_mvp_securities(text, integer, text, text) to anon, authenticated;
