-- Round numerical split multipliers and expose an internal review view for
-- future price jumps that closely resemble common split ratios.
-- Candidates are never applied automatically.

create or replace view public.daily_prices_split_adjusted
with (security_invoker = true)
as
select
  p.*,
  coalesce(a.split_adjustment_factor, 1::numeric) as split_adjustment_factor,
  p.close_price * coalesce(a.split_adjustment_factor, 1::numeric)
    as split_adjusted_close_price
from public.daily_prices p
left join lateral (
  select round(exp(sum(ln(
    ca.new_shares_denominator::numeric / ca.new_shares_numerator::numeric
  ))), 12) as split_adjustment_factor
  from public.security_corporate_actions ca
  where ca.security_id = p.security_id
    and ca.action_type = 'stock_split'
    and ca.verification_status = 'confirmed'
    and ca.effective_date > p.price_date
) a on true;

create or replace view public.daily_price_split_candidates
with (security_invoker = true)
as
with ordered as (
  select
    p.security_id,
    p.price_date,
    p.close_price,
    p.currency,
    p.source,
    lag(p.close_price) over (
      partition by p.security_id order by p.price_date
    ) as previous_close
  from public.daily_prices p
),
ratios as (
  select
    o.*,
    (o.close_price / nullif(o.previous_close, 0)) as observed_price_ratio
  from ordered o
  where o.previous_close is not null
    and o.previous_close > 0
    and o.close_price > 0
),
nearest as (
  select
    r.*,
    n.expected_price_ratio
  from ratios r
  cross join lateral (
    select candidate_ratio as expected_price_ratio
    from unnest(array[
      0.100000::numeric,
      0.125000::numeric,
      0.200000::numeric,
      0.250000::numeric,
      0.333333333333::numeric,
      0.400000::numeric,
      0.500000::numeric,
      0.666666666667::numeric,
      0.750000::numeric,
      0.800000::numeric,
      1.250000::numeric,
      1.333333333333::numeric,
      1.500000::numeric,
      2.000000::numeric,
      2.500000::numeric,
      3.000000::numeric,
      4.000000::numeric,
      5.000000::numeric,
      8.000000::numeric,
      10.000000::numeric
    ]) as ratios(candidate_ratio)
    order by abs(r.observed_price_ratio - candidate_ratio) / candidate_ratio
    limit 1
  ) n
)
select
  n.security_id,
  s.ticker,
  c.name as company_name,
  n.price_date,
  n.source,
  n.currency,
  n.previous_close,
  n.close_price,
  round((n.observed_price_ratio - 1) * 100, 2) as change_percent,
  round(n.observed_price_ratio, 6) as observed_price_ratio,
  n.expected_price_ratio
from nearest n
join public.securities s on s.id = n.security_id
left join public.companies c on c.id = s.company_id
where abs(n.observed_price_ratio - n.expected_price_ratio)
        <= n.expected_price_ratio * 0.08
  and not exists (
    select 1
    from public.security_corporate_actions ca
    where ca.security_id = n.security_id
      and ca.action_type = 'stock_split'
      and ca.effective_date = n.price_date
      and ca.verification_status = 'confirmed'
  );

revoke all on table public.daily_price_split_candidates from anon, authenticated;
grant select on table public.daily_price_split_candidates to service_role;
