CREATE OR REPLACE FUNCTION public.dp_enqueue_sec_facts(p_limit integer DEFAULT 10000, p_tickers text[] DEFAULT NULL::text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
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
      AND NOT EXISTS (
        SELECT 1
        FROM public.company_data_status ds
        WHERE ds.company_id = s.company_id
          AND ds.data_type = 'fundamentals'
          AND (
            (ds.status IN ('current', 'partial')
              AND ds.last_success_at >= now() - interval '7 days')
            OR
            (ds.status = 'unsupported'
              AND ds.last_attempted_at >= now() - interval '180 days')
          )
      )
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
      AND NOT EXISTS (
        SELECT 1
        FROM public.company_data_status ds
        WHERE ds.company_id = s.company_id
          AND ds.data_type = 'fundamentals'
          AND (
            (ds.status IN ('current', 'partial')
              AND ds.last_success_at >= now() - interval '7 days')
            OR
            (ds.status = 'unsupported'
              AND ds.last_attempted_at >= now() - interval '180 days')
          )
      )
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

  INSERT INTO public.company_data_status (
    company_id, data_type, status, source, last_run_id, updated_at
  )
  SELECT
    j.company_id, 'fundamentals', 'queued', 'SEC CompanyFacts', v_run_id, now()
  FROM public.data_import_jobs j
  WHERE j.run_id = v_run_id
    AND j.status = 'queued'
  ON CONFLICT (company_id, data_type)
  DO UPDATE SET
    status = 'queued',
    source = 'SEC CompanyFacts',
    last_run_id = EXCLUDED.last_run_id,
    error_message = NULL,
    updated_at = now();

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
$function$
