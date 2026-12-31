# Supabase Security Advisor – Einordnung und sichere nächste Schritte

**Interne technische Prüfung – 28.12.2026, aktualisiert nach Live-ACL- und RPC-Prüfung**  
**Nur Read-only geprüft. Keine Live-Änderung ausgeführt.**

## Ergebnis in Kürze

Die aktuelle Live-Prüfung vom 28.12.2026 bestätigt drei absichtlich öffentliche SECURITY DEFINER-RPCs, die vom registrierungsfreien Website-Frontend benötigt werden: `get_mvp_search_filter_options`, `resolve_mvp_portfolio_positions` und `search_mvp_securities_with_valuation_filters_v5`. Alle drei haben ein leeres `search_path`, explizite EXECUTE-Rechte für `anon`, `authenticated` und `service_role` sowie keinen PUBLIC-EXECUTE-Eintrag. Die Basistabellen sind für `anon` und `authenticated` weiterhin nicht direkt lesbar.
## Ergänzender Edge-Function-Sicherheitsnachtrag · 28.12.2026

Die Live-Funktionsliste zeigt drei zusätzlich aktive Alt-Endpoints mit Service-Role-Zugriff: `get-stock-data` v3, `import-sec-companies` v5 und `import-sec-facts` v9. Ihre Live-Konfiguration verlangt zwar `verify_jwt = true`, die jeweiligen Funktionskörper prüfen aber bislang nicht zusätzlich den JWT-Role-Claim. Die aktuelle Website (`index.html`) referenziert keine dieser drei Funktionen. `import-sec-companies` kann mit dem serverseitigen Service-Role-Key SEC-Unternehmen und Wertpapiere schreiben; `import-sec-facts` kann SEC CompanyFacts in `company_facts` schreiben; `get-stock-data` verwendet den serverseitigen FMP-Key.

**Branch-only-Härtung:** Die drei versionierten Branch-Quellen verlangen jetzt zusätzlich `role = service_role`, bevor externe API- oder Datenbankzugriffe beginnen. Der gemeinsame Guard liest nur den vom Supabase-Edge-Gateway bereits signaturgeprüften JWT-Payload; `verify_jwt = true` bleibt in `supabase/config.toml` für alle drei Funktionen gesetzt. Unit-Tests decken `service_role`, `anon`, `authenticated`, fehlende und fehlerhafte Authorization-Header ab. Die Deno-Typprüfung und Frontend-Regressionstests bestehen. **Nicht live:** Die drei Deployments wurden nicht ausgeführt. Vor einem späteren gezielten Deployment ist die Nutzung durch andere Repositories, externe Clients oder ältere Website-Versionen zu prüfen.

**Read-only Log-Abgleich zur Aufrufhäufigkeit:** Das verfügbare `function_edge_logs`-Fenster reicht vom 27.12.2026 12:50:04 UTC bis 28.12.2026 12:45:05 UTC und enthält insgesamt 309 Logzeilen. Darin wurden Aufrufe von `dp-dividend-newswire-monitor` und `dp-sec-dividend-monitor-worker` gefunden, aber keine Funktionsaufrufe der drei Legacy-Endpoints. Eine zusätzliche Suche in `edge_logs` nach deren Request-URLs lieferte 0 Treffer. Das belegt nur, dass im verfügbaren 24-Stunden-Logfenster keine Aufrufe erfasst wurden; ältere oder externe Clients sind damit nicht ausgeschlossen. Der Deployment-Gate zur Abhängigkeitsprüfung bleibt bestehen.

Die Legacy-Funktion `public.search_securities(text, integer)` ist live nicht mehr öffentlich ausführbar: `anon` und `authenticated` besitzen kein EXECUTE-Recht; `service_role` bleibt berechtigt. Ihre gespeicherte Funktionsdefinition ist noch nicht auf den verifizierten MVP-Scope begrenzt, aber über die öffentliche Data API nicht erreichbar. Die ausstehende Migration `20261225130000_scope_public_security_search_to_verified_mvp.sql` ergänzt den aktiven/verifizierten MVP-Filter und behält die server-only-ACL bei.

Die ausstehende Migration `20261228000000_make_reit_pe_not_applicable.sql` ergänzt außerdem eine Datenbank-seitige Begrenzung für den öffentlichen Portfolio-Resolver. Live verarbeitet der Resolver arrays derzeit ohne eigene 50er-Batch- oder Zeichenlängengrenze; die Browser-Oberfläche sendet höchstens 50 Paare. Nach Anwendung der ausstehenden Migration verarbeitet die Funktion höchstens 50 Array-Positionen und akzeptiert ISINs mit 1–32 sowie Firmennamen mit 1–256 Zeichen.

## Aktueller Live-Stand vom 28.12.2026 – maßgeblich gegenüber historischen Abschnitten

Die aktuelle Security-Advisor-Abfrage meldet **drei** öffentlich ausführbare SECURITY DEFINER-RPCs, jeweils für `anon` und `authenticated`:

1. `get_mvp_search_filter_options()`
2. `resolve_mvp_portfolio_positions(isin_values text[], name_values text[])`
3. `search_mvp_securities_with_valuation_filters_v5(...)`

Alle drei werden vom aktuellen Browser-Frontend benötigt, besitzen `SET search_path = ''` und sind absichtlich öffentlich nutzbar, weil sie ausschließlich freigegebene MVP-Daten liefern. Die aktuellen ACL-Prüfungen bestätigen für jede dieser Funktionen `anon_execute = true`, `authenticated_execute = true`, `service_role_execute = true` und `public_execute = false`. Die Tabellen selbst bleiben für anonyme und angemeldete Rollen direkt nicht lesbar.

Die Legacy-Funktion `public.search_securities(text, integer)` ist inzwischen **nicht mehr öffentlich ausführbar**: `anon_execute = false`, `authenticated_execute = false`, `service_role_execute = true`, `public_execute = false`. Ihre live gespeicherte Funktionsdefinition ist zwar noch die ältere Variante, kann aber nicht über die öffentliche Data API aufgerufen werden. Die noch ausstehende Migration `20261225130000_scope_public_security_search_to_verified_mvp.sql` bleibt server-only und darf diese Sperre nicht wieder öffnen.

**Noch offener Punkt am Portfolio-Resolver:** Die Live-Funktion akzeptiert derzeit Arrays ohne eigene serverseitige Batch- oder Längenbegrenzung. Das Frontend sendet zwar höchstens 50 Paare pro Anfrage, diese Grenze lässt sich bei direktem PostgREST-Aufruf umgehen. Die ausstehende Migration `20261228000000_make_reit_pe_not_applicable.sql` ersetzt deshalb auch den Resolver: Sie erzeugt höchstens die ersten 50 Array-Positionen per `generate_series(1, least(cardinality(isin_values), 50))`, akzeptiert ISINs nur mit 1–32 Zeichen und Firmennamen nur mit 1–256 Zeichen. Der aktive, verifizierte `sparcero_iex`-Mapping-Guard bleibt unverändert. **Diese zusätzliche Begrenzung ist vorbereitet, aber noch nicht live aktiv.**

Die Security-Advisor-Warnungen zu `pg_net` und `pg_trgm` im Schema `public` bleiben bestehen. Beide Erweiterungen haben abhängige Funktionen, Jobs bzw. Suchindizes; es wurde keine Verlagerung oder Entfernung vorgenommen. Die 25 RLS-Tabellen ohne Policies haben weiterhin keine direkten `SELECT`-/`INSERT`-Rechte für `anon` oder `authenticated`.

Ältere Detailabschnitte weiter unten halten teilweise den historischen Prüfstand vom 27.12.2026 fest. Für heutige ACL-Aussagen gilt ausschließlich dieser aktualisierte Abschnitt.

## Historischer Prüfstand vom 27.12.2026

Die folgenden Detailtabellen dokumentieren teilweise den damaligen Stand mit elf öffentlichen SECURITY DEFINER-RPCs und den früheren Legacy-ACLs. Für den maßgeblichen Live-Stand vom 28.12.2026 gelten die oben ergänzten aktuellen ACL- und RPC-Angaben.

## 1. Advisor-Ergebnis

| Kategorie | Ergebnis | Einordnung |
|---|---:|---|
| Security – RLS ohne Policies | 25 Tabellen, Level INFO | Für diese Tabellen sind direkte SELECT- und INSERT-Rechte für anon und authenticated jeweils false. Kein offener Direktzugriff über die Data API festgestellt. |
| Security – SECURITY DEFINER | 11 Funktionen, jeweils Warnung für anon/authenticated | Alle 11 sind Eigentum von postgres, setzen search_path TO '' und sind für anon sowie authenticated ausführbar. Funktionskörper und tatsächliche Verwendung siehe unten. |
| Security – Extensions in public | pg_trgm, pg_net | Schema-Warnung. Vor einer Verlagerung müssen abhängige Indizes, Funktionen und Cron-/HTTP-Aufrufe geprüft werden. Keine Änderung ohne Migration und Regressionstest. |
| Performance – unused_index | 7 Indizes, Level INFO | Kandidaten für spätere Überprüfung; keine Indexlöschung ohne reale Query-/Workload-Messung. |
| Health | 0 Findings | Zum Prüfzeitpunkt keine Health-Advisory-Einträge. |

### RLS-Tabellen ohne Policies

Die Advisors listen 25 RLS-aktivierte Tabellen ohne Policy. Eine separate Rechteabfrage bestätigte für jede dieser Tabellen:

- anon SELECT = false
- authenticated SELECT = false
- anon INSERT = false
- authenticated INSERT = false

Die Advisor-Meldung ist hier deshalb kein Hinweis auf einen offenen Lesezugriff. Die Tabellen sind interne Daten-, Import-, Review- und Provider-Tabellen. Die öffentliche Oberfläche liest ausgewählte Daten über explizit geprüfte RPCs bzw. Edge Functions.

## 2. Öffentlich ausführbare SECURITY DEFINER-RPCs

Alle elf Advisor-Treffer gehören dem Datenbankeigentümer postgres, sind SECURITY DEFINER, setzen search_path TO '' und sind für anon sowie authenticated ausführbar.

### Vom aktuellen Frontend verwendete Endpunkte

1. get_mvp_search_filter_options() – liefert Sektor-/Branchenoptionen ausschließlich aus aktiven Wertpapieren mit aktivem, verifiziertem sparcero_iex-Mapping.
2. list_mvp_securities() – liefert aktive, verifiziert zugeordnete Wertpapiere (Limit 250).
3. search_mvp_securities_with_valuation_filters_v4(...) – aktuelle Aktienfinder-Suche; verlangt ebenfalls aktives, verifiziertes sparcero_iex-Mapping.

Die Funktionen sind öffentlich, damit der anonyme Website-Besucher die absichtlich öffentlichen Markt-/Unternehmensdaten lesen kann, obwohl die zugrunde liegenden Tabellen nicht direkt per Data API freigegeben sind. Das leere search_path und die vollständig qualifizierten Tabellenbezüge reduzieren das Risiko einer Search-Path-Manipulation. Diese Eigenschaften machen eine Funktionsfreigabe nicht automatisch sicher: Der Funktionskörper muss weiterhin auf öffentliche, freigegebene Datensätze begrenzt bleiben.

### Öffentlich, aber im aktuellen Frontend ungenutzt

- search_mvp_securities(text, integer)
- search_mvp_securities_with_filters(text, text, text, integer)
- search_mvp_securities_with_sector(text, integer)
- search_mvp_securities_with_sector_v2(text, integer)
- search_mvp_securities_with_valuation_filters(text, text, text, numeric, integer)
- search_mvp_securities_with_valuation_filters_v2(...)
- search_mvp_securities_with_valuation_filters_v3(...)

Diese sieben älteren Versionen begrenzen ihre Ergebnisse ebenfalls auf aktive, verifiziert zugeordnete sparcero_iex-Wertpapiere. Das aktuelle HTML ruft nur die drei oben genannten Funktionen auf. Vor einem späteren Hardening-Schritt sollte zusätzlich geprüft werden, ob externe Integrationen oder ältere veröffentlichte Clients diese alten RPC-Namen noch verwenden.

**Vorbereitete Maßnahme:** Für bestätigte Alt-RPCs EXECUTE von PUBLIC, anon und authenticated entziehen; die drei benötigten Frontend-RPCs gezielt freigeben. Die dafür nötige Migration wird erst nach der Abhängigkeitsprüfung erstellt und nicht automatisch angewendet.

### Separater Legacy-Blocker

search_securities(text, integer) ist ebenfalls öffentlich ausführbar und hat kein Join-/Filter-Gate auf aktive, verifizierte sparcero_iex-Zuordnungen. Read-only geprüft lagen bei drei Stichproben 48/50 Treffer (a), 4/5 Treffer (Apple) und 49/50 Treffer (bank) außerhalb des verifizierten MVP.

Die bestehende vorbereitete Scope-Migration begrenzt diese Legacy-Funktion. Vor dem öffentlichen Release muss die Migration geprüft, freigegeben und nach ihrer Anwendung mit denselben Testabfragen erneut validiert werden. Ein Wechsel zu SECURITY INVOKER wäre hier keine sichere Abkürzung, weil die zugrunde liegenden Tabellen für anonyme Rollen bewusst keine direkten Leserechte haben.

## 3. Erweiterungen und ungenutzte Indizes

- pg_trgm liegt im Schema public und wird von drei vorhandenen GIN-Trigramm-Indizes auf companies.name, securities.name und securities.ticker verwendet (idx_companies_name_trgm, idx_securities_name_trgm, idx_securities_ticker_trgm). Eine Verlagerung erfordert eine geplante Extension-/Index-Migration und anschließende Such-Regressionstests.
- pg_net liegt im Schema public und wird von vier aktiven pg_cron-Jobs verwendet: Job 3 (SEC-Facts-Worker, minütlich), Job 6 (Market-Data-Worker, minütlich), Job 7 (SEC-Dividendenmonitor, minütlich) und Job 8 (Dividend-Newswire-Monitor, alle fünf Minuten). Jeder dieser Jobs ruft net.http_post auf, um interne Edge Functions zu starten. pg_net darf daher nicht entfernt oder unkoordiniert verschoben werden.
- Sieben Indizes werden vom Advisor als bisher ungenutzt gemeldet. Das kann bei noch geringer Nutzung erwartbar sein. Erst nach ausreichender Laufzeit und Abfrageanalyse über Beibehaltung oder Entfernung entscheiden.

## 4. Vorgehen für einen späteren Security-Hardening-Release

1. Externe Verbraucher der sieben ungenutzten RPC-Versionen ausschließen.
2. Eine neue, zeitlich korrekt eingeordnete Migration erstellen, die nur bestätigte Alt-RPCs sperrt und die drei erforderlichen Website-RPCs erhält.
3. Die vorbereitete Legacy-Scope-Migration getrennt prüfen; keine stillschweigende Änderung der bestehenden Migration-Historie.
4. Vorher-/Nachher-Abfragen für Rollenrechte, search_path, Anzahl und Inhalt der RPC-Ergebnisse dokumentieren.
5. Supabase Security Advisors erneut ausführen und verbleibende öffentliche Funktionen explizit als beabsichtigte Public API dokumentieren.

**Status:** Keine Migration wurde erstellt oder angewendet; keine Live-Rechte, Tabellen, Funktionen oder Erweiterungen wurden verändert. Die aktuelle öffentliche Website-Oberfläche bleibt unverändert.


### Konkrete Einordnung der sieben unused_index-Hinweise

Read-only-Stichprobe vom 27.12.2026. Alle sieben vom Advisor gemeldeten Indizes hatten im Index-Statistik-Snapshot idx_scan = 0. Die pg_stat_statements-Sammlung wurde am 20.12.2026 um 18:15:51 UTC zurückgesetzt. Die folgenden Zeilenzahlen stammen aus n_live_tup und sind Schätzwerte, keine exakten COUNT(*)-Messungen.

| Index | Tabelle / geschätzte Zeilen | Größe | beobachteter Zugriffspfad und Bewertung |
|---|---|---:|---|
| data_import_jobs_security_id_idx | data_import_jobs / ca. 8.146 | 504 kB | Die aktiven SEC-Worker und Statusabfragen selektieren nach job_type, status, run_id und company_id. Das optionale security_id-Feld war in den beobachteten Abfragen kein eigenständiger Filter. Kandidat für erneute Prüfung nach tatsächlicher Nutzung der Einzelwertpapier-Jobs. |
| idx_dividend_newswire_candidates_review | dividend_newswire_candidates / ca. 0 | 8 kB | Die Kandidatentabelle enthält aktuell keine Datensätze. Der Index dient dem späteren Review-Workflow nach review_status und Veröffentlichungsdatum. Vor Erreichen einer relevanten Datenmenge nicht bewerten. |
| idx_dividend_newswire_candidates_security | dividend_newswire_candidates / ca. 0 | 8 kB | Ebenfalls leere Tabelle; für spätere Abfragen pro Wertpapier vorgesehen. Kein gegenwärtiger Laufzeitnutzen messbar. |
| idx_sec_dividend_filing_candidates_company | sec_dividend_filing_candidates / ca. 11 | 16 kB | Die beobachteten Review-Abfragen filtern vor allem nach Ticker, Review-Status, Filing-Datum oder ID. Der Worker schreibt/upsertet Kandidaten. Bei dieser geringen Zeilenzahl ist ein zusätzlicher company_id-Index derzeit nicht durch messbaren Laufzeitbedarf begründet. |
| securities_name_idx | securities / ca. 10.333 | 1.360 kB | Der Index unterstützt Full-Text-Suche über to_tsvector. Im aktuellen Website-Suchpfad wird ILIKE verwendet; die Suche wird durch separate Trigramm-Indizes auf Firmen-/Wertpapiernamen und Ticker unterstützt. In der seit 20.12. erfassten pg_stat_statements-Stichprobe wurde keine produktive @@-/to_tsvector-Suche nachgewiesen. Möglicher Alt-/Zukunftsindex, aber vor Entfernung längere Nutzung und externe SQL-Clients prüfen. |
| provider_symbols_isin_idx | provider_symbols / ca. 200 | 16 kB | Die aktuelle Zuordnungsfunktion vergleicht eine importierte Kandidaten-ISIN mit securities.isin. Sie filtert nicht anhand provider_symbols.isin. Der Index hilft diesem konkreten Matching-Pfad daher nicht; er kann aber für zukünftige Provider-Abfragen relevant werden. |
| idx_reit_metrics_type | reit_metrics / ca. 40 | 16 kB | Die Unternehmensanalyse lädt REIT-Metriken derzeit anhand company_id; aggregierte Kennzahlenauswertungen arbeiten über wenige Datensätze. Die Indexreihenfolge metric_type, period_end ist für diesen Zugriff nicht der führende Filter. Bei 40 Datensätzen ist ein messbarer Vorteil aktuell nicht zu erwarten. |

**Entscheidung:** Keine Löschung. Die Advisor-Warnung ist ein Hinweis auf bislang nicht verwendete Indizes, aber kein Beweis, dass sie dauerhaft entbehrlich sind. Vor einer späteren Bereinigung sind reale Query-Pläne, Last über einen repräsentativen Zeitraum, geplante MVP-Ausbaustufen sowie Rückfallmöglichkeiten zu prüfen. Besonders die beiden Newswire-Indizes sind bewusst für den noch nicht gefüllten Review-Bestand angelegt.


### Aufrufstatistik: kein belastbarer Client-Nachweis

Die pg_stat_statements-Zähler seit dem letzten Reset am 20.12.2026 enthalten auch Aufrufe älterer RPC-Namen. Beobachtete Summen waren unter anderem:

| RPC | Beobachtete Aufrufe |
|---|---:|
| search_mvp_securities | 9 |
| search_mvp_securities_with_filters | 5 |
| search_mvp_securities_with_sector | 3 |
| search_mvp_securities_with_sector_v2 | 1 |
| search_mvp_securities_with_valuation_filters | 10 |
| search_mvp_securities_with_valuation_filters_v2 | 15 |
| search_mvp_securities_with_valuation_filters_v3 | 5 |
| search_securities (Legacy) | 9 |
| search_mvp_securities_with_valuation_filters_v4 | 13 |
| list_mvp_securities | 31 |
| get_mvp_search_filter_options | 3 |

Diese Zähler dürfen nicht als Besucher- oder Frontend-Aufrufzahlen interpretiert werden: Die Sammlung enthält auch direkte SQL-Diagnoseabfragen aus Projektprüfungen sowie PostgREST-generierte Statements; pg_stat_statements liefert hier keinen belastbaren Benutzer-/Client-Nachweis. Dass die aktuelle index.html nur drei RPC-Namen enthält, beweist deshalb nicht, dass keine externen oder älteren Clients eine der übrigen Funktionen aufrufen.

**Sichere Konsequenz:** Vor einem Entzug von EXECUTE-Rechten für alte RPC-Versionen muss der tatsächliche externe Verbrauch separat geprüft werden (z. B. andere Repositories/Clients, Logs mit verlässlicher Client-Zuordnung und angekündigte Integrationspartner). Bis dahin bleibt jede bestehende Berechtigung unverändert. Der öffentliche Legacy-Blocker search_securities bleibt davon getrennt: Die vorbereitete Scope-Migration begrenzt die Ergebnisdaten, ohne die Funktion einfach für alle Verbraucher zu entfernen.
