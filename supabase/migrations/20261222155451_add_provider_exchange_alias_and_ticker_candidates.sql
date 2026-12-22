-- Preserve provider-specific symbols while matching through verified exchange aliases.
alter table public.provider_symbol_candidates
  add column if not exists match_ticker text;

create table if not exists public.provider_exchange_aliases (
  id bigint generated always as identity primary key,
  provider text not null check (length(btrim(provider)) > 0),
  provider_exchange text not null check (length(btrim(provider_exchange)) > 0),
  security_exchange text not null check (length(btrim(security_exchange)) > 0),
  mapping_status text not null default 'pending'
    check (mapping_status in ('pending','verified','rejected')),
  mapping_method text not null default 'manual'
    check (mapping_method in ('manual','mic','provider_reference')),
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(provider,provider_exchange),
  check (mapping_status <> 'verified' or verified_at is not null)
);

create index if not exists provider_exchange_aliases_security_exchange_idx
  on public.provider_exchange_aliases(provider,security_exchange)
  where mapping_status='verified';

alter table public.provider_exchange_aliases enable row level security;
revoke all on public.provider_exchange_aliases from anon,authenticated;
grant all on public.provider_exchange_aliases to service_role;

comment on table public.provider_exchange_aliases is
  'Backend-only verified translations from provider exchange identifiers to the exact exchange labels used by Dividendenpilot securities. Unreviewed exchange identifiers are never auto-matched.';

create or replace function public.dp_provider_exchange_matches(
  p_provider text,
  p_provider_exchange text,
  p_security_exchange text
)
returns boolean
language sql
stable
set search_path = ''
as $$
  select
    p_provider_exchange is not null
    and p_security_exchange is not null
    and (
      regexp_replace(upper(p_provider_exchange),'[^A-Z0-9]','','g') =
      regexp_replace(upper(p_security_exchange),'[^A-Z0-9]','','g')
      or exists (
        select 1
        from public.provider_exchange_aliases a
        where a.provider=p_provider
          and a.provider_exchange=p_provider_exchange
          and a.security_exchange=p_security_exchange
          and a.mapping_status='verified'
          and a.verified_at is not null
      )
    );
$$;

create or replace function public.dp_match_provider_symbol_candidates(
  p_provider text,
  p_limit integer default 1000
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  candidate record;
  v_match_ticker text;
  v_matched_security_id uuid;
  v_matched_exchange text;
  v_matched_isin text;
  v_matched_asset_type text;
  v_existing_security_id uuid;
  v_existing_status text;
  v_match_count integer;
  v_affected integer;
  v_matched_count integer := 0;
  v_ambiguous_count integer := 0;
  v_unmatched_count integer := 0;
  v_chosen_method text;
  v_chosen_confidence numeric;
begin
  if p_provider is null or length(btrim(p_provider)) = 0 then
    raise exception 'p_provider darf nicht leer sein';
  end if;

  for candidate in
    select c.*
    from public.provider_symbol_candidates c
    where c.provider=p_provider
      and c.status in ('pending','unmatched','ambiguous')
    order by c.imported_at,c.id
    limit greatest(1,least(coalesce(p_limit,1000),5000))
  loop
    v_match_ticker := coalesce(nullif(btrim(candidate.match_ticker),''),candidate.provider_symbol);
    v_matched_security_id := null;
    v_matched_exchange := null;
    v_matched_isin := null;
    v_matched_asset_type := null;
    v_existing_security_id := null;
    v_existing_status := null;
    v_match_count := 0;
    v_chosen_method := null;
    v_chosen_confidence := null;

    if candidate.isin is not null and length(btrim(candidate.isin)) > 0 then
      select count(*)::integer into v_match_count
      from public.securities s
      where s.active=true
        and upper(regexp_replace(coalesce(s.isin,''),'[^A-Z0-9]','','g')) =
            upper(regexp_replace(candidate.isin,'[^A-Z0-9]','','g'))
        and (candidate.asset_type is null or s.asset_type=candidate.asset_type)
        and (
          candidate.provider_exchange is null
          or public.dp_provider_exchange_matches(candidate.provider,candidate.provider_exchange,s.exchange)
        );

      if v_match_count=1 then
        select s.id,s.exchange,s.isin,s.asset_type
          into v_matched_security_id,v_matched_exchange,v_matched_isin,v_matched_asset_type
        from public.securities s
        where s.active=true
          and upper(regexp_replace(coalesce(s.isin,''),'[^A-Z0-9]','','g')) =
              upper(regexp_replace(candidate.isin,'[^A-Z0-9]','','g'))
          and (candidate.asset_type is null or s.asset_type=candidate.asset_type)
          and (
            candidate.provider_exchange is null
            or public.dp_provider_exchange_matches(candidate.provider,candidate.provider_exchange,s.exchange)
          )
        limit 1;
        v_chosen_method := case when candidate.provider_exchange is null then 'isin_unique' else 'isin_exchange' end;
        v_chosen_confidence := 1.0;
      end if;
    end if;

    -- If an ISIN was supplied but did not match, no ticker fallback is allowed.
    if v_matched_security_id is null
       and candidate.provider_exchange is not null
       and (candidate.isin is null or length(btrim(candidate.isin))=0) then
      select count(*)::integer into v_match_count
      from public.securities s
      where s.active=true
        and upper(s.ticker)=upper(v_match_ticker)
        and public.dp_provider_exchange_matches(candidate.provider,candidate.provider_exchange,s.exchange)
        and (candidate.asset_type is null or s.asset_type=candidate.asset_type);

      if v_match_count=1 then
        select s.id,s.exchange,s.isin,s.asset_type
          into v_matched_security_id,v_matched_exchange,v_matched_isin,v_matched_asset_type
        from public.securities s
        where s.active=true
          and upper(s.ticker)=upper(v_match_ticker)
          and public.dp_provider_exchange_matches(candidate.provider,candidate.provider_exchange,s.exchange)
          and (candidate.asset_type is null or s.asset_type=candidate.asset_type)
        limit 1;
        v_chosen_method := 'ticker_exchange';
        v_chosen_confidence := 0.99;
      end if;
    end if;

    if v_matched_security_id is null then
      if v_match_count>1 then
        update public.provider_symbol_candidates
        set status='ambiguous',
            matched_security_id=null,
            match_method=null,
            match_confidence=null,
            match_details='Mehrere Wertpapiere passen; keine automatische Zuordnung vorgenommen.',
            processed_at=now(),
            updated_at=now()
        where id=candidate.id;
        v_ambiguous_count := v_ambiguous_count+1;
      else
        update public.provider_symbol_candidates
        set status='unmatched',
            matched_security_id=null,
            match_method=null,
            match_confidence=null,
            match_details=case
              when candidate.isin is not null and length(btrim(candidate.isin))>0
                then 'Die angegebene ISIN stimmt mit keinem aktiven Wertpapier am angegebenen Börsenplatz überein.'
              when candidate.provider_exchange is null
                then 'Ticker ohne Börsenplatz ist nicht eindeutig zuordenbar.'
              else 'Keine eindeutige Übereinstimmung über ISIN oder Ticker+Börsenplatz.'
            end,
            processed_at=now(),
            updated_at=now()
        where id=candidate.id;
        v_unmatched_count := v_unmatched_count+1;
      end if;
      continue;
    end if;

    select ps.security_id,ps.mapping_status
      into v_existing_security_id,v_existing_status
    from public.provider_symbols ps
    where ps.provider=candidate.provider
      and ps.provider_symbol=candidate.provider_symbol
      and coalesce(ps.exchange,'')=coalesce(v_matched_exchange,'');

    if v_existing_status='verified'
       and v_existing_security_id is distinct from v_matched_security_id then
      update public.provider_symbol_candidates
      set status='ambiguous',
          matched_security_id=null,
          match_method=null,
          match_confidence=null,
          match_details='Ein bereits verifiziertes Provider-Kürzel verweist an diesem Börsenplatz auf ein anderes Wertpapier; Mapping bleibt unverändert.',
          processed_at=now(),
          updated_at=now()
      where id=candidate.id;
      v_ambiguous_count := v_ambiguous_count+1;
      continue;
    end if;

    insert into public.provider_symbols(
      provider,provider_symbol,security_id,exchange,isin,asset_type,active,
      mapping_status,mapping_method,mapping_confidence,verified_at,imported_at
    )
    values(
      candidate.provider,candidate.provider_symbol,v_matched_security_id,
      v_matched_exchange,v_matched_isin,v_matched_asset_type,
      true,'verified',v_chosen_method,v_chosen_confidence,now(),now()
    )
    on conflict(provider,provider_symbol,(coalesce(exchange,''))) do update
      set security_id=excluded.security_id,
          isin=excluded.isin,
          asset_type=excluded.asset_type,
          active=true,
          mapping_status='verified',
          mapping_method=excluded.mapping_method,
          mapping_confidence=excluded.mapping_confidence,
          verified_at=now(),
          imported_at=now()
      where public.provider_symbols.mapping_status<>'verified'
         or public.provider_symbols.security_id=excluded.security_id;

    get diagnostics v_affected=row_count;
    if v_affected=0 then
      update public.provider_symbol_candidates
      set status='ambiguous',
          matched_security_id=null,
          match_method=null,
          match_confidence=null,
          match_details='Konflikt mit vorhandenem Provider-Mapping; keine Überschreibung vorgenommen.',
          processed_at=now(),
          updated_at=now()
      where id=candidate.id;
      v_ambiguous_count := v_ambiguous_count+1;
    else
      update public.provider_symbol_candidates
      set status='matched',
          matched_security_id=v_matched_security_id,
          match_method=v_chosen_method,
          match_confidence=v_chosen_confidence,
          match_details='Eindeutige Übereinstimmung validiert.',
          processed_at=now(),
          updated_at=now()
      where id=candidate.id;
      v_matched_count := v_matched_count+1;
    end if;
  end loop;

  return jsonb_build_object(
    'provider',p_provider,
    'matched',v_matched_count,
    'ambiguous',v_ambiguous_count,
    'unmatched',v_unmatched_count
  );
end;
$$;

revoke all on function public.dp_provider_exchange_matches(text,text,text) from public,anon,authenticated;
grant execute on function public.dp_provider_exchange_matches(text,text,text) to service_role;
revoke all on function public.dp_match_provider_symbol_candidates(text,integer) from public,anon,authenticated;
grant execute on function public.dp_match_provider_symbol_candidates(text,integer) to service_role;

comment on column public.provider_symbol_candidates.match_ticker is
  'Normalized underlying ticker used only for matching; provider_symbol remains the exact original symbol used for API requests.';
