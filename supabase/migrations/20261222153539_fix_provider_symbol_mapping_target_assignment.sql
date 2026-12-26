-- Final access-control hardening for the candidate-matching function.
revoke all on function public.dp_match_provider_symbol_candidates(text,integer) from public,anon,authenticated;
grant execute on function public.dp_match_provider_symbol_candidates(text,integer) to service_role;

comment on function public.dp_match_provider_symbol_candidates(text,integer) is
  'Backend-only deterministic provider symbol matcher. Requires exact ISIN or exact ticker+exchange; never guesses from ticker alone and never overwrites a conflicting verified mapping.';
