
CREATE OR REPLACE VIEW public.company_fundamental_quarters AS
WITH ranked AS (
  SELECT
    cf.id, cf.company_id, c.name AS company_name, c.sec_cik,
    cf.taxonomy, cf.fact_tag, cf.label, cf.unit,
    cf.period_start, cf.period_end, cf.fact_value,
    cf.fiscal_year, cf.fiscal_period, cf.form, cf.filed,
    cf.accession_number, cf.fetched_at,
    row_number() OVER (
      PARTITION BY cf.company_id, cf.taxonomy, cf.fact_tag, cf.unit,
                   cf.period_start_key, cf.period_end
      ORDER BY cf.filed DESC NULLS LAST, cf.fetched_at DESC, cf.id DESC
    ) AS version_rank
  FROM public.company_facts cf
  JOIN public.companies c ON c.id = cf.company_id
  WHERE cf.fact_tag = ANY (ARRAY[
    'Revenues',
    'RevenueFromContractWithCustomerExcludingAssessedTax',
    'SalesRevenueNet',
    'NetIncomeLoss',
    'NetCashProvidedByUsedInOperatingActivities',
    'NetCashProvidedByUsedInInvestingActivities',
    'ProfitLoss',
    'ProfitLossAttributableToOwnersOfParent',
    'CashFlowsFromUsedInOperatingActivities',
    'CashFlowsFromUsedInInvestingActivities',
    'Revenue',
    'RevenueFromContractsWithCustomers'
  ]::text[])
    AND cf.period_start IS NOT NULL
), clean AS (
  SELECT * FROM ranked WHERE version_rank = 1
), direct_quarters AS (
  SELECT
    company_id, company_name, sec_cik, taxonomy, fact_tag, label, unit,
    period_start AS quarter_start, period_end AS quarter_end, fact_value,
    fiscal_year AS source_fiscal_year,
    fiscal_period AS source_fiscal_period,
    form AS source_form,
    filed AS source_filed,
    accession_number AS source_accession_number,
    CASE
      WHEN (period_end - period_start + 1) BETWEEN 350 AND 380
        THEN 'reported_annual'
      ELSE 'reported_quarter'
    END::text AS calculation_method
  FROM clean
  WHERE (period_end - period_start + 1) BETWEEN 70 AND 110
     OR (period_end - period_start + 1) BETWEEN 350 AND 380
), sequenced AS (
  SELECT
    clean.*,
    lag(fact_value) OVER (
      PARTITION BY company_id, taxonomy, fact_tag, unit, period_start
      ORDER BY period_end
    ) AS previous_value,
    lag(period_end) OVER (
      PARTITION BY company_id, taxonomy, fact_tag, unit, period_start
      ORDER BY period_end
    ) AS previous_end
  FROM clean
), derived_quarters AS (
  SELECT
    company_id, company_name, sec_cik, taxonomy, fact_tag, label, unit,
    previous_end + 1 AS quarter_start,
    period_end AS quarter_end,
    fact_value - previous_value AS fact_value,
    fiscal_year AS source_fiscal_year,
    fiscal_period AS source_fiscal_period,
    form AS source_form,
    filed AS source_filed,
    accession_number AS source_accession_number,
    'derived_from_ytd'::text AS calculation_method
  FROM sequenced
  WHERE previous_end IS NOT NULL
    AND (period_end - previous_end) BETWEEN 70 AND 110
    AND (period_end - period_start + 1) > 110
), all_quarters AS (
  SELECT * FROM direct_quarters
  UNION ALL
  SELECT d.*
  FROM derived_quarters d
  WHERE NOT EXISTS (
    SELECT 1
    FROM direct_quarters q
    WHERE q.company_id = d.company_id
      AND q.taxonomy = d.taxonomy
      AND q.fact_tag = d.fact_tag
      AND q.unit = d.unit
      AND q.quarter_start = d.quarter_start
      AND q.quarter_end = d.quarter_end
  )
)
SELECT
  company_id, company_name, sec_cik, taxonomy, fact_tag, label, unit,
  quarter_start, quarter_end, fact_value,
  source_fiscal_year, source_fiscal_period, source_form, source_filed,
  source_accession_number, calculation_method
FROM all_quarters;
