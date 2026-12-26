CREATE OR REPLACE FUNCTION public.dp_claim_sec_facts_jobs(p_limit integer DEFAULT 3)
RETURNS TABLE(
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
SET search_path TO ''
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
      AND EXISTS (
        SELECT 1
        FROM public.provider_symbols ps
        JOIN public.securities s ON s.id = ps.security_id
        WHERE ps.provider = 'sparcero_iex'
          AND ps.active = true
          AND ps.mapping_status = 'verified'
          AND s.company_id = j.company_id
      )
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

SELECT cron.alter_job(
  job_id := 3,
  command := $cron$
    SELECT net.http_post(
      url := (
        SELECT decrypted_secret
        FROM vault.decrypted_secrets
        WHERE name = 'dp_project_url'
      ) || '/functions/v1/dp-sec-facts-worker',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', 'sb_publishable_f0tuhXUOTBl1eZ9iXt379g_CKdsA_Wt',
        'x-worker-secret', (
          SELECT decrypted_secret
          FROM vault.decrypted_secrets
          WHERE name = 'dp_worker_secret'
        )
      ),
      body := '{"batch_size":10}'::jsonb,
      timeout_milliseconds := 120000
    )
    WHERE EXISTS (
      SELECT 1
      FROM public.data_import_jobs j
      WHERE j.job_type = 'sec_facts'
        AND j.status = 'queued'
        AND (j.next_attempt_at IS NULL OR j.next_attempt_at <= now())
        AND EXISTS (
          SELECT 1
          FROM public.provider_symbols ps
          JOIN public.securities s ON s.id = ps.security_id
          WHERE ps.provider = 'sparcero_iex'
            AND ps.active = true
            AND ps.mapping_status = 'verified'
            AND s.company_id = j.company_id
        )
    );
  $cron$
);

SELECT cron.alter_job(
  job_id := 4,
  command := $cron$
    SELECT public.dp_enqueue_sec_facts(
      p_limit := 200,
      p_tickers := COALESCE(
        (
          SELECT array_agg(DISTINCT upper(s.ticker))
          FROM public.provider_symbols ps
          JOIN public.securities s ON s.id = ps.security_id
          WHERE ps.provider = 'sparcero_iex'
            AND ps.active = true
            AND ps.mapping_status = 'verified'
        ),
        ARRAY[]::text[]
      )
    );
  $cron$
);
