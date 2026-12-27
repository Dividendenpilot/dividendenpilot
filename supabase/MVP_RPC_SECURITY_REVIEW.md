# Supabase RPC security review – 27.12.2026

## Status

The MVP uses a deliberately small public RPC surface. All data tables with RLS and no policies were checked for direct table privileges. None of the checked RLS tables grants SELECT to anon or authenticated; service-role access remains available to trusted Edge Functions.

## Public browser RPCs kept enabled

These three functions are called by the current index.html and intentionally remain executable by anon and authenticated:

| Function | Purpose | Security notes |
|---|---|---|
| get_mvp_search_filter_options() | Populate sector and industry filters | Read-only distinct filter values from active, verified MVP mappings |
| search_mvp_securities_with_valuation_filters_v5(...) | Stock Finder | Read-only query restricted to active, verified provider mappings; result limit is capped at 50; freshness/currency/price/dividend plausibility checks |
| resolve_mvp_portfolio_positions(text[], text[]) | Resolve imported portfolio names/ISINs | Receives names/ISINs only, never quantities or raw CSV; resolves only active, verified mappings; ambiguous company matches return no security ID |

The public function definitions pin search_path to an empty path and schema-qualify referenced database objects.

## Legacy public RPCs restricted

All current front-end direct RPC calls and all twelve active Edge Functions were scanned. No current client or Edge Function uses the ten legacy functions below. Their EXECUTE grants were revoked from anon and authenticated; service_role retains access for controlled internal use.

- list_mvp_securities()
- search_mvp_securities(text, integer)
- search_mvp_securities_with_filters(text, text, text, integer)
- search_mvp_securities_with_sector(text, integer)
- search_mvp_securities_with_sector_v2(text, integer)
- search_mvp_securities_with_valuation_filters(text, text, text, numeric, integer)
- search_mvp_securities_with_valuation_filters_v2(text, text, text, numeric, numeric, numeric, integer)
- search_mvp_securities_with_valuation_filters_v3(text, text, text, numeric, numeric, numeric, integer, text)
- search_mvp_securities_with_valuation_filters_v4(text, text, text, numeric, numeric, numeric, integer, text)
- search_securities(text, integer)

A post-migration privilege audit confirms that exactly three SECURITY DEFINER functions remain executable by anonymous/authenticated clients. Eighteen SECURITY DEFINER functions remain executable by service_role.

## Advisor findings interpreted

- RLS-enabled internal tables with no policies are intentional for the current service-role-only data model. The checked tables do not grant SELECT to anon or authenticated.
- pg_trgm and pg_net are installed in public. No schema move was made because extension-dependent operators/functions and deployed workers must be checked before changing extension schemas.
- The remaining public SECURITY DEFINER functions are the three documented browser RPCs above. Their inputs and outputs are purpose-limited; they use an empty search path.
- Performance advisor output contains only five unused-index INFO notices; no indexes were dropped.

## Regression checks

- Anonymous-role SQL smoke test successfully called the portfolio resolver and matched the provided name Apple to AAPL.
- The current web client uses only the three retained public RPC functions.
- All twelve active Edge Functions were scanned; none calls a legacy search RPC.
- Health advisor returned no lints.
- This migration must be applied to production before public launch; the development database currently contains the restriction.
