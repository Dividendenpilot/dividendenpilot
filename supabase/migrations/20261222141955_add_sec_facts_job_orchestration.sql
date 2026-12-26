
ALTER TABLE public.data_import_jobs
ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz;

CREATE INDEX IF NOT EXISTS data_import_jobs_ready_idx
ON public.data_import_jobs (priority, created_at)
WHERE status = 'queued';

CREATE OR REPLACE FUNCTION public.dp_enqueue_sec_facts(
  p_limit integer DEFAULT 10000,
  p_tickers text[] DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_run_id uuid;
  v_requested integer := 0;
  v_queued integer := 0;
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 20000 THEN
    RAISE EXCEPTION 'p_limit muss zwischen 1 und 20000 liegen';
  END IF;

  INSERT INTO public.data_import_runs
    (import_type, status, requested_count, queued_count, metadata)
  VALUES
    ('sec_facts', 'queued', 0, 0,
     jsonb_build_object('source', 'dp_enqueue_sec_facts'))
  RETURNING id INTO v_run_id;

  SELECT count(*)::integer
  INTO v_requested
  FROM (
    SELECT DISTINCT ON (s.company_id)
      s.company_id
    FROM public.securities s
    JOIN public.company_sec_ciks c
      ON c.company_id = s.company_id
    WHERE s.active = true
      AND s.company_id IS NOT NULL
      AND (
        p_tickers IS NULL
        OR upper(s.ticker) = ANY (
          SELECT upper(x) FROM unnest(p_tickers) AS x
        )
      )
    ORDER BY
      s.company_id,
      CASE
        WHEN upper(coalesce(s.exchange, '')) IN ('NYSE', 'NASDAQ', 'NASDAQGS', 'NASDAQGM', 'NASDAQCM') THEN 0
        WHEN upper(coalesce(s.exchange, '')) LIKE '%NYSE%' THEN 1
        ELSE 2
      END,
      s.ticker
    LIMIT p_limit
  ) candidates;

  INSERT INTO public.data_import_jobs (
    run_id, company_id, security_id, ticker, exchange,
    job_type, status, priority
  )
  SELECT
    v_run_id,
    candidates.company_id,
    candidates.security_id,
    candidates.ticker,
    candidates.exchange,
    'sec_facts',
    'queued',
    100
  FROM (
    SELECT DISTINCT ON (s.company_id)
      s.company_id, s.id AS security_id, s.ticker, s.exchange
    FROM public.securities s
    JOIN public.company_sec_ciks c
      ON c.company_id = s.company_id
    WHERE s.active = true
      AND s.company_id IS NOT NULL
      AND (
        p_tickers IS NULL
        OR upper(s.ticker) = ANY (
          SELECT upper(x) FROM unnest(p_tickers) AS x
        )
      )
    ORDER BY
      s.company_id,
      CASE
        WHEN upper(coalesce(s.exchange, '')) IN ('NYSE', 'NASDAQ', 'NASDAQGS', 'NASDAQGM', 'NASDAQCM') THEN 0
        WHEN upper(coalesce(s.exchange, '')) LIKE '%NYSE%' THEN 1
        ELSE 2
      END,
      s.ticker
    LIMIT p_limit
  ) candidates
  ON CONFLICT (company_id, job_type)
    WHERE status IN ('queued', 'running')
  DO NOTHING;

  GET DIAGNOSTICS v_queued = ROW_COUNT;

  UPDATE public.data_import_runs
  SET
    requested_count = v_requested,
    queued_count = v_queued,
    status = CASE WHEN v_queued > 0 THEN 'queued' ELSE 'completed' END,
    finished_at = CASE WHEN v_queued = 0 THEN now() ELSE NULL END,
    metadata = metadata || jsonb_build_object(
      'skipped_existing_active_jobs', greatest(v_requested - v_queued, 0)
    )
  WHERE id = v_run_id;

  RETURN jsonb_build_object(
    'success', true,
    'run_id', v_run_id,
    'requested', v_requested,
    'queued', v_queued,
    'skipped_existing_active_jobs', greatest(v_requested - v_queued, 0)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.dp_claim_sec_facts_jobs(
  p_limit integer DEFAULT 3
)
RETURNS TABLE (
  id uuid,
  run_id uuid,
  company_id uuid,
  ticker text,
  exchange text,
  attempt_count integer,
  max_attempts integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 10 THEN
    RAISE EXCEPTION 'p_limit muss zwischen 1 und 10 liegen';
  END IF;

  RETURN QUERY
  WITH picked AS (
    SELECT j.id
    FROM public.data_import_jobs j
    WHERE j.job_type = 'sec_facts'
      AND j.status = 'queued'
      AND (j.next_attempt_at IS NULL OR j.next_attempt_at <= now())
    ORDER BY j.priority ASC, j.created_at ASC
    FOR UPDATE SKIP LOCKED
    LIMIT p_limit
  )
  UPDATE public.data_import_jobs j
  SET
    status = 'running',
    attempt_count = j.attempt_count + 1,
    started_at = coalesce(j.started_at, now()),
    updated_at = now(),
    error_message = NULL
  FROM picked
  WHERE j.id = picked.id
  RETURNING
    j.id, j.run_id, j.company_id, j.ticker, j.exchange,
    j.attempt_count, j.max_attempts;
END;
$function$;

REVOKE ALL ON FUNCTION public.dp_enqueue_sec_facts(integer, text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.dp_claim_sec_facts_jobs(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dp_enqueue_sec_facts(integer, text[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.dp_claim_sec_facts_jobs(integer) TO service_role;
