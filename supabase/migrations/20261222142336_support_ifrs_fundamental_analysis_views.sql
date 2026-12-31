
CREATE OR REPLACE VIEW public.company_fundamental_quarters AS
WITH ranked AS (
  SELECT
    cf.id,
    cf.company_id,
    c.name AS company_name,
    c.sec_cik,
    cf.taxonomy,
    cf.fact_tag,
    cf.label,
    cf.unit,
    cf.period_start,
    cf.period_end,
    cf.fact_value,
    cf.fiscal_year,
    cf.fiscal_period,
    cf.form,
    cf.filed,
    cf.accession_number,
    cf.fetched_at,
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
    'reported_quarter'::text AS calculation_method
  FROM clean
  WHERE (period_end - period_start) + 1 BETWEEN 70 AND 110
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
    (previous_end + 1) AS quarter_start,
    period_end AS quarter_end,
    (fact_value - previous_value) AS fact_value,
    fiscal_year AS source_fiscal_year,
    fiscal_period AS source_fiscal_period,
    form AS source_form,
    filed AS source_filed,
    accession_number AS source_accession_number,
    'derived_from_ytd'::text AS calculation_method
  FROM sequenced
  WHERE previous_end IS NOT NULL
    AND (period_end - previous_end) BETWEEN 70 AND 110
    AND (period_end - period_start) + 1 > 110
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


CREATE OR REPLACE VIEW public.company_revenue_quarters AS
WITH candidates AS (
  SELECT
    q.company_id, q.company_name, q.sec_cik, q.fact_tag, q.label, q.unit,
    q.quarter_start, q.quarter_end, q.fact_value, q.calculation_method,
    q.source_fiscal_year, q.source_fiscal_period, q.source_form,
    q.source_filed, q.source_accession_number,
    CASE q.fact_tag
      WHEN 'RevenueFromContractWithCustomerExcludingAssessedTax' THEN 1
      WHEN 'Revenues' THEN 2
      WHEN 'SalesRevenueNet' THEN 3
      WHEN 'RevenueFromContractsWithCustomers' THEN 4
      WHEN 'Revenue' THEN 5
      ELSE 99
    END AS tag_priority
  FROM public.company_fundamental_quarters q
  WHERE q.fact_tag = ANY (ARRAY[
    'RevenueFromContractWithCustomerExcludingAssessedTax',
    'Revenues',
    'SalesRevenueNet',
    'RevenueFromContractsWithCustomers',
    'Revenue'
  ]::text[])
), audited AS (
  SELECT
    candidates.*,
    count(*) OVER (
      PARTITION BY company_id, quarter_start, quarter_end, unit
    ) AS source_tag_count,
    min(fact_value) OVER (
      PARTITION BY company_id, quarter_start, quarter_end, unit
    ) AS minimum_reported_value,
    max(fact_value) OVER (
      PARTITION BY company_id, quarter_start, quarter_end, unit
    ) AS maximum_reported_value,
    row_number() OVER (
      PARTITION BY company_id, quarter_start, quarter_end, unit
      ORDER BY tag_priority, source_filed DESC NULLS LAST
    ) AS selection_rank
  FROM candidates
)
SELECT
  company_id,
  company_name,
  sec_cik,
  quarter_start,
  quarter_end,
  fact_value AS revenue_value,
  unit,
  fact_tag AS source_fact_tag,
  label AS source_label,
  calculation_method,
  source_fiscal_year,
  source_fiscal_period,
  source_form,
  source_filed,
  source_accession_number,
  source_tag_count,
  (maximum_reported_value - minimum_reported_value) AS alternate_tag_difference,
  (maximum_reported_value <> minimum_reported_value) AS has_accounting_basis_difference
FROM audited
WHERE selection_rank = 1;


CREATE OR REPLACE VIEW public.company_fundamental_analysis AS
WITH financial_metrics AS (
  SELECT
    q.company_id,
    q.company_name,
    q.sec_cik,
    q.quarter_start,
    q.quarter_end,
    q.unit,
    COALESCE(
      max(q.fact_value) FILTER (WHERE q.fact_tag = 'NetIncomeLoss'),
      max(q.fact_value) FILTER (WHERE q.fact_tag = 'ProfitLossAttributableToOwnersOfParent'),
      max(q.fact_value) FILTER (WHERE q.fact_tag = 'ProfitLoss')
    ) AS net_income_value,
    COALESCE(
      max(q.fact_value) FILTER (WHERE q.fact_tag = 'NetCashProvidedByUsedInOperatingActivities'),
      max(q.fact_value) FILTER (WHERE q.fact_tag = 'CashFlowsFromUsedInOperatingActivities')
    ) AS operating_cash_flow_value
  FROM public.company_fundamental_quarters q
  GROUP BY
    q.company_id, q.company_name, q.sec_cik,
    q.quarter_start, q.quarter_end, q.unit
), combined AS (
  SELECT
    r.company_id,
    r.company_name,
    r.sec_cik,
    r.quarter_start,
    r.quarter_end,
    r.revenue_value,
    m.net_income_value,
    m.operating_cash_flow_value,
    r.unit AS currency,
    r.source_fact_tag,
    r.source_tag_count,
    r.alternate_tag_difference,
    r.has_accounting_basis_difference,
    r.source_fiscal_year,
    r.source_fiscal_period,
    r.source_form,
    r.source_filed
  FROM public.company_revenue_quarters r
  LEFT JOIN financial_metrics m
    ON m.company_id = r.company_id
   AND m.quarter_start = r.quarter_start
   AND m.quarter_end = r.quarter_end
   AND m.unit = r.unit
  WHERE r.unit = ANY (ARRAY['USD','EUR','GBP','CAD','CHF']::text[])
), compared AS (
  SELECT
    current_data.*,
    previous_data.revenue_value AS previous_revenue_value,
    previous_data.net_income_value AS previous_net_income_value,
    previous_data.operating_cash_flow_value AS previous_operating_cash_flow_value
  FROM combined current_data
  LEFT JOIN combined previous_data
    ON previous_data.company_id = current_data.company_id
   AND previous_data.quarter_start = (current_data.quarter_start - interval '1 year')::date
   AND previous_data.quarter_end = (current_data.quarter_end - interval '1 year')::date
   AND previous_data.currency = current_data.currency
)
SELECT
  company_id,
  company_name,
  sec_cik,
  quarter_start,
  quarter_end,
  currency,
  revenue_value,
  net_income_value,
  operating_cash_flow_value,
  CASE WHEN previous_revenue_value IS NOT NULL AND previous_revenue_value <> 0
    THEN round(100 * ((revenue_value / previous_revenue_value) - 1), 2)
    ELSE NULL END AS revenue_growth_yoy_pct,
  CASE WHEN previous_net_income_value IS NOT NULL AND previous_net_income_value <> 0
    THEN round(100 * ((net_income_value / previous_net_income_value) - 1), 2)
    ELSE NULL END AS net_income_growth_yoy_pct,
  CASE WHEN previous_operating_cash_flow_value IS NOT NULL AND previous_operating_cash_flow_value <> 0
    THEN round(100 * ((operating_cash_flow_value / previous_operating_cash_flow_value) - 1), 2)
    ELSE NULL END AS cash_flow_growth_yoy_pct,
  round((100 * net_income_value) / NULLIF(revenue_value, 0), 2) AS net_margin_pct,
  round((100 * operating_cash_flow_value) / NULLIF(revenue_value, 0), 2) AS operating_cash_flow_margin_pct,
  source_fact_tag,
  source_tag_count,
  alternate_tag_difference,
  has_accounting_basis_difference,
  source_fiscal_year,
  source_fiscal_period,
  source_form,
  source_filed
FROM compared;
