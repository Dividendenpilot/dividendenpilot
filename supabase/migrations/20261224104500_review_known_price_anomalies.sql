-- Store reviewed large daily price moves so the internal split-candidate
-- queue only shows genuinely unresolved events. Review decisions never alter
-- price history. Spin-offs are explicitly distinguished from stock splits.

create table if not exists public.daily_price_anomaly_reviews (
  security_id uuid not null references public.securities(id) on delete cascade,
  price_date date not null,
  review_status text not null check (
    review_status in ('not_a_split','other_corporate_action','needs_more_evidence')
  ),
  event_label text not null,
  review_notes text not null,
  source_label text not null,
  source_url text not null check (source_url ~ '^https://'),
  reviewed_at timestamptz not null default now(),
  primary key (security_id, price_date)
);

alter table public.daily_price_anomaly_reviews enable row level security;
revoke all on table public.daily_price_anomaly_reviews from public, anon, authenticated;
grant select, insert, update, delete on table public.daily_price_anomaly_reviews to service_role;

insert into public.daily_price_anomaly_reviews
  (security_id,price_date,review_status,event_label,review_notes,source_label,source_url)
select
  s.id,v.price_date,v.review_status,v.event_label,v.review_notes,v.source_label,v.source_url
from (values
  ('NVDA',date '2026-11-23','not_a_split','Starke Kursrally nach Führungs-/KI-Nachrichten','Die Bewegung entspricht einer realen Marktreaktion und keinem Aktiensplit.','MarketWatch','https://www.marketwatch.com/story/short-sellers-get-smoked-as-nvidia-tallies-biggest-one-day-gain-in-stock-market-history-e9dc6e9c'),
  ('FMC',date '2026-10-30','not_a_split','Reaktion auf Q3-Ergebnisse und Ausblick','FMC meldete am 29.10.2026 massive kommerzielle Belastungen, einen hohen Quartalsverlust und einen deutlich reduzierten Ausblick. Kein Aktiensplit.','FMC Investor Relations','https://investors.fmc.com/news/news-details/2026/FMC-Corporation-Reports-Third-Quarter-2026-Results-and-Revised-Fourth-Quarter-Outlook/default.aspx'),
  ('EIX',date '2026-08-31','not_a_split','Regulatorische Wildfire-Haftungsrisiken in Kalifornien','Der Kursrückgang folgte dem Scheitern eines Gesetzesvorhabens zur Begrenzung von Versicherer-Regressansprüchen sowie einer Analystenabstufung. Kein Aktiensplit.','The Motley Fool','https://www.fool.com/investing/2026/08/31/why-edison-international-stock-just-crashed/'),
  ('IBM',date '2026-07-14','not_a_split','Ausblick und Sorgen um KI-bedingte Softwarebudgets','Der Einbruch folgte der Unternehmenswarnung zum zweiten Quartal und Marktreaktionen auf verschobene IT-Ausgaben. Kein Aktiensplit.','Reuters / Investing.com','https://www.investing.com/news/stock-market-news/ibm-expects-secondquarter-revenue-below-estimates-4790496'),
  ('ACN',date '2026-06-18','not_a_split','Abgesenkter Jahresausblick und Iran-Krieg-Auswirkungen','Accenture senkte die Spanne für das jährliche Umsatzwachstum; der Markt reagierte auf geringere Erwartungen. Kein Aktiensplit.','Reuters','https://www.reuters.com/legal/transactional/accenture-take-majority-stake-acquire-cybersecurity-firms-418-billion-deal-2026-06-18/'),
  ('FDX',date '2026-06-01','other_corporate_action','Abspaltung FedEx Freight','FedEx Freight begann am 01.06.2026 den eigenständigen Börsenhandel. Das ist eine Abspaltung und kein Aktiensplit; die Rohkurse bleiben unverändert. Eine spätere Total-Return-/Spin-off-Anpassung erfordert eine eigene Corporate-Action-Behandlung.','Reuters / Investing.com','https://www.investing.com/news/stock-market-news/fedex-freight-set-for-market-debut-as-spinoff-nears-completion-4718393'),
  ('INTC',date '2026-04-24','not_a_split','Kursanstieg nach Quartalszahlen','Intel-Aktien stiegen nach stärker als erwarteten Quartalsumsätzen und KI-bezogener Nachfrage. Kein Aktiensplit.','Yahoo Finance','https://finance.yahoo.com/markets/stocks/articles/intel-corp-intc-soars-time-013844036.html'),
  ('FMC',date '2026-02-05','not_a_split','Schwache Ergebnisse und strategische Überprüfung','FMC verfehlte Umsatzprognosen, gab einen schwächeren Ausblick und eine strategische Überprüfung einschließlich möglichem Unternehmensverkauf bekannt. Kein Aktiensplit.','The Motley Fool','https://www.fool.com/investing/2026/02/05/why-fmc-corporation-plunged-today/'),
  ('UNH',date '2026-01-27','not_a_split','Schwacher Ausblick und Q4-Ergebnis','Der Kursrückgang folgte schwächeren Geschäftszahlen, Restrukturierungsbelastungen und dem 2026-Umsatzausblick. Kein Aktiensplit.','Nasdaq / The Motley Fool','https://www.nasdaq.com/articles/stock-market-today-jan-27-unitedhealth-group-plunges-almost-20-after-weak-earnings')
) as v(ticker,price_date,review_status,event_label,review_notes,source_label,source_url)
join public.securities s on s.ticker=v.ticker and s.active=true
on conflict (security_id,price_date) do update
set review_status=excluded.review_status,
    event_label=excluded.event_label,
    review_notes=excluded.review_notes,
    source_label=excluded.source_label,
    source_url=excluded.source_url,
    reviewed_at=now();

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
        <= n.expected_price_ratio * 0.03
  and not exists (
    select 1
    from public.security_corporate_actions ca
    where ca.security_id = n.security_id
      and ca.action_type = 'stock_split'
      and ca.effective_date = n.price_date
      and ca.verification_status = 'confirmed'
  )
  and not exists (
    select 1
    from public.daily_price_anomaly_reviews ar
    where ar.security_id = n.security_id
      and ar.price_date = n.price_date
      and ar.review_status in ('not_a_split', 'other_corporate_action')
  );

revoke all on table public.daily_price_split_candidates from anon, authenticated;
grant select on table public.daily_price_split_candidates to service_role;
