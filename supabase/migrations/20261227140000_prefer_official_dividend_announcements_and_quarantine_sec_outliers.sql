-- Prefer a recent official recurring dividend declaration for current yield,
-- and quarantine implausible SEC per-share facts without changing raw company_facts.
--
-- Mosaic's 2026 10-Q reports dividends of $0.22 per share in its statements,
-- but SEC CompanyFacts exposes selected USD/shares facts as 220000/440000.
-- The issuer's primary announcement confirms $0.22 per share:
-- https://investors.mosaicco.com/press-releases/news-details/2026/Mosaic-Announces-Quarterly-Dividend-of-0-22-Per-Share-9f05536a0/default.aspx
--
-- Facts above $100 per share are retained in company_facts for auditability,
-- but are excluded from derived dividend-per-share views pending verification.

CREATE OR REPLACE VIEW public.company_dividend_quarters
WITH (security_invoker = true)
AS
WITH ranked AS (
  SELECT
    c.id AS company_id,
    c.name AS company_name,
    c.sec_cik,
    cf.taxonomy,
    cf.fact_tag,
    cf.unit,
    cf.period_start AS quarter_start,
    cf.period_end AS quarter_end,
    cf.fact_value AS dividend_per_share,
    cf.fiscal_year,
    cf.fiscal_period,
    cf.form,
    cf.filed,
    cf.accession_number,
    row_number() OVER (
      PARTITION BY cf.company_id, cf.taxonomy, cf.fact_tag, cf.unit,
                   cf.period_start_key, cf.period_end
      ORDER BY cf.filed DESC NULLS LAST, cf.fetched_at DESC, cf.id DESC
    ) AS version_rank
  FROM public.company_facts cf
  JOIN public.companies c ON c.id = cf.company_id
  WHERE cf.fact_tag IN (
      'CommonStockDividendsPerShareDeclared',
      'CommonStockDividendsPerShareCashPaid'
    )
    AND cf.taxonomy = 'us-gaap'
    AND cf.unit = 'USD/shares'
    AND cf.period_start IS NOT NULL
    AND cf.fact_value > 0
    AND cf.fact_value <= 100
    AND (cf.period_end - cf.period_start + 1) BETWEEN 70 AND 110
    AND (
      cf.fact_tag = 'CommonStockDividendsPerShareDeclared'
      OR (
        cf.fact_tag = 'CommonStockDividendsPerShareCashPaid'
        AND NOT EXISTS (
          SELECT 1
          FROM public.company_facts preferred
          WHERE preferred.company_id = cf.company_id
            AND preferred.taxonomy = 'us-gaap'
            AND preferred.fact_tag = 'CommonStockDividendsPerShareDeclared'
            AND preferred.unit = cf.unit
            AND preferred.period_start = cf.period_start
            AND preferred.period_end = cf.period_end
        )
      )
    )
)
SELECT
  company_id,
  company_name,
  sec_cik,
  quarter_start,
  quarter_end,
  dividend_per_share,
  unit,
  fiscal_year,
  fiscal_period,
  form,
  filed,
  accession_number,
  'SEC CompanyFacts'::text AS source
FROM ranked
WHERE version_rank = 1;

CREATE OR REPLACE VIEW public.company_dividend_declarations
WITH (security_invoker = true)
AS
WITH source_facts AS (
  SELECT
    cf.company_id,
    c.name AS company_name,
    c.sec_cik,
    cf.taxonomy,
    cf.fact_tag,
    cf.unit,
    cf.period_start,
    cf.period_end,
    (cf.period_end - cf.period_start + 1) AS period_days,
    cf.fact_value AS dividend_per_share,
    cf.fiscal_year,
    cf.fiscal_period,
    cf.form,
    cf.filed,
    cf.accession_number,
    cf.fetched_at,
    CASE
      WHEN cf.taxonomy = 'us-gaap'
        AND cf.fact_tag = 'CommonStockDividendsPerShareDeclared' THEN 'declared'
      WHEN cf.taxonomy = 'us-gaap'
        AND cf.fact_tag = 'CommonStockDividendsPerShareCashPaid' THEN 'paid'
      WHEN cf.fact_tag = 'DividendsRecognisedAsDistributionsToOwnersPerShare' THEN 'recognized'
      WHEN cf.fact_tag = 'DividendsProposedOrDeclaredBeforeFinancialStatementsAuthorisedForIssueButNotRecognisedAsDistributionToOwnersPerShare' THEN 'proposed'
      ELSE 'other'
    END AS declaration_type
  FROM public.company_facts cf
  JOIN public.companies c ON c.id = cf.company_id
  WHERE cf.period_start IS NOT NULL
    AND cf.period_end IS NOT NULL
    AND cf.fact_value IS NOT NULL
    AND cf.fact_value > 0
    AND cf.fact_value <= 100
    AND (
      (
        cf.taxonomy = 'us-gaap'
        AND cf.fact_tag = 'CommonStockDividendsPerShareDeclared'
        AND cf.unit LIKE '%/shares'
      )
      OR (
        cf.taxonomy = 'us-gaap'
        AND cf.fact_tag = 'CommonStockDividendsPerShareCashPaid'
        AND cf.unit LIKE '%/shares'
        AND NOT EXISTS (
          SELECT 1
          FROM public.company_facts preferred
          WHERE preferred.company_id = cf.company_id
            AND preferred.taxonomy = 'us-gaap'
            AND preferred.fact_tag = 'CommonStockDividendsPerShareDeclared'
            AND preferred.unit = cf.unit
            AND preferred.period_start = cf.period_start
            AND preferred.period_end = cf.period_end
        )
      )
      OR (
        cf.taxonomy = 'ifrs-full'
        AND cf.fact_tag IN (
          'DividendsRecognisedAsDistributionsToOwnersPerShare',
          'DividendsProposedOrDeclaredBeforeFinancialStatementsAuthorisedForIssueButNotRecognisedAsDistributionToOwnersPerShare'
        )
        AND cf.unit LIKE '%/shares'
      )
    )
),
ranked AS (
  SELECT
    source_facts.*,
    row_number() OVER (
      PARTITION BY source_facts.company_id, source_facts.taxonomy,
                   source_facts.fact_tag, source_facts.unit,
                   source_facts.period_start, source_facts.period_end
      ORDER BY source_facts.filed DESC NULLS LAST, source_facts.fetched_at DESC
    ) AS version_rank
  FROM source_facts
)
SELECT
  company_id,
  company_name,
  sec_cik,
  taxonomy,
  fact_tag,
  declaration_type,
  unit,
  period_start,
  period_end,
  period_days,
  dividend_per_share,
  CASE
    WHEN period_days BETWEEN 70 AND 110 THEN 'quarterly_period'
    WHEN period_days BETWEEN 350 AND 380 THEN 'annual_period'
    ELSE 'other_period'
  END AS period_type,
  fiscal_year,
  fiscal_period,
  form,
  filed,
  accession_number,
  CASE
    WHEN taxonomy = 'ifrs-full' THEN 'SEC CompanyFacts IFRS'
    ELSE 'SEC CompanyFacts US-GAAP'
  END AS source
FROM ranked
WHERE version_rank = 1;

CREATE OR REPLACE VIEW public.company_dividend_current_rates
WITH (security_invoker = true)
AS
WITH sec_candidate AS (
  SELECT DISTINCT ON (d.company_id)
    d.company_id,
    d.annualized_current_rate,
    split_part(d.unit, '/', 1) AS currency,
    d.filed AS data_date,
    d.source
  FROM public.company_dividend_analysis d
  WHERE d.annualized_current_rate > 0
    AND d.unit LIKE '%/shares'
    AND d.filed IS NOT NULL
  ORDER BY d.company_id, d.quarter_end DESC, d.filed DESC
),
announcement_candidate AS (
  SELECT DISTINCT ON (a.company_id)
    a.company_id,
    a.dividend_per_share * CASE lower(a.frequency)
      WHEN 'monthly' THEN 12
      WHEN 'quarterly' THEN 4
      WHEN 'semiannual' THEN 2
      WHEN 'annual' THEN 1
      ELSE NULL
    END AS annualized_current_rate,
    upper(a.currency) AS currency,
    a.announcement_date AS data_date,
    coalesce(a.source, 'Unternehmensmitteilung') AS source
  FROM public.company_dividend_announcements a
  WHERE a.announcement_date >= current_date - 550
    AND a.dividend_per_share > 0
    AND a.dividend_per_share <= 100
    AND lower(a.frequency) IN ('monthly', 'quarterly', 'semiannual', 'annual')
  ORDER BY a.company_id, a.announcement_date DESC, a.created_at DESC
),
selected AS (
  SELECT
    c.id AS company_id,
    CASE
      WHEN a.data_date IS NOT NULL
        AND (s.data_date IS NULL OR a.data_date >= s.data_date)
        THEN a.annualized_current_rate
      ELSE s.annualized_current_rate
    END AS annualized_current_rate,
    CASE
      WHEN a.data_date IS NOT NULL
        AND (s.data_date IS NULL OR a.data_date >= s.data_date)
        THEN a.currency
      ELSE s.currency
    END AS currency,
    CASE
      WHEN a.data_date IS NOT NULL
        AND (s.data_date IS NULL OR a.data_date >= s.data_date)
        THEN a.data_date
      ELSE s.data_date
    END AS data_date,
    CASE
      WHEN a.data_date IS NOT NULL
        AND (s.data_date IS NULL OR a.data_date >= s.data_date)
        THEN a.source
      ELSE s.source
    END AS source,
    CASE
      WHEN a.data_date IS NOT NULL
        AND (s.data_date IS NULL OR a.data_date >= s.data_date)
        THEN 'current'
      WHEN s.annualized_current_rate IS NOT NULL
        AND s.data_date >= current_date - 548
        AND coalesce(status.status, 'unknown') = 'current'
        THEN 'current'
      WHEN s.annualized_current_rate IS NOT NULL
        THEN 'partial'
      ELSE coalesce(status.status, 'unknown')
    END AS data_status
  FROM public.companies c
  LEFT JOIN sec_candidate s ON s.company_id = c.id
  LEFT JOIN announcement_candidate a ON a.company_id = c.id
  LEFT JOIN public.company_data_status status
    ON status.company_id = c.id
   AND status.data_type = 'dividends'
)
SELECT
  company_id,
  annualized_current_rate,
  currency || '/shares' AS unit,
  data_date,
  source,
  data_status
FROM selected
WHERE annualized_current_rate IS NOT NULL;

REVOKE ALL ON public.company_dividend_current_rates FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.company_dividend_current_rates TO service_role;

CREATE OR REPLACE FUNCTION public.search_mvp_securities_with_valuation_filters_v4(
  search_text text DEFAULT NULL,
  sector_filter text DEFAULT NULL,
  industry_filter text DEFAULT NULL,
  min_dividend_yield numeric DEFAULT NULL,
  min_pe_ratio numeric DEFAULT NULL,
  max_pe_ratio numeric DEFAULT NULL,
  result_limit integer DEFAULT 20,
  sort_by text DEFAULT 'relevance'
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
  data_source text,
  sector text,
  industry text,
  industry_de text,
  market_price numeric,
  market_price_currency text,
  market_price_date date,
  annualized_dividend_per_share numeric,
  dividend_yield_annualized_pct numeric,
  dividend_filed date,
  dividend_data_status text,
  pe_ratio numeric,
  pe_data_status text,
  pe_eps_period_end date,
  pe_eps_filed date,
  pe_eps_fact_tag text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
WITH candidate_rows AS (
  SELECT
    s.id AS security_id,
    s.ticker,
    s.exchange,
    s.name AS security_name,
    c.name AS company_name,
    c.country,
    s.currency,
    s.listing_type,
    s.data_source,
    c.sector,
    c.industry,
    c.industry_de,
    price.close_price AS market_price,
    price.currency AS market_price_currency,
    price.price_date AS market_price_date,
    dividend.annualized_current_rate AS annualized_dividend_per_share,
    CASE
      WHEN dividend.annualized_current_rate IS NOT NULL
       AND price.close_price > 0
       AND dividend.unit = price.currency || '/shares'
       AND dividend.data_status = 'current'
       AND price.price_date >= current_date - 7
       AND dividend.filed >= current_date - 548
       AND price.currency = s.currency
      THEN round(100 * dividend.annualized_current_rate / price.close_price, 2)
      ELSE NULL
    END AS dividend_yield_annualized_pct,
    dividend.filed AS dividend_filed,
    coalesce(dividend.data_status, dividend_status.status, 'unknown') AS dividend_data_status,
    CASE
      WHEN eps.fact_value > 0
       AND eps.unit = price.currency || '/shares'
       AND price.price_date >= current_date - 7
       AND price.currency = s.currency
       AND eps.filed >= current_date - 548
       AND eps.period_end >= current_date - 548
      THEN round(price.close_price / eps.fact_value, 2)
      ELSE NULL
    END AS pe_ratio,
    CASE
      WHEN eps.fact_value > 0
       AND eps.unit = price.currency || '/shares'
       AND price.price_date >= current_date - 7
       AND price.currency = s.currency
       AND eps.filed >= current_date - 548
       AND eps.period_end >= current_date - 548
      THEN 'current'
      WHEN eps.fact_value <= 0
       AND price.close_price > 0
       AND eps.unit = price.currency || '/shares'
       AND price.price_date >= current_date - 7
       AND price.currency = s.currency
       AND eps.filed >= current_date - 548
       AND eps.period_end >= current_date - 548
      THEN 'non_positive_eps'
      ELSE 'not_available'
    END::text AS pe_data_status,
    eps.period_end AS pe_eps_period_end,
    eps.filed AS pe_eps_filed,
    eps.fact_tag AS pe_eps_fact_tag
  FROM public.securities s
  JOIN public.provider_symbols ps
    ON ps.security_id = s.id
   AND ps.provider = 'sparcero_iex'
   AND ps.active IS TRUE
   AND ps.mapping_status = 'verified'
  LEFT JOIN public.companies c ON c.id = s.company_id
  LEFT JOIN public.company_data_status dividend_status
    ON dividend_status.company_id = s.company_id
   AND dividend_status.data_type = 'dividends'
  LEFT JOIN LATERAL (
    SELECT p.close_price, p.currency, p.price_date
    FROM public.daily_prices p
    WHERE p.security_id = s.id
    ORDER BY p.price_date DESC
    LIMIT 1
  ) price ON TRUE
  LEFT JOIN LATERAL (
    SELECT
      r.annualized_current_rate,
      r.unit,
      r.data_date AS filed,
      r.data_status
    FROM public.company_dividend_current_rates r
    WHERE r.company_id = s.company_id
    LIMIT 1
  ) dividend ON TRUE
  LEFT JOIN LATERAL (
    SELECT f.fact_value, f.unit, f.period_end, f.filed, f.fact_tag
    FROM public.company_facts f
    WHERE f.company_id = s.company_id
      AND f.fact_tag IN (
        'EarningsPerShareDiluted',
        'DilutedEarningsLossPerShare',
        'EarningsPerShareBasic',
        'BasicEarningsLossPerShare'
      )
      AND f.unit = price.currency || '/shares'
      AND f.period_start IS NOT NULL
      AND (f.period_end - f.period_start + 1) BETWEEN 350 AND 380
      AND f.fact_value IS NOT NULL
      AND f.filed IS NOT NULL
      AND f.filed >= current_date - 548
      AND f.period_end >= current_date - 548
    ORDER BY
      f.period_end DESC,
      f.filed DESC,
      CASE
        WHEN f.fact_tag IN ('EarningsPerShareDiluted', 'DilutedEarningsLossPerShare') THEN 0
        ELSE 1
      END
    LIMIT 1
  ) eps ON TRUE
  WHERE s.active IS TRUE
    AND (
      nullif(trim(search_text), '') IS NULL
      OR s.ticker ILIKE '%' || trim(search_text) || '%'
      OR s.name ILIKE '%' || trim(search_text) || '%'
      OR c.name ILIKE '%' || trim(search_text) || '%'
    )
    AND (nullif(trim(sector_filter), '') IS NULL OR c.sector = trim(sector_filter))
    AND (nullif(trim(industry_filter), '') IS NULL OR c.industry_de = trim(industry_filter))
)
SELECT
  candidate_rows.security_id,
  candidate_rows.ticker,
  candidate_rows.exchange,
  candidate_rows.security_name,
  candidate_rows.company_name,
  candidate_rows.country,
  candidate_rows.currency,
  candidate_rows.listing_type,
  candidate_rows.data_source,
  candidate_rows.sector,
  candidate_rows.industry,
  candidate_rows.industry_de,
  candidate_rows.market_price,
  candidate_rows.market_price_currency,
  candidate_rows.market_price_date,
  candidate_rows.annualized_dividend_per_share,
  candidate_rows.dividend_yield_annualized_pct,
  candidate_rows.dividend_filed,
  candidate_rows.dividend_data_status,
  candidate_rows.pe_ratio,
  candidate_rows.pe_data_status,
  candidate_rows.pe_eps_period_end,
  candidate_rows.pe_eps_filed,
  candidate_rows.pe_eps_fact_tag
FROM candidate_rows
WHERE (
    min_dividend_yield IS NULL
    OR (
      candidate_rows.dividend_data_status = 'current'
      AND candidate_rows.dividend_filed >= current_date - 548
      AND candidate_rows.market_price_date >= current_date - 7
      AND candidate_rows.market_price > 0
      AND candidate_rows.market_price_currency = candidate_rows.currency
      AND candidate_rows.annualized_dividend_per_share > 0
      AND candidate_rows.dividend_yield_annualized_pct >= min_dividend_yield
    )
  )
  AND (min_pe_ratio IS NULL OR (
    candidate_rows.pe_ratio IS NOT NULL AND candidate_rows.pe_ratio >= min_pe_ratio
  ))
  AND (max_pe_ratio IS NULL OR (
    candidate_rows.pe_ratio IS NOT NULL AND candidate_rows.pe_ratio <= max_pe_ratio
  ))
ORDER BY
  CASE WHEN lower(coalesce(sort_by, 'relevance')) = 'yield'
    THEN candidate_rows.dividend_yield_annualized_pct END DESC NULLS LAST,
  CASE WHEN lower(coalesce(sort_by, 'relevance')) = 'pe'
    THEN candidate_rows.pe_ratio END ASC NULLS LAST,
  CASE WHEN lower(coalesce(sort_by, 'relevance')) = 'name'
    THEN lower(coalesce(candidate_rows.company_name, candidate_rows.security_name)) END ASC NULLS LAST,
  CASE WHEN lower(coalesce(sort_by, 'relevance')) = 'ticker'
    THEN upper(candidate_rows.ticker) END ASC NULLS LAST,
  CASE
    WHEN lower(coalesce(sort_by, 'relevance')) NOT IN ('name', 'ticker', 'yield', 'pe')
     AND nullif(trim(search_text), '') IS NOT NULL
     AND upper(candidate_rows.ticker) = upper(trim(search_text)) THEN 0
    WHEN lower(coalesce(sort_by, 'relevance')) NOT IN ('name', 'ticker', 'yield', 'pe')
     AND nullif(trim(search_text), '') IS NOT NULL
     AND upper(candidate_rows.ticker) LIKE upper(trim(search_text)) || '%' THEN 1
    WHEN lower(coalesce(sort_by, 'relevance')) NOT IN ('name', 'ticker', 'yield', 'pe')
     AND nullif(trim(search_text), '') IS NOT NULL
     AND upper(candidate_rows.company_name) = upper(trim(search_text)) THEN 2
    ELSE 3
  END,
  candidate_rows.ticker
LIMIT least(greatest(coalesce(result_limit, 20), 1), 50);
$function$;

-- Record the most recent company-confirmed regular dividend for Mosaic.
-- This is intentionally a historical payment, not a future calendar entry.
WITH seed(
  ticker, announcement_date, ex_date, record_date, payment_date,
  dividend_per_share, currency, frequency, source, source_document_url
) AS (
  VALUES (
    'MOS', DATE '2026-10-22', NULL::date, DATE '2026-12-04', DATE '2026-12-18',
    0.22::numeric, 'USD', 'quarterly',
    'Mosaic Announces Quarterly Dividend of $0.22 Per Share · 22.10.2026',
    'https://investors.mosaicco.com/press-releases/news-details/2026/Mosaic-Announces-Quarterly-Dividend-of-0-22-Per-Share-9f05536a0/default.aspx'
  )
)
INSERT INTO public.company_dividend_announcements (
  company_id, announcement_date, ex_date, record_date, payment_date,
  dividend_per_share, currency, frequency, source, source_document_url
)
SELECT
  s.company_id, d.announcement_date, d.ex_date, d.record_date, d.payment_date,
  d.dividend_per_share, d.currency, d.frequency, d.source, d.source_document_url
FROM seed d
JOIN public.securities s
  ON s.ticker = d.ticker
 AND s.active IS TRUE
 AND s.asset_type = 'stock'
 AND s.currency = d.currency
 AND upper(s.exchange) = 'NYSE'
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active IS TRUE
 AND ps.mapping_status = 'verified'
ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING;
