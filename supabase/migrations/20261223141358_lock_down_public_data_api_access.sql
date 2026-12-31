-- Keep the public Data API surface intentionally small.
-- Both website versions use read-only search RPCs and the analysis Edge Function;
-- no browser client needs direct table or view access.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;

-- Prevent future objects created by the project migration owner from being
-- exposed automatically to anonymous or authenticated clients.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Preserve the existing legacy search API after removing direct table reads.
-- It is read-only, accepts bounded search text, caps the result count, and uses
-- a fixed empty search_path with fully-qualified relation names.
CREATE OR REPLACE FUNCTION public.search_securities(
  search_text text,
  result_limit integer DEFAULT 20
)
RETURNS TABLE(
  security_id uuid,
  ticker text,
  exchange text,
  security_name text,
  company_name text,
  country text,
  currency text,
  listing_type text,
  data_source text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT
    s.id,
    s.ticker,
    s.exchange,
    s.name,
    c.name,
    c.country,
    s.currency,
    s.listing_type,
    s.data_source
  FROM public.securities AS s
  LEFT JOIN public.companies AS c
    ON c.id = s.company_id
  WHERE s.active IS TRUE
    AND NULLIF(TRIM(search_text), '') IS NOT NULL
    AND LENGTH(TRIM(search_text)) <= 80
    AND (
      s.ticker ILIKE '%' || TRIM(search_text) || '%'
      OR s.name ILIKE '%' || TRIM(search_text) || '%'
      OR c.name ILIKE '%' || TRIM(search_text) || '%'
    )
  ORDER BY
    CASE
      WHEN UPPER(s.ticker) = UPPER(TRIM(search_text)) THEN 0
      WHEN UPPER(s.ticker) LIKE UPPER(TRIM(search_text)) || '%' THEN 1
      WHEN UPPER(c.name) = UPPER(TRIM(search_text)) THEN 2
      ELSE 3
    END,
    s.ticker
  LIMIT LEAST(GREATEST(COALESCE(result_limit, 20), 1), 50);
$function$;

-- Do not leave a second, unused invoker RPC as an alternative public path.
REVOKE EXECUTE ON FUNCTION public.search_securities_v2(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.search_securities(text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_securities(text, integer) TO anon, authenticated, service_role;
