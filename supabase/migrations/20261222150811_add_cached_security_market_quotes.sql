create table if not exists public.security_market_quotes (
  security_id uuid not null references public.securities(id) on delete cascade,
  provider text not null,
  provider_symbol text not null,
  price numeric not null check (price > 0),
  currency text not null,
  change_value numeric,
  change_percentage numeric,
  market_cap numeric,
  volume numeric,
  year_low numeric,
  year_high numeric,
  last_dividend numeric,
  provider_timestamp timestamptz,
  fetched_at timestamptz not null default now(),
  primary key (security_id, provider),
  constraint security_market_quotes_currency_check
    check (currency ~ '^[A-Z]{3}$'),
  constraint security_market_quotes_year_range_check
    check (year_low is null or year_high is null or year_low <= year_high)
);

comment on table public.security_market_quotes is
  'Latest cached provider profile/quote snapshot. provider_timestamp is null when the provider does not supply an explicit market timestamp; fetched_at records only when Dividendenpilot retrieved the data.';

comment on column public.security_market_quotes.price is
  'Last price returned by the provider profile endpoint. It must not be interpreted as a verified closing price unless provider_timestamp and price_type support that interpretation.';

create index if not exists security_market_quotes_fetched_at_idx
  on public.security_market_quotes (fetched_at desc);

alter table public.security_market_quotes enable row level security;

drop policy if exists "Public can read quotes for active securities"
  on public.security_market_quotes;

create policy "Public can read quotes for active securities"
  on public.security_market_quotes
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.securities s
      where s.id = security_market_quotes.security_id
        and s.active = true
    )
  );

grant select on public.security_market_quotes to anon, authenticated;
revoke insert, update, delete, truncate, references, trigger
  on public.security_market_quotes from anon, authenticated;
grant all on public.security_market_quotes to service_role;
