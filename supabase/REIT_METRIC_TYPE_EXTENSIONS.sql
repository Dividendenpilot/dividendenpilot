-- REIT metric types: keep company-specific FFO variants separate from AFFO.
-- Idempotent schema extension for public.reit_metrics.

alter table public.reit_metrics
  drop constraint if exists reit_metrics_metric_type_check;

alter table public.reit_metrics
  add constraint reit_metrics_metric_type_check
  check (metric_type = any (array[
    'FFO'::text,
    'AFFO'::text,
    'FFO_PER_SHARE'::text,
    'AFFO_PER_SHARE'::text,
    'CORE_FFO_PER_SHARE'::text,
    'REAL_ESTATE_FFO_PER_SHARE'::text,
    'FFOA_PER_SHARE'::text,
    'NORMALIZED_FFO_PER_SHARE'::text
  ]));

comment on constraint reit_metrics_metric_type_check on public.reit_metrics is
  'Company-reported metric types. Core FFO, Real Estate FFO, FFO as Adjusted and Normalized FFO remain distinct from AFFO.';
