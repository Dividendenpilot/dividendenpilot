-- Provider symbol catalogue staging and verification metadata.
-- Provider candidates are never usable until an exact ISIN or ticker+exchange
-- match has been established by the backend matcher.

alter table public.provider_symbols
  add column if not exists mapping_status text not null default 'pending',
  add column if not exists mapping_method text,
  add column if not exists mapping_confidence numeric,
  add column if not exists verified_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid='public.provider_symbols'::regclass and conname='provider_symbols_mapping_status_check') then
    alter table public.provider_symbols add constraint provider_symbols_mapping_status_check
      check (mapping_status in ('pending','verified','rejected'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.provider_symbols'::regclass and conname='provider_symbols_mapping_method_check') then
    alter table public.provider_symbols add constraint provider_symbols_mapping_method_check
      check (mapping_method is null or mapping_method in ('isin_exchange','isin_unique','ticker_exchange','manual'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.provider_symbols'::regclass and conname='provider_symbols_mapping_confidence_check') then
    alter table public.provider_symbols add constraint provider_symbols_mapping_confidence_check
      check (mapping_confidence is null or mapping_confidence between 0 and 1);
  end if;
end
$$;

create table if not exists public.provider_symbol_candidates (
  id bigint generated always as identity primary key,
  provider text not null check (length(btrim(provider)) > 0),
  provider_symbol text not null check (length(btrim(provider_symbol)) > 0),
  provider_exchange text,
  name text,
  isin text,
  currency text,
  asset_type text,
  raw_payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check (status in ('pending','matched','ambiguous','unmatched','rejected')),
  matched_security_id uuid references public.securities(id) on delete set null,
  match_method text
    check (match_method is null or match_method in ('isin_exchange','isin_unique','ticker_exchange','manual')),
  match_confidence numeric
    check (match_confidence is null or match_confidence between 0 and 1),
  match_details text,
  imported_at timestamptz not null default now(),
  processed_at timestamptz,
  updated_at timestamptz not null default now()
);

create unique index if not exists provider_symbol_candidates_identity_uidx
  on public.provider_symbol_candidates(provider, provider_symbol, (coalesce(provider_exchange,'')));
create index if not exists provider_symbol_candidates_queue_idx
  on public.provider_symbol_candidates(provider, status, imported_at);
create index if not exists provider_symbols_security_active_idx
  on public.provider_symbols(security_id, active)
  where security_id is not null;

alter table public.provider_symbol_candidates enable row level security;
revoke all on public.provider_symbol_candidates from anon, authenticated;
grant all on public.provider_symbol_candidates to service_role;
grant usage, select on sequence public.provider_symbol_candidates_id_seq to service_role;

-- Provider mappings and raw candidate data are backend-only.
revoke all on public.provider_symbols from anon, authenticated;
grant all on public.provider_symbols to service_role;

comment on table public.provider_symbol_candidates is
  'Backend-only staging area for raw market-data provider symbols. Candidates are not usable mappings until exact ISIN or ticker+exchange matching succeeds.';
comment on column public.provider_symbols.mapping_status is
  'Only verified mappings may be used for automated market-data ingestion.';
comment on column public.provider_symbols.mapping_method is
  'Evidence used for the mapping: exact ISIN+exchange, unique ISIN, exact ticker+exchange, or manual verification.';
comment on column public.provider_symbols.mapping_confidence is
  'Deterministic mapping confidence from 0 to 1; this is not a provider quality score.';
