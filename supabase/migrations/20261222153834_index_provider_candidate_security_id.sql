create index if not exists provider_symbol_candidates_matched_security_id_idx
    on public.provider_symbol_candidates(matched_security_id)
    where matched_security_id is not null;
