
create index if not exists company_data_status_last_run_id_idx
  on public.company_data_status (last_run_id)
  where last_run_id is not null;

create index if not exists data_import_jobs_security_id_idx
  on public.data_import_jobs (security_id)
  where security_id is not null;

drop index if exists public.security_market_quotes_fetched_at_idx;
