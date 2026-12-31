-- Canonical daily-price payload can preserve OHLCV and provider timestamps
-- when the external data licence is eventually approved.
alter table public.daily_prices
  add column if not exists open_price numeric,
  add column if not exists high_price numeric,
  add column if not exists low_price numeric,
  add column if not exists adjusted_close_price numeric,
  add column if not exists volume bigint,
  add column if not exists provider_timestamp timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid='public.daily_prices'::regclass and conname='daily_prices_close_price_positive_check') then
    alter table public.daily_prices add constraint daily_prices_close_price_positive_check check (close_price > 0);
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.daily_prices'::regclass and conname='daily_prices_ohlc_positive_check') then
    alter table public.daily_prices add constraint daily_prices_ohlc_positive_check
      check (
        (open_price is null or open_price > 0) and
        (high_price is null or high_price > 0) and
        (low_price is null or low_price > 0) and
        (adjusted_close_price is null or adjusted_close_price > 0) and
        (volume is null or volume >= 0)
      );
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.daily_prices'::regclass and conname='daily_prices_ohlc_range_check') then
    alter table public.daily_prices add constraint daily_prices_ohlc_range_check
      check (
        (high_price is null or low_price is null or high_price >= low_price) and
        (high_price is null or close_price <= high_price) and
        (low_price is null or close_price >= low_price) and
        (high_price is null or open_price is null or open_price <= high_price) and
        (low_price is null or open_price is null or open_price >= low_price)
      );
  end if;
end
$$;

comment on column public.daily_prices.provider_timestamp is
  'Actual market/provider timestamp only when supplied by the licensed provider. fetched_at remains the Dividendenpilot ingestion time.';

-- Single-provider gate: no public price import is possible until a specific
-- provider and its external-display rights are explicitly approved.
create table if not exists public.market_data_provider_config (
  id smallint primary key default 1 check (id = 1),
  provider text,
  enabled boolean not null default false,
  external_display_authorized boolean not null default false,
  approved_at timestamptz,
  terms_reference text,
  notes text,
  updated_at timestamptz not null default now(),
  constraint market_data_provider_config_approval_check
    check (
      not enabled
      or (
        provider is not null
        and length(btrim(provider)) > 0
        and external_display_authorized = true
        and approved_at is not null
      )
    )
);

insert into public.market_data_provider_config(id, provider, enabled, external_display_authorized)
values (1, null, false, false)
on conflict (id) do nothing;

alter table public.market_data_provider_config enable row level security;
revoke all on public.market_data_provider_config from anon, authenticated;
grant all on public.market_data_provider_config to service_role;

comment on table public.market_data_provider_config is
  'Backend-only market-data provider gate. Public display and job creation remain disabled until a documented provider licence is approved.';

-- Listing-level queue. This is separate from the SEC company queue because
-- several active listings can belong to one company and have different symbols.
create table if not exists public.market_data_import_jobs (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_symbol_id bigint not null references public.provider_symbols(id) on delete cascade,
  security_id uuid not null references public.securities(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  status text not null default 'queued'
    check (status in ('queued','running','succeeded','failed','skipped')),
  priority integer not null default 100,
  attempt_count integer not null default 0 check (attempt_count >= 0),
  max_attempts integer not null default 5 check (max_attempts between 1 and 20),
  next_attempt_at timestamptz,
  locked_by text,
  lease_expires_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  result jsonb not null default '{}'::jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint market_data_import_jobs_period_check check (period_start <= period_end)
);

create unique index if not exists market_data_import_jobs_mapping_period_uidx
  on public.market_data_import_jobs(provider_symbol_id, period_start, period_end);
create index if not exists market_data_import_jobs_claim_idx
  on public.market_data_import_jobs(provider, status, next_attempt_at, priority, created_at);
create index if not exists market_data_import_jobs_security_id_idx
  on public.market_data_import_jobs(security_id);

alter table public.market_data_import_jobs enable row level security;
revoke all on public.market_data_import_jobs from anon, authenticated;
grant all on public.market_data_import_jobs to service_role;

comment on table public.market_data_import_jobs is
  'Backend-only, listing-level market-data queue. Jobs can be created only for verified provider mappings after public display licensing is explicitly enabled.';

create or replace function public.dp_enqueue_market_data_jobs(
  p_provider text,
  p_period_start date,
  p_period_end date,
  p_limit integer default 10000,
  p_security_ids uuid[] default null
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_config public.market_data_provider_config%rowtype;
  v_inserted integer := 0;
begin
  select * into v_config
  from public.market_data_provider_config
  where id = 1;

  if not found
     or v_config.enabled is not true
     or v_config.external_display_authorized is not true
     or v_config.provider is distinct from p_provider then
    raise exception 'Market-Data-Provider ist nicht für externe Anzeige freigegeben.';
  end if;

  if p_period_start is null or p_period_end is null or p_period_start > p_period_end then
    raise exception 'Ungültiger Kursdaten-Zeitraum.';
  end if;

  if p_provider is null or length(btrim(p_provider)) = 0 then
    raise exception 'p_provider darf nicht leer sein.';
  end if;

  with candidates as (
    select
      ps.id as provider_symbol_id,
      ps.provider,
      ps.security_id
    from public.provider_symbols ps
    join public.securities s on s.id = ps.security_id
    where ps.provider = p_provider
      and ps.active = true
      and ps.mapping_status = 'verified'
      and ps.verified_at is not null
      and s.active = true
      and (p_security_ids is null or s.id = any(p_security_ids))
    order by s.id
    limit greatest(1, least(coalesce(p_limit,10000),10000))
  )
  insert into public.market_data_import_jobs(
    provider, provider_symbol_id, security_id, period_start, period_end,
    status, next_attempt_at, error_message, updated_at
  )
  select
    c.provider, c.provider_symbol_id, c.security_id, p_period_start, p_period_end,
    'queued', now(), null, now()
  from candidates c
  on conflict (provider_symbol_id, period_start, period_end) do update
    set status = case
          when public.market_data_import_jobs.status in ('failed','skipped') then 'queued'
          else public.market_data_import_jobs.status
        end,
        next_attempt_at = case
          when public.market_data_import_jobs.status in ('failed','skipped') then now()
          else public.market_data_import_jobs.next_attempt_at
        end,
        error_message = case
          when public.market_data_import_jobs.status in ('failed','skipped') then null
          else public.market_data_import_jobs.error_message
        end,
        updated_at = case
          when public.market_data_import_jobs.status in ('failed','skipped') then now()
          else public.market_data_import_jobs.updated_at
        end;

  get diagnostics v_inserted = row_count;

  return jsonb_build_object(
    'success', true,
    'provider', p_provider,
    'jobs_inserted_or_requeued', v_inserted,
    'period_start', p_period_start,
    'period_end', p_period_end
  );
end;
$$;

create or replace function public.dp_claim_market_data_jobs(
  p_provider text,
  p_limit integer default 100,
  p_worker_id text default 'market-data-worker'
)
returns table(
  job_id uuid,
  provider text,
  provider_symbol_id bigint,
  security_id uuid,
  provider_symbol text,
  exchange text,
  currency text,
  period_start date,
  period_end date,
  attempt_count integer,
  max_attempts integer
)
language plpgsql
set search_path = ''
as $$
declare
  v_config public.market_data_provider_config%rowtype;
begin
  select * into v_config
  from public.market_data_provider_config
  where id = 1;

  if not found
     or v_config.enabled is not true
     or v_config.external_display_authorized is not true
     or v_config.provider is distinct from p_provider then
    raise exception 'Market-Data-Provider ist nicht für externe Anzeige freigegeben.';
  end if;

  if p_worker_id is null or length(btrim(p_worker_id)) = 0 or length(p_worker_id) > 120 then
    raise exception 'Ungültige Worker-Kennung.';
  end if;

  update public.market_data_import_jobs j
  set status = 'failed',
      error_message = 'Worker-Lease abgelaufen; maximale Anzahl Versuche erreicht.',
      completed_at = now(),
      lease_expires_at = null,
      locked_by = null,
      updated_at = now()
  where j.provider = p_provider
    and j.status = 'running'
    and j.lease_expires_at < now()
    and j.attempt_count >= j.max_attempts;

  return query
  with eligible as (
    select j.id
    from public.market_data_import_jobs j
    join public.provider_symbols ps
      on ps.id = j.provider_symbol_id
     and ps.provider = j.provider
     and ps.security_id = j.security_id
     and ps.active = true
     and ps.mapping_status = 'verified'
     and ps.verified_at is not null
    join public.securities s
      on s.id = j.security_id and s.active = true
    where j.provider = p_provider
      and j.attempt_count < j.max_attempts
      and (
        (j.status = 'queued' and (j.next_attempt_at is null or j.next_attempt_at <= now()))
        or (j.status = 'running' and j.lease_expires_at < now())
      )
    order by j.priority, j.created_at
    limit greatest(1, least(coalesce(p_limit,100),250))
    for update of j skip locked
  ),
  claimed as (
    update public.market_data_import_jobs j
    set status = 'running',
        attempt_count = j.attempt_count + 1,
        started_at = now(),
        completed_at = null,
        locked_by = p_worker_id,
        lease_expires_at = now() + interval '5 minutes',
        error_message = null,
        updated_at = now()
    from eligible e
    where j.id = e.id
    returning j.*
  )
  select
    c.id,
    c.provider,
    c.provider_symbol_id,
    c.security_id,
    ps.provider_symbol,
    ps.exchange,
    s.currency,
    c.period_start,
    c.period_end,
    c.attempt_count,
    c.max_attempts
  from claimed c
  join public.provider_symbols ps on ps.id = c.provider_symbol_id
  join public.securities s on s.id = c.security_id;
end;
$$;

create or replace function public.dp_finish_market_data_job(
  p_job_id uuid,
  p_success boolean,
  p_result jsonb default '{}'::jsonb,
  p_error text default null,
  p_retry_delay_seconds integer default 300
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_job public.market_data_import_jobs%rowtype;
  v_status text;
  v_next_attempt timestamptz;
begin
  select * into v_job
  from public.market_data_import_jobs
  where id = p_job_id
  for update;

  if not found then
    raise exception 'Market-Data-Auftrag nicht gefunden.';
  end if;

  if v_job.status <> 'running' then
    raise exception 'Market-Data-Auftrag ist nicht im Status running.';
  end if;

  if p_success is true then
    v_status := 'succeeded';
    v_next_attempt := null;
  elsif v_job.attempt_count < v_job.max_attempts then
    v_status := 'queued';
    v_next_attempt := now() + make_interval(secs => greatest(30, least(coalesce(p_retry_delay_seconds,300),21600)));
  else
    v_status := 'failed';
    v_next_attempt := null;
  end if;

  update public.market_data_import_jobs
  set status = v_status,
      result = coalesce(p_result,'{}'::jsonb),
      error_message = case when p_success then null else left(coalesce(p_error,'Unbekannter Kursdatenfehler.'),2000) end,
      next_attempt_at = v_next_attempt,
      completed_at = case when v_status in ('succeeded','failed') then now() else null end,
      lease_expires_at = null,
      locked_by = null,
      updated_at = now()
  where id = p_job_id;

  return jsonb_build_object(
    'job_id',p_job_id,
    'status',v_status,
    'next_attempt_at',v_next_attempt,
    'attempt_count',v_job.attempt_count
  );
end;
$$;

create or replace function public.dp_store_market_data_job_prices(
  p_job_id uuid,
  p_rows jsonb
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_job public.market_data_import_jobs%rowtype;
  v_config public.market_data_provider_config%rowtype;
  v_mapping public.provider_symbols%rowtype;
  v_security public.securities%rowtype;
  v_item jsonb;
  v_date date;
  v_open numeric;
  v_high numeric;
  v_low numeric;
  v_close numeric;
  v_adjusted_close numeric;
  v_volume bigint;
  v_currency text;
  v_provider_timestamp timestamptz;
  v_count integer := 0;
begin
  select * into v_job
  from public.market_data_import_jobs
  where id = p_job_id
  for update;

  if not found or v_job.status <> 'running' then
    raise exception 'Market-Data-Auftrag fehlt oder ist nicht im Status running.';
  end if;

  select * into v_config
  from public.market_data_provider_config
  where id = 1;

  if not found
     or v_config.enabled is not true
     or v_config.external_display_authorized is not true
     or v_config.provider is distinct from v_job.provider then
    raise exception 'Market-Data-Provider ist nicht für externe Anzeige freigegeben.';
  end if;

  select * into v_mapping
  from public.provider_symbols ps
  where ps.id = v_job.provider_symbol_id
    and ps.provider = v_job.provider
    and ps.security_id = v_job.security_id
    and ps.active = true
    and ps.mapping_status = 'verified'
    and ps.verified_at is not null;

  if not found then
    raise exception 'Verifiziertes Provider-Mapping fehlt oder wurde deaktiviert.';
  end if;

  select * into v_security
  from public.securities s
  where s.id = v_job.security_id
    and s.active = true;

  if not found then
    raise exception 'Aktives Wertpapier nicht gefunden.';
  end if;

  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 5000 then
    raise exception 'Kursdaten müssen als JSON-Array mit maximal 5.000 Datensätzen übergeben werden.';
  end if;

  for v_item in select value from jsonb_array_elements(p_rows)
  loop
    v_date := (v_item->>'date')::date;
    if v_date < v_job.period_start or v_date > v_job.period_end then
      raise exception 'Kursdatum % liegt außerhalb des Auftragszeitraums.', v_date;
    end if;

    v_close := nullif(v_item->>'close','')::numeric;
    v_open := nullif(v_item->>'open','')::numeric;
    v_high := nullif(v_item->>'high','')::numeric;
    v_low := nullif(v_item->>'low','')::numeric;
    v_adjusted_close := nullif(v_item->>'adjusted_close','')::numeric;
    v_volume := nullif(v_item->>'volume','')::bigint;
    v_currency := upper(coalesce(nullif(v_item->>'currency',''),v_security.currency));
    v_provider_timestamp := nullif(v_item->>'provider_timestamp','')::timestamptz;

    if v_close is null or v_close <= 0 then
      raise exception 'Ungültiger oder fehlender Schlusskurs für %.', v_date;
    end if;
    if v_open is not null and v_open <= 0 then raise exception 'Ungültiger Eröffnungskurs für %.',v_date; end if;
    if v_high is not null and v_high <= 0 then raise exception 'Ungültiges Tageshoch für %.',v_date; end if;
    if v_low is not null and v_low <= 0 then raise exception 'Ungültiges Tagestief für %.',v_date; end if;
    if v_adjusted_close is not null and v_adjusted_close <= 0 then raise exception 'Ungültiger bereinigter Schlusskurs für %.',v_date; end if;
    if v_volume is not null and v_volume < 0 then raise exception 'Ungültiges Volumen für %.',v_date; end if;

    if v_high is not null and v_low is not null and v_high < v_low then
      raise exception 'Tageshoch liegt unter dem Tagestief für %.',v_date;
    end if;
    if v_high is not null and v_close > v_high then raise exception 'Schlusskurs liegt über Tageshoch für %.',v_date; end if;
    if v_low is not null and v_close < v_low then raise exception 'Schlusskurs liegt unter Tagestief für %.',v_date; end if;
    if v_high is not null and v_open is not null and v_open > v_high then raise exception 'Eröffnungskurs liegt über Tageshoch für %.',v_date; end if;
    if v_low is not null and v_open is not null and v_open < v_low then raise exception 'Eröffnungskurs liegt unter Tagestief für %.',v_date; end if;

    if v_currency is null or v_currency !~ '^[A-Z]{3}$' then
      raise exception 'Ungültige Kurswährung für %.',v_date;
    end if;
    if v_security.currency is not null and v_currency <> upper(v_security.currency) then
      raise exception 'Kurswährung % stimmt nicht mit Wertpapierwährung % überein.',v_currency,v_security.currency;
    end if;

    insert into public.daily_prices(
      security_id,price_date,close_price,currency,source,fetched_at,
      open_price,high_price,low_price,adjusted_close_price,volume,provider_timestamp
    )
    values(
      v_job.security_id,v_date,v_close,v_currency,v_job.provider,now(),
      v_open,v_high,v_low,v_adjusted_close,v_volume,v_provider_timestamp
    )
    on conflict(security_id,price_date) do update
      set close_price=excluded.close_price,
          currency=excluded.currency,
          source=excluded.source,
          fetched_at=now(),
          open_price=excluded.open_price,
          high_price=excluded.high_price,
          low_price=excluded.low_price,
          adjusted_close_price=excluded.adjusted_close_price,
          volume=excluded.volume,
          provider_timestamp=excluded.provider_timestamp;

    v_count := v_count+1;
  end loop;

  update public.market_data_import_jobs
  set status='succeeded',
      result=jsonb_build_object('rows_upserted',v_count,'provider',v_job.provider),
      error_message=null,
      next_attempt_at=null,
      completed_at=now(),
      lease_expires_at=null,
      locked_by=null,
      updated_at=now()
  where id=p_job_id;

  return jsonb_build_object(
    'success',true,
    'job_id',p_job_id,
    'provider',v_job.provider,
    'rows_upserted',v_count
  );
end;
$$;

revoke all on function public.dp_enqueue_market_data_jobs(text,date,date,integer,uuid[]) from public,anon,authenticated;
revoke all on function public.dp_claim_market_data_jobs(text,integer,text) from public,anon,authenticated;
revoke all on function public.dp_finish_market_data_job(uuid,boolean,jsonb,text,integer) from public,anon,authenticated;
revoke all on function public.dp_store_market_data_job_prices(uuid,jsonb) from public,anon,authenticated;

grant execute on function public.dp_enqueue_market_data_jobs(text,date,date,integer,uuid[]) to service_role;
grant execute on function public.dp_claim_market_data_jobs(text,integer,text) to service_role;
grant execute on function public.dp_finish_market_data_job(uuid,boolean,jsonb,text,integer) to service_role;
grant execute on function public.dp_store_market_data_job_prices(uuid,jsonb) to service_role;

comment on function public.dp_enqueue_market_data_jobs(text,date,date,integer,uuid[]) is
  'Creates listing-level price-history jobs only after explicit external-display licensing approval.';
comment on function public.dp_claim_market_data_jobs(text,integer,text) is
  'Claims market-data import jobs using SKIP LOCKED and five-minute leases for concurrent workers.';
comment on function public.dp_store_market_data_job_prices(uuid,jsonb) is
  'Validates listing mapping, date window, OHLCV integrity and currency before storing licensed daily prices.';
