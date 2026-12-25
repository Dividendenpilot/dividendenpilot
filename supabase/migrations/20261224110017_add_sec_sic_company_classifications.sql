create table if not exists public.company_sic_classifications (
  company_id uuid primary key references public.companies(id) on delete cascade,
  ticker text not null,
  company_name text not null,
  sec_cik text not null,
  sec_legal_name text,
  sic_code text,
  sic_description text,
  entity_type text,
  sec_tickers text[] not null default '{}',
  sec_exchanges text[] not null default '{}',
  sector text,
  industry text,
  mapping_status text not null default 'pending'
    check (mapping_status in ('pending','mapped','review_required','not_available','ticker_mismatch')),
  mapping_method text,
  mapping_notes text,
  source_url text not null,
  retrieved_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.company_sic_classifications enable row level security;
revoke all on public.company_sic_classifications from public, anon, authenticated;
grant select, insert, update, delete on public.company_sic_classifications to service_role;
create index if not exists company_sic_classifications_status_idx
  on public.company_sic_classifications(mapping_status, ticker);
