-- Deduplicate SEC comparative quarter periods before calculating bank totals.
-- Prefer the latest filing; use a deterministic quarter-length tie breaker.
-- Bank KPI history is a quarter-only view. Annual values are not emitted
-- as if they were quarter values; Q4 is derived from annual/YTD less Q1-Q3.

create or replace view public.company_bank_metric_quarters
with (security_invoker = true)
as
 WITH ranked AS (
         SELECT f.id,
            f.company_id,
            c.name AS company_name,
            c.sec_cik,
            s.ticker,
            f.taxonomy,
            f.fact_tag,
            a.metric_code,
            a.metric_label,
            f.label AS source_label,
            f.unit,
            f.period_start,
            f.period_end,
            f.fact_value,
            f.fiscal_year,
            f.fiscal_period,
            f.form,
            f.filed,
            f.accession_number,
            row_number() OVER (PARTITION BY f.company_id, f.taxonomy, f.fact_tag, f.unit, f.period_start_key, f.period_end ORDER BY f.filed DESC NULLS LAST, f.fetched_at DESC, f.id DESC) AS version_rank
           FROM company_facts f
             JOIN company_bank_metric_approvals a ON a.company_id = f.company_id AND a.fact_tag = f.fact_tag
             JOIN companies c ON c.id = f.company_id
             JOIN securities s ON s.company_id = f.company_id AND (s.ticker = ANY (ARRAY['FITB'::text, 'GS'::text, 'RF'::text])) AND s.exchange = 'NYSE'::text AND s.active = true
          WHERE f.taxonomy = 'us-gaap'::text AND f.unit = 'USD'::text AND f.period_start IS NOT NULL
        ), clean AS (
         SELECT ranked.id,
            ranked.company_id,
            ranked.company_name,
            ranked.sec_cik,
            ranked.ticker,
            ranked.taxonomy,
            ranked.fact_tag,
            ranked.metric_code,
            ranked.metric_label,
            ranked.source_label,
            ranked.unit,
            ranked.period_start,
            ranked.period_end,
            ranked.fact_value,
            ranked.fiscal_year,
            ranked.fiscal_period,
            ranked.form,
            ranked.filed,
            ranked.accession_number,
            ranked.version_rank
           FROM ranked
          WHERE ranked.version_rank = 1
        ), direct_quarters AS (
         SELECT clean.company_id,
            clean.company_name,
            clean.sec_cik,
            clean.ticker,
            clean.taxonomy,
            clean.fact_tag,
            clean.metric_code,
            clean.metric_label,
            clean.source_label,
            clean.unit,
            clean.period_start AS quarter_start,
            clean.period_end AS quarter_end,
            clean.fact_value,
            clean.fiscal_year AS source_fiscal_year,
            clean.fiscal_period AS source_fiscal_period,
            clean.form AS source_form,
            clean.filed AS source_filed,
            clean.accession_number AS source_accession_number,
                'reported_quarter'::text AS calculation_method
           FROM clean
          WHERE (clean.period_end - clean.period_start + 1) >= 70 AND (clean.period_end - clean.period_start + 1) <= 110
        ), sequenced AS (
         SELECT clean.id,
            clean.company_id,
            clean.company_name,
            clean.sec_cik,
            clean.ticker,
            clean.taxonomy,
            clean.fact_tag,
            clean.metric_code,
            clean.metric_label,
            clean.source_label,
            clean.unit,
            clean.period_start,
            clean.period_end,
            clean.fact_value,
            clean.fiscal_year,
            clean.fiscal_period,
            clean.form,
            clean.filed,
            clean.accession_number,
            clean.version_rank,
            lag(clean.fact_value) OVER (PARTITION BY clean.company_id, clean.taxonomy, clean.fact_tag, clean.unit, clean.period_start ORDER BY clean.period_end) AS previous_value,
            lag(clean.period_end) OVER (PARTITION BY clean.company_id, clean.taxonomy, clean.fact_tag, clean.unit, clean.period_start ORDER BY clean.period_end) AS previous_end
           FROM clean
        ), derived_quarters AS (
         SELECT sequenced.company_id,
            sequenced.company_name,
            sequenced.sec_cik,
            sequenced.ticker,
            sequenced.taxonomy,
            sequenced.fact_tag,
            sequenced.metric_code,
            sequenced.metric_label,
            sequenced.source_label,
            sequenced.unit,
            sequenced.previous_end + 1 AS quarter_start,
            sequenced.period_end AS quarter_end,
            sequenced.fact_value - sequenced.previous_value AS fact_value,
            sequenced.fiscal_year AS source_fiscal_year,
            sequenced.fiscal_period AS source_fiscal_period,
            sequenced.form AS source_form,
            sequenced.filed AS source_filed,
            sequenced.accession_number AS source_accession_number,
            'derived_from_ytd'::text AS calculation_method
           FROM sequenced
          WHERE sequenced.previous_end IS NOT NULL AND (sequenced.period_end - sequenced.previous_end) >= 70 AND (sequenced.period_end - sequenced.previous_end) <= 110 AND (sequenced.period_end - sequenced.period_start + 1) > 110
        ), all_quarters AS (
         SELECT direct_quarters.company_id,
            direct_quarters.company_name,
            direct_quarters.sec_cik,
            direct_quarters.ticker,
            direct_quarters.taxonomy,
            direct_quarters.fact_tag,
            direct_quarters.metric_code,
            direct_quarters.metric_label,
            direct_quarters.source_label,
            direct_quarters.unit,
            direct_quarters.quarter_start,
            direct_quarters.quarter_end,
            direct_quarters.fact_value,
            direct_quarters.source_fiscal_year,
            direct_quarters.source_fiscal_period,
            direct_quarters.source_form,
            direct_quarters.source_filed,
            direct_quarters.source_accession_number,
            direct_quarters.calculation_method
           FROM direct_quarters
        UNION ALL
         SELECT d.company_id,
            d.company_name,
            d.sec_cik,
            d.ticker,
            d.taxonomy,
            d.fact_tag,
            d.metric_code,
            d.metric_label,
            d.source_label,
            d.unit,
            d.quarter_start,
            d.quarter_end,
            d.fact_value,
            d.source_fiscal_year,
            d.source_fiscal_period,
            d.source_form,
            d.source_filed,
            d.source_accession_number,
            d.calculation_method
           FROM derived_quarters d
          WHERE NOT (EXISTS ( SELECT 1
                   FROM direct_quarters q
                  WHERE q.company_id = d.company_id AND q.taxonomy = d.taxonomy AND q.fact_tag = d.fact_tag AND q.unit = d.unit AND q.quarter_start = d.quarter_start AND q.quarter_end = d.quarter_end))
        ), reported_metrics AS (
         SELECT all_quarters.company_id,
            all_quarters.company_name,
            all_quarters.sec_cik,
            all_quarters.ticker,
            all_quarters.quarter_start,
            all_quarters.quarter_end,
            all_quarters.metric_code,
            all_quarters.metric_label,
            all_quarters.fact_value AS metric_value,
            all_quarters.unit,
            all_quarters.calculation_method,
            all_quarters.fact_tag AS source_fact_tags,
            all_quarters.source_form,
            all_quarters.source_filed,
            all_quarters.source_accession_number
           FROM (
                SELECT DISTINCT ON (company_id, metric_code, quarter_end) *
                FROM all_quarters
                ORDER BY company_id, metric_code, quarter_end,
                    source_filed DESC NULLS LAST,
                    (quarter_end - quarter_start) ASC,
                    quarter_start DESC, source_accession_number DESC
            ) all_quarters
        ), derived_total_net_revenue AS (
         SELECT nii.company_id,
            nii.company_name,
            nii.sec_cik,
            nii.ticker,
            nii.quarter_start,
            nii.quarter_end,
            'total_net_revenue'::text AS metric_code,
            'Gesamtertrag (Nettozinsertrag + zinsunabhängige Erträge)'::text AS metric_label,
            nii.metric_value + fee.metric_value AS metric_value,
            nii.unit,
            'derived_from_reported_components'::text AS calculation_method,
            (nii.source_fact_tags || ' + '::text) || fee.source_fact_tags AS source_fact_tags,
                CASE
                    WHEN nii.source_form = fee.source_form THEN nii.source_form
                    ELSE '10-Q/10-K'::text
                END AS source_form,
            GREATEST(nii.source_filed, fee.source_filed) AS source_filed,
            (nii.source_accession_number || ' + '::text) || fee.source_accession_number AS source_accession_number
           FROM reported_metrics nii
             JOIN reported_metrics fee ON fee.company_id = nii.company_id AND fee.quarter_start = nii.quarter_start AND fee.quarter_end = nii.quarter_end AND fee.metric_code = 'noninterest_income'::text
          WHERE nii.metric_code = 'net_interest_income'::text
        )
 SELECT reported_metrics.company_id,
    reported_metrics.company_name,
    reported_metrics.sec_cik,
    reported_metrics.ticker,
    reported_metrics.quarter_start,
    reported_metrics.quarter_end,
    reported_metrics.metric_code,
    reported_metrics.metric_label,
    reported_metrics.metric_value,
    reported_metrics.unit,
    reported_metrics.calculation_method,
    reported_metrics.source_fact_tags,
    reported_metrics.source_form,
    reported_metrics.source_filed,
    reported_metrics.source_accession_number
   FROM reported_metrics
UNION ALL
 SELECT derived_total_net_revenue.company_id,
    derived_total_net_revenue.company_name,
    derived_total_net_revenue.sec_cik,
    derived_total_net_revenue.ticker,
    derived_total_net_revenue.quarter_start,
    derived_total_net_revenue.quarter_end,
    derived_total_net_revenue.metric_code,
    derived_total_net_revenue.metric_label,
    derived_total_net_revenue.metric_value,
    derived_total_net_revenue.unit,
    derived_total_net_revenue.calculation_method,
    derived_total_net_revenue.source_fact_tags,
    derived_total_net_revenue.source_form,
    derived_total_net_revenue.source_filed,
    derived_total_net_revenue.source_accession_number
   FROM derived_total_net_revenue;;

revoke all on table public.company_bank_metric_quarters from public, anon, authenticated;
grant select on table public.company_bank_metric_quarters to service_role;