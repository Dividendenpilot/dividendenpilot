
DO $$
BEGIN
  PERFORM cron.unschedule(2);
  PERFORM cron.schedule(
    'dp-sec-facts-worker-every-minute',
    '* * * * *',
    $job$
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
        FROM public.data_import_jobs
        WHERE job_type = 'sec_facts'
          AND status = 'queued'
          AND (next_attempt_at IS NULL OR next_attempt_at <= now())
      );
    $job$
  );
END $$;
