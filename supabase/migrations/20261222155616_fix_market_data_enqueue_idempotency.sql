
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
    set status='queued',
        next_attempt_at=now(),
        error_message=null,
        completed_at=null,
        updated_at=now()
    where public.market_data_import_jobs.status in ('failed','skipped');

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

revoke all on function public.dp_enqueue_market_data_jobs(text,date,date,integer,uuid[]) from public,anon,authenticated;
grant execute on function public.dp_enqueue_market_data_jobs(text,date,date,integer,uuid[]) to service_role;
comment on function public.dp_enqueue_market_data_jobs(text,date,date,integer,uuid[]) is
  'Creates listing-level price-history jobs only after explicit external-display licensing approval. Idempotent: succeeded, queued and running jobs are not counted or modified; failed/skipped jobs may be requeued.';
