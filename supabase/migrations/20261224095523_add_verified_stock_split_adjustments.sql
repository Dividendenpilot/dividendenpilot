-- Verified stock split events and a clearly separated split-only adjusted close.
-- Raw provider OHLCV values remain unchanged.

create table if not exists public.security_corporate_actions (
  id bigint generated always as identity primary key,
  security_id uuid not null references public.securities(id) on delete cascade,
  action_type text not null check (action_type = 'stock_split'),
  announced_date date,
  effective_date date not null,
  new_shares_numerator integer not null check (new_shares_numerator > 0),
  new_shares_denominator integer not null check (new_shares_denominator > 0),
  verification_status text not null default 'candidate'
    check (verification_status in ('candidate', 'confirmed', 'rejected')),
  source_label text not null,
  source_url text not null check (source_url ~ '^https://'),
  notes text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint security_corporate_actions_one_split_per_date
    unique (security_id, action_type, effective_date)
);

create index if not exists security_corporate_actions_confirmed_effective_idx
  on public.security_corporate_actions (security_id, effective_date)
  where verification_status = 'confirmed';

alter table public.security_corporate_actions enable row level security;
revoke all on table public.security_corporate_actions from anon, authenticated;
grant all on table public.security_corporate_actions to service_role;
grant usage, select on sequence public.security_corporate_actions_id_seq to service_role;

-- The date is the first trading session whose prices use the new share basis.
-- For each earlier row, multiply raw close by denominator / numerator:
-- 2-for-1 => 0.5; 1-for-5 reverse split => 5.0.
-- This view adjusts for splits only, never for cash dividends.
create or replace view public.daily_prices_split_adjusted
with (security_invoker = true)
as
select
  p.*,
  coalesce(a.split_adjustment_factor, 1::numeric) as split_adjustment_factor,
  p.close_price * coalesce(a.split_adjustment_factor, 1::numeric)
    as split_adjusted_close_price
from public.daily_prices p
left join lateral (
  select exp(sum(ln(
    ca.new_shares_denominator::numeric / ca.new_shares_numerator::numeric
  ))) as split_adjustment_factor
  from public.security_corporate_actions ca
  where ca.security_id = p.security_id
    and ca.action_type = 'stock_split'
    and ca.verification_status = 'confirmed'
    and ca.effective_date > p.price_date
) a on true;

revoke all on table public.daily_prices_split_adjusted from anon, authenticated;
grant select on table public.daily_prices_split_adjusted to service_role;

-- Amphenol: 2-for-1 split; first split-basis trading day was 2026-09-03.
insert into public.security_corporate_actions (
  security_id, action_type, announced_date, effective_date,
  new_shares_numerator, new_shares_denominator,
  verification_status, source_label, source_url, notes, verified_at
)
select
  s.id, 'stock_split', date '2026-08-06', date '2026-09-03',
  2, 1, 'confirmed',
  'Amphenol Investor Relations',
  'https://investor.amphenol.com/news-and-events/news-details/2026/Amphenol-Announces-Two-for-One-Stock-Split-and-Third-Quarter-2026-Dividend/default.aspx',
  'Zusätzliche Aktien wurden am 02.09.2026 verteilt; die Aktie handelte ab 03.09.2026 splitbereinigt. SEC-8-K bestätigt den vollzogenen Split.',
  now()
from public.securities s
where s.ticker = 'APH' and s.active = true
on conflict (security_id, action_type, effective_date) do update
set announced_date = excluded.announced_date,
    new_shares_numerator = excluded.new_shares_numerator,
    new_shares_denominator = excluded.new_shares_denominator,
    verification_status = excluded.verification_status,
    source_label = excluded.source_label,
    source_url = excluded.source_url,
    notes = excluded.notes,
    verified_at = excluded.verified_at,
    updated_at = now();

-- Amcor: 1-for-5 reverse split legally effective 2026-01-14.
-- IEX data shows the new trading-price basis from 2026-01-15; that is the
-- adjustment boundary so the 2026-01-14 close remains on the old basis.
insert into public.security_corporate_actions (
  security_id, action_type, announced_date, effective_date,
  new_shares_numerator, new_shares_denominator,
  verification_status, source_label, source_url, notes, verified_at
)
select
  s.id, 'stock_split', date '2026-01-14', date '2026-01-15',
  1, 5, 'confirmed',
  'Amcor SEC filing (Form 10-K)',
  'https://www.sec.gov/Archives/edgar/data/1748790/000174879026000022/amcr-20260630.htm',
  'Der Emittent nennt den 14.01.2026 als rechtlichen Wirksamkeitstag des 1-zu-5-Reverse-Splits. Die IEX-Reihe wechselt am 15.01.2026 erstmals auf die neue Kursbasis; deshalb liegt die Adjustierungsgrenze auf dem ersten beobachteten Handelstag der neuen Basis.',
  now()
from public.securities s
where s.ticker = 'AMCR' and s.active = true
on conflict (security_id, action_type, effective_date) do update
set announced_date = excluded.announced_date,
    new_shares_numerator = excluded.new_shares_numerator,
    new_shares_denominator = excluded.new_shares_denominator,
    verification_status = excluded.verification_status,
    source_label = excluded.source_label,
    source_url = excluded.source_url,
    notes = excluded.notes,
    verified_at = excluded.verified_at,
    updated_at = now();
