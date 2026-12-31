-- Resolve broker CSV holdings only against the verified MVP universe.
-- ISIN is preferred; exact normalized issuer/security name is a fallback.
-- Ambiguous and unmatched entries return no company_id and cannot enter the own-dividend filter.
create or replace function public.resolve_mvp_portfolio_positions(
  isin_values text[],
  name_values text[]
)
returns table (
  input_isin text,
  input_name text,
  security_id uuid,
  company_id uuid,
  ticker text,
  exchange text,
  security_name text,
  verified_isin text,
  currency text,
  asset_type text,
  match_status text,
  match_count integer
)
language sql
stable
security definer
set search_path = ''
as $function$
with inputs as (
  select
    upper(nullif(trim(i.value),'')) as input_isin,
    nullif(trim(name_values[i.ordinality::integer]),'') as input_name,
    i.ordinality::integer as ordinal
  from unnest(coalesce(isin_values,'{}'::text[])) with ordinality as i(value,ordinality)
),
normalized_inputs as (
  select *,
    regexp_replace(
      regexp_replace(
        regexp_replace(lower(regexp_replace(coalesce(input_name,''),'[^a-zA-Z0-9]','','g')),'^(the)',''),
        '(incorporated|corporation|company|limited|inc|corp|plc|ltd|co)$',''
      ),
      '(classa|classb)$',''
    ) as normalized_name
  from inputs
),
candidates as (
  select
    i.ordinal,
    i.input_isin,
    i.input_name,
    s.id as security_id,
    s.company_id,
    s.ticker,
    s.exchange,
    s.name as security_name,
    p.isin as verified_isin,
    s.currency,
    s.asset_type,
    case
      when i.input_isin is not null and upper(trim(p.isin)) = i.input_isin then 'matched_isin'
      else 'matched_name'
    end as match_method,
    case
      when i.input_isin is not null and upper(trim(p.isin)) = i.input_isin then 0
      else 1
    end as match_priority,
    case
      when upper(coalesce(s.exchange,'')) = 'NYSE' then 0
      when upper(coalesce(s.exchange,'')) like 'NASDAQ%' then 1
      else 2
    end as exchange_priority
  from normalized_inputs i
  join public.provider_symbols p
    on p.provider = 'sparcero_iex'
   and p.active is true
   and p.mapping_status = 'verified'
  join public.securities s
    on s.id = p.security_id
   and s.active is true
  left join public.companies c on c.id = s.company_id
  where s.company_id is not null
    and (
      (i.input_isin is not null and p.isin is not null and upper(trim(p.isin)) = i.input_isin)
      or (
        i.normalized_name <> ''
        and i.normalized_name = regexp_replace(
          regexp_replace(
            regexp_replace(lower(regexp_replace(coalesce(s.name,''),'[^a-zA-Z0-9]','','g')),'^(the)',''),
            '(incorporated|corporation|company|limited|inc|corp|plc|ltd|co)$',''
          ),
          '(classa|classb)$',''
        )
      )
      or (
        i.normalized_name <> ''
        and i.normalized_name = regexp_replace(
          regexp_replace(
            regexp_replace(lower(regexp_replace(coalesce(c.name,''),'[^a-zA-Z0-9]','','g')),'^(the)',''),
            '(incorporated|corporation|company|limited|inc|corp|plc|ltd|co)$',''
          ),
          '(classa|classb)$',''
        )
      )
    )
),
candidate_counts as (
  select ordinal,count(distinct company_id)::integer as company_count
  from candidates
  group by ordinal
),
ranked as (
  select c.*,
    row_number() over (
      partition by c.ordinal
      order by c.match_priority,c.exchange_priority,c.ticker
    ) as row_rank
  from candidates c
)
select
  i.input_isin,
  i.input_name,
  case when coalesce(cc.company_count,0)=1 then r.security_id else null end as security_id,
  case when coalesce(cc.company_count,0)=1 then r.company_id else null end as company_id,
  case when coalesce(cc.company_count,0)=1 then r.ticker else null end as ticker,
  case when coalesce(cc.company_count,0)=1 then r.exchange else null end as exchange,
  case when coalesce(cc.company_count,0)=1 then r.security_name else null end as security_name,
  case when coalesce(cc.company_count,0)=1 then r.verified_isin else null end as verified_isin,
  case when coalesce(cc.company_count,0)=1 then r.currency else null end as currency,
  case when coalesce(cc.company_count,0)=1 then r.asset_type else null end as asset_type,
  case
    when coalesce(cc.company_count,0)>1 then 'ambiguous'
    when coalesce(cc.company_count,0)=0 then 'unmatched'
    else r.match_method
  end as match_status,
  coalesce(cc.company_count,0)::integer as match_count
from normalized_inputs i
left join candidate_counts cc on cc.ordinal=i.ordinal
left join ranked r on r.ordinal=i.ordinal and r.row_rank=1
order by i.ordinal;
$function$;

revoke all on function public.resolve_mvp_portfolio_positions(text[],text[]) from public;
grant execute on function public.resolve_mvp_portfolio_positions(text[],text[]) to anon,authenticated;
