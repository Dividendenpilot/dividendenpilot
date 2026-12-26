# Dividendenpilot – Migrationsabgleich (read-only)

**Prüfstand:** 25. Dezember 2026  
**Entwicklungszweig:** improve/analysis-performance-and-ux  
**Supabase-Projekt:** wohbjgxoxxgwxffnjraa (Region eu-west-1)

Dieses Dokument hält den Befund zwischen den SQL-Dateien im Entwicklungszweig und der Remote-Migrationshistorie fest. Es ist ausdrücklich **keine Freigabe**, Datenbank-Migrationen anzuwenden, Migrationen zu reparieren oder die Historie umzuschreiben.


## Aktueller Nachtrag · 26. Dezember 2026

Seit dem Prüfstand vom 25.12.2026 wurden neun separat vorbereitete Release-Migrationen ergänzt:

- `20261226094500_add_nike_january_2027_dividend_announcement.sql` ergänzt NIKEs am 19.11.2026 angekündigte Quartalsdividende von 0,41 USD. Ex-Tag und Record Date 01.12.2026, Zahlung 04.01.2027.
- `20261226100000_add_confirmed_january_2027_dividend_announcements.sql` ergänzt drei offizielle Stammaktien-Deklarationen: VICI 0,46 USD (Ex-/Record Date 16.12.2026, Zahlung 07.01.2027), Regions Financial 0,30 USD (Record Date 01.12.2026, Zahlung 04.01.2027) und Fifth Third 0,42 USD (Record Date 31.12.2026, Zahlung 15.01.2027). Nicht eindeutig bestätigte Ex-Tage von RF und FITB bleiben NULL.
- `20261226103000_add_aflac_march_2027_dividend_announcement.sql` ergänzt Aflac (AFL): 0,64 USD je Aktie, angekündigt 12.11.2026, Ex- und Record Date 17.02.2027, Zahlung 01.03.2027.
- `20261226110000_add_confirmed_january_2027_mo_bxp_dividend_announcements.sql` ergänzt Altria (MO): 1,11 USD (Ex-/Record Date 28.12.2026, Zahlung 11.01.2027) und BXP: 0,70 USD (Record Date 31.12.2026, Zahlung 28.01.2027); der nicht ausdrücklich bestätigte BXP-Ex-Tag bleibt NULL.
- Read-only Prüfungen bestätigen für alle sieben Unternehmen aktive, verifizierte NYSE-MVP-Zuordnungen und keine bereits vorhandenen Ziel-Datensätze in `company_dividend_announcements`.
- `20261226111500_correct_caterpillar_february_2027_ex_date.sql` ergänzt den offiziell bestätigten Ex-Tag 22.01.2027 für Caterpillars bereits vorhandene Zahlung von 1,63 USD, Record Date 22.01.2027 und Zahltag 19.02.2027. Die Migration aktualisiert nur einen exakt passenden Datensatz und nur bei abweichendem Ex-Tag.
- `20261226120000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql` ergänzt BBY (0,96 USD, Zahlung 05.01.2027), MDT (0,72 USD, Ex-/Record Date 23.12.2026, Zahlung 15.01.2027), LOW (1,25 USD, Zahlung 03.02.2027) und TJX (0,48 USD, Zahlung 04.03.2027). Medtronics separate offizielle Dividendenhistorie bestätigt den Ex-Tag; bei BBY, LOW und TJX bleibt er mangels expliziter Bestätigung NULL.
- Read-only Prüfungen bestätigen für die vier neuen Unternehmen aktive, verifizierte NYSE-MVP-Zuordnungen und keine bestehenden Ziel-Datensätze.
- `20261226130000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql` ergänzt sieben offiziell deklarierte Zahlungstermine: GIS 0,61 USD am 01.02.2027 (Record Date 11.01.2027), CLX 1,25 USD am 12.02.2027 (Record Date 27.01.2027), HRL 0,295 USD am 16.02.2027 (Record Date 11.01.2027), EIX 0,93 USD am 31.01.2027 (Record Date 07.01.2027), CAG 0,175 USD am 03.03.2027 (Record Date 26.01.2027), KMB 1,28 USD am 05.01.2027 (Record Date 04.12.2026) und CCI 1,0625 USD am 31.12.2026 (Ex-/Record Date 15.12.2026). Die zugrunde liegenden offiziellen IR-Veröffentlichungen sind als Quellen in der Migration hinterlegt.
- Die sieben neuen Securities sind jeweils aktiv und exakt mit `provider='sparcero_iex'`, `active=true` und `mapping_status='verified'` zugeordnet. KMB ist im MVP an der Nasdaq gelistet; die anderen sechs neuen Unternehmen sind an der NYSE gelistet. Read-only geprüft: sieben aktive Listings, sieben verifizierte Mappings, null exakte Ankündigungs-Dubletten und keine bereits vorhandenen künftigen Zahlungstermine.
- Der Query-Plan nutzt `securities_ticker_idx` und `provider_symbols_security_idx`; der Mapping-Abgleich läuft über vorhandene Indizes. Ex-Tage bleiben für GIS, CLX, HRL, EIX, CAG und KMB NULL, weil in der geprüften Deklaration kein Ex-Tag ausdrücklich genannt wurde. Nur CCI übernimmt den ausdrücklich bestätigten Ex-Tag 15.12.2026.
- Nach Anwendung aller sechs Dividendenseeds würden 18 zusätzliche bestätigte Zahlungen vorliegen und der Kalender von 34 Unternehmen / 33 zukünftigen Zahlungszeilen auf 52 Unternehmen / 51 zukünftige Zahlungszeilen steigen.
- **Aktueller Dateistand:** 72 SQL-Dateien im ausführbaren Migrationsordner: 63/63 Remote-Versionen plus neun vorbereitete, nicht angewendete Release-Migrationen (zwei Datenbank-/Suchänderungen, sechs Dividendenseeds und eine Caterpillar-Ex-Tag-Korrektur).

Die Abschnitte 12 und 13 unten dokumentieren ausdrücklich historische Zustände vom 25.12.2026. Die neun zusätzlichen Release-Migrationen im aktuellen Stand wurden nicht auf Live-Supabase angewendet. Es gab weder DDL noch eine Änderung der Remote-Migrationshistorie.


## 1. Ergebnis des Vergleichs

| Prüfung | Ergebnis |
|---|---:|
| SQL-Dateien im Entwicklungszweig | 48 |
| Einträge in der Remote-Migrationshistorie | 63 |
| Gemeinsame Namen ohne Zeitpräfix (eindeutig) | 47 |
| Nur lokal vorhandener Name | 1 |
| Nur remote vorhandene Namen (eindeutig) | 15 |
| Lokal exakt in Remote-Version wiedergefunden | 27 |
| Lokale Versionen ohne exakten Remote-Treffer | 21 |
| Remote-Versionen ohne exakte lokale Datei | 36 |

Die Remote-Historie enthält den Namen add_sec_eps_based_pe_filters zweimal mit unterschiedlichen Versionsnummern. Deshalb gibt es 63 Remote-Einträge, aber nur 62 eindeutige Remote-Migrationsnamen.

## 2. Gleicher Name, aber abweichendes Zeitpräfix

Für die folgenden Einträge gibt es einen lokalen und mindestens einen Remote-Eintrag mit gleichem Migrationsnamen, aber abweichender Versionsnummer:

| Lokale Datei-Version | Remote-Version | Migrationsname |
|---|---|---|
| 20261222152000 | 20261222152127 | index_import_status_foreign_keys |
| 20261222154000 | 20261222153834 | index_provider_candidate_security_id |
| 20261222155545 | 20261222155616 | fix_market_data_enqueue_idempotency |
| 20261222203000 | 20261222201027 | support_sec_cash_paid_dividend_fallback |
| 20261224093000 | 20261224093011 | add_dividend_newswire_monitor |
| 20261224093500 | 20261224093337 | import_sec_reviewed_dividends |
| 20261224094000 | 20261224093457 | add_oracle_dividend_and_close_review_queue |
| 20261224094500 | 20261224094342 | supplement_dhr_ir_dividends_from_ir |
| 20261224100000 | 20261224095523 | add_verified_stock_split_adjustments |
| 20261224100800 | 20261224095635 | round_split_factors_and_flag_split_candidates |
| 20261224102000 | 20261224095736 | tighten_split_candidate_review_threshold |
| 20261224104500 | 20261224101309 | review_known_price_anomalies |
| 20261224120000 | 20261224110017 | add_sec_sic_company_classifications |
| 20261224120500 | 20261224110828 | map_sec_sic_to_dividendenpilot_sectors |
| 20261224121000 | 20261224111023 | add_mvp_search_with_sector_fields |
| 20261224123000 | 20261224113052 | add_german_sic_industry_labels_and_search_v2 |
| 20261224130000 | 20261224113812 | add_sector_and_industry_search_filters |
| 20261224140000 | 20261224130258 | add_valuation_aware_search_filters |
| 20261224141000 | 20261224130737 und 20261224130909 | add_sec_eps_based_pe_filters |
| 20261224150000 | 20261224133008 | add_server_side_search_sorting |

**Wichtig:** Namensgleichheit beweist nicht, dass die SQL-Inhalte identisch sind. Die Liste ist eine Zuordnungshilfe, keine Erlaubnis, Dateien umzubenennen oder Remote-Versionen zu reparieren.

## 3. Remote-Namen ohne gleichnamige Datei im Entwicklungszweig

Die folgenden zwölf frühen Migrationen sind in der Remote-Historie registriert, aber im aktuellen Entwicklungszweig nicht als gleichnamige SQL-Datei vorhanden:

| Remote-Version | Remote-Migrationsname |
|---|---|
| 20261222141955 | add_sec_facts_job_orchestration |
| 20261222142034 | secure_import_worker_and_function_search_path |
| 20261222142118 | install_pg_net_and_pg_cron |
| 20261222142336 | support_ifrs_fundamental_analysis_views |
| 20261222142445 | include_annual_ifrs_periods_in_fundamentals |
| 20261222142600 | avoid_reimporting_recently_current_companies |
| 20261222142700 | increase_import_worker_http_timeout |
| 20261222142743 | increase_worker_batch_to_ten |
| 20261222142814 | restore_security_invoker_on_fundamental_views |
| 20261222142851 | add_weekly_sec_freshness_and_status_tracking |
| 20261222142920 | label_annual_vs_quarterly_fundamentals |
| 20261222143006 | add_period_type_to_fundamental_analysis |

Dazu kommen drei Migrationen, die auf main liegen, aber nicht als Dateien im Entwicklungszweig enthalten sind. Ihre Remote-Versionen weichen ebenfalls vom Dateipräfix auf main ab:

| Datei auf main | Remote-Version | Name |
|---|---|---|
| 20261224103000 | 20261224100446 | add_verified_revenue_tag_approvals |
| 20261224110000 | 20261224101951 | add_bank_metric_history |
| 20261224111500 | 20261224102325 | bank_metric_history_quarter_only |

## 4. Lokal vorhandener Name ohne Remote-Historieneintrag

Lokal existiert:

20261223153500_add_public_mvp_isin_directory.sql

Ein Remote-Historieneintrag mit diesem Namen oder dieser Versionsnummer fehlt. Die Live-Datenbank enthält jedoch public.list_mvp_securities(). Die aktuelle Live-Funktionsdefinition wurde read-only aus pg_get_functiondef ausgelesen und entspricht inhaltlich der lokalen SQL-Funktion:

- gleiche Rückgabespalten und Datentypen;
- SECURITY DEFINER und leeres search_path;
- Auswahl aktiver, verifizierter sparcero_iex-Provider-Zuordnungen;
- gleiche ISIN-Fallback-Logik;
- gleiche Sortierung und Begrenzung auf 250 Zeilen;
- gleiche EXECUTE-Freigaben.

Damit ist belegt, dass das Objekt live vorhanden ist und die lokale Funktionsdefinition inhaltlich widerspiegelt. **Nicht belegt ist**, durch welche Remote-Migration oder welchen früheren manuellen Schritt es angelegt wurde. Diese Herkunft muss vor einer Historienkorrektur geklärt werden.

## 5. Konsequenz für den Release

- Die Remote-Migrationshistorie und die aktuelle lokale Dateiliste sind nicht deckungsgleich.
- Die add_sec_eps_based_pe_filters-Doppelregistrierung benötigt eine gesonderte Prüfung, bevor sie einer lokalen Datei zugeordnet wird.
- Eine bloße Umbenennung der lokalen Dateien würde Versionsnummern ändern und könnte Supabase dazu bringen, bereits vorhandene Schemaänderungen erneut anzuwenden.
- Eine pauschale supabase db push, supabase migration repair, ein direktes Ändern der Migrationstabelle oder das erneute Ausführen vermeintlich fehlender SQL-Dateien ist deshalb ausgeschlossen.

## 6. Empfohlener sicherer Ablauf

1. **Quellen sichern:** Alle aktuell versionierten SQL-Dateien, die Remote-Historienliste und einen Schema-only-Dump der Live-Datenbank als getrennte, unveränderliche Prüfartefakte sichern.
2. **Historische Quellen wiederfinden:** Die zwölf frühen Remote-Migrationen aus früheren Git-Commits, lokalen Entwicklerkopien oder Backups wiederherstellen. Falls das Original nicht auffindbar ist, eine Rekonstruktion ausdrücklich als solche kennzeichnen; keine rekonstruierten Dateien als Original ausgeben.
3. **Inhalte abgleichen:** Für jede gleichnamige Migration den SQL-Inhalt der lokalen Datei gegen den belegbaren früheren Inhalt vergleichen. Zusätzlich prüfen, ob der heutige Live-Schemazustand die erwarteten Objekte, Policies, Grants, Indizes, Trigger und Funktionen aufweist.
4. **Doppelten EPS-Eintrag klären:** Die beiden Remote-Versionen 20261224130737 und 20261224130909 separat untersuchen und feststellen, welche Änderung jede Version tatsächlich enthielt.
5. **Lokale ISIN-Datei zuordnen:** Herausfinden, woher die live vorhandene Funktion stammt. Erst danach kann entschieden werden, ob die fehlende Historienzeile ein Tracking-Problem oder eine andere Migration die eigentliche Quelle ist.
6. **Drei Main-Migrationen integrieren:** Die drei Änderungen auf main zusammen mit ihrer Historie in den finalen Release-Stand übernehmen und gegen die aktuellen Live-Definitionen prüfen.
7. **Reconciliation-Vorschlag erstellen:** Für jede Migration einen Status festhalten: identisch angewendet, inhaltlich abweichend, nur lokal, nur remote, doppelt registriert, ersetzt oder noch ungeklärt.
8. **Separate Freigabe einholen:** Erst nach abgeschlossenem Nachweis einen konkreten, reversiblen Plan für notwendige History-Korrekturen und künftige Migrationen vorlegen. Live-Reparaturen oder DDL werden nicht automatisch ausgeführt.

## 7. Was bei dieser Prüfung verändert wurde

Keine Datenbankmigration, keine Änderung an supabase_migrations, kein DDL, kein Edge-Function-Deployment und keine Änderung an main oder Production. Es wurden nur Metadaten gelesen und aktuelle Funktionsdefinitionen geprüft.

## 8. Nachtrag: historische Main-Quellen in den Release-Zweig übernommen · 25.12.2026

Der Abschnitt 3 beschreibt den ursprünglichen Stand vor der Zusammenführung der Quellen. Die drei dort genannten SQL-Dateien aus `main` wurden inzwischen zusätzlich in den Entwicklungszweig `improve/analysis-performance-and-ux` übernommen. Die Dateien sind bytegenau identisch mit ihren Main-Versionen:

| Datei | SHA-256-/Git-Blob-Prüfung |
|---|---|
| `20261224103000_add_verified_revenue_tag_approvals.sql` | Git-Blob `76dbc120a4f97d4d06a6966394b10f84609110b2` |
| `20261224110000_add_bank_metric_history.sql` | Git-Blob `a62daa4d7020fe6c5db9ab32a80f0e479a879324` |
| `20261224111500_bank_metric_history_quarter_only.sql` | Git-Blob `56ad6e6a6a182fe14f85a994f772c8988b0817e7` |

Zusätzlich enthält der Release-Zweig jetzt zwei separat vorbereitete, **noch nicht angewendete** Migrationen:
- `20261225120000_bank_metric_quarter_dedup.sql` – dedupliziert gleiche Unternehmens-/Kennzahl-/Quartalsende-Kombinationen vor der Ertragsableitung.
- `20261225130000_scope_public_security_search_to_verified_mvp.sql` – begrenzt die öffentliche Legacy-Suche auf aktive, verifizierte MVP-Zuordnungen.

Für die drei historischen Quelldateien bleibt die im Remote-Verlauf abweichende Versionsnummer bestehen. Das bloße Vorhandensein der Dateien im Branch ist **keine** Reconciliation der 63 Remote-Historieneinträge und keine Freigabe für `db push`, `migration repair` oder erneute DDL-Ausführung. Die fünf Dateien wurden ausschließlich im Git-Branch versioniert; die Live-Datenbank wurde nicht verändert.


## 9. Aktualisierter Migrationsabgleich · 25.12.2026

Der vorherige Vergleich in den Abschnitten 1 bis 5 bildet den ursprünglichen Audit-Stand ab. Nachfolgend ist der aktuelle, read-only verifizierte Stand aufgeführt und ersetzt die damaligen Mengenangaben.

| Prüfung | Aktueller Stand |
|---|---:|
| Remote-Einträge in `supabase_migrations.schema_migrations` | 63 |
| Eindeutige Remote-Migrationsnamen | 62 |
| Lokale SQL-Migrationsdateien im Feature-Branch | 65 |
| Remote-Versionen mit exakt passender Versions-/Namensdatei | 63/63 |
| Fehlende Remote-Version-Dateien | 0 |
| Zusätzliche lokale SQL-Dateien im Migrationsordner | 2 |

Die zwölf frühen Remote-Migrationen, für die zuvor keine Quelldateien vorhanden waren, wurden aus den gespeicherten `statements` der Supabase-Migrationshistorie rekonstruiert. Gleiches gilt für fünf Remote-Versionen, deren vorhandene lokale Datei inhaltlich vom gespeicherten Statement abwich, sowie für den älteren der beiden EPS-Migrationseinträge. Insgesamt sind damit alle 63 Remote-Versionsnummern als SQL-Dateien im Branch abgebildet.

Bei 18 Migrationen mit abweichenden lokalen Präfixen wurde der Dateiname auf die Remote-Version umgestellt, nachdem der lokale SQL-Inhalt nach Normalisierung von Zeilenenden und äußeren Leerzeichen mit dem gespeicherten Remote-Statement übereinstimmte. Diese Umbenennungen ändern keine Datenbankhistorie und führen keine SQL-Befehle aus.

Sechs nicht zum Remote-Ledger gehörende lokale Varianten wurden unverändert nach `docs/migration-reconciliation/archive/` verschoben. Sie liegen damit außerhalb des ausführbaren Migrationsordners und sind vor einem versehentlichen `db push` geschützt. Die sechs Dateien umfassen fünf lokale Varianten mit bereits registrierten Remote-Gegenstücken (eine davon nur formatbedingt abweichend) sowie `20261223153500_add_public_mvp_isin_directory.sql`, deren Funktion live existiert, deren Migrationsursprung aber nicht eindeutig belegt ist.

Im ausführbaren `supabase/migrations/`-Ordner verbleiben genau zwei zusätzliche, vorbereitete Release-Migrationen ohne Live-Anwendung: `20261225120000_bank_metric_quarter_dedup.sql` und `20261225130000_scope_public_security_search_to_verified_mvp.sql`.

Die beiden Remote-Einträge `20261224130737` und `20261224130909` für `add_sec_eps_based_pe_filters` bleiben als zwei separate Historieneinträge erhalten. Die erste Datei wurde aus dem älteren gespeicherten Statement rekonstruiert; die zweite entspricht der vorherigen lokalen Datei, deren Inhalt mit dem späteren Remote-Statement übereinstimmte.

**Wichtig:** Die wiederhergestellten Dateien sind Rekonstruktionen aus den in der Datenbank gespeicherten ausgeführten SQL-Statements und keine byteidentischen Originaldateien aus früheren Git-Commits. Die Versionsdateinamen sind vollständig zugeordnet. Die acht zusätzlichen lokalen Release-Dateien sind im aktuellen Nachtrag einzeln klassifiziert; keine davon wurde angewendet.

**Unverändert:** Kein `db push`, keine Migration-Reparatur, keine Änderung an `supabase_migrations`, kein DDL, kein Edge-Function-Deployment, kein Backfill, kein Merge nach `main` und keine Production-Promotion. Die Prüfung dieses Abschnitts war read-only.


## 10. Quarantäne der sechs nicht registrierten lokalen Varianten · 25.12.2026

Nach dem Abgleich wurden sechs lokale SQL-Dateien bytegetreu nach `docs/migration-reconciliation/archive/` verschoben. Sie sind dort als Textdateien gesichert und können nicht mehr als auszuführende Supabase-Migrationen erkannt werden. Die zugehörige `README.md` erläutert für jede Datei den Grund der Quarantäne und die passende registrierte Remote-Version bzw. den ungeklärten Ursprung.

Der ausführbare Migrationsordner enthält jetzt genau 65 SQL-Dateien: 63 passende Remote-Historienversionen und zwei neue, bewusst vorbereitete Release-Migrationen. Ein erneuter read-only Abgleich bestätigte 63/63 exakte Remote-Version-/Namensdateien und genau zwei zusätzliche Dateien:
- `20261225120000_bank_metric_quarter_dedup.sql`
- `20261225130000_scope_public_security_search_to_verified_mvp.sql`

Die sechs archivierten Dateien wurden weder ausgeführt noch gelöscht; ihre Blob-Inhalte wurden unverändert übernommen. Keine Änderung an Live-Supabase, Migrationsledger, `main` oder Production.


## 11. Verifikation nach Archivierung und Testkorrektur · 25.12.2026

- Branch-HEAD: `39d6557a990c74689feaf0374021c0ca12c23cd5`.
- `supabase/migrations/`: 65 SQL-Dateien, davon 63 exakt passende Remote-Versionen und genau zwei vorbereitete Release-Migrationen.
- Sechs nicht registrierte lokale Varianten sind unverändert in `docs/migration-reconciliation/archive/` gesichert und liegen nicht mehr im ausführbaren Migrationsordner.
- Test `tests/valuation-search.test.mjs` referenziert jetzt die registrierte Migration `20261224130258_add_valuation_aware_search_filters.sql`; Assertions akzeptieren die Formatierung der kanonischen SQL-Quelle.
- GitHub Actions: 97/97 Tests erfolgreich, 0 fehlgeschlagen (Run [51792865652](https://github.com/Dividendenpilot/dividendenpilot/actions/runs/51792865652)).
- Vercel Preview: READY, https://dividendenpilot-ch9mvs974-dividendenpilot1.vercel.app.
- Keine Live-Migration, kein DDL, keine Ledger-Reparatur, kein Edge-Function-Deployment, kein Merge und keine Production-Promotion.


## 12. Read-only-Prüfung der vorbereiteten Release-Migrationen · 25.12.2026

Die beiden vorbereiteten Release-Migrationen wurden gegen den aktuellen Live-Schemazustand und die bestehenden Zugriffsrechte geprüft. Es wurde kein SQL-DDL ausgeführt.

### Bankkennzahlen-View

- Die vorbereitete View verwendet `security_invoker = true` und widerruft SELECT für `PUBLIC`, `anon` und `authenticated`; SELECT bleibt `service_role` vorbehalten.
- Read-only geprüft: `service_role` besitzt SELECT auf den benötigten Basistabellen `company_facts`, `company_bank_metric_approvals`, `companies` und `securities`. `anon` und `authenticated` besitzen dort kein direktes SELECT.
- Die vorbereitete View ist daher mit dem serverseitigen Analysezugriff vereinbar. Die Live-View wurde nicht ersetzt.
- Der Rohdatenabgleich fand 3.085 freigegebene Bank-Fact-Zeilen und 1.619 eindeutige Unternehmens-/Taxonomie-/Fact-Tag-/Einheit-/Perioden-Kombinationen; das unterstreicht den Bedarf an Versionsbereinigung. Diese breite Rohdatenzahl ist nicht mit der engeren zuvor dokumentierten Anzahl doppelter Ausgabekennzahlen gleichzusetzen.
- In der aktuellen Live-View bestehen noch mehrere Zeilen je Kennzahl und Quartalsende. Die neue Migration dedupliziert die Kennzahl-/Quartalsende-Ausgabe vor der Ableitung des Gesamtertrags.

### Öffentliche Wertpapiersuche

- Die vorbereitete Funktion begrenzt Treffer auf aktive Wertpapiere mit einer aktiven, exakt als `verified` markierten `sparcero_iex`-Zuordnung.
- Die Funktion nutzt `SECURITY DEFINER` mit leerem `search_path` und qualifizierten Tabellenreferenzen. Die bestehende Live-Funktion ist ebenfalls öffentlich ausführbar; `CREATE OR REPLACE` ändert die bestehende EXECUTE-ACL nicht.
- Read-only geprüft: Live-`search_securities` ist für `anon` und `authenticated` ausführbar, nicht für `PUBLIC` als separate ACL-Freigabe. Die vorbereitete Funktion behält dieses bestehende Zugriffsmuster bei.
- Die vorbereitete Funktion wurde nicht in der Live-Datenbank ersetzt. Die tatsächliche Trefferbegrenzung ist erst nach einer separat freigegebenen Anwendung live wirksam.

### Supabase Advisor-Befunde

- Der Security-Advisor meldet 11 öffentlich ausführbare `SECURITY DEFINER`-RPCs, darunter mehrere MVP-Suchfunktionen sowie `search_securities`. Das ist nicht automatisch ein Fehler, weil die MVP-Suche bewusst öffentlich sein soll; jede Funktion muss jedoch einzeln auf Rückgabedaten, Eingabegrenzen, `search_path` und Tabellenumfang geprüft werden. Diese Einzelprüfung der zehn übrigen RPCs bleibt offen.
- Der Advisor meldet außerdem RLS-aktivierte Tabellen ohne Policies sowie die Extensions `pg_trgm` und `pg_net` im Schema `public`. Diese Befunde wurden nicht pauschal geändert: Tabellen ohne Policies können absichtlich ausschließlich über `service_role` genutzt werden; die tatsächliche Rollenfreigabe muss pro Tabelle betrachtet werden.
- Der Performance-Advisor meldet sieben derzeit ungenutzte Indizes. Das ist kein hinreichender Grund für eine Löschung; vor einer Änderung wären Query-Last, geplante MVP-Funktionen und Index-Nutzen zu prüfen.
- Der Health-Advisor lieferte bei dieser Prüfung keine Findings.

### CI-Stand

Der GitHub-Actions-Lauf 51792951179 für Commit `2fc9146128593e33d1432794c134fe99841805ac` ist erfolgreich abgeschlossen. Der Job `JavaScript syntax and frontend regression tests` meldet `success`. Die zuvor dokumentierten 97/97 Tests bleiben der letzte hier konkret bezifferte Testumfang.

**Unverändert:** Keine Live-Migration, kein DDL, keine Ledger-Reparatur, kein Edge-Function-Deployment, kein Backfill, kein Merge nach `main` und keine Production-Promotion. Die beiden Release-Migrationen bleiben ausschließlich vorbereitet.


## 13. Vertiefte read-only Prüfung der vorbereiteten Release-Migrationen und öffentlichen RPCs · 25.12.2026

### Bankkennzahlen: Simulation gegen die Live-View

Die SELECT-Abfrage der vorbereiteten Migration 20261225120000_bank_metric_quarter_dedup.sql wurde read-only als CTE ausgeführt und direkt mit public.company_bank_metric_quarters verglichen. Das DDL der Migration wurde nicht ausgeführt.

| Kennzahl | Live-View | vorbereitete Auswahl |
|---|---:|---:|
| Zeilen FITB / GS / RF zusammen | 1.208 | 1.174 |
| Eindeutige Kombinationen Unternehmen / Kennzahl / Quartalsende | 1.174 | 1.174 |
| Doppelte Ausgabekombinationen | 34 | 0 |
| Fehlende Kandidatenschlüssel gegenüber Live | – | 0 |
| Kandidatenwert ohne identischen Live-Wert | – | 0 |

Die 1.174 ausgewählten Datensätze verteilen sich auf FITB 418, GS 352 und RF 404. Je Unternehmen bleiben sechs Kennzahltypen. Alle Werte der vorbereiteten Auswahl existieren bereits identisch in mindestens einer Live-Zeile; die Änderung entfernt in dieser Simulation ausschließlich überzählige Zeilen und verändert keinen der ausgewählten Zahlenwerte.

Die 34 Duplikatgruppen entstehen, weil für dasselbe Unternehmen, dieselbe Kennzahl und dasselbe Quartalsende SEC-Einträge mit leicht abweichendem Quartalsbeginn gespeichert sind. Bei den geprüften Beispielen weicht der Beginn meist um einen Kalendertag ab; die gemeldeten Kennzahlwerte sind gleich. Die vorbereitete Regel wählt deterministisch die jüngste Einreichung und verwendet die kürzere Periodendauer nur als nachgelagertes Sortierkriterium. Für die verwendete SEC-Normalisierung wurden keine kollidierenden period_start_key-Gruppen mit unterschiedlichen echten Startdaten gefunden.

Die Sicht wurde außerdem auf dieselben 15 Ausgabespalten und Datentypen wie die aktuelle Live-View geprüft. security_invoker = true ist bereits live gesetzt. service_role besitzt SELECT auf View und benötigten Basistabellen; anon und authenticated besitzen auf der View sowie auf den verwendeten Bank-Fact-/Freigabetabellen kein direktes SELECT. Der Analyse-Edge-Handler liest genau diese View serverseitig mit service_role und begrenzt die Rückgabe auf 72 Zeilen. Die vorbereitete View widerruft öffentliche Leserechte erneut und gewährt SELECT nur an service_role.

### Öffentliche Legacy-Suche

Die vorbereitete Migration 20261225130000_scope_public_security_search_to_verified_mvp.sql wurde mit der Live-Signatur von public.search_securities(text, integer) verglichen. Eingabeparameter, Rückgabespalten und Datentypen stimmen überein. Die bestehende Funktion ist SECURITY DEFINER, verwendet ein leeres search_path und ist für anon, authenticated und service_role ausführbar; eine separate PUBLIC-EXECUTE-Freigabe besteht nicht. CREATE OR REPLACE FUNCTION behält die bestehenden direkten ACLs bei.

Ein konkreter read-only Vergleich für den Suchbegriff „Apple“ ergab:

- Live-Funktion heute: fünf Treffer (AAPL, APLE, MLP, PNXP und PTIV).
- Mit dem vorbereiteten Filter: ein Treffer (AAPL / Apple Inc.).

Der vorbereitete Filter lässt ausschließlich aktive Wertpapiere mit einer aktiven, exakt als verified gekennzeichneten sparcero_iex-Provider-Zuordnung durch. Er begrenzt die Suchlänge auf 80 Zeichen und das Ergebnis auf höchstens 50 Treffer. Diese Begrenzung ist noch nicht live wirksam, da die Migration weiterhin unapplied ist.

### Inventar der öffentlichen SECURITY-DEFINER-RPCs

Der aktuelle Security Advisor meldet elf für anon und authenticated ausführbare SECURITY-DEFINER-Funktionen. Die read-only Katalogprüfung ergab:

- Alle elf Funktionen sind stabile SQL-Funktionen und haben search_path = "" in ihrer Funktionskonfiguration.
- Zehn Funktionen – die Filteroptionen, das MVP-Verzeichnis und die acht MVP-Such-/Filtervarianten – beschränken die Daten auf aktive, verifizierte sparcero_iex-Zuordnungen. Sie lesen nur Unternehmens-, Wertpapier-, Kurs- und veröffentlichte Fundamentaldaten, die für die öffentliche Suche bestimmt sind.
- Die verbleibende Funktion search_securities ist die oben beschriebene Legacy-Suche ohne MVP-Mapping-Prüfung. Genau diese Funktion wird durch die vorbereitete Migration begrenzt.
- Die neun Suchfunktionen mit Ergebnislimit begrenzen dieses auf höchstens 50 Zeilen. Die acht bereits MVP-begrenzten Suchvarianten haben derzeit keine zusätzliche maximale Suchtextlänge; das ist ein möglicher späterer Härtungspunkt, aber in der geprüften MVP-Datenmenge kein Hinweis auf eine zusätzliche Datenfreigabe.
- Die Ausführungsrechte für anon und authenticated sind für diese read-only öffentlichen Suchendpunkte beabsichtigt. Es wurden keine Schreibfunktionen in diesem Advisor-Befund gefunden.

Der Advisor-Befund ist damit nicht automatisch eine Sicherheitslücke. Entscheidend bleiben die einzelne Funktionsdefinition, das leere search_path, die begrenzten Rückgabedaten und die nachgewiesene Zuordnung zum öffentlichen MVP.

### RLS- und Advisor-Abgleich

Der Security Advisor meldet 25 RLS-aktivierte Tabellen ohne Policy. Für sämtliche 25 Tabellen wurden die direkten Rechte von anon und authenticated auf SELECT, INSERT, UPDATE und DELETE geprüft; alle waren entzogen. Auch die fünf im selben Abgleich betrachteten RLS-Tabellen mit vorhandenen Policies hatten keine direkten Tabellenrechte für diese Rollen. Die Tabellen ohne Policy sind deshalb in diesem Zugriffsmuster nicht öffentlich über direkte Data-API-Abfragen lesbar; die privilegierte Nutzung erfolgt serverseitig.

Weitere aktuelle Advisor-Befunde:
- Zwei Warnungen für Erweiterungen im Schema public (pg_trgm und pg_net). Keine Verschiebung wurde vorgenommen, weil dies einen gesonderten Abhängigkeits-/Migrationsplan erfordert.
- Sieben als derzeit ungenutzt markierte Indizes. Keiner wurde gelöscht; die Advisor-Markierung allein belegt nicht, dass ein Index für geplante Funktionen entbehrlich ist.
- Der Health Advisor meldete keine Findings.

### Automatisierte Absicherung

tests/public-data-scope-and-bank-dedup.test.mjs wurde um vier zusätzliche Regressionstests erweitert. Zusätzlich schützt tests/market-data-attribution.test.mjs die sichtbare Sparcero-/IEX-Attribution, den IEX-Terms-Link und die Hinweise auf den einzelnen, unbereinigten Handelsplatzfeed. Sie prüfen nun auch den Invoker-Modus und die Service-Role-Rechte der Bank-View, das deterministische Ranking der SEC-Fact-Versionen, die YTD-Quartalsableitung mit Vorrang passender Direktquartale sowie die Berechnung des Gesamtbankertrags erst nach der Deduplizierung mit identischen Quartalsgrenzen. Der Code-/Testcommit 259e400047249b71b0591e84d2569297ae1dc42c sowie die nachfolgenden Testhärtungen bestehen auf dem aktuellen Dokumentations-HEAD a950cc5dbde8ca88eba78f14b12ea0058999d1ba den vollständigen GitHub-Actions-Lauf 51822954758 mit 105/105 Tests und 0 Fehlern. Die zusätzlichen Attributions- und Navigations-Regressionsprüfungen liegen in eb48cd4956916424cddb50e91eb610e789f87d14 und d929621cd4c7b0bb0487154b6ea14ab6520dea3e. Die aktuelle Vercel-Preview ist READY: https://dividendenpilot-5z1o7648u-dividendenpilot1.vercel.app. Die Dokumentationsänderungen verändern keine Produktlogik oder SQL-Dateien.

**Unverändert:** Diese Prüfung verwendete ausschließlich Leseabfragen und eine nicht gespeicherte CTE-Simulation. Keine Migration, kein DDL, keine Ledger-Reparatur, kein Edge-Function-Deployment, kein Backfill, kein Merge nach main und keine Production-Promotion wurden ausgeführt.


## 14. Frontend-/Edge-Function-Vertrag gegen das Live-Schema · 25.12.2026

Die tatsächlich im Feature-Branch aufgerufenen RPCs wurden aus index.html und supabase/functions/get-company-analysis/index.ts ausgelesen und read-only mit pg_proc im Live-Projekt verglichen.

| Aufruf | Live-Signatur | Ergebnis |
|---|---|---|
| get_mvp_search_filter_options | keine Argumente; TABLE(sector text, industry_de text) | passt |
| search_mvp_securities_with_valuation_filters_v4 | search_text, sector_filter, industry_filter, min_dividend_yield, min_pe_ratio, max_pe_ratio, result_limit, sort_by | Argumentnamen und Reihenfolge passen |
| list_mvp_securities | keine Argumente; acht Verzeichnisfelder | passt |
| dp_get_company_fundamentals | p_company_id uuid, p_limit integer; Fundamentaldaten-Tabelle | Argumentnamen und Reihenfolge passen |

Die Frontendaufrufe der acht Filterparameter verwenden dieselben Bezeichner wie die Live-RPC. Der Analyse-Edge-Handler sendet p_company_id und p_limit exakt wie die Live-Funktion definiert. Für die verwendeten vier RPCs wurden keine Signaturabweichungen festgestellt.

Zusätzlich wurden die expliziten SELECT-Projektionen des Analyse-Edge-Handlers in diesen Live-Tabellen gegen information_schema.columns geprüft: securities, provider_symbols, companies, company_data_status, company_facts, company_bank_metric_quarters, company_dividend_declarations, reit_metrics, reit_dividends, reit_dividend_payments, company_dividend_announcements, daily_prices und security_market_quotes. **Alle 122 erwarteten Spalten existieren; die read-only Abfrage fand keine fehlende Spalte.** company_dividend_analysis wird an dieser Stelle bewusst mit SELECT * geladen und ist daher nicht Teil dieser 122 explizit abgefragten Spalten.

Auch die für die Analyse gelesene Bank-View besitzt live dieselben 15 Spalten wie von der vorbereiteten Deduplizierung erwartet. Die Prüfung deckt Schema-/Namenskompatibilität ab, ersetzt aber keine interaktiven Browser- oder echten Benutzerdatei-Tests.

**Unverändert:** Ausschließlich Katalog- und Leseabfragen. Keine Live-Schemaänderung, Migration, Edge-Function-Veröffentlichung oder Änderung von Daten.

## Ergänzung · Januar-2027-Kalenderdaten · 26.12.2026

Die vier vorbereiteten Seeds bestehen jetzt aus NIKE plus VICI, RF und FITB. Die neue Dreifachmigration ist `20261226100000_add_confirmed_january_2027_dividend_announcements.sql`. Alle vier Datensätze verwenden eine aktive, verifizierte NYSE-`sparcero_iex`-Zuordnung; `ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING` schützt Wiederholungen.

Die read-only Bestandsprüfung ergab für NKE, VICI, RF und FITB jeweils null bestehende Einträge in `company_dividend_announcements`. Bei VICI ist der Ex-Tag durch die offizielle Dividendenhistorie belegt. Bei RF und FITB bleiben Ex-Tage mangels expliziter Bestätigung bewusst NULL.

Mit beiden Seed-Migrationen könnte sich der Live-Kalender von 34 Unternehmen / 33 zukünftigen Zahlungszeilen auf 38 Unternehmen / 37 zukünftige Zahlungszeilen erweitern. Der CI-Lauf 51931141389 deckt die Seeds in 162/162 erfolgreichen Tests ab. Keine der Seed-Migrationen wurde angewendet; die Remote-Historie bleibt unverändert.


## Ergänzung · Aflac-Dividende März 2027 · 26.12.2026

Aflac (AFL) hat am 12.11.2026 eine Quartalsdividende von 0,64 USD je Aktie mit Ex- und Record Date 17.02.2027 und Zahltag 01.03.2027 offiziell erklärt. Die Daten sind durch die [offizielle Erklärung](https://investors.aflac.com/press-releases/press-release-details/2026/Aflac-Incorporated-Announces-4-9-Increase-in-the-First-Quarter-2027-Dividend/default.aspx) und die [offizielle Cash-Dividendenhistorie](https://investors.aflac.com/stock/cash-dividend-history/default.aspx) belegt.

Die vorbereitete Datei `20261226103000_add_aflac_march_2027_dividend_announcement.sql` filtert auf aktive, verifizierte NYSE-`sparcero_iex`-Zuordnung und nutzt `ON CONFLICT DO NOTHING`. Eine read-only Prüfung ergab null bestehende Ankündigungsdatensätze für AFL. Der aktuelle CI-Lauf 51931916626 deckt den Seed mit ab; 165/165 Tests bestehen. Die Migration wurde nicht angewendet; Live-Supabase und Remote-Migrationshistorie sind unverändert.


## Ergänzung · Altria und BXP · 26.12.2026

Altria (MO) hat am 16.12.2026 eine Quartalsdividende von 1,11 USD je Aktie mit Ex- und Record Date 28.12.2026 sowie Zahltag 11.01.2027 beschlossen. [Die offizielle Mitteilung](https://investor.altria.com/press-releases/news-details/2026/Altria-Declares-Regular-Quarterly-Dividend-of-1-11-Per-Share/default.aspx) bestätigt alle Daten.

BXP hat am 17.12.2026 eine Quartalsdividende von 0,70 USD je Aktie mit Record Date 31.12.2026 und Zahltag 28.01.2027 angekündigt. Die geprüfte [offizielle Mitteilung](https://investors.bxp.com/news-releases/news-release-details/bxp-declares-regular-quarterly-dividend-16) nennt keinen Ex-Tag, daher bleibt dieser NULL.

Beide Unternehmen besitzen eine aktive, verifizierte NYSE-`sparcero_iex`-Zuordnung; eine read-only Prüfung ergab null bestehende Dividendendatensätze. Die Seed-Migration `20261226110000_add_confirmed_january_2027_mo_bxp_dividend_announcements.sql` verwendet `ON CONFLICT DO NOTHING`. Nach Anwendung aller vier Seed-Migrationen würde der Live-Kalender 41 Unternehmen / 40 zukünftige Zahlungszeilen umfassen. Die Migration wurde nicht angewendet.

## Ergänzung · BBY, MDT, LOW, TJX und Caterpillar · 26.12.2026

Die fünfte Seed-Datei ergänzt vier offiziell deklarierte Zahlungen. Best Buy: 0,96 USD (Record Date 15.12.2026, Zahlung 05.01.2027); Medtronic: 0,72 USD (Ex-/Record Date 23.12.2026, Zahlung 15.01.2027); Lowe's: 1,25 USD (Record Date 20.01.2027, Zahlung 03.02.2027); TJX: 0,48 USD (Record Date 11.02.2027, Zahlung 04.03.2027). Medtronics separate [offizielle Dividendenhistorie](https://investorrelations.medtronic.com/dividend-history) bestätigt den Ex-Tag; bei BBY, LOW und TJX bleibt er mangels expliziter Bestätigung NULL.

Die zusätzliche Caterpillar-Migration korrigiert nur den bereits bestehenden Eintrag für 1,63 USD, Record Date 22.01.2027, Zahlung 19.02.2027 und ergänzt den durch die offizielle Dividendenhistorie bestätigten Ex-Tag 22.01.2027. Die UPDATE-Bedingung schützt bereits korrekte Werte und erzeugt keine neue Ankündigung.

Eine read-only Live-Prüfung ergab für BBY, MDT, LOW und TJX aktive, verifizierte MVP-Mappings sowie keine bestehenden Ankündigungsdatensätze. Die Migrationen sind vorbereitet und nicht angewendet. Der aktuelle CI-Lauf 51958197088 auf PR-HEAD `4b1c1f9166931ce1d94e307587dc13c930e5cbf7` besteht mit 191/191 Node-Tests plus erfolgreichem Deno-Typecheck. Der ausführbare Migrationsordner enthält 72 SQL-Dateien: 63 Remote-Versionen plus neun vorbereitete Release-Schritte.


## Ergänzung · Öffentlicher Such-Scope im Live-Projekt · 26.12.2026

Der read-only Vergleich der Live-RPCs hat bestätigt:
- `public.search_securities('a', 50)` gibt 50 aktive Wertpapiere zurück; 48 davon besitzen kein aktives, verifiziertes `sparcero_iex`-Mapping.
- `public.search_mvp_securities('a', 50)` gibt ebenfalls 50 Treffer zurück; 0 davon liegen außerhalb des verifizierten MVP.
- Live existieren 10.333 aktive Wertpapiere bei 200 aktiven, verifizierten MVP-Zuordnungen. Direkte `SELECT`-Rechte auf die 40 Public-Relationen sind für `anon` und `authenticated` entzogen.

Das Frontend verwendet bereits `search_mvp_securities_with_valuation_filters_v4` und `list_mvp_securities`; die alte Legacy-RPC ist aber weiterhin öffentlich ausführbar. Die Migration `20261225130000_scope_public_security_search_to_verified_mvp.sql` bleibt ein zwingender Release-Blocker vor einer breiten öffentlichen Freigabe. Sie wurde nicht ausgeführt. Der aktuelle vollständige Testlauf 51958197088 auf PR-HEAD `4b1c1f9166931ce1d94e307587dc13c930e5cbf7` besteht mit 191/191 Node-Tests plus Deno-Typecheck.


## Ergänzung · Drei doppelte main-Migrationsversionen · 26.12.2026

Ein Vergleich mit den drei Commits, um die `main` neuer ist als der Feature-Branch, ergab drei neue Dateipfade mit exakt identischem Blob-SHA zu älteren Feature-Branch-/Remote-Migrationen. GitHub weist PR #1 zusätzlich mit **660 Commits, 132 geänderten Dateien, 21.234 Ergänzungen und 109 Löschungen** aus; der Compare-Status lautet `diverged` (660 ahead, 3 behind). Obwohl `mergeable: true` gemeldet wird, ist der Review- und Integrationsumfang außergewöhnlich groß. Vor einer Freigabe sollte die Arbeit in fachlich überschaubare Pakete konsolidiert oder in kleinere PRs getrennt werden. Es wurde keine Branch-Aufteilung, Synchronisierung oder Zusammenführung vorgenommen:

- `main:20261224103000_add_verified_revenue_tag_approvals.sql` = `20261224100446_add_verified_revenue_tag_approvals.sql` (Blob `76dbc120a4f97d4d06a6966394b10f84609110b2`).
- `main:20261224110000_add_bank_metric_history.sql` = `20261224101951_add_bank_metric_history.sql` (Blob `a62daa4d7020fe6c5db9ab32a80f0e479a879324`).
- `main:20261224111500_bank_metric_history_quarter_only.sql` = `20261224102325_bank_metric_history_quarter_only.sql` (Blob `56ad6e6a6a182fe14f85a994f772c8988b0817e7`).

Die älteren Versionen sind in der Live-Remote-Historie verzeichnet; die drei neueren Versionen nicht. Beide Approval-Migrationen würden bei erneuter Ausführung die vorhandenen `approved_at`-Zeitstempel aktualisieren, obwohl der SQL-Inhalt bereits unter den älteren Versionen angewendet wurde. Die Quartalsmigration ersetzt dieselbe View-Definition erneut.

Deshalb ist ein unvorbereiteter Sync/Merge von `main` ein Release-Blocker für Migrationen. Nach einem Merge würden im ausführbaren Ordner drei weitere, doppelte Pending-Versionen erscheinen (12 statt der bisher neun vorbereiteten Release-Dateien). Vor einem Live-Dry-Run muss der Versionskonflikt reconciled werden; keine `migration repair` und keine Ledger-Manipulation. Die aktuelle Remote-Historie bleibt bei 63 Einträgen, der Feature-Branch bei 72 SQL-Dateien (63 + neun ausstehende).

Der Regressionstest `Release-Runbook warnt vor doppelten main-Migrationsversionen` und die API-Signaturprüfung sind Teil des erfolgreichen CI-Laufs 51958197088 (191/191 plus Deno-Typecheck). Keine Migration wurde angewendet.


## Ergänzung · Duplicate main migration versions · 26.12.2026

Three files added by the latest three commits on `main` have the exact same Git blob SHA as older migration files already committed on the feature branch and listed in the live Supabase migration ledger:

| Main path | Applied feature/live path | Blob SHA |
|---|---|---|
| `20261224103000_add_verified_revenue_tag_approvals.sql` | `20261224100446_add_verified_revenue_tag_approvals.sql` | `76dbc120a4f97d4d06a6966394b10f84609110b2` |
| `20261224110000_add_bank_metric_history.sql` | `20261224101951_add_bank_metric_history.sql` | `a62daa4d7020fe6c5db9ab32a80f0e479a879324` |
| `20261224111500_bank_metric_history_quarter_only.sql` | `20261224102325_bank_metric_history_quarter_only.sql` | `56ad6e6a6a182fe14f85a994f772c8988b0817e7` |

Live migration history includes only the older versions. The later main paths are not applied. The approval migrations use `ON CONFLICT DO UPDATE SET approved_at = now()`, so re-running them would refresh two sets of approval timestamps despite no content change. The quarter-only migration re-creates the same view.

**Merge blocker:** PR #1 currently contains 660 commits and 132 changed files (+21,234 / −109); GitHub marks it `diverged` (660 ahead, 3 behind) but technically mergeable. Treat the size of the review/integration scope as a separate blocker: consolidate the work into reviewable packages or split it before a routine merge. The branch is three commits behind main, and an unprepared sync would expose three additional pending duplicate migration versions (12 rather than the current 9). Reconcile those paths first, preserving the already-applied older versions as canonical. No `migration repair`, direct ledger modification, branch split, or unreviewed migration push.

The current branch remains at 72 SQL files (63 live versions + nine intentional release migrations). CI 51958197088 on PR-HEAD `4b1c1f9166931ce1d94e307587dc13c930e5cbf7` passes with 191/191 Node tests and a successful Deno check. No migration or merge was performed.


## Ergänzung · Legacy-Such-RPC-Signatur · 26.12.2026

Die Live-Funktion `public.search_securities(search_text text, result_limit integer)` liefert exakt die neun Spalten, die auch die vorbereitete Migration definiert: `security_id uuid, ticker text, exchange text, security_name text, company_name text, country text, currency text, listing_type text, data_source text`. Sie ist `STABLE SECURITY DEFINER`, verwendet ein leeres `search_path` und besitzt bereits `EXECUTE`-Rechte für `anon`, `authenticated` und `service_role`.

Ein direkter Vergleich der Live-Katalogsignatur mit der vorbereiteten Datei ergab identische Argumente, Feldnamen und Datentypen. `CREATE OR REPLACE FUNCTION` ändert damit ausschließlich den Ergebnisscope, nicht den API-Vertrag oder die öffentliche Erreichbarkeit. Der Regressionstest prüft diese Kompatibilität; CI 51958197088 besteht mit 191/191 plus Deno-Typecheck.


## Ergänzung · Separater SEC-EPS-Abruf für Fair Value · 26.12.2026

Der allgemeine `valuation_facts`-Abruf hatte SEC-EPS zusammen mit Cashflow-, CapEx-, Schulden- und Aktienanzahl-Fakten in einem 200-Zeilen-Limit. Ein Live-Audit zeigte, dass dadurch bei zwei MVP-Unternehmen passende Jahres-EPS-Fakten hinter Rang 200 lagen. Die Branch-Version trennt die Datenpfade jetzt:

- Allgemeine Bewertungsfakten: maximal 200 Zeilen; EPS-Tags entfernt.
- EPS-Fakten: eigene Abfrage für vier SEC-Tags, `unit = security.currency + '/shares'`, `period_start IS NOT NULL`, `fact_value IS NOT NULL`, `filed` und `period_end` im letzten 548-Tage-Fenster, Limit 50.
- Read-only Vollabgleich: 4.990 passende EPS-Fakten im 200-Unternehmen-MVP; maximal 36 Fakten je Unternehmen. Von 195 Unternehmen mit frischem Jahres-EPS stimmen alle 195 Auswahlen mit der KGV-Suchfunktion überein (**0 Abweichungen**); 183 besitzen ein positives EPS.
- Live-Beispiele: AAPL verwässertes EPS 8,98 USD bis 26.09.2026 (10-K vom 03.11.2026); MSFT verwässertes EPS 17,95 USD bis 30.06.2026 (10-K vom 29.07.2026).
- Frontend-Tests prüfen die Zuordnung nach SEC-Tag, Berichtsende, Jahresdauer und Währung; Quartalswerte, Fremdwährungen, Null-/Negativwerte und unplausible Zeiträume werden nicht als passender SEC-Jahreswert verwendet. Der Kurs/KGV-Fallback bleibt ausdrücklich als Näherung bezeichnet.

Die neue Abfrage ist nur im Feature-Branch. Live `get-company-analysis` bleibt Version 28; es wurde keine Edge Function deployed. CI 51958197088 auf PR-HEAD `4b1c1f9166931ce1d94e307587dc13c930e5cbf7` besteht mit **191/191 Node-Tests** plus erfolgreichem Deno-Typecheck.


## Ergänzung · Deno-Typecheck der Analyse-Edge-Function · 26.12.2026

Der CI-Workflow verwendet Deno 2.9.9 und die auf Commit-SHA gepinnte `denoland/setup-deno@v2.0.5`-Action. Vor den Node-Regressionstests läuft `deno check supabase/functions/get-company-analysis/index.ts`. Der Check ist im CI-Lauf 51958197088 erfolgreich; zusätzlich bestehen 191/191 Node-Tests.

Der umfassende Modus `deno check --all` wurde zunächst geprüft, scheiterte aber an fehlenden WebAuthn-DOM-Typen in der transitiven Fremdabhängigkeit `@supabase/auth-js`. Deshalb prüft der Workflow den lokalen Edge-Function-Einstiegspunkt ohne das rekursive Typprüfen aller Remote-Abhängigkeiten. Es wurde kein Edge-Function-Deployment ausgeführt; live bleibt Version 28.
