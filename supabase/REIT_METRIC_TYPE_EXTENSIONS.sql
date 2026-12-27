-- Add official FFO-family per-share metric types without conflating them with AFFO.
-- Applied to the development Supabase project on 2026-12-27.
-- Safe to re-run: drops and recreates only the metric_type CHECK constraint.

begin;

alter table public.reit_metrics
  drop constraint if exists reit_metrics_metric_type_check;

alter table public.reit_metrics
  add constraint reit_metrics_metric_type_check
  check (
    metric_type = any (array[
      'FFO'::text,
      'AFFO'::text,
      'FFO_PER_SHARE'::text,
      'AFFO_PER_SHARE'::text,
      'CORE_FFO_PER_SHARE'::text,
      'REAL_ESTATE_FFO_PER_SHARE'::text
    ])
  );

commit;
