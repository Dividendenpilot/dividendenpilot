-- A provider may expose the same symbol on multiple exchanges.
-- Scope uniqueness to the canonical target exchange of the security.
alter table public.provider_symbols
  drop constraint if exists provider_symbols_provider_provider_symbol_key;

create unique index if not exists provider_symbols_provider_symbol_exchange_uidx
  on public.provider_symbols(provider, provider_symbol, (coalesce(exchange, '')));

comment on table public.provider_symbols is
  'Backend-only normalized provider symbol mappings. Uniqueness is scoped to provider, provider symbol and canonical security exchange.';
