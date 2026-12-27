-- Quarantine implausible SEC dividends-per-share values from derived reporting views.
-- Values above 100 currency units per share are not treated as recurring per-share
-- dividends without manual source verification. The original SEC facts are retained
-- unchanged in public.company_facts for auditability and later review.
--
-- This is a presentation-layer guard only. It does not update or delete any imported
-- SEC raw fact. The current stock-finder rate guard remains in
-- 20261227150000_guard_implausible_recurring_dividend_yields.sql.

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
