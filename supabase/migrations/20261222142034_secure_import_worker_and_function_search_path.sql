
CREATE OR REPLACE FUNCTION public.dp_get_worker_secret()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT decrypted_secret
  FROM vault.decrypted_secrets
  WHERE name = 'dp_worker_secret'
  LIMIT 1;
$function$;

REVOKE ALL ON FUNCTION public.dp_get_worker_secret() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dp_get_worker_secret() TO service_role;

REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

ALTER FUNCTION public.search_securities_v2(text)
SET search_path = public, pg_temp;
