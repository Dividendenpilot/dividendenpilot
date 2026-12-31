CREATE OR REPLACE VIEW public.company_fundamental_analysis AS
 WITH financial_metrics AS (
         SELECT q.company_id,
            q.company_name,
            q.sec_cik,
            q.quarter_start,
            q.quarter_end,
            q.unit,
            COALESCE(max(q.fact_value) FILTER (WHERE q.fact_tag = 'NetIncomeLoss'::text), max(q.fact_value) FILTER (WHERE q.fact_tag = 'ProfitLossAttributableToOwnersOfParent'::text), max(q.fact_value) FILTER (WHERE q.fact_tag = 'ProfitLoss'::text)) AS net_income_value,
            COALESCE(max(q.fact_value) FILTER (WHERE q.fact_tag = 'NetCashProvidedByUsedInOperatingActivities'::text), max(q.fact_value) FILTER (WHERE q.fact_tag = 'CashFlowsFromUsedInOperatingActivities'::text)) AS operating_cash_flow_value
           FROM company_fundamental_quarters q
          GROUP BY q.company_id, q.company_name, q.sec_cik, q.quarter_start, q.quarter_end, q.unit
        ), combined AS (
         SELECT r.company_id,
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
           FROM company_revenue_quarters r
             LEFT JOIN financial_metrics m ON m.company_id = r.company_id AND m.quarter_start = r.quarter_start AND m.quarter_end = r.quarter_end AND m.unit = r.unit
          WHERE r.unit = ANY (ARRAY['USD'::text, 'EUR'::text, 'GBP'::text, 'CAD'::text, 'CHF'::text])
        ), compared AS (
         SELECT current_data.company_id,
            current_data.company_name,
            current_data.sec_cik,
            current_data.quarter_start,
            current_data.quarter_end,
            current_data.revenue_value,
            current_data.net_income_value,
            current_data.operating_cash_flow_value,
            current_data.currency,
            current_data.source_fact_tag,
            current_data.source_tag_count,
            current_data.alternate_tag_difference,
            current_data.has_accounting_basis_difference,
            current_data.source_fiscal_year,
            current_data.source_fiscal_period,
            current_data.source_form,
            current_data.source_filed,
            previous_data.revenue_value AS previous_revenue_value,
            previous_data.net_income_value AS previous_net_income_value,
            previous_data.operating_cash_flow_value AS previous_operating_cash_flow_value
           FROM combined current_data
             LEFT JOIN combined previous_data ON previous_data.company_id = current_data.company_id AND previous_data.quarter_start = (current_data.quarter_start - '1 year'::interval)::date AND previous_data.quarter_end = (current_data.quarter_end - '1 year'::interval)::date AND previous_data.currency = current_data.currency
        )
 SELECT company_id,
    company_name,
    sec_cik,
    quarter_start,
    quarter_end,
    currency,
    revenue_value,
    net_income_value,
    operating_cash_flow_value,
        CASE
            WHEN previous_revenue_value IS NOT NULL AND previous_revenue_value <> 0::numeric THEN round(100::numeric * (revenue_value / previous_revenue_value - 1::numeric), 2)
            ELSE NULL::numeric
        END AS revenue_growth_yoy_pct,
        CASE
            WHEN previous_net_income_value IS NOT NULL AND previous_net_income_value <> 0::numeric THEN round(100::numeric * (net_income_value / previous_net_income_value - 1::numeric), 2)
            ELSE NULL::numeric
        END AS net_income_growth_yoy_pct,
        CASE
            WHEN previous_operating_cash_flow_value IS NOT NULL AND previous_operating_cash_flow_value <> 0::numeric THEN round(100::numeric * (operating_cash_flow_value / previous_operating_cash_flow_value - 1::numeric), 2)
            ELSE NULL::numeric
        END AS cash_flow_growth_yoy_pct,
    round(100::numeric * net_income_value / NULLIF(revenue_value, 0::numeric), 2) AS net_margin_pct,
    round(100::numeric * operating_cash_flow_value / NULLIF(revenue_value, 0::numeric), 2) AS operating_cash_flow_margin_pct,
    source_fact_tag,
    source_tag_count,
    alternate_tag_difference,
    has_accounting_basis_difference,
    source_fiscal_year,
    source_fiscal_period,
    source_form,
    source_filed,
    CASE WHEN (quarter_end - quarter_start + 1) BETWEEN 350 AND 380 THEN 'annual' ELSE 'quarterly' END AS period_type
   FROM compared;
ALTER VIEW public.company_fundamental_analysis SET (security_invoker = true);
