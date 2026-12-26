# Wiederherstellung und Abgleich historischer Migrationen

**Stand:** 25. Dezember 2026  
**Projekt:** `wohbjgxoxxgwxffnjraa`  
**Branch:** `improve/analysis-performance-and-ux`  
**Quelle der Remote-SQL-Texte:** `supabase_migrations.schema_migrations.statements` (read-only)

## Ergebnis

Die Remote-Migrationshistorie enthält 63 Einträge und 62 unterschiedliche Migrationsnamen. Im Entwicklungsbranch wurden nun SQL-Dateien für alle 63 Remote-Versionsnummern bereitgestellt. Die zwölf zuvor vollständig fehlenden Migrationen und sechs weitere Remote-Versionen, für die keine inhaltlich identische lokale Datei existierte, wurden aus den gespeicherten SQL-Statements rekonstruiert.

Die wiederhergestellten Dateien sind Rekonstruktionen aus dem Supabase-Migrationsprotokoll, keine byteidentischen Originaldateien aus Git. Das Protokoll speichert die ausgeführten SQL-Statements; ursprüngliche Kommentare oder Quelldatei-Formatierung können davon abweichen.

## Versionsabweichungen: inhaltlich identische Dateien

Bei folgenden Migrationen stimmte der lokale SQL-Inhalt nach Normalisierung von Zeilenenden und äußeren Leerzeichen mit dem gespeicherten Remote-Statement überein. Die lokalen Dateien wurden deshalb auf die exakten Remote-Versionsnummern umbenannt:

| Bisheriges Präfix | Remote-Präfix | Name |
|---|---|---|
| `20261222152000` | `20261222152127` | `index_import_status_foreign_keys` |
| `20261222203000` | `20261222201027` | `support_sec_cash_paid_dividend_fallback` |
| `20261224093000` | `20261224093011` | `add_dividend_newswire_monitor` |
| `20261224093500` | `20261224093337` | `import_sec_reviewed_dividends` |
| `20261224094000` | `20261224093457` | `add_oracle_dividend_and_close_review_queue` |
| `20261224094500` | `20261224094342` | `supplement_dhr_ir_dividends_from_ir` |
| `20261224100000` | `20261224095523` | `add_verified_stock_split_adjustments` |
| `20261224100800` | `20261224095635` | `round_split_factors_and_flag_split_candidates` |
| `20261224102000` | `20261224095736` | `tighten_split_candidate_review_threshold` |
| `20261224103000` | `20261224100446` | `add_verified_revenue_tag_approvals` |
| `20261224104500` | `20261224101309` | `review_known_price_anomalies` |
| `20261224110000` | `20261224101951` | `add_bank_metric_history` |
| `20261224111500` | `20261224102325` | `bank_metric_history_quarter_only` |
| `20261224120000` | `20261224110017` | `add_sec_sic_company_classifications` |
| `20261224120500` | `20261224110828` | `map_sec_sic_to_dividendenpilot_sectors` |
| `20261224121000` | `20261224111023` | `add_mvp_search_with_sector_fields` |
| `20261224150000` | `20261224133008` | `add_server_side_search_sorting` |
| `20261224141000` | `20261224130909` | `add_sec_eps_based_pe_filters` |

## Remote-Versionen mit abweichendem lokalem SQL-Inhalt

Bei den folgenden fünf Namen unterschied sich die vorhandene lokale Datei vom gespeicherten Remote-Statement. Die lokale Variante blieb unverändert erhalten; die tatsächliche Remote-Version wurde separat wiederhergestellt:

| Remote-Version | Lokale Variante | Name |
|---|---|---|
| `20261222153834` | `20261222154000` | `index_provider_candidate_security_id` |
| `20261222155616` | `20261222155545` | `fix_market_data_enqueue_idempotency` |
| `20261224113052` | `20261224123000` | `add_german_sic_industry_labels_and_search_v2` |
| `20261224113812` | `20261224130000` | `add_sector_and_industry_search_filters` |
| `20261224130258` | `20261224140000` | `add_valuation_aware_search_filters` |

Die fünf lokalen Varianten sind noch keine Freigabe zur Anwendung. Sie müssen anhand ihres Inhalts, ihrer abhängigen Funktionen und des Live-Schema-Zustands als verworfene Entwürfe oder eigenständige Folgeänderungen klassifiziert werden.

## Doppelte EPS-Migration in Remote

Die Remote-Historie enthält zwei unterschiedliche SQL-Statements mit demselben Namen:

- `20261224130737_add_sec_eps_based_pe_filters.sql` (ältere Version; 7.025 Zeichen)
- `20261224130909_add_sec_eps_based_pe_filters.sql` (spätere Version; 6.491 Zeichen)

Die bisherige lokale Datei `20261224141000_add_sec_eps_based_pe_filters.sql` stimmte mit der späteren Remote-Version `20261224130909` überein und wurde auf diesen Präfix umbenannt. Die ältere Remote-Version `20261224130737` wurde separat aus dem Ledger wiederhergestellt.

## Lokale Migrationen außerhalb der 63 Remote-Einträge

- Die fünf oben genannten inhaltlich abweichenden lokalen Varianten.
- `20261223153500_add_public_mvp_isin_directory.sql`: lokale Datei ohne passenden Remote-Historieneintrag; die Live-Funktion ist vorhanden, ihre Herkunft bleibt ungeklärt.
- `20261225120000_bank_metric_quarter_dedup.sql` und `20261225130000_scope_public_security_search_to_verified_mvp.sql`: vorbereitete Release-Migrationen, bislang nicht angewendet.

Diese acht Dateien bleiben gesonderte lokale Fälle und dürfen nicht automatisch angewendet werden.

## Sicherheitsgrenzen

- Es wurden nur Remote-Metadaten und gespeicherte SQL-Statements gelesen.
- Keine SQL-Statements wurden ausgeführt und keine Einträge in `supabase_migrations` geändert.
- Kein `db push`, keine Migration-Reparatur, kein DDL und kein Edge-Function-Deployment.
- `main` und Production blieben unverändert.

## Nächster sicherer Schritt

Die fünf lokalen Varianten sowie die ISIN-Migration und die drei vorbereiteten Release-Migrationen einzeln überprüfen. Erst danach kann eine saubere Liste der noch ausstehenden Änderungen erstellt werden. Ein Datenbank-Deploy bleibt eine separate, explizit freizugebende Handlung.

## Nachtrag · 26. Dezember 2026

Nach dem Stand dieses Dokuments wurde eine dritte vorbereitete Release-Migration ergänzt:
`20261226094500_add_nike_january_2027_dividend_announcement.sql`.
Sie seedet NIKEs offiziell bestätigte Quartalszahlung vom 04.01.2027 (0,41 USD je Aktie; Ex-Tag und Record Date 01.12.2026). Der Ex-Tag ist ausdrücklich in der offiziellen NIKE-IR-Dividendenhistorie aufgeführt; er wird nicht aus dem Record Date abgeleitet. Die Migration wurde nicht angewendet.

Damit enthält `supabase/migrations/` aktuell 71 SQL-Dateien: 63 Remote-Historienversionen und acht vorbereitete, noch nicht ausgeführte Release-Migrationen (Bank-Deduplizierung, öffentliche Suche, fünf Dividendenseeds und Caterpillar-Ex-Tag-Korrektur). Die Remote-Historie bleibt unverändert. Keine Migration wurde auf Live-Supabase angewendet.


### Quellenpräzisierung · 26. Dezember 2026

Die offizielle NIKE-IR-Dividendenhistorie führt für die am 19.11.2026 angekündigte Ausschüttung den Ex-Tag und Record Date 01.12.2026, 0,41 USD je Aktie sowie die Zahlung am 04.01.2027 auf. Die vorbereitete Seed-Migration und der Regressionstest wurden entsprechend präzisiert. Dies verändert keine Live-Daten und keine Remote-Migrationshistorie.

### Weitere Dividendenseeds · 26. Dezember 2026

Zusätzlich zu NIKE wurden drei weitere offiziell bestätigte Stammaktien-Dividenden angekündigt und im Entwicklungszweig als idempotente Seed-Migration vorbereitet:
- VICI: 0,46 USD; Ex-/Record Date 16.12.2026; Zahlung 07.01.2027.
- Regions Financial (RF): 0,30 USD; Record Date 01.12.2026; Zahlung 04.01.2027; Ex-Tag mangels expliziter Bestätigung nicht gesetzt.
- Fifth Third Bancorp (FITB): 0,42 USD; Record Date 31.12.2026; Zahlung 15.01.2027; Ex-Tag mangels expliziter Bestätigung nicht gesetzt.

Die Primärquellen sind in `docs/project-readiness-audit.md` und in der Migration `20261226100000_add_confirmed_january_2027_dividend_announcements.sql` verlinkt. Eine read-only Live-Prüfung bestätigte für alle drei Unternehmen aktive, verifizierte MVP-Mappings und keine bestehenden Dividendenankündigungen. Die Migration wurde nicht angewendet.


### Aflac-Dividendenseed · 26. Dezember 2026

Zusätzlich zu NIKE, VICI, Regions Financial und Fifth Third ist Aflac (AFL) offiziell bestätigt: 0,64 USD je Aktie; angekündigt 12.11.2026; Ex-/Record Date 17.02.2027; Zahlung 01.03.2027. Quellen: die [offizielle Mitteilung](https://investors.aflac.com/press-releases/press-release-details/2026/Aflac-Incorporated-Announces-4-9-Increase-in-the-First-Quarter-2027-Dividend/default.aspx) und [Cash-Dividendenhistorie](https://investors.aflac.com/stock/cash-dividend-history/default.aspx).

Die fünfte vorbereitete Release-Migration ist `20261226103000_add_aflac_march_2027_dividend_announcement.sql`. AFL hat eine aktive, verifizierte NYSE-`sparcero_iex`-Zuordnung; eine read-only Prüfung ergab null vorhandene Dividendendatensätze. Der Seed ist idempotent, wurde aber nicht auf Live-Supabase angewendet. Der CI-Testlauf 51931916626 besteht mit 165/165 Tests.


### Altria- und BXP-Dividendenseed · 26. Dezember 2026

Zusätzlich zu NKE, VICI, RF, FITB und AFL sind Altria (MO) und BXP offiziell bestätigt:
- MO: 1,11 USD je Aktie; angekündigt 16.12.2026; Ex-/Record Date 28.12.2026; Zahlung 11.01.2027.
- BXP: 0,70 USD je Aktie; angekündigt 17.12.2026; Record Date 31.12.2026; Zahlung 28.01.2027. Der Ex-Tag wird mangels expliziter Bestätigung nicht gesetzt.

Die Primärquellen sind in `docs/project-readiness-audit.md` und in `20261226110000_add_confirmed_january_2027_mo_bxp_dividend_announcements.sql` verlinkt. Eine read-only Prüfung bestätigte für beide aktive, verifizierte MVP-Mappings und keine bestehenden Dividendenankündigungen. Die Seed-Migration ist idempotent und wurde nicht angewendet.

### BBY-, MDT-, LOW- und TJX-Dividendenseed sowie Caterpillar-Korrektur · 26. Dezember 2026

Die fünfte Dividendenseed-Migration 20261226120000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql ergänzt vier von den Emittenten offiziell erklärte Zahlungen: BBY 0,96 USD am 05.01.2027, MDT 0,72 USD am 15.01.2027, LOW 1,25 USD am 03.02.2027 und TJX 0,48 USD am 04.03.2027. Die passenden Record Dates und Primärquellen stehen in der Migration. Medtronics separate offizielle Dividendenhistorie bestätigt Ex- und Record Date 23.12.2026; bei BBY, LOW und TJX bleiben Ex-Tage mangels expliziter Bestätigung NULL.

Die Caterpillar-Migration 20261226111500_correct_caterpillar_february_2027_ex_date.sql ergänzt am exakten, bereits existierenden Datensatz für 1,63 USD, Record Date 22.01.2027 und Zahlung 19.02.2027 den offiziell in der Dividendenhistorie bestätigten Ex-Tag 22.01.2027. Die UPDATE-Bedingung ist auf den exakten Datensatz begrenzt und ändert keinen bereits korrekten Ex-Tag.

Read-only Prüfungen bestätigten aktive, verifizierte NYSE-Mappings und keine bestehenden Ankündigungen für BBY, MDT, LOW und TJX; Caterpillar besitzt den vorhandenen Eintrag bereits, dessen Ex-Tag bisher NULL war. Keine dieser Migrationen wurde angewendet. GitHub Actions Run 51933719666 besteht mit 172/172 Tests.