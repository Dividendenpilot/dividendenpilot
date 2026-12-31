-- Restrict legacy public search RPCs that are no longer used by the MVP.
-- Current browser RPCs intentionally kept public:
--   get_mvp_search_filter_options()
--   search_mvp_securities_with_valuation_filters_v5(text,text,text,numeric,numeric,numeric,integer,text)
--   resolve_mvp_portfolio_positions(text[],text[])
-- Edge workers keep service_role access to all existing internal functions.

revoke execute on function public.list_mvp_securities() from anon, authenticated;
revoke execute on function public.search_mvp_securities(text, integer) from anon, authenticated;
revoke execute on function public.search_mvp_securities_with_filters(text, text, text, integer) from anon, authenticated;
revoke execute on function public.search_mvp_securities_with_sector(text, integer) from anon, authenticated;
revoke execute on function public.search_mvp_securities_with_sector_v2(text, integer) from anon, authenticated;
revoke execute on function public.search_mvp_securities_with_valuation_filters(text, text, text, numeric, integer) from anon, authenticated;
revoke execute on function public.search_mvp_securities_with_valuation_filters_v2(text, text, text, numeric, numeric, numeric, integer) from anon, authenticated;
revoke execute on function public.search_mvp_securities_with_valuation_filters_v3(text, text, text, numeric, numeric, numeric, integer, text) from anon, authenticated;
revoke execute on function public.search_mvp_securities_with_valuation_filters_v4(text, text, text, numeric, numeric, numeric, integer, text) from anon, authenticated;
revoke execute on function public.search_securities(text, integer) from anon, authenticated;
