# Quarantined local migration variants

These six SQL files were present in the feature branch but did not correspond to separate entries in the live Supabase migration ledger. They are preserved byte-for-byte here for audit/history and are intentionally outside `supabase/migrations/`, so a future migration push cannot interpret them as pending migrations.

| Archived source | Reason |
|---|---|
| `20261222154000_index_provider_candidate_security_id.sql.txt` | Same SQL as the registered `20261222153834` migration; formatting-only difference. |
| `20261222155545_fix_market_data_enqueue_idempotency.sql.txt` | Alternate local revision; registered `20261222155616` source retained as the canonical historical migration. |
| `20261223153500_add_public_mvp_isin_directory.sql.txt` | Defines a live function, but no matching migration entry exists in the remote ledger; origin remains unverified. |
| `20261224123000_add_german_sic_industry_labels_and_search_v2.sql.txt` | Alternate local revision; registered `20261224113052` source retained as canonical. |
| `20261224130000_add_sector_and_industry_search_filters.sql.txt` | Alternate local revision; registered `20261224113812` source retained as canonical. |
| `20261224140000_add_valuation_aware_search_filters.sql.txt` | Alternate local revision; registered `20261224130258` source retained as canonical. |

No SQL from these files was executed during this archival operation. The two prepared release migrations remain in `supabase/migrations/` and are still unapplied.
