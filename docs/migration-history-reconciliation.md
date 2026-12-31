# Migration-Historie: Reconciliation und Release-Gate

**Prüfstand:** 28. Dezember 2026  
**Supabase-Projekt:** wohbjgxoxxgwxffnjraa (eu-west-1)  
**Status:** Quellen wiederhergestellt; lokaler Replay-/CLI-Preflight noch offen

## Inventar

| Bestand | Anzahl | Bedeutung |
|---|---:|---|
| Remote registrierte Migrationen | 67 | Einträge in supabase_migrations.schema_migrations |
| Lokale SQL-Dateien im aktuellen Branch | 91 | 91 eindeutige Versionsnummern |
| Übereinstimmende Versionen | 67 | Jede remote registrierte Version hat eine lokale SQL-Datei |
| Remote-only | 0 | Keine remote registrierten Versionen ohne lokale Datei |
| Local-only / ausstehend | 24 | Datei vorhanden, noch nicht remote angewendet |

## Wiederherstellung der vier Quellen

Die ursprünglichen vier SQL-Statements waren nicht im aktuellen Branch vorhanden. Sie wurden **nicht aus dem aktuellen Schema rekonstruiert**, sondern aus dem persistenten Supabase-Migrationsledger wiederhergestellt. Die Tabelle supabase_migrations.schema_migrations enthält neben Version und Namen auch das Array statements. Für jede der vier Versionen enthielt das Array genau ein SQL-Statement und kein Rollback-Statement. Der vollständige Text wurde unter dem originalen Zeitstempel und Migrationsnamen in beiden Arbeitszweigen abgelegt.

| Version | Datei | Länge | Verifikation |
|---|---|---:|---|
| 20261227192244 | create_verified_mvp_search_index.sql | 5.493 Zeichen | Dateiinhalt stimmt vollständig mit statements[1] überein |
| 20261227193602 | safe_mvp_stock_finder_search_v5.sql | 10.601 Zeichen | Dateiinhalt stimmt vollständig mit statements[1] überein |
| 20261227200203 | resolve_mvp_portfolio_isin_or_exact_name.sql | 4.820 Zeichen | Dateiinhalt stimmt vollständig mit statements[1] überein |
| 20261227200905 | harden_legacy_public_mvp_search_rpcs.sql | 1.652 Zeichen | Dateiinhalt stimmt vollständig mit statements[1] überein |

Die vier wiederhergestellten Dateien wurden in Feature- und Integrationszweig erstellt. Es wurden keine Supabase-Schemaänderungen oder Ledger-Schreibvorgänge ausgeführt.

## Aktueller Abgleich

Die 91 lokalen SQL-Dateien besitzen 91 eindeutige Versionsnummern. Alle 67 remote registrierten Versionen sind in diesem Dateibaum vorhanden; 24 Dateien sind local-only und ausstehend. Damit ist das ursprüngliche Remote-only-Problem auf Dateiebene behoben.

Die offizielle Supabase-CLI-Referenz für migration list erklärt, dass die CLI nur Zeitstempel vergleicht. Daher ist der tatsächliche CLI-Preflight weiterhin notwendig: supabase migration list --remote muss 67 angewendete und exakt 24 ausstehende lokale Versionen zeigen.

## Read-only Backend-Befunde

- search_mvp_securities_with_valuation_filters_v5 ist live vorhanden und öffentlich für die vorgesehenen Rollen anon, authenticated und service_role ausführbar. Die Live-Definition enthält bereits Stale-/Review-Status, aber noch nicht not_applicable_reit und noch keine Priorisierung aus company_dividend_announcements.
- resolve_mvp_portfolio_positions(text[], text[]) ist live für anon, authenticated und service_role ausführbar, besitzt aber derzeit keine eigene 50er-Arraygrenze und keine Zeichenlängengrenzen. Die ausstehende Migration 20261228000000_make_reit_pe_not_applicable.sql ergänzt diese Limits.
- search_securities(text, integer) ist live nicht für anon oder authenticated, sondern nur für service_role ausführbar.
- Die live laufende Edge Function get-company-analysis ist Version 28. Sie übernimmt mvp_only aus dem Request-Body. Der Feature-Branch erzwingt die Begrenzung auf den verifizierten 200er-MVP serverseitig und ergänzt valuation_facts sowie zusätzliche Dividenden-Plausibilitätsgrenzen.

## Sicherer nächster Ablauf

1. Lokalen vollständigen Migration-Replay durchführen. Das muss mit allen 91 lokalen Dateien von einem sauberen Ausgangsstand ohne Fehler durchlaufen; insbesondere müssen die vier wiederhergestellten Dateien in der Zeitstempelreihenfolge ausgeführt werden.
2. supabase migration list --remote ausführen und prüfen: 91 lokale Versionen, 67 bereits remote angewendete Versionen, exakt 24 ausstehende lokale Versionen und keine Remote-only-Versionen.
3. supabase db push --dry-run --remote ausführen. Der Dry Run darf exakt die 24 ausstehenden Migrationen aufführen.
4. Bei jeder Abweichung abbrechen. Keine migration repair, kein --include-all und kein Hosted-Push als Workaround.
5. Live-Push, Migration-Reparatur und Edge-Function-Deployment bleiben getrennte Aktionen und benötigen weiterhin ausdrückliche Nutzerfreigabe.

**Nicht ausgeführt:** supabase db push, supabase migration repair, supabase functions deploy, Live-Schemaänderungen, Edge-Function-Deployment oder Production-Promotion. Die Supabase CLI und Deno sind in dieser Arbeitsumgebung nicht installiert; deshalb konnte hier kein lokaler Datenbank-Reset oder CLI-Dry-Run ausgeführt werden.

Quelle: https://supabase.com/docs/reference/cli/supabase-migration-list


## Ergänzender Baseline-Befund

Die vier wiederhergestellten historischen Quellen lösen den Remote-only-Abgleich, aber nicht die fehlende ursprüngliche Schema-Baseline. Die erste Migration (20261222141955) setzt `public.data_import_jobs` voraus. Bei einem leeren lokalen Supabase-Stack bricht `supabase db reset --no-seed` deshalb bereits bei dieser Migration mit `42P01` ab. Der CI-Workflow wurde auf einen statischen PostgreSQL-17-Syntaxcheck umgestellt und beansprucht keinen vollständigen Replay. Details: [database-migration-baseline.md](database-migration-baseline.md).


---

## Nachtrag · Datiertes Offline-Ledger-Preflight · 31.12.2026

Der Supabase-Migrationsledger wurde erneut read-only gelesen und gegen den Feature-Tree gerechnet:

- Remote: **67** Versionen.
- Lokale SQL-Quellen: **91** eindeutige Versionen.
- Remote-Versionen ohne lokale Quelle: **0**.
- Remote-/lokale Migrationsnamen abweichend: **0**.
- Lokal vorhanden, remote noch nicht registriert: **24**.
- Fehlende oder doppelte Zeitstempel im lokalen Bestand: **0**.

Der genaue Remote-Bestand und die ausdrücklich erwartete Pending-Liste sind in `supabase/fixtures/migration-ledger-2026-12-31.json` eingefroren. `scripts/validate_migration_ledger.py` validiert diesen datierten Vergleich offline. Dazu gehören sieben Standardbibliothek-Unit-Tests unter `scripts/test_validate_migration_ledger.py`. Der CI-Workflow führt den Offline-Abgleich nach dem PostgreSQL-17-Syntaxcheck aus.

**Wichtig:** Das ist kein Supabase-CLI-Dry-Run und kein Nachweis des aktuellen Remote-Zustands nach dem 31.12.2026. Vor jeder Live-Aktion müssen Remote-Liste und Dry-Run erneut gegen das Projekt ausgeführt werden. Der fehlende historische Ausgangs-Schema-Stand bleibt ein separates Release-Gate; der Offline-Snapshot löst ihn nicht.


---

## Nachtrag · CI-Ergebnis und Branch-Reconciliation · 31.12.2026

Im GitHub-PR-Merge-Kontext wurden folgende Ergebnisse gemessen:

- Frontend: **371/371** Regressionstests bestanden; Deno-Typechecks und Auth-Guard-Tests erfolgreich.
- Ledger-Preflight-Unit-Tests: **7/7** bestanden.
- PostgreSQL-17-Parser: erfolgreich.
- Offline-Ledger-Gate: stoppt den PR-Merge-Tree, weil main drei zusätzliche SQL-Dateien unter neuen Zeitstempel-Präfixen einbringt, die byteidentisch mit bereits remote angewendeten kanonischen Dateien sind: 20261224103000, 20261224110000 und 20261224111500. Der SHA-256-Inhaltsvergleich ist Bestandteil von scripts/validate_migration_ledger.py.

Der ursprüngliche Feature-PR #1 bleibt daher in seinem Merge-Kontext nicht freigabefähig. Der reconciliierte Integrationszweig integration/reconcile-migration-duplicates wurde mit dem Feature-Dateibaum synchronisiert: 182 Dateien, 91 Migrationen, null Tree-Differenzen. Die drei doppelten Dateien aus main bleiben entfernt; die Remote-Historie bleibt bei 67 Versionen und die Pending-Liste bei 24 Dateien.

**Kein Merge, keine Migration, keine Reparatur des Remote-Ledgers und kein Edge-Function-Deployment ausgeführt.** Vor einem zukünftigen Live-Rollout bleibt die ursprüngliche Schema-Baseline erforderlich.


---

## Nachtrag · Direkte CI auf der reconciliierten Integrationsspur · 31.12.2026

Die Workflows prüfen jetzt auch direkte Pushes auf Feature- und Integrationszweige. Der direkte Lauf auf integration/reconcile-migration-duplicates ist vollständig grün:

- 373/373 Frontend-Tests bestanden; Deno-Typechecks und Auth-Guard-Tests erfolgreich.
- 91 lokale SQL-Dateien, 91 eindeutige Versionen und 377 geparste Top-Level-SQL-Anweisungen.
- 7/7 Python-Unit-Tests für den Ledger-Preflight.
- Offline-Ledger-Abgleich: 67 Remote-Versionen, 91 lokale Dateien, exakt 24 ausstehende Migrationen.

Der Integrationszweig ist auf Dateiebene identisch mit dem Feature-Zweig (182 Dateien, null Blob-Differenzen). Der PR-Merge-Check für PR #1 bleibt davon getrennt und blockiert korrekt, weil dessen Merge-Tree drei zusätzliche byteidentische Migrationen aus main einbringt. Diese drei Dateien dürfen nicht in den ausführbaren Migrationsbestand gelangen.
