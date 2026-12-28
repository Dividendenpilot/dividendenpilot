# Migration-Historie: Reconciliation und Release-Gate

**Prüfstand:** 28. Dezember 2026  
**Supabase-Projekt:** `wohbjgxoxxgwxffnjraa` (eu-west-1)  
**Status:** BLOCKIERT – nur lesend geprüft

## Inventar

| Bestand | Anzahl | Bedeutung |
|---|---:|---|
| Remote registrierte Migrationen | 67 | Einträge in `supabase_migrations.schema_migrations` |
| Lokale SQL-Dateien im aktuellen Branch | 87 | 87 eindeutige Versionsnummern |
| Übereinstimmende Versionen | 63 | Remote-Eintrag und lokale Datei vorhanden |
| Remote-only | 4 | Bereits angewendet, aber ohne SQL-Datei im Branch |
| Local-only / ausstehend | 24 | Datei vorhanden, noch nicht remote angewendet |

Die vier Remote-only-Versionen:

| Version | Remote-Name |
|---|---|
| `20261227192244` | `create_verified_mvp_search_index` |
| `20261227193602` | `safe_mvp_stock_finder_search_v5` |
| `20261227200203` | `resolve_mvp_portfolio_isin_or_exact_name` |
| `20261227200905` | `harden_legacy_public_mvp_search_rpcs` |

Die 24 Local-only-Dateien sind in [release-rollout-runbook.md](release-rollout-runbook.md) vollständig aufgeführt.

## Konsequenz

Der aktuelle Migrationsbestand ist **nicht synchron**. Laut offizieller [Supabase-CLI-Referenz für `migration list`](https://supabase.com/docs/reference/cli/supabase-migration-list) vergleicht die CLI bei der Gegenüberstellung nur die Zeitstempel. Ein Remote-Eintrag ohne entsprechende lokale Datei ist deshalb kein kosmetischer Unterschied.

**Vor einer Live-Migration müssen die vier bereits angewendeten Versionen mit ihren ursprünglichen Zeitstempeln wieder als lokale SQL-Quellen vorliegen.** Die Originaldateien sind im aktuellen Branch nicht enthalten. Eine Rekonstruktion aus dem Live-Schema muss als Rekonstruktion gekennzeichnet, idempotent aufgebaut, mit dem aktuellen Schema abgeglichen und lokal per vollständigem Migration-Reset geprüft werden. Keine Migration-Historie darf nur deshalb repariert werden, damit die Zählung passt.

Nach Wiederherstellung der vier Dateien wären lokal 91 SQL-Dateien vorhanden: 67 bereits remote registrierte Versionen plus 24 ausstehende Migrationen. Nach erfolgreicher Anwendung genau dieser 24 Versionen wären 91 Remote-Einträge zu erwarten. Der bisherige Runbook-Wert von 87 Remote-Einträgen war falsch, weil er die vier Remote-only-Versionen ausgelassen hat.

## Technische Read-only-Befunde

- `search_mvp_securities_with_valuation_filters_v5` ist live vorhanden und öffentlich für die vorgesehenen Rollen `anon`, `authenticated` und `service_role` ausführbar. Die Live-Definition enthält bereits Stale-/Review-Status, aber noch nicht `not_applicable_reit` und noch keine Priorisierung aus `company_dividend_announcements`.
- `resolve_mvp_portfolio_positions(text[], text[])` ist live öffentlich für `anon` und `authenticated` ausführbar, besitzt aber derzeit keine eigene 50er-Arraygrenze und keine Zeichenlängengrenzen. Die Grenze besteht aktuell nur im Browser. Die ausstehende Migration ergänzt die serverseitigen Limits.
- `search_securities(text, integer)` ist live nicht für `anon` oder `authenticated`, sondern nur für `service_role` ausführbar.
- Die live laufende Edge Function `get-company-analysis` ist Version 28. Sie übernimmt `mvp_only` aus dem Request-Body. Der Feature-Branch erzwingt die Begrenzung auf den verifizierten 200er-MVP serverseitig und ergänzt `valuation_facts` sowie zusätzliche Dividenden-Plausibilitätsgrenzen.

## Sicherer nächster Ablauf

1. Vier fehlende SQL-Quellen unter den ursprünglichen Versionsnummern aus dem Live-Schema rekonstruieren oder aus einer anderen vertrauenswürdigen Quelle wiederherstellen. Jede Rekonstruktion im Dateikopf und in dieser Dokumentation ausdrücklich kennzeichnen.
2. Die rekonstruierten Quellen und die nachfolgenden Migrationen lokal von einem sauberen Datenbankstand aus in Reihenfolge ausführen. Fehler oder Schemaabweichungen bedeuten Abbruch.
3. `supabase migration list --remote` erneut auswerten: 91 lokale Versionen, 67 remote angewendete Versionen, exakt 24 ausstehende lokale Versionen und keine Remote-only-Versionen.
4. Erst dann `supabase db push --dry-run --remote` prüfen. Der Dry Run darf exakt die 24 vorgesehenen Migrationen aufführen.
5. Live-Push, Migration-Reparatur und Edge-Function-Deployment bleiben getrennte Aktionen und benötigen weiterhin ausdrückliche Nutzerfreigabe.

**Bis dahin nicht ausführen:** `supabase db push`, `supabase db push --include-all`, `supabase migration repair` oder ein Edge-Function-Deployment. In dieser Prüfung wurde keine Live-Schreiboperation ausgeführt.
