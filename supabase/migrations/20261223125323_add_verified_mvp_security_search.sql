CREATE OR REPLACE FUNCTION public.search_mvp_securities(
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
SET search_path = ''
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
  JOIN public.provider_symbols AS ps
    ON ps.security_id = s.id
   AND ps.provider = 'sparcero_iex'
   AND ps.active IS TRUE
   AND ps.mapping_status = 'verified'
  LEFT JOIN public.companies AS c
    ON c.id = s.company_id
  WHERE s.active IS TRUE
    AND NULLIF(TRIM(search_text), '') IS NOT NULL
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

REVOKE ALL ON FUNCTION public.search_mvp_securities(text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_mvp_securities(text, integer) TO anon, authenticated;

COMMENT ON FUNCTION public.search_mvp_securities(text, integer) IS
  'Public, bounded search for the 200-stock Dividendenpilot MVP. Only securities with an active, verified Sparcero IEX mapping are returned.';
