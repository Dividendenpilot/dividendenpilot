# Dividendenpilot – Release-Readiness-Audit

**Aktueller Prüfstand: 28. Dezember 2026**

**Aktueller Nachtrag, 28.12.2026:** Die erneute Live-Prüfung hat eine v4/v5-Inkonsistenz beim REIT-KGV und einen veralteten VNO-Dividendenstatus aufgedeckt. Die bestehende, noch ausstehende Migration `20261228000000_make_reit_pe_not_applicable.sql` wurde erweitert: Sie korrigiert v4 und die vom Frontend tatsächlich verwendete v5, blendet bei veralteten Dividenden-Filings (älter als 548 Tage) die Rate aus und kennzeichnet sie als `stale`. Zusätzlich begrenzt sie den öffentlichen Portfolio-Resolver serverseitig mit `generate_series` auf höchstens 50 Array-Positionen, ISINs mit 1–32 und Namen mit 1–256 Zeichen; eine read-only Simulation auf Supabase verarbeitete aus 60 Paaren exakt 50 und verwarf die zu langen Werte. Die v5-Suche bevorzugt zusätzlich aktuelle offizielle wiederkehrende Dividendenankündigungen vor der SEC-Historie, unterdrückt SEC-Fallback-Renditen solange eine neue Erklärung geprüft wird und verhindert veraltete SEC-Raten als scheinbar aktuelle Rendite. DHR und IR sind damit in der Branch-Simulation `current` (1,60 bzw. 0,08 USD annualisiert; circa 0,67 % bzw. 0,09 % Rendite). Die Legacy-Suchmigration wurde so abgesichert, dass sie nach der bereits live ausgeführten Hardening-Migration keine `anon`-/`authenticated`-Rechte wiederherstellt. Die Änderungen sind im Feature-Branch automatisiert geprüft; Live-Supabase, `main` und Production blieben unverändert. Ältere Abschnitte weiter unten enthalten historische Stände und sind nicht als aktueller Live-Status zu lesen.

- **Entwicklungszweig:** `improve/analysis-performance-and-ux`, aktueller Head `56469893bb8b3bd960412054a622c2df0db559ce`; PR #1 ist offen und nicht gemergt. Feature- und Integrationszweig enthalten jeweils 179 Dateien mit identischen Blob-Hashes. Der Branch umfasst siebzehn Dividendenseeds, die 24-teilige Release-Vorbereitung, Suche v5, den sicheren Depot-Resolver, REIT-Primärquellenprofile, die neue KGV-/Dividenden-Frischekorrektur sowie die aktualisierte Legacy-ACL-Sicherung und Edge-Function-Härtung. `main` wurde nicht verändert.
- **Preview-Status:** Für den zuletzt validierten Produkt-Code-Head `22cdb36f0ca8e0a6b3a92c200fbfc2ab7a2251eb` liegt eine READY-Preview vor: Deployment `dpl_6gxbEQUAadwKbUATQ1zoGCN2AQ5h`, erstellt am 28.12.2026 um 10:40 UTC: [aktuelle Preview öffnen](https://dividendenpilot-mtmohyw4f-dividendenpilot1.vercel.app). Vollständiger Browser-Klick-/Touch-Test bleibt offen; keine Production-Veröffentlichung.
- **Automatisierte Regressionstests:** **366 bestanden, 0 fehlgeschlagen** (GitHub Actions Run [52297476873](https://github.com/Dividendenpilot/dividendenpilot/actions/runs/52297476873); geprüfter Head `56469893bb8b3bd960412054a622c2df0db559ce`, 28.12.2026). Node.js 22, Deno 2.9.9 für sechs versionierte Edge Functions und die Unit-Tests des gemeinsamen Service-Role-JWT-Guards waren erfolgreich. Drei zusätzliche Kalenderprüfungen sichern Schaltjahre, ungültige Zahlungstage, die strikte Jahresfilterung und ausschließlich sichere HTTPS-Quellenlinks ohne eingebettete Zugangsdaten ab. Der CSV-Parser weist Datenzeilen mit mehr Feldern als die Kopfzeile zurück, statt zusätzliche Werte stillschweigend abzuschneiden. Der Navigationstest prüft außerdem alle statischen DOM-Selektoren gegen vorhandene HTML-IDs. Die Fair-Value-Zuordnung gleicht SEC-EPS zusätzlich mit dem vom Such-RPC verwendeten Filing-Datum ab. Das Fair-Value-Modul berechnet nur bei eindeutig bekannter Kurswährung, ohne implizite USD-Annahme oder Währungsabweichung. Zwanzig REIT-Tests schützen Ausschüttungsquoten, Dividendenwachstum, die TTM-Dividenden- und AFFO-Basis, die abgeleitete Aktienzahl, die angezeigte Berechnungswährung sowie die getrennte Verarbeitung monatlicher und quartalsweiser Ausschüttungen. Sechs Datenschutz-Grenztests einschließlich einer Allowlist der drei tatsächlich vom Frontend benötigten öffentlichen Supabase-RPCs sichern die lokale Speicherung von Depot-/Merkliste, die ausschließliche Einbindung des Supabase-SDK als externes Laufzeit-Skript, das Fehlen eingebundener Tracker/Cookie-Zugriffe, den Ausschluss lokaler Depotdaten aus API-Requests und die serverseitige Verwahrung geheimer Schlüssel. Elf REIT-Backfill-Tests sichern die offiziellen Kandidaten, korrekte Kennzahlendefinitionen, exakte Live-Spaltennamen, die Q3-2026-Primärquellenprofile für AMT/BXP/ESS/IRM/PSA/SPG/UDR/O/VICI/FRT/CCI/GLPI/REG, Rundungsabweichungen, den korrigierten SEC-Originalbericht-Link für Essex und die getrennte Kennzeichnung von Core FFO, Real Estate FFO, FFOA und berechnetem REG-AFFO je Aktie ab. Ein zusätzlicher REIT-Analyse-Regressionstest verhindert, dass FFOA, Core FFO oder Real Estate FFO ersatzweise in die AFFO-Ausschüttungsquote einfließen. Der VNO-Test schützt zusätzlich 15 vorbereitete, aber nicht angewendete Seed-Kandidaten für fünf Quartale; der Live-Stand bleibt 13/14 REITs. Die Suite umfasst siebzehn Dividendenseeds, siebzehn Kalenderprüfungen, fünf Statusereignistests, sechs SEC-Dividendenqualitätsprüfungen sowie die bestehenden Frontend-, Such-, Bewertungs-, Import- und Sicherheitsprüfungen. Zwei zusätzliche Broker-CSV-Regressionstests decken den 23-spaltigen Trade-Republic-Export (ISIN in `symbol`, negative Verkäufe, Dividendenausschüttungen und Kapitalmaßnahmen) sowie einen Scalable-Capital-Export mit Semikolon, `Executed`-Status, Dezimalkommas und Sparplan-Ausführungen ab. `DELIVERY/FREE_RECEIPT` wird als positiver Stückzahlzugang importiert; der Import weist auf fehlendes ursprüngliches Kaufdatum und Anschaffungswert hin. Splits/Spin-offs bleiben unverrechnet und lösen weiter eine Bestandswarnung aus. Die Formate sind anhand repräsentativer Exportbeispiele getestet; je eine reale, anonymisierte Originaldatei bleibt vor breitem Launch zur Bestätigung offen. Details: `docs/portfolio-csv-format-coverage.md`.
- **Migrationsbestand (28.12.2026):** Der Branch enthält 91 SQL-Dateien mit eindeutigen Versionsnummern. Das Remote-Migrationsledger enthält 67 Versionen; alle 67 besitzen nun eine lokale Quelldatei. Vier zuvor im Branch fehlende Quellen wurden aus dem gespeicherten Supabase-Ledger unter ihren ursprünglichen Versionsnummern wiederhergestellt. Es bleiben 24 vorbereitete Release-Migrationen, die noch nicht remote angewendet wurden. Keine Migration wurde in diesem Arbeitsschritt live angewendet. Die erste Migration setzt ein vorausgehendes Schema (u. a. `public.data_import_jobs`) voraus, das im Repository nicht als Baseline versioniert ist. Der vollständige lokale Replay ist deshalb derzeit blockiert; der neue CI-Job prüft zunächst Dateinamen, eindeutige Zeitstempel und PostgreSQL-17-Syntax, nicht die semantische Ausführung. Siehe `docs/database-migration-baseline.md`. Der aktuelle PostgreSQL-17-Syntaxlauf [52297476877](https://github.com/Dividendenpilot/dividendenpilot/actions/runs/52297476877) parst im PR-Merge-Kontext 94/94 eindeutige Migrationsdateien mit 395 Top-Level-Anweisungen; die drei zusätzlichen Dateien stammen aus dem dokumentierten Main-/Feature-Duplikatbestand. Das ist eine Grammatikprüfung, kein semantischer Replay.
- **Security-Advisor-Review:** Die aktuelle Live-Prüfung meldet drei absichtlich öffentliche SECURITY DEFINER-RPCs (`get_mvp_search_filter_options`, `resolve_mvp_portfolio_positions`, `search_mvp_securities_with_valuation_filters_v5`), jeweils mit leerem `search_path` und expliziter ACL statt `PUBLIC`. Die alte `search_securities`-RPC ist live nur für `service_role` ausführbar. Der Portfolio-Resolver hat live noch keine serverseitige 50er-/Längenbegrenzung; Migration 24 ergänzt diese Grenzen. Außerdem bestehen Warnungen zu zwei Erweiterungen im `public`-Schema und 25 RLS-Tabellen ohne Policies; direkte Tabellen-Lese-/Schreibrechte für `anon`/`authenticated` sind entzogen. **Neue Branch-only-Härtung:** Die drei aktiven Alt-Endpoints `get-stock-data`, `import-sec-companies` und `import-sec-facts` verlangen nun zusätzlich einen vom Supabase-Gateway validierten JWT mit `role = service_role`. Die Website ruft diese Endpoints nicht auf; die Live-Funktionen laufen aber noch ohne diese zusätzliche Rollenprüfung. Es wurde keine Security-Änderung live deployed. Details: `docs/database-security-advisor-review.md`.
- **Branch-Abgleich (28.12.2026):** Feature- und Integrationszweig enthalten nach vollständigem Pfad-/Blob-Vergleich denselben 179-Dateien-Tree (0 fehlende und 0 abweichende Dateien). Die vier wiederhergestellten Migrationen, die PostgreSQL-Parser-CI sowie die Branch-only Edge-Function-Härtung und ihre Security-Regressionstests sind gespiegelt. Die Commit-Historien sind weiterhin getrennt; der Integrationszweig enthält `main` als Vorfahren; PR #1 bleibt offen und mergefähig. Kein Merge nach `main` oder Production-Promotion.
- **Live-Backend-Abgleich (read-only 28.12.2026):** `get-company-analysis` läuft live weiterhin auf Version 28 und unterscheidet sich vom aktuellen Feature-Branch. Live wird `mvp_only` aus dem öffentlichen Request-Body übernommen; der Branch erzwingt den 200er-MVP-Bereich serverseitig. Der Branch ergänzt außerdem getrennte SEC-Rohfakten für eine spätere FCF-/DCF-Prüfung und zusätzliche Plausibilitätsgrenzen für Dividendenraten. Live-v5 enthält bereits Stale-/Review-Status, aber noch nicht die REIT-KGV-Ausnahme `not_applicable_reit` und nicht die neue Priorisierung aktueller offizieller Dividendenankündigungen. Der live öffentliche Portfolio-Resolver besitzt noch keine serverseitige 50er-Batch- oder Zeichenlängengrenze. Diese Datenbankänderungen liegen in der nicht angewendeten Migration `20261228000000_make_reit_pe_not_applicable.sql`; weder Edge Function noch Migration wurden deployed bzw. live angewendet.
- **Legacy-Edge-Logabgleich (read-only):** Im verfügbaren `function_edge_logs`-Fenster vom 27.12.2026 12:50:04 UTC bis 28.12.2026 12:45:05 UTC wurden 309 Logzeilen erfasst; sie betreffen zwei andere Monitor-Funktionen. Für `get-stock-data`, `import-sec-companies` und `import-sec-facts` wurden in diesem Fenster keine Aufrufe erfasst; die zusätzliche Gateway-URL-Abfrage ergab 0 Treffer. Das schließt ältere oder externe Clients nicht aus und ersetzt keine Abhängigkeitsprüfung vor einem Deployment.
- **Live-Such-RPC:** Die Legacy-Funktion `public.search_securities(text, integer)` ist live nur noch für `service_role` ausführbar: read-only geprüft `anon_execute = false`, `authenticated_execute = false`, `service_role_execute = true`, `public_execute = false`. Ihr aktuell gespeicherter Funktionskörper ist noch nicht auf den 200er-MVP begrenzt, aber aufgrund der ACL nicht über die öffentliche Data API aufrufbar. Die noch ausstehende Migration `20261225130000_scope_public_security_search_to_verified_mvp.sql` begrenzt zusätzlich den Funktionskörper auf aktive, verifizierte `sparcero_iex`-Mappings und bleibt ausdrücklich server-only; sie kann dadurch die bereits angewendete Migration `20261227200905_harden_legacy_public_mvp_search_rpcs` nicht rückgängig machen. Die aktuelle Website nutzt v5 bzw. `resolve_mvp_portfolio_positions`; die CSV-Datei, Buchungsdetails und Stückzahlen bleiben lokal.
- **Bestätigte Dividendenerklärung – Pfizer:** Pfizer erklärte am 10.12.2026 eine Quartalsdividende über 0,43 USD je Aktie mit Zahlung am 05.03.2027 und Record Date 22.01.2027. Die offizielle Pfizer Dividend History bestätigt den Ex-Tag ebenfalls ausdrücklich für den 22.01.2027: https://investors.pfizer.com/Investors/stock-dividend/dividend-split-history/default.aspx. Die Deklaration: https://www.pfizer.com/print/pdf/node/563840.
- **Bestätigte Dividendenerklärung – Nucor:** Nucor (NYSE: NUE) erklärte am 15.12.2026 eine reguläre Quartalsdividende über 0,58 USD je Aktie. Die offizielle Mitteilung nennt den Record Date 31.12.2026 und Zahlungstag 11.02.2027: https://investors.nucor.com/news/news-details/2026/Nucor-Announces-Increase-in-Cash-Dividend/default.aspx. Ein Ex-Tag wird dort nicht genannt und bleibt deshalb NULL. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; noch kein Eintrag in `company_dividend_announcements`.
- **Bestätigte Dividendenerklärung – Amphenol:** Amphenol (NYSE: APH) veröffentlichte am 28.10.2026 eine Dividendenerhöhung auf 0,15 USD je Aktie; der Board-Beschluss datiert vom 27.10.2026. Die offizielle Mitteilung nennt den Record Date 22.12.2026 und den Zahlungstag 13.01.2027: https://investors.amphenol.com/news-and-events/news-details/2026/Amphenol-Reports-Record-Third-Quarter-2026-Results-and-Announces-Dividend-Increase-and-New-Stock-Repurchase-Program/default.aspx. Ein Ex-Tag wird nicht genannt und bleibt NULL. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; noch kein Eintrag in `company_dividend_announcements`.
- **Bestätigte Dividendenerklärung – Mosaic:** Mosaic (NYSE: MOS) kündigte am 18.12.2026 eine reguläre Quartalsdividende über 0,22 USD je Aktie an. Record Date ist der 08.03.2027, Zahlungstag der 18.03.2027: https://investors.mosaicco.com/press-releases/news-details/2026/Mosaic-Announces-Quarterly-Dividend-of-0-22-Per-Share-d5a51834b/default.aspx. Ein Ex-Tag wird nicht genannt und bleibt NULL.
- **Bestätigte Dividendenerklärung – Air Products:** Air Products (NYSE: APD) deklarierte am 22.10.2026 eine Quartalsdividende über 1,81 USD je Aktie. Die offizielle Dividendenhistorie führt den Ex- und Record-Tag jeweils am 04.01.2027 und die Zahlung am 08.02.2027: https://investors.airproducts.com/stock-information. Beide Daten sind ausdrücklich veröffentlicht; sie werden nicht abgeleitet. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; noch kein Eintrag in `company_dividend_announcements`.
- **Bestätigte Dividendenerklärung – Franklin Templeton:** Franklin Templeton (NYSE: BEN) kündigte am 18.12.2026 eine reguläre Quartalsdividende über 0,34 USD je Aktie an. Record Date ist der 30.12.2026, Zahlungstag der 08.01.2027. Die Primärquelle nennt keinen Ex-Tag; dieser bleibt NULL: https://investors.franklintempleton.com/news-center/press-releases/press-release-details/2026/Franklin-Templeton-Inc--Announces-Quarterly-Dividend-7441857ed/default.aspx. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; noch kein Eintrag in `company_dividend_announcements`.
- **Kalenderabdeckung:** Die quellenbasierte Übersicht enthält **66 bestätigte Zahlungstermine für 2027 aus 66 Unternehmen**, darunter Genuine Parts am 05.01.2027, VICI Properties am 07.01.2027, Franklin Templeton am 08.01.2027, McCormick am 11.01.2027, Amphenol am 13.01.2027, Federal Realty am 15.01.2027, Comcast am 27.01.2027, General Dynamics am 05.02.2027, Campbell's am 08.02.2027, Nucor am 11.02.2027, Abbott am 16.02.2027, Pfizer am 05.03.2027 und Mosaic am 18.03.2027. Die Übersicht ist eine recherchierte Teilabdeckung des 200er-MVP-Universums, kein vollständiger Markt-Kalender.
- **Bestätigte Dividendenerklärung – VICI Properties:** VICI Properties (NYSE: VICI) erklärte am 03.12.2026 eine reguläre Quartalsdividende über 0,46 USD je Aktie, zahlbar am 07.01.2027. Die offizielle Dividend History nennt Ex- und Record Date ausdrücklich beide am 16.12.2026: https://investors.viciproperties.com/news-releases/news-release-details/vici-properties-inc-declares-regular-quarterly-dividend-25 und https://investors.viciproperties.com/stock-information/dividend-tax-info. Die Zahlung war bereits in der zweiten Sammel-Seed-Migration `20261226100000_add_confirmed_january_2027_dividend_announcements.sql` enthalten; es wurde keine zweite Seed-Datei angelegt. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 1,00; live noch keine zukünftige Ankündigung.
- **Bestätigte Dividendenerklärung – Comcast:** Comcast erklärte am 22.10.2026 eine Quartalsdividende über 0,33 USD je Aktie. Die offizielle Mitteilung nennt den Record Date 06.01.2027 und Zahlungstag 27.01.2027: https://cmcsa.gcs-web.com/news-releases/news-release-details/comcast-declares-quarterly-dividend-57. Die offizielle Dividendenhistorie bestätigt Record- und Zahlungstag: https://www.cmcsa.com/stock-performance/dividends-and-stock-splits. Ein Ex-Tag wird nicht genannt und bleibt NULL. Read-only Live-Prüfung: aktive Nasdaq-Stammaktie und verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; keine zukünftige Ankündigung vorhanden.
- **Bestätigte Dividendenerklärung – The Campbell's Company:** Campbell's kündigte am 17.11.2026 eine Quartalsdividende über 0,25 USD je Aktie an. Record Date ist der 14.01.2027, Zahlungstag der 08.02.2027: https://investor.thecampbellscompany.com/news-releases/news-release-details/campbells-company-declares-quarterly-dividend-5. Die Mitteilung nennt keinen Ex-Tag; dieser bleibt NULL. Read-only Live-Prüfung: aktive Nasdaq-Stammaktie und verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; keine zukünftige Ankündigung vorhanden.
- **Bestätigte Dividendenerklärung – Genuine Parts:** Genuine Parts (NYSE: GPC) erklärte am 09.11.2026 eine Quartalsdividende über 1,0625 USD je Aktie. Die offizielle Mitteilung nennt Record Date 04.12.2026 und Zahlungstag 05.01.2027: https://www.genpt.com/2026-11-09-Genuine-Parts-Company-Declares-Regular-Quarterly-Dividend. Die Unternehmens-Dividendenhistorie bestätigt Record- und Zahlungstag: https://www.genpt.com/dividends. Ein Ex-Tag wird nicht ausdrücklich genannt und bleibt NULL. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; keine zukünftige Ankündigung vorhanden.
- **Bestätigte Dividendenerklärung – McCormick:** McCormick (NYSE: MKC) erhöhte am 17.11.2026 seine Quartalsdividende auf 0,51 USD je Aktie. Record Date ist 28.12.2026, Zahlungstag 11.01.2027: https://mccormickcorporation.gcs-web.com/node/34116. Die geprüfte Unternehmensmitteilung nennt keinen Ex-Tag; dieser bleibt NULL. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; keine zukünftige Ankündigung vorhanden.
- **Bestätigte Dividendenerklärung – Federal Realty:** Federal Realty (NYSE: FRT) erklärte am 30.10.2026 eine Quartalsdividende über 1,16 USD je Aktie. Die offizielle Unternehmensmitteilung und Dividendenhistorie nennen Ex- und Record Date 04.01.2027 sowie den Zahlungstag 15.01.2027: https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter und https://ir.federalrealty.com/dividend-information. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; keine zukünftige Ankündigung vorhanden.
- **Bestätigte Dividendenerklärung – Genuine Parts:** Genuine Parts (NYSE: GPC) erklärte am 09.11.2026 eine Quartalsdividende über 1,0625 USD je Aktie. Die offizielle Mitteilung nennt Record Date 04.12.2026 und Zahlungstag 05.01.2027: https://www.genpt.com/2026-11-09-Genuine-Parts-Company-Declares-Regular-Quarterly-Dividend. Die Unternehmens-Dividendenhistorie bestätigt Record- und Zahlungstag: https://www.genpt.com/dividends. Ein Ex-Tag wird nicht ausdrücklich genannt und bleibt NULL. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; keine zukünftige Ankündigung vorhanden.
- **Bestätigte Dividendenerklärung – McCormick:** McCormick (NYSE: MKC) erhöhte am 17.11.2026 seine Quartalsdividende auf 0,51 USD je Aktie. Record Date ist 28.12.2026, Zahlungstag 11.01.2027: https://mccormickcorporation.gcs-web.com/node/34116. Die geprüfte Unternehmensmitteilung nennt keinen Ex-Tag; dieser bleibt NULL. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; keine zukünftige Ankündigung vorhanden.
- **Bestätigte Dividendenerklärung – Federal Realty:** Federal Realty (NYSE: FRT) erklärte am 30.10.2026 eine Quartalsdividende über 1,16 USD je Aktie. Die offizielle Unternehmensmitteilung und Dividendenhistorie nennen Ex- und Record Date 04.01.2027 sowie den Zahlungstag 15.01.2027: https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter und https://ir.federalrealty.com/dividend-information. Read-only Live-Prüfung: genau eine aktive NYSE-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; keine zukünftige Ankündigung vorhanden.
- **Bestätigte Dividendenerklärung – Regency Centers:** Regency Centers (Nasdaq: REG) deklarierte am 03.11.2026 eine Quartalsdividende über 0,80 USD je Aktie; die offizielle Dividendenhistorie führt den 05.11.2026 als Declaration Date, den 14.12.2026 als Ex- und Record Date und den 05.01.2027 als Zahlungstag: https://investors.regencycenters.com/stock-information/dividends-splits. Die Unternehmensmitteilung vom 05.11.2026 bestätigt die Erhöhung auf 0,80 USD: https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-reports-third-quarter-2026-results-and-increases. Read-only Live-Prüfung: genau eine aktive Nasdaq-Aktie und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; noch kein Eintrag in `company_dividend_announcements`.
- **Bestätigte Dividendenaussetzung – FMC:** FMC Corporation veröffentlichte am 21.12.2026 die sofortige Aussetzung ihrer regulären Quartalsdividende: https://investors.fmc.com/news/news-details/2026/FMC-Corporation-Suspends-Quarterly-Dividend-to-Reinforce-Liquidity-Reaffirms-Fourth-Quarter-2026-Adjusted-EBITDA-Outlook/default.aspx. Der Live-Datensatz enthält noch eine SEC-basierte annualisierte Rate von 0,32 USD (Filing 30.10.2026), aber keine aktuelle Unternehmensankündigung. Die vorbereitete Statusereignis-Migration markiert FMC deshalb als `suspended`, blendet die alte Rendite aus und lässt SEC-Rohdaten unverändert. Dieses Statusereignis ist keine zusätzliche Dividendenausschüttung und verändert die 64 dokumentierten Kalendertermine nicht.
- **Zusätzliche, noch nicht geseedete Dividendenankündigungen:** Für Abbott (ABT) und General Dynamics (GD) sind die offiziellen Mitteilungen vom 11.12.2026 bzw. 02.12.2026 mit Zahlungen am 16.02.2027 (0,67 USD) bzw. 05.02.2027 (1,59 USD) dokumentiert. Beide Titel besitzen ein aktives, verifiziertes MVP-Mapping, aber aktuell keine Dividendenerklärungs-Datensätze; sie sind auch in keiner der 17 vorbereiteten Seed-Migrationen enthalten. Die Einträge bleiben Dokumentationsrecherche, bis eine ordnungsgemäß erzeugte und separat freigegebene Migration verfügbar ist. Nicht veröffentlichte Ex-Tage bleiben NULL.

- **Erwarteter Datenstand nach späterer Freigabe:** Die siebzehn Seeds ergänzen 33 Unternehmen und 33 Zahlungen. Ausgehend vom Live-Bestand von 34 Ankündigungsunternehmen / 33 noch ausstehenden Zahlungen ergäben sich nach späterer Freigabe 67 Ankündigungsunternehmen / 66 noch ausstehende Zahlungszeilen. CCI ist die einzige Seed-Zahlung am 31.12.2026; die übrigen 32 Seed-Zahlungen liegen 2027. Live-Daten wurden nicht verändert.
- **Mapping-Qualität:** Eine read-only-Gesamtprüfung bestätigt für alle 33 Titel aus den siebzehn Seed-Migrationen jeweils genau eine aktive, verifizierte USD-Aktien-Zuordnung (33/33). Für keinen der 33 Ticker existiert bereits eine zukünftige Live-Ankündigung. VICI ist dabei korrekt als NYSE-Stammaktie mit Mapping-Konfidenz 1,00 zugeordnet; REG, CMCSA und CPB sind korrekt an der Nasdaq gelistet; KMB ebenfalls. GPC, MKC und FRT sind aktive NYSE-Wertpapiere.
- **Live-Datenbank:** Weiterhin 34 Ankündigungsdatensätze aus 34 Unternehmen; davon 33 Zahlungen ab dem Prüfdatum und 32 Zahlungstermine im Kalenderjahr 2027 oder später. Keine Seed- oder Statusereignis-Migration wurde angewendet. FMC besitzt live noch keinen Dividendeneintrag und die neue Tabelle `company_dividend_status_events` existiert noch nicht. REG, CMCSA, CPB, GPC, MKC, FRT und VICI haben live ebenfalls noch keine zukünftige Dividendenerklärung. Keine Live-Daten wurden verändert.
- **REIT-Backfill-Recherche (historischer Ausgangs-Preflight, read-only):** `docs/reit-metric-backfill-research.md` hält die 23 Q3-2026-Kandidaten aus dem ursprünglichen Backfill-Schritt fest. Die damalige Aussage, dass 12/12 Zusatz-REITs noch keine Metriken besitzen, ist durch die inzwischen erfolgten Live-Backfills überholt. Die Kandidatenliste bleibt als historische Recherche erhalten; für den aktuellen Stand gilt die nachfolgende Live-Abdeckung.
- **KGV- und Dividenden-Frischekorrektur (Branch-only, 28.12.2026):** Die Live-v5-Funktion gab für REITs noch EPS-basierte KGV-Werte aus, weil die bisherige REIT-Ausnahme nur v4 änderte. Die ausstehende Migration `20261228000000_make_reit_pe_not_applicable.sql` enthält nun auch den exakten v5-Funktionskörper. Eine read-only Simulation mit den Live-Werten ergibt für alle 14 priorisierten REITs `pe_ratio = NULL` und `pe_data_status = not_applicable_reit`; AAPL bleibt mit KGV 38,51 unverändert. VNOs letzte Dividendenanalyse stammt vom 06.05.2024, obwohl der Importstatus `current` meldet; die neue v5-Frischegrenze würde die hinterlegte Rate von 1,50 USD ausblenden und `stale` zurückgeben. Eine aktuelle VNO-Ankündigung ist nicht in `company_dividend_announcements` vorhanden. Die Korrekturen sind noch nicht live angewendet.
- **200er-MVP-Datenabdeckung (read-only, 28.12.2026):** Das aktive, verifizierte MVP umfasst exakt 200 Unternehmen. `company_data_status` meldet Fundamentaldaten für 197 Unternehmen als `current` und drei als `partial`; die drei Partial-Fälle sind FITB, GS und RF. Für diese Banken liegen eigene Bankkennzahlen bis 30.09.2026 vor, einschließlich Nettozinsertrag, zinsunabhängiger Erträge, Gesamtertrag, Nettogewinn und Risikovorsorge; der fehlende Industrie-Umsatz-Standardtag ist deshalb kein fehlender Gesamtfinanzdatenimport. Dividendenstatus: 192 `current`, acht `partial`. Die acht Partial-Fälle sind AMP, BXP, DHR, HSY, IR, INTC, LEN und SLB; DHR und IR besitzen aktuelle offizielle Quartalsankündigungen, die die vorbereitete v5-Suche nun bevorzugt. Die historische SEC-Dividendenserie bleibt bei diesen beiden Unternehmen als `partial` dokumentiert. Die Dividendenanalyse enthält 10.524 Datensätze für 198 Unternehmen, die jüngste Periode ist 30.11.2026. Für alle 200 verifizierten MVP-Wertpapiere liegen außerdem Kurse vor; 200/200 haben einen Kurs innerhalb der letzten sieben Tage, neuester Kursstand 24.12.2026. Die Statuszahlen messen historische Datenabdeckung, nicht die Qualität jeder einzelnen Kennzahl.
- **REIT-Kennzahlenabdeckung (read-only, 28.12.2026):** Im verifizierten 14er-REIT-MVP-Set verfügen 13 von 14 Stammaktien über fünf Berichtsperioden bis 30.09.2026 und 149 Kennzahlzeilen; VNO ist der einzige fehlende Titel. Die vollständige Tabelle `reit_metrics` enthält darüber hinaus **264 Zeilen für 25 Unternehmen**, jeweils mit fünf Quartalsperioden. Davon haben 13 Unternehmen ein aktives, verifiziertes `sparcero_iex`-Mapping; zwölf zusätzliche Unternehmen besitzen zwar Kennzahlen, sind aber derzeit nicht über ein verifiziertes MVP-Provider-Mapping suchbar. Globaler Strukturcheck: 0 fehlende HTTPS-Quellenlinks, 0 fehlende `period_start`-Werte, 0 fehlende Einheiten und 0 doppelte Schlüssel. Diese Tabellenabdeckung ist kein Ersatz für die Mapping- und Lizenzfreigabe der zwölf zusätzlichen Unternehmen. Die vollständige Primärquellenprüfung sämtlicher Werte bleibt ein eigener Arbeitsschritt. Die Q3-2026-Berichte für FRT, CCI, GLPI und REG sind direkt gegen Live-Werte geprüft: FRT-/GLPI-Gesamtsummen weichen wegen Rundung der Headlines von detaillierten Berichtstabellen ab, die Per-Share-Werte stimmen; CCI nutzt den direkt gemeldeten AFFO je Aktie; REG-AFFO je Aktie ist aus Gesamt-AFFO / gewichteten verwässerten Aktien berechnet und im UI entsprechend gekennzeichnet. VNOs 15 Werte sind vorbereitet, aber noch nicht in Live-Supabase eingetragen; VNO veröffentlicht kein AFFO. Core FFO, Real Estate FFO, FFOA und normalisiertes FFO werden nicht als AFFO umbenannt. Details: `docs/reit-metric-backfill-research.md`.
- **Bankkennzahlen, öffentliche Suche und Datenqualität:** Die Deduplizierung der Bankkennzahlen und die Einschränkung der Legacy-Such-RPC auf das verifizierte MVP sind vorbereitet, aber nicht live angewendet. Die vorbereitete Suchmigration widerruft `EXECUTE` von `PUBLIC` ausdrücklich und gewährt `anon`/`authenticated` explizit; bestehende `service_role`-/Owner-Rechte bleiben erhalten. Der Feature-Branch priorisiert aktuelle Unternehmensdeklarationen, unterdrückt annualisierte Raten über 100 % des Aktienkurses, berücksichtigt bestätigte Statusereignisse und filtert unplausible SEC-Per-Share-Werte über 100 aus den abgeleiteten Dividendenansichten. Die Rohfakten in `company_facts` bleiben erhalten. Eine read-only-Prüfung findet 18 SEC-Per-Share-Rohfakten über 100 Währungseinheiten bei sieben MVP-Unternehmen; die Quarantäne greift nur in den abgeleiteten Views. Die Rohfakten in `company_facts` bleiben erhalten. Die Live-Suche zeigt für MOS bis zu einer späteren Freigabe weiterhin den Fehlerwert 880.000 USD je Aktie bzw. 3.923.316,99 % Rendite; die neue View-Quarantäne und der bestehende Aktienfinder-Guard sind nur im Branch vorbereitet. Der Legacy-Such-RPC bleibt ein Release-Blocker.
- **Migrations-Reconciliation (read-only Stand 28.12.2026):** 91 lokale SQL-Dateien stehen 67 Remote-Einträgen gegenüber. Alle 67 remote registrierten Versionsnummern besitzen jetzt eine lokale Quelldatei; die vier zuerst fehlenden Quellen (20261227192244, 20261227193602, 20261227200203, 20261227200905) wurden zeichengetreu aus dem jeweiligen statements[1]-Eintrag in supabase_migrations.schema_migrations wiederhergestellt. 24 lokale Versionen sind noch nicht angewendet. Damit enthält das lokale Verzeichnis alle 67 historischen Remote-Versionen plus 24 ausstehende Migrationen. Nach Anwendung genau dieser 24 Versionen wären 91 Remote-Einträge zu erwarten. Die CLI-Migrationsliste vergleicht nur Zeitstempel; der Hosted-Preflight bleibt deshalb supabase migration list --remote plus supabase db push --dry-run --remote vorbehalten. Keine Migration-Reparatur oder Hosted-Aktion wurde ausgeführt.
- **Release-Grenzen:** `main`, Production und Live-Supabase sind unverändert. Keine Migration, kein DDL, kein Edge-Function-Deployment, kein Backfill, kein Merge nach `main`, keine Production-Promotion und kein kostenpflichtiges Upgrade wurde ausgeführt. Die Live-Edge-Function `get-company-analysis` bleibt Version 28.
- **Noch offen vor einer öffentlichen Veröffentlichung:** vollständige Browser-Klick-/Touch-Abnahme, Tests mit je einer echten, aktuell aus den Nutzerkonten exportierten und vorher anonymisierten TR-/Scalable-CSV-Datei, eigenständige Impressum-/Datenschutzseiten sowie getrennte Freigabe und Veröffentlichung der erforderlichen Backend-Migrationen und Edge-Function.

## Ergänzung · FMC setzt reguläre Quartalsdividende aus · 27.12.2026

FMC Corporation (NYSE: FMC) veröffentlichte am 21.12.2026 die sofortige Aussetzung ihrer regulären Quartalsdividende. Die Mitteilung trägt den Titel *FMC Corporation Suspends Quarterly Dividend to Reinforce Liquidity, Reaffirms Fourth-Quarter 2026 Adjusted EBITDA Outlook* und ist hier abrufbar:
https://investors.fmc.com/news/news-details/2026/FMC-Corporation-Suspends-Quarterly-Dividend-to-Reinforce-Liquidity-Reaffirms-Fourth-Quarter-2026-Adjusted-EBITDA-Outlook/default.aspx.

Die read-only Live-Prüfung bestätigt ein aktives, verifiziertes NYSE-MVP-Wertpapier. Die letzte SEC-basierte annualisierte Dividendenrate beträgt noch 0,32 USD je Aktie (Filing 30.10.2026); eine spätere Unternehmensankündigung liegt in `company_dividend_announcements` live nicht vor. Das ältere SEC-Filing darf deshalb nicht als weiterhin laufende Dividende dargestellt werden.

Die neue vorbereitete Migration `20261227180000_add_dividend_status_event_guard.sql` legt eine separate Statusereignis-Tabelle mit `suspended` und `reinstated` an und dokumentiert die FMC-Aussetzung mit Wirksamkeit 21.12.2026. Nur Ereignisse, deren Wirksamkeitsdatum erreicht ist, beeinflussen den Aktienfinder. Eine spätere bestätigte Wiederaufnahme kann als eigenes Ereignis gespeichert werden. Die Ereignistabelle ist für direkte Zugriffe von `anon` und `authenticated` gesperrt. Die Migration wurde nicht auf Live-Supabase angewendet; Rohdaten und Live-Bestände bleiben unverändert.


## Ergänzung · Franklin-Templeton-Zahlung für Januar 2027 · 27.12.2026

Franklin Templeton Inc. (NYSE: BEN) kündigte am 18.12.2026 eine reguläre Quartalsdividende über 0,34 USD je Aktie an. Die offizielle Unternehmensmitteilung nennt den Record Date 30.12.2026 und den Zahlungstag 08.01.2027:
https://investors.franklintempleton.com/news-center/press-releases/press-release-details/2026/Franklin-Templeton-Inc--Announces-Quarterly-Dividend-7441857ed/default.aspx.

Die Mitteilung nennt keinen Ex-Tag. Das Feld bleibt deshalb NULL und wird nicht aus dem Record Date abgeleitet. Die read-only Live-Prüfung bestätigt ein aktives NYSE-Wertpapier und eine aktive, verifizierte `sparcero_iex`-Zuordnung mit Konfidenz 0,99. Ein passender Ankündigungsdatensatz existiert live noch nicht.

Die idempotente Migration `20261227170000_add_confirmed_january_2027_franklin_templeton_dividend.sql` wurde ergänzt. Vier Regressionstests sichern Betrag/Daten, Primärquelle, NULL-Ex-Tag und den Mapping-Guard. Zusammen mit den vorherigen zwölf Seeds umfasst der Release-Vorrat jetzt 26 bestätigte Zahlungen aus dreizehn Dateien. Alle siebzehn ausstehenden SQL-Dateien bleiben unangewendet; Live-Supabase, `main` und Production sind unverändert.


## Ergänzung · Air Products-Zahlung für Februar 2027 · 27.12.2026

Air Products & Chemicals, Inc. (NYSE: APD) deklarierte am 22.10.2026 eine Quartalsdividende über 1,81 USD je Aktie. Die offizielle Investor-Relations-Dividendenhistorie weist den Ex-Tag 04.01.2027, den Record Date 04.01.2027 und den Zahlungstag 08.02.2027 aus:
https://investors.airproducts.com/stock-information.

Die Daten werden ausdrücklich aus der Dividend History übernommen. Der aktive MVP-Wertpapierdatensatz ist eine NYSE-Aktie in USD mit einer aktiven, verifizierten `sparcero_iex`-Zuordnung (Konfidenz 0,99). Ein entsprechender zukünftiger Live-Ankündigungsdatensatz existiert noch nicht.

Die idempotente Migration `20261227160000_add_confirmed_february_2027_air_products_dividend.sql` wurde ergänzt. Vier Regressionstests sichern Betrag/Daten, Primärquelle, ausdrücklich veröffentlichten Ex-/Record-Tag und den Mapping-Guard. Zusammen mit den vorherigen elf Seeds umfasst der Release-Vorrat jetzt 25 bestätigte Zahlungen aus zwölf Dateien. Alle sechzehn ausstehenden SQL-Dateien bleiben unangewendet; Live-Supabase, `main` und Production sind unverändert.

## Ergänzung · Nucor-Zahlung für Februar 2027 · 27.12.2026

Nucor Corporation (NYSE: NUE) hat am 15.12.2026 eine reguläre Quartalsdividende über 0,58 USD je Stammaktie angekündigt. Die offizielle Investor-Relations-Mitteilung nennt den Record Date 31.12.2026 und den Zahlungstag 11.02.2027: https://investors.nucor.com/news/news-details/2026/Nucor-Announces-Increase-in-Cash-Dividend/default.aspx.

Die Mitteilung nennt keinen Ex-Tag. Das Feld bleibt deshalb NULL und wird nicht aus dem Record Date abgeleitet. Die read-only Live-Prüfung bestätigt genau eine aktive NYSE-Security und eine aktive, verifizierte `sparcero_iex`-Zuordnung mit Konfidenz 0,99. Ein passender Ankündigungsdatensatz existiert live noch nicht.

Die idempotente Migration `20261227120000_add_confirmed_february_2027_nucor_dividend.sql` wurde ergänzt. Vier Regressionstests sichern die Deklarationsdaten, Primärquelle, NULL-Ex-Tag-Regel und den Mapping-Guard. Zusammen mit den vorherigen acht Seeds umfasst der Release-Vorrat jetzt 22 Zahlungen aus neun Dateien. Alle zwölf ausstehenden SQL-Dateien bleiben unangewendet; Live-Supabase, `main` und Production sind unverändert. Der vollständige Branch-Testlauf 52096081072 besteht mit 203/203 Tests plus Deno-Typecheck.


## Ergänzung · Amphenol-Zahlung für Januar 2027 · 27.12.2026

Amphenol Corporation (NYSE: APH) veröffentlichte am 28.10.2026 die Erhöhung der Quartalsdividende auf 0,15 USD je Aktie. Der Board-Beschluss erfolgte am 27.10.2026. Die offizielle Mitteilung nennt den Record Date 22.12.2026 und den Zahlungstag 13.01.2027:
https://investors.amphenol.com/news-and-events/news-details/2026/Amphenol-Reports-Record-Third-Quarter-2026-Results-and-Announces-Dividend-Increase-and-New-Stock-Repurchase-Program/default.aspx.

Die Mitteilung nennt keinen Ex-Tag. Das Feld bleibt deshalb NULL und wird nicht aus dem Record Date abgeleitet. Die read-only Live-Prüfung bestätigt ein aktives NYSE-Wertpapier und eine aktive, verifizierte `sparcero_iex`-Zuordnung mit Konfidenz 0,99. Ein passender Ankündigungsdatensatz existiert live noch nicht.

Die idempotente Migration `20261227130000_add_confirmed_january_2027_amphenol_dividend.sql` wurde ergänzt. Vier Regressionstests sichern Betrag/Daten, Primärquelle, NULL-Ex-Tag und den Mapping-Guard. Zusammen mit den vorherigen neun Seeds umfasst der Release-Vorrat jetzt 23 Zahlungen aus zehn Dateien. Alle dreizehn ausstehenden SQL-Dateien bleiben unangewendet; Live-Supabase, `main` und Production sind unverändert. Der vollständige Branch-Testlauf 52097537700 besteht mit 207/207 Tests und erfolgreichem Deno-Typecheck.

## Ergänzung · Mosaic-Zahlung für März 2027 und Dividendenrendite-Datenqualität · 27.12.2026

Mosaic Company (NYSE: MOS) kündigte am 18.12.2026 eine reguläre Quartalsdividende über 0,22 USD je Aktie an. Record Date ist der 08.03.2027, Zahlungstag der 18.03.2027. Die offizielle Mitteilung nennt keinen Ex-Tag; dieser bleibt NULL:
https://investors.mosaicco.com/press-releases/news-details/2026/Mosaic-Announces-Quarterly-Dividend-of-0-22-Per-Share-d5a51834b/default.aspx.

Die read-only Live-Prüfung bestätigt ein aktives NYSE-Wertpapier und ein aktives, verifiziertes `sparcero_iex`-Mapping mit Konfidenz 0,99; eine künftige Dividendenerklärung ist live noch nicht vorhanden. Die idempotente Migration `20261227140000_add_confirmed_march_2027_mosaic_dividend.sql` ergänzt die Zahlung, wenn der Datenbank-Rollout später freigegeben wird.

Bei einer separaten Datenqualitätsprüfung zeigte der öffentliche Bewertungs-RPC für MOS einen jährlichen Dividendenbetrag von 880.000 USD je Aktie bei einem Kurs von 22,43 USD – rechnerisch über 3,9 Millionen Prozent Rendite. In den zugrundeliegenden SEC-Rohfakten finden sich ungewöhnlich hohe Werte im Tag `CommonStockDividendsPerShareCashPaid`; die offizielle Unternehmensmitteilung bestätigt dagegen 0,22 USD je Quartal. Die SEC-Rohdaten werden nicht geändert. Die vorbereitete Migration `20261227150000_guard_implausible_recurring_dividend_yields.sql` bevorzugt künftig aktuelle regelmäßige Unternehmensankündigungen und unterdrückt SEC-basierte wiederkehrende Jahresraten über 100 % des jüngsten Aktienkurses. Solche Werte erhalten den Status `outlier` und können keinen Mindest-Renditefilter erfüllen. Dieselbe Plausibilitätsgrenze wurde auch für die Branch-Version von `get-company-analysis` vorbereitet. Beide Änderungen sind noch nicht live.

Mit der Guard-Migration umfasst der Release-Vorrat jetzt 15 ausstehende SQL-Dateien: 63 historische Remote-Versionen plus 15 neue Dateien = 78. Die elf Seed-Migrationen bleiben bei 24 Unternehmen und 24 bestätigten Zahlungen; der erwartete öffentliche Kalenderbestand nach späterer Freigabe beträgt 58 Ankündigungsunternehmen und 57 zukünftige Zahlungszeilen. Die aktuelle Live-Datenbank bleibt bei 34 Ankündigungen aus 34 Unternehmen und 33 künftigen Zahlungszeilen.

Die folgenden Detailabschnitte dokumentieren den ursprünglichen Audit-Stand und die fachlichen Hintergründe. Wo ältere Commit-SHAs, Testzahlen oder Preview-URLs genannt werden, sind sie historische Momentaufnahmen und werden durch den aktuellen Prüfstand oben ersetzt.

**Prüfstand: 25. Dezember 2026**  
**Zweck:** Sachlicher Projektstatus vor der ersten öffentlichen MVP-Veröffentlichung. Dieses Dokument ist eine Bestandsaufnahme, keine Freigabe für Merge, Datenbankänderungen oder Production-Deployment.

## 1. GitHub und Release-Zustand

- Repository: `Dividendenpilot/dividendenpilot`.
- Entwicklungszweig: `improve/analysis-performance-and-ux`.
- PR #1: offen, nicht gemergt, Ziel `main`; GitHub meldet den PR derzeit als zusammenführbar.
- `main` und Entwicklungszweig sind getrennt. Der Production-Alias `dividendenpilot.vercel.app` zeigt weiterhin auf `main`.
- Der Entwicklungszweig besitzt einen eigenen READY-Preview-Deployment. Die Vorschau auf dem validierten Code-Stand `247bd559e3794f943223c1acf3e24fcad50e602f` wurde am 25.12.2026 von Vercel als READY bereitgestellt: https://dividendenpilot-518138wni-dividendenpilot1.vercel.app. Das ist eine Preview, keine Veröffentlichung auf der Hauptdomain.
- GitHub Actions auf diesem exakten Code-Stand: **93 Tests bestanden, 0 fehlgeschlagen** (Run 51777504841). Die Suite umfasst Frontend-Syntax, Such-/Bewertungslogik, Fair-Value-Mathematik und SEC-EPS-Abgleich, SEC-Fact-Importer und Analyse-API, Charts, Rechner, Depotimport, Backups, Responsive-Layout, Watchlist und Supabase-Konfiguration.
- Vor der Veröffentlichung bleibt ein vollständiger Browser-Klick-/Touch-Test auf einem frei zugänglichen Preview- bzw. Production-Ziel erforderlich. Automatisierte Regressionstests und ein HTTP-200-Abruf ersetzen keinen vollständigen End-to-End-Test.

## 2. Website-Funktionsumfang

Bereits im Entwicklungszweig vorhanden:

- Deutscher, responsiver Premium-Dark-Green-Webauftritt.
- Dividendenrechner und 12-Monats-Unternehmenskalender.
- Persönlicher Dividendenkalender auf Basis lokaler Depotbestände.
- Aktien-/Unternehmenssuche mit Freitext, Sektor- und Branchenfilter, Dividendenrendite- und KGV-Filtern sowie serverseitiger Sortierung.
- Unternehmensanalyse mit Finanzberichten, Quartals-/Jahresabgrenzung, Dividenden-TTM und annualisierter Rate, Trenddiagrammen, Unternehmensvergleich und Watchlist.
- REIT-Kennzahlen inklusive AFFO-bezogener Metriken.
- Lokaler Trade-Republic- und Scalable-Capital-CSV-Import, manuelle Bestandskorrektur, Backup und Wiederherstellung.
- Lokale Depotdaten verlassen den Browser nicht; aktuell gibt es keine Nutzerkonten und keine Cloud-Synchronisierung.

Bewusste Grenzen und noch nicht enthaltene Plattformfunktionen:

- Ein anpassbares EPS-basiertes Fair-Value-Modell ist nun in der Unternehmensanalyse integriert. Es ist ausdrücklich kein DCF-Modell und wird bei REITs, allen laut SEC-Branche als Banken klassifizierten Unternehmen, den drei Titeln mit separaten Bankkennzahlen FITB/GS/RF sowie fehlenden oder negativen EPS-/Kursdaten nicht ausgegeben. Die Methode und ihre Grenzen sind in `docs/fair-value-methodology.md` dokumentiert.
- Die aktuelle SEC-CompanyFacts-Abdeckung reicht noch nicht für einen belastbaren DCF-Ausbau: Bei 200 aktiven Unternehmen liegen operative Cashflows für 199 und Investitionsausgaben für 149 vor (148 mit beidem); passende Aktienanzahl-Facts wurden in der geprüften Datenbasis für 0 Unternehmen gefunden. Details und Grenzen sind in `docs/fair-value-methodology.md` dokumentiert.
- Die Share-Count-Fact-Tags sind im SEC-Importer nun im Code vorbereitet, aber noch nicht live importiert.
- Die Analyse-API ist im Branch zusätzlich vorbereitet, die passenden SEC-Rohfakten für Cashflow, CAPEX, Aktienanzahl, Cash und ausgewählte Schulden-Tags als `valuation_facts` durchzureichen; daraus wird ausdrücklich noch kein DCF-Wert berechnet. Die Fair-Value-Oberfläche nutzt künftig nach Möglichkeit außerdem den exakt passenden SEC-EPS-Rohwert; die Kurs/KGV-Rückrechnung bleibt ein offengelegter Fallback. Die Whitelist-Erweiterung und die Sicherheitsgrenzen sind in `docs/sec-share-count-import.md` dokumentiert; bestehende Tabellen und Live-Funktionen blieben unverändert.
- Es gibt keine Kontoerstellung, Login, geräteübergreifende Synchronisierung, Broker-Live-Verbindung oder Bezahlfunktion.
- Das Suchuniversum umfasst zunächst 200 überwiegend US-amerikanische Aktien, nicht mehrere tausend globale Aktien, ETFs und europäische Listings.
- Der persönliche Kalender kann nur für eindeutig zugeordnete Wertpapiere und bereits bestätigte Zahlungstermine verlässliche Bruttosummen anzeigen.

## 3. Live-Datenstand und Abdeckung

Die Live-Datenbankprüfung vom 25.12.2026 ergab:

- 200 aktive, verifizierte MVP-Listings aus 200 unterschiedlichen Unternehmen.
- 50.400 Tageskursdatensätze für 200 Wertpapiere, vom 22.12.2025 bis 23.12.2026. Die Daten stammen aus einem einzelnen IEX-Handelsplatz-Feed; das ist kein konsolidierter Marktfeed.
- Fundamentaldaten: 197/200 `current`, 3/200 `partial` (FITB, GS, RF). Für die drei Banken gibt es zusätzlich einen separaten, als solchen gekennzeichneten Bankkennzahlenblock.
- Dividendenhistorien: 192/200 `current`, 8/200 `partial` (AMP, BXP, DHR, HSY, INTC, IR, LEN, SLB). Teilweise veraltete oder nicht standardisierte SEC-Historien werden nicht als vollständig aktuell ausgegeben.
- Unternehmenskalender: 32 bestätigte Zahlungstermine aus 32 Unternehmen für 2027; für 2026 sind zwei bestätigte Dezember-Termine hinterlegt. Das ist ausdrücklich eine Teilabdeckung, kein vollständiger Dividendenkalender aller 200 Unternehmen.
- SEC-Dividendenmonitor: 200 Unternehmen in der Scan-Warteschlange; Kandidaten bleiben privat und benötigen manuelle Prüfung.
- GlobeNewswire-Monitor: Cron aktiv, letzter Abruf HTTP 200; null passende Treffer im letzten 20-Meldungen-Fenster. Null Treffer ist kein Beweis, dass es keine Unternehmensmeldung gibt.
- Marktpreis-Historie ist splitbereinigt nur über eine separate View für zwei bestätigte Kapitalmaßnahmen (APH und AMCR). Dividendenbereinigung und Total Return fehlen.

Daraus folgt: Datenstatus und Quellen müssen auf der öffentlichen Website sichtbar und verständlich bleiben. Fehlende Historien oder Zahlungstermine dürfen nicht als Null-Dividende interpretiert werden.

## 4. Supabase-Sicherheit und Betrieb

- Supabase-Projekt `wohbjgxoxxgwxffnjraa`, Region `eu-west-1`, Status `ACTIVE_HEALTHY`.
- Die 29 geprüften öffentlichen Tabellen haben RLS aktiviert. Direkte SELECT-Rechte für `anon` und `authenticated` sind entzogen; privilegierter Zugriff erfolgt serverseitig.
- Elf öffentliche, schreibgeschützte Such-/Verzeichnis-RPCs verwenden `SECURITY DEFINER` mit leerem `search_path`. Vier privilegierte Worker-/Queue-Funktionen sind nur für `service_role` ausführbar.
- Interne Worker mit `verify_jwt=false` kontrollieren zusätzlich ein privates `x-worker-secret` über Supabase Vault.
- Die lokale `supabase/config.toml` wurde auf die elf aktuell deployten Edge Functions abgestimmt. Ein Regressionstest prüft die exakte Liste und die jeweilige JWT-Einstellung.
- Die Supabase Advisor-Warnungen zu öffentlichen, begrenzten SECURITY-DEFINER-Such-RPCs und Erweiterungen im `public`-Schema sind bekannt. Die direkten Tabellengrant-Prüfungen ergaben keine anon/authenticated-Leserechte.
- Der kostenlose Sparcero-Personal-Plan für US-IEX ist nur zulässig, wenn das Projekt von einer Einzelperson (nicht einer Firma) betrieben wird und unter 500 USD Monatsumsatz bleibt. Personal-Starter/Growth heben diese Grenze nicht auf. Bei einer Gesellschaftsbetreibung oder Erreichen der Umsatzgrenze ist Business/Enterprise nötig; kein Upgrade wurde gebucht. Die separate EU-/UK-MiFID-II-Ausnahme gilt nicht automatisch für US-IEX. Die konkrete deutsche Betreiberform ist vor kommerzieller Vermarktung schriftlich mit Sparcero zu klären. Details und aktuelle offizielle Preise: `docs/market-data-provider-selection.md`.

Hinweis zum Konfigurationsabgleich: Das Repository deklariert jetzt alle elf aktuell deployten Edge Functions explizit mit ihrem Live-`verify_jwt`-Modus. Die sechs internen Worker mit deaktivierter Supabase-JWT-Prüfung validieren weiterhin separat das private Worker-Secret aus Vault. Dies wird automatisiert gegen `supabase/config.toml` und die Worker-Quellen geprüft.

## 5. Datenbank-Migrationshistorie – vor künftigen CLI-Migrationen klären

Am 25.12.2026 wurden das lokale Migrationsverzeichnis des Entwicklungszweigs und die Remote-Migrationshistorie verglichen:

| Prüfung | Ergebnis |
|---|---:|
| SQL-Migrationsdateien im Entwicklungszweig | 48 |
| Einträge in der Remote-Migrationshistorie | 63 |
| Gemeinsame Migrationsnamen (ohne Zeitpräfix) | 47 |
| Nur lokal gefundener Migrationsname | 1 |
| Nur remote gefundene Migrationsnamen | 15 |
| Exakt übereinstimmende Versionspräfixe | 27 |
| Lokale Versionspräfixe ohne exakten Remote-Treffer | 21 |
| Remote-Versionspräfixe ohne exakte lokale Datei | 36 |

Nur die Namensähnlichkeit reicht nicht aus, um festzustellen, ob ein DDL-Schritt bereits angewendet wurde. Die drei zusätzlichen Commits auf `main` enthalten unter anderem die Migrationen für issuer-spezifische Umsatzfreigaben und Bankkennzahlen; die Remote-Historie führt diese unter eigenen Versionsnummern.

**Wichtige Betriebsregel:** Bis zu einer vollständigen Zuordnung von Dateiinhalten, Versionsnummern und Remote-Historie darf kein pauschales `supabase db push`, keine automatische Migration-Reparatur und kein erneutes Anwenden vermeintlich fehlender Migrationen erfolgen. Zuerst muss eine nachvollziehbare Baseline-/Reconciliation-Lösung vorbereitet und geprüft werden. Dieses Audit hat die Live-Datenbank nicht verändert.

Die detaillierte Zuordnung der 48 lokalen SQL-Dateien zu den 63 Remote-Historieneinträgen, einschließlich der 20 abweichenden Versionspräfixe, der fehlenden Namen und des live vorhandenen ISIN-RPCs, steht in docs/migration-reconciliation-audit.md. Die Prüfung hat die Live-Datenbank nicht verändert.

## 6. Noch offene Release-Arbeit

1. **Migrationen final freigeben:** Der Remote-Ledger enthält 67 Einträge; im lokalen Branch liegen jetzt 91 SQL-Dateien. Alle 67 historischen Versionsnummern stimmen überein; 24 lokale Migrationen sind noch ausstehend. Die vier früher fehlenden SQL-Quellen wurden direkt aus den gespeicherten Remote-Statements unter ihren ursprünglichen Versionsnummern wiederhergestellt und zeichengetreu verifiziert. Nächster Schritt ist der lokale Full-Reset-/Migration-Replay und der CLI-Preflight mit supabase migration list --remote sowie supabase db push --dry-run --remote. Kein Hosted-Push oder Migration-Reparatur ohne Prüfung und separate Freigabe.
2. **Bewertung vertiefen:** das erste EPS-Modell mit echten Unternehmensfällen und Plausibilitätschecks prüfen; später Cashflow-/DCF-Modelle nur dort ergänzen, wo Investitionsausgaben, freier Cashflow und Aktienanzahl konsistent verfügbar sind. Sektorgrenzen und Annahmen sichtbar halten.
3. **Datenqualität:** die acht partiellen Dividendenhistorien transparent halten; fehlende Daten nur aus belastbaren Quellen ergänzen; Kurs- und Kapitalmaßnahmenhinweise klar anzeigen.
4. **Reale Nutzungstests:** mindestens eine echte, vom Nutzer exportierte Trade-Republic- und Scalable-Capital-CSV gegen die Parser prüfen; zusätzlich Browser-Klick-/Touch- und Kalender-Smoke-Tests durchführen.
5. **Recht und Transparenz:** vollständige Datenschutzinformationen, Impressum und verständliche Datenquellen-/Risikohinweise für die konkrete Betreiber- und Nutzungssituation fertigstellen. Der aktuelle Footer-Hinweis „Keine Anlageberatung“ ersetzt diese Seiten nicht.
6. **Release-Prozess:** nach Freigabe der Migrationen und End-to-End-Tests PR aktualisieren, Änderungen mit `main` abgleichen, finalen CI-Lauf durchführen und erst nach ausdrücklicher Freigabe in Production veröffentlichen.

## 7. Letzte technische Verifikation – 25. Dezember 2026

- Validierter Code-Stand: `247bd559e3794f943223c1acf3e24fcad50e602f`.
- Fair-Value-Modul ist in der Unternehmensanalyse integriert. Es verwendet nach Möglichkeit den exakt zum KGV-Suchdatensatz passenden SEC-Jahres-EPS-Rohwert (Fact-Tag, Berichtsende, Jahresdauer 350–380 Tage und Währung); die Kurs/KGV-Rückrechnung bleibt ein offengelegter Fallback.
- REITs, alle laut SEC-Branche als Banken klassifizierten Unternehmen, separat modellierte Finanzunternehmen FITB/GS/RF sowie fehlende oder nicht positive EPS-/Kursdaten erhalten keine allgemeine EPS-Bewertung.
- Die SEC-Share-Count-Tags sind im Importer ergänzt und in der Analyse-API vorbereitet. Diese Backend-Änderungen sind **nur im Git-Branch**: Es gab weder Edge-Function-Deployment noch Reimport/Backfill. Die Analyse-API reicht Rohfakten für EPS, Cashflow, CAPEX, Aktienanzahl, Cash und ausgewählte Schulden-Tags als `valuation_facts` durch; daraus wird ausdrücklich noch kein DCF-Wert berechnet.
- Live-Datenabdeckung vor diesem möglichen Backfill: operativer Cashflow 199/200, CAPEX 149/200, beide Datenarten 148/200, geeignete Aktienanzahl-Facts 0/200. Ein belastbarer DCF je Aktie bleibt deshalb offen.
- Migrationszuordnung und ISIN-RPC-Sonderfall sind in `docs/migration-reconciliation-audit.md` dokumentiert. Live-Datenbank und Migration-History blieben unverändert.
- GitHub Actions auf dem Code-Stand: **93 Tests bestanden, 0 fehlgeschlagen** (Run 51777504841).
- Vercel-Preview: READY, https://dividendenpilot-518138wni-dividendenpilot1.vercel.app.
- PR #1 bleibt offen und ungemergt. `main`, Production und die Live-Supabase-Datenbank wurden nicht verändert. Keine kostenpflichtigen Dienste oder Upgrades wurden gebucht.

## 8. Zeitrahmen – Planungsannahme

- **Öffentliche Beta mit aktuellem Funktionsumfang:** ungefähr 2–3 fokussierte Arbeitswochen, sobald die Migrationshistorie sicher reconciled ist und die End-to-End-/Rechtsprüfung abgeschlossen werden kann. Das bedeutet bewusst: 200 US-Aktien, Teilabdeckung beim Dividendenkalender, lokaler Depotimport, keine Konten und keine Cloud-Synchronisierung.
- **Erste ausgereifte Version mit eigenständiger Fair-Value-Bewertung:** eher 4–6 fokussierte Arbeitswochen ab jetzt, abhängig davon, wie tief die Bewertungsmodelle und ihre Datenabdeckung gehen sollen.
- **Späterer Plattformumfang mit Nutzerkonten, Synchronisierung, breiterem Aktien-/ETF-Universum und Monetarisierung:** separates Folgeprojekt über mehrere weitere Iterationen; nicht Teil der obigen Beta-Schätzung.

Das sind Planungsbereiche, keine Zusage eines bestimmten Veröffentlichungstags. Die größte vermeidbare Verzögerung wäre eine unklare Datenbank-Migrationshistorie oder ein lizenzrechtlich nicht abgedeckter Kursdatenbetrieb. Dieses Dokument ist eine Arbeitsgrundlage und keine Veröffentlichungsgenehmigung.

## 8. Ergänzende Prüfung und Quellabgleich · 25. Dezember 2026

- Der aktuelle Feature-Branch erzwingt die verifizierte 200er-MVP-Zuordnung für **jeden** öffentlichen Aufruf der Analyse-Edge-Function serverseitig. Ein Client-Flag kann diese Grenze nicht mehr aufheben.
- Die drei SQL-Quellen für issuer-spezifische Umsatzfreigaben und Bankkennzahlen, die zuvor nur auf `main` lagen, wurden bytegenau in den Feature-Branch übernommen. Zwei weitere vorbereitete Migrationen beheben Bankquartals-Duplikate und begrenzen die öffentliche Legacy-Aktiensuche. Keine dieser Migrationen wurde auf Produktion ausgeführt.
- Zusätzliche Regressionstests decken die serverseitige Analysegrenze, die öffentliche Legacy-Suche und die Bankquartals-Deduplizierung ab.
- Die Live-Prüfung bestätigt 200/200 positive und höchstens sieben Tage alte MVP-Kurse.
- GitHub Actions auf Branch-HEAD `5e003a69771be8da144c2475616c15658cb1b0e5`: **97 Tests bestanden, 0 fehlgeschlagen** (Run [51789700221](https://github.com/Dividendenpilot/dividendenpilot/actions/runs/51789700221)). Vercel-Preview für diesen Commit: READY, https://dividendenpilot-hbdmrcbr8-dividendenpilot1.vercel.app.
- Die read-only Simulation der Bankkennzahlen-Auswahl ergibt 1.174 eindeutige KPI-Quartale; 202 Quartale mit Nettozinsertrag und zinsunabhängigen Erträgen sind vollständig paarbar.
- Die drei Entwürfe für Einzelarbeiten am Kalender-/Bank- und Daten-Scope wurden in den Haupt-PR konsolidiert; der ältere redundante Kalender-PR wurde geschlossen.
- **Freigabesperren bleiben bestehen:** Keine Migration auf Produktion, kein Edge-Function-Deployment, kein Merge nach `main`, keine Production-Promotion und kein kostenpflichtiges Upgrade ohne gesonderte Freigabe.


### Lizenzstatus der US-Kursdaten · aktualisiert am 28.12.2026

Die aktuellen offiziellen Sparcero-Bedingungen definieren ein „small project“ als Projekt einer einzelnen Person (nicht einer Firma) mit weniger als 500 USD Monatsumsatz. Diese Bedingungen sind kumulativ; ein kostenpflichtiger Personal-Tarif hebt die Grenze nicht auf. Für kommerzielle Client-Anzeige nennt die Preisseite Commercial Starter ab 49 USD/Monat, Growth ab 99 USD/Monat und Enterprise ab 199 USD/Monat. Die konkrete deutsche Betreiber-/Rechtsform wurde noch nicht schriftlich durch Sparcero bestätigt und bleibt deshalb ein Release-Gate. Kein Tarifupgrade wurde gebucht. Die EU-/UK-MiFID-II-Lizenz ist separat und ändert die US-IEX-Bedingungen nicht.

Die Website enthält bereits die sichtbare Sparcero-Attribution sowie den IEX-Hinweis mit Link auf die Historical Data Terms; beide Hinweise sind durch `tests/market-data-attribution.test.mjs` geschützt. IEX bleibt ein einzelner Handelsplatzfeed, kein konsolidierter US-Marktfeed; historische Tageskurse sind unadjustiert. Read-only geprüft: 200/200 verifizierte MVP-Wertpapiere haben einen Kurs innerhalb der letzten sieben Tage; jüngster gespeicherter Kursstand 24.12.2026. Die technische Einstellung `external_display_authorized` ersetzt keine vertragliche Berechtigungsprüfung. Details und offizielle Links: `docs/market-data-provider-selection.md`.


## 6. Aktueller Live-Betriebscheck der Kursdaten · 25.12.2026

Die aktuellen Kursdaten und Market-Data-Importjobs wurden read-only geprüft:

- 200 aktive, verifizierte US-IEX-MVP-Listings aus 200 unterschiedlichen Unternehmen; alle 200 besitzen mindestens einen Kursdatensatz.
- 50.400 Tageskurszeilen vom 22.12.2025 bis einschließlich 23.12.2026. Für alle 200 Wertpapiere ist 23.12.2026 der aktuellste gespeicherte Handelstag.
- Alle 50.400 Zeilen sind mit der tatsächlichen Provider-Kennung sparcero_iex gekennzeichnet und in USD gespeichert. Es gibt keine fehlenden, nulligen oder nicht-positiven Schlusskurse.
- 600/600 bisherige IEX-Importaufträge stehen auf succeeded; kein Auftrag enthält eine Fehlermeldung. Der letzte Joblauf wurde am 24.12.2026 um 18:04 UTC abgeschlossen und war bis zum 23.12.2026 terminiert.
- Die Provider-Konfiguration für sparcero_iex ist in der Datenbank enabled und external_display_authorized; das ist ein technisches Freigabe-Gate und ersetzt nicht die separate Prüfung der rechtlichen Sparcero-Lizenz.
- Fundamentaldaten: 197/200 current, 3/200 partial (FITB, GS, RF). Dividendenhistorien: 192/200 current, 8/200 partial. Die Teilstatus werden nicht künstlich zu „current“ hochgestuft.

Dieser Abgleich bestätigt den Status der bereits vorhandenen Daten und Aufträge. Es wurde kein Job neu gestartet, keine Kursreihe nachgeladen und kein Datenbankwert verändert.


## 7. Live-Edge-Function-Abgleich · 25.12.2026

Die aktive Live-Funktion get-company-analysis ist Version 28 und hat verify_jwt=false. Der Branch hat dieselbe JWT-Einstellung, kontrolliert aber weiterhin den öffentlichen Supabase-API-Key explizit.

Die read-only Gegenüberstellung der vollständigen Live-Datei mit supabase/functions/get-company-analysis/index.ts im Feature-Branch ergab drei relevante Funktionsunterschiede:

1. **MVP-Grenze:** Live-Version 28 setzt mvpOnly aus dem Anfrageparameter mvp_only === true. Der Preview-Frontendcode sendet diesen Parameter bei Analyse- und Vergleichsanfragen ausdrücklich auf true, sodass normale Preview-Aufrufe auf das MVP begrenzt bleiben. Der Branch entfernt das Vertrauen in den Client-Parameter und setzt mvpOnly serverseitig immer auf true. Diese robuste serverseitige Grenze ist noch nicht live aktiv.
2. **SEC-Rohfakten:** Der Branch liest zusätzlich eine begrenzte Menge von bis zu 200 passenden Rohfakten aus company_facts und gibt sie als valuation_facts zurück. Sie dienen als Evidenz zur Auswahl eines exakt passenden SEC-EPS-Werts; daraus wird weiterhin kein DCF-Wert berechnet. Live-Version 28 liefert dieses Feld noch nicht.
3. **Fair-Value-Fallback in der Preview:** Da die Preview das Live-Edge-Endpoint aufruft, erhält die aktuelle Vorschau valuation_facts noch nicht. renderFairValueModule verwendet deshalb derzeit den transparent beschrifteten Näherungswert aus Kurs/KGV. Nach Freigabe und Deployment der Branch-Funktion kann ein passender SEC-EPS-Rohwert verwendet werden.

Die Regressionstests prüfen im Branch, dass mvpOnly konstant true bleibt und die Eingabe mvp_only nicht mehr ausgewertet wird. Die Code-Differenz wurde vollständig geprüft; übrige Analysepfade sind weitgehend identisch.

**Release-Gate:** Für die vollständige Wirkung müssen die neue Edge-Function-Version und die beiden vorbereiteten SQL-Migrationen getrennt geprüft und ausdrücklich freigegeben werden. Es wurde keine Edge Function deployed. Bis dahin bleibt die Live-Version 28 aktiv; die Preview-Frontend-Seite kann die neuen Backend-Rohfakten noch nicht anzeigen.


## 8. Laufende Dividendenüberwachung und Kalenderabdeckung · 25.12.2026

### SEC-Filing-Scanner

Der SEC-Filing-Scanner hat 200 Unternehmen in der Scan-Warteschlange. Der Status queued bedeutet hier geplante Wiederholung, nicht automatisch Rückstau:

- Alle 200 Jobs wurden am 25.12.2026 zwischen 09:10 und 09:30 UTC fehlerfrei gescannt.
- Alle 200 haben next_attempt_at am 26.12.2026 zwischen 09:10 und 09:30 UTC. Kein Job war zum Prüfzeitpunkt fällig; keiner hatte einen Fehler oder einen erhöhten attempt_count.
- Der aktive Worker ist Live-Version 4 und terminiert erfolgreiche Scans über NEXT_SCAN_HOURS = 24 Stunden. Teilfehler werden nach einer Stunde erneut versucht.
- Der Minuten-Cron war in den letzten 24 Stunden 1.440/1.440 erfolgreich. Dass er bei noch nicht fälligen Jobs 0 Aufträge meldet, entspricht dem vorgesehenen Verhalten.
- In den letzten erfassten Unternehmensunterlagen wurden 11 SEC-Filings gesehen und 0 neue Dividend-Kandidaten erzeugt. Bestehende Kandidaten sind getrennt nach geprüft/importiert/abgelehnt; ungeprüfte Kandidaten werden nicht öffentlich als bestätigte Ausschüttungen übernommen.

### Newswire-Monitor

- Der Fünf-Minuten-Cron ist aktiv und war in den letzten 24 Stunden 288/288 erfolgreich.
- Letzter dokumentierter Feedabruf: HTTP 200, 20 Feed-Einträge, 0 Zuordnungen zu MVP-Unternehmen, 0 neue Kandidaten und kein Fehler.
- Null Treffer bedeuten, dass der letzte Feed-Snapshot keine zuordenbare Dividendenmeldung enthielt; daraus folgt nicht, dass es keine relevanten Unternehmensmeldungen außerhalb dieses Snapshots gibt.

### Bestätigte Dividendenankündigungen

- Die Live-Tabelle enthält 34 bestätigte Zahlungsankündigungen aus 34 Unternehmen.
- 33 Zahlungsdaten liegen nach dem Prüfdatum 25.12.2026; das nächste bestätigte Zahlungsdatum ist 31.12.2026, der letzte hinterlegte Termin 11.03.2027.
- Vier Datensätze enthalten ein Ex-Datum; drei Ex-Daten liegen nach dem Prüfdatum, das nächste am 08.01.2027.
- Das ist eine Teilabdeckung des 200-Unternehmen-MVP und kein vollständiger Dividendenkalender. Nicht bestätigte oder fehlende Zahlungstage werden nicht geschätzt.

Der Status wurde ausschließlich lesend geprüft. Keine Scan-Jobs, Worker, Cron-Einträge, Kandidaten oder Ankündigungen wurden verändert.

## 9. Einsteiger-Erlebnis und verständliche Produktführung · 25.12.2026

Der Feature-Branch wurde auf neue Besucher ausgerichtet, ohne erfahrene Nutzer durch einen verpflichtenden Assistenten oder zusätzliche Registrierungsschritte auszubremsen.

Umgesetzt:
- Ein dreistufiger Schnellstart direkt nach dem Hero: Ziel ausprobieren, Unternehmen verstehen, Zahlungstage/Depotkalender verfolgen.
- Der Dividendenrechner erklärt Depotwert, angenommene Rendite, Sparrate, Bruttoziel, Steuerannahme und seine Ergebnisfelder in Alltagssprache.
- Die Ergebniskennzahl heißt ausdrücklich „Geschätzte Brutto-Ausschüttung / Monat“ statt so zu klingen, als sei das eine tatsächlich erhaltene Dividende.
- Die Modellgrenzen benennen jetzt auch ausdrücklich die konstant angenommene Dividendenrendite und das mögliche Steigen/Fallen von Kursen und Ausschüttungen.
- Ein „Zurück zu den Beispielwerten“-Button setzt die sechs Eingaben auf den Startfall zurück.
- Die Aktiensuche benennt transparent das Startuniversum von derzeit 200 überwiegend US-amerikanischen Aktien und bietet Ein-Klick-Beispielsuchen für Microsoft, VICI und Coca-Cola. Beispielklicks setzen vorherige Filter zurück, sodass sie nicht zufällig leere Trefferlisten erzeugen.
- Ausklappbare Erklärungen erläutern annualisierte Dividendenrendite, KGV, EPS, TTM, Ex-Tag, Zahltag sowie FFO/AFFO und weisen auf die Risiken auffällig hoher Renditen und auf fehlende Daten hin.
- Der öffentliche Kalender weist sichtbar auf seine Teilabdeckung hin und erklärt, dass ein leerer Kalendertag weder Null-Dividende noch fehlenden Anspruch bedeutet.
- Der lokale CSV-Import ist als Drei-Schritte-Vorschau-/Bestätigungsprozess erklärt; manuelle Bestandskorrekturen und die nicht verschlüsselte Backup-Datei werden ebenfalls erläutert.
- Die CSV-Hilfe verlinkt direkt auf das offizielle Trade-Republic-Transaktionsexport-Video und die Scalable-Capital-CSV-Exporthilfe. PDF-Kontoauszüge werden ausdrücklich von CSV-Transaktionsdateien unterschieden; die Scalable-Menüfolge wird nicht als dauerhaft garantiert dargestellt.
- Der Erklärbereich innerhalb der Unternehmensanalyse umfasst nun außerdem KGV/EPS, Datenstatus und branchenspezifische FFO-/AFFO-Kennzahlen.

Die Abnahmekriterien sind in docs/beginner-experience.md festgehalten. Die 28 Einsteiger-Regressionstests ergänzen die bestehenden Frontend-Prüfungen; insgesamt bestanden zuletzt 146/146 Tests (Run 51860902338). Die Testreihe schützt die neue Einstiegsführung, statusklare Datenkarten, sichere Importvorschauen, die offiziellen Broker-Exportlinks, Steuerannahmen und lokale Depotverwaltung.

**Unverändert:** Keine Live-Migration, kein Edge-Function-Deployment, kein Merge nach main, keine Production-Promotion und kein kostenpflichtiges Upgrade wurden ausgeführt.


### Vercel Preview – erneuter READY-Stand · 26.12.2026

Das zuvor am 24.12. gemeldete kostenlose Tageskontingent-Limit hatte sich beim nächsten erfolgreichen Branch-Build nicht mehr ausgewirkt. Vercel meldete am 25.12. um 22:58 UTC eine READY-Preview aus Commit `0e33c3b81dbee71444eaeefdf2ae9ee511d835c5`: https://dividendenpilot-git-improve-analysis-pe-3113a5-dividendenpilot1.vercel.app. Damit sind die bis zu diesem Commit umgesetzten CSV-/Backup-Guards, Broker-Hilfelinks, manuelle Portfolio-Invalidierungen und Einsteigerverbesserungen auch in einer aktuellen Vorschau enthalten. Das vorherige HTTP-402-Ereignis bleibt als temporäre Kontingentgrenze dokumentiert; es wurde weder ein Tarif geändert noch ein Upgrade gebucht.

## 10. Letzte Schutzmaßnahmen für CSV-/Backup-Import und Rechner · 25.12.2026

### Asynchrone Importvorschauen

Bei lokaler CSV-Analyse und Backup-Prüfung werden Dateien asynchron über file.text() gelesen. Ein Datei- oder Brokerwechsel während dieses Lesevorgangs könnte andernfalls dazu führen, dass eine verspätete Analyse noch eine veraltete Vorschau anzeigt und bestätigt werden kann.

Der aktuelle Branch sichert diese Abläufe mit Request-IDs und Identitätsvergleich des tatsächlichen File-Objekts:

- Vor erneuter CSV-Analyse wird eine alte Vorschau entfernt und die Bestätigung deaktiviert.
- Nach dem asynchronen Lesevorgang wird geprüft, ob Request-ID, File-Objekt und Broker-Auswahl noch identisch sind. Andernfalls wird das Ergebnis verworfen.
- Datei- oder Brokerwechsel invalidieren die laufende Analyse; eine verspätete Promise-Antwort darf den Zustand nicht wiederherstellen.
- Beim Backup gilt derselbe Request-ID- und File-Objekt-Schutz. Eine neue Prüfung blendet die alte Vorschau vor dem Lesen aus.
- CSV-Import und Backup-Wiederherstellung entwerten jeweils die Vorschau des anderen Importwegs erst nach erfolgreichem lokalem Speichern. Bei einem fehlgeschlagenen Speichervorgang bleibt die bisherige Vorschau bestehen.
- Das manuelle Löschen des lokalen Portfolios invalidiert beide offenen/importierenden Vorgänge.
- Manuelle Bestandskorrekturen und das Zurücksetzen einer solchen Korrektur invalidieren eine alte Backup-Vorschau ebenfalls – jeweils erst nach erfolgreichem lokalem Speichern.
- Eine neue CSV-Analyse oder Backup-Prüfung blendet die alte Vorschau vor dem erneuten Datei-Lesen aus; ein Datei-/Brokerwechsel während des asynchronen Lesevorgangs kann keine alte Antwort mehr wieder sichtbar machen.

Die Regressionstests prüfen die Hilfsfunktionen in isolierten Laufzeit-Mocks und zusätzlich die Reihenfolge der asynchronen Guards. Das ersetzt keine echten Broker-Exporttests, deckt aber die identifizierte Klasse von veralteten Vorschauzuständen ab.

### Rechner-Standardwerte und Steuertransparenz

Die Beispielwerte wurden wieder auf die geplanten Startannahmen gestellt:
- 62.000 € aktuelles Depotvermögen
- 4,5 % angenommene Dividendenrendite
- 2.000 € monatliche Sparrate
- 2.000 € monatliches Brutto-Ausschüttungsziel
- 6 % angenommene jährliche Gesamtrendite
- 26,375 % vereinfachte Steuerannahme

Die UI unterscheidet Dividendenrendite von Gesamtrendite und erklärt die Steuerannahme als 25 % Kapitalertragsteuer plus 5,5 % Solidaritätszuschlag auf diese Steuer, ohne Kirchensteuer. Der Sparer-Pauschbetrag wird mit 1.000 € bzw. 2.000 € bei Zusammenveranlagung genannt; er wird im Modell nicht automatisch abgezogen. Auch Freistellungsauftrag, Quellensteuer, Vorabpauschale, Verlustverrechnung und die persönliche steuerliche Situation werden nicht berechnet. Die Eingabe bleibt editierbar.

Die rechtlichen Quellen und Grenzen sind in docs/beginner-experience.md festgehalten. Der Rechnerwert ist eine Szenarioannahme und keine persönliche Steuerberechnung.

### Test- und Preview-Status

Der geprüfte Produkt-/Test-HEAD 0e33c3b81dbee71444eaeefdf2ae9ee511d835c5 wurde mit 146/146 automatisierten Tests erfolgreich geprüft (Run 51860902338). Die Einsteiger-Suite enthält 28 Regressionstests; die Portfolio-/Import-Suite 41 Tests. Die aktuelle READY-Preview steht auf Commit 0e33c3b81dbee71444eaeefdf2ae9ee511d835c5 und enthält auch die asynchronen CSV-/Backup-Guards, die Validierung manueller Bestandsänderungen und die offiziellen Broker-Hilfelinks. Es wurde kein kostenpflichtiges Vercel-Upgrade angefordert oder gebucht.

**Unverändert:** Keine Live-Supabase-Änderung, keine Migration, kein Edge-Function-Deployment, kein Merge nach main und keine Production-Promotion wurden ausgeführt.

## 11. Weitere Einsteiger- und Barrierefreiheitsverbesserungen

- Die CSV-Hilfe verlinkt auf die offiziellen Brokerinformationen und erklärt den Unterschied zwischen einer Trade-Republic-CSV und einem PDF-Kontoauszug.
- Der persönliche Depotbereich erklärt den ersten Schritt bei leerem Portfolio: CSV-Vorschau oder manuelle Bestandserfassung.
- Für Nutzer mit aktivierter Betriebssystemoption „Bewegung reduzieren“ werden Animationen und smooth scrolling abgeschaltet.
- Die lokale Browser-Speicherung wird ausdrücklich als nicht zusätzlich verschlüsselt gekennzeichnet.


## 12. Suchanfragen bei schnellen Filteränderungen

Bei der Aktienfinder-Suche werden Filteränderungen automatisch als neue Anfrage gestartet. Wenn während einer laufenden Suche ein Nutzer einen ungültigen KGV-Bereich einstellt oder alle Suchfelder leert, wird die ältere Anfrage durch eine Request-ID korrekt entwertet. Vor der Korrektur konnte jedoch ein UI-Zustandsfehler auftreten: Die alte Anfrage hatte den Suchknopf deaktiviert; die neue Anfrage endete vor dem `try/finally`-Block und stellte den Knopf nicht wieder her. Weil die ältere Anfrage inzwischen veraltet war, durfte auch deren `finally` den Zustand nicht mehr ändern. Der Suchknopf blieb dann dauerhaft deaktiviert.

Die Suchfunktion besitzt deshalb jetzt eine Request-ID-gebundene Wiederherstellung des Knopfzustands. Sowohl die beiden frühen Validierungs-/Leerlaufpfade als auch der reguläre Abschluss verwenden dieselbe Funktion. Alte Anfragen können weiterhin keine Ergebnisse überschreiben oder den Zustand der neueren Anfrage verändern.

`tests/search-concurrency.test.mjs` simuliert drei Abläufe mit tatsächlich noch offenen Promises: (1) ungültiger KGV-Bereich während einer laufenden Suche, (2) leere Folgeanfrage während einer laufenden Suche und (3) Abwahl eines Unternehmens, während zwei Unternehmensanalysen für einen Vergleich noch geladen werden. Im dritten Fall werden die alten Antworten bewusst verspätet zurückgegeben; sie dürfen die Ergebnisfläche der inzwischen geänderten Auswahl nicht mehr füllen.

Bei jeder tatsächlichen Änderung der Vergleichsauswahl wird die laufende Vergleichsanfrage über eine neue Request-ID entwertet und die alte Lade-/Ergebnisfläche geleert. Das gilt auch für den Button „Filter zurücksetzen“, der die gesamte Vergleichsauswahl aufhebt. Ein alter `Promise.all`-Abschluss kann damit keinen Vergleich für eine nicht mehr aktuelle Auswahl anzeigen. Der zusätzliche Reset-Test prüft den vollständigen Auswahlwechsel von zwei Unternehmen auf null, bevor die alten Antworten eintreffen.


## 13. Aktueller Supabase-Sicherheits- und Live/Branch-Abgleich · 26.12.2026

Das Supabase-Projekt ist beim letzten Read-only-Check `ACTIVE_HEALTHY` (PostgreSQL 17, Region `eu-west-1`). Die Datenbank-Linterprüfung meldet weiterhin:
- 11 `SECURITY DEFINER`-Funktionen, die für `anon` ausführbar sind, sowie dieselben 11 Funktionen für `authenticated`.
- Zwei Erweiterungen im Schema `public`: `pg_net` und `pg_trgm`.

Diese Lintermeldungen sind zunächst Prüfhinweise und keine pauschale Aufforderung, alle Rechte zu entziehen. Die drei vom aktuellen Frontend verwendeten RPCs (`get_mvp_search_filter_options`, `search_mvp_securities_with_valuation_filters_v4`, `list_mvp_securities`) sind für die registrierungsfreie öffentliche Suche erforderlich. Ein undifferenziertes Revoking würde die Website brechen. Vor einer späteren Live-Änderung müssen die elf RPCs einzeln nach aktuellem Frontend-/Edge-Function-Verbrauch klassifiziert und die veralteten öffentlichen Funktionssignaturen in einer vorbereiteten Migration gezielt eingeschränkt werden. Es wurde in diesem Arbeitsschritt keine SQL-Änderung an Live-Supabase vorgenommen.

Ein weiterhin wichtiger Release-Unterschied bleibt bestehen: Die Branch-Version von `get-company-analysis` erzwingt `mvpOnly = true` serverseitig und liefert `valuation_facts` sowie `bank_metrics`. Die Live-Edge-Function steht noch auf Version 28, liest hingegen `mvp_only` aus dem öffentlichen Request-Body und enthält diese beiden Branch-Datenfelder nicht. Die Branch-Fassung darf erst nach gesonderter Freigabe und Prüfung als Edge-Function-Release live geschaltet werden; bis dahin können Preview- und Live-Analyseergebnisse voneinander abweichen.

**Release-Grenzen bleiben unverändert:** keine Live-Migration, kein Edge-Function-Deployment, kein Merge nach `main`, keine Production-Promotion und kein kostenpflichtiges Upgrade.


## 14. Regressionstests für den öffentlichen Analyse-Endpunkt · 26.12.2026

Die Branch-Version von `get-company-analysis` erzwingt die Begrenzung auf das kuratierte 200-Aktien-MVP serverseitig. Der Request-Body liefert nur Ticker, Börsenplatz und die Option für IEX-Tagesdaten; ein vom Client gesetztes `mvp_only`-Feld kann diese Grenze nicht ausschalten. Vor der Datenanalyse wird für den angefragten Titel eine aktive Zuordnung in `provider_symbols` verlangt: Provider `sparcero_iex`, passende `security_id`, `active = true` und `mapping_status = verified`. Ohne diese Zuordnung verweigert die Funktion die Analyse.

Die Allowlist der öffentlichen Client-Schlüssel akzeptiert die Projekt-Publishable-Keys und – solange noch hinterlegt – den Legacy-Anon-Key, nicht jedoch den Service-Role-Key. Der privilegierte Schlüssel bleibt ausschließlich serverseitig.

`tests/company-analysis-security.test.mjs` prüft diese drei Grenzen direkt gegen die tatsächliche Branch-Quelldatei. Damit wird ein späteres versehentliches Zurückkehren zur clientsteuerbaren MVP-Begrenzung früh erkannt. Die Tests bestätigen den Branch-Code; sie ändern oder deployen ausdrücklich nicht die noch ältere Live-Edge-Function Version 28.


## 14. Zusätzliche bestätigte Dividendendeklaration · 26.12.2026

Eine weitere Dividendendeklaration wurde gegen die offizielle Investor-Relations-Mitteilung von NIKE geprüft:

- **NKE / NIKE, Inc.** – Ankündigung 19.11.2026, 0,41 USD je Aktie, quartalsweise, Record Date 01.12.2026, Zahlung am 04.01.2027.
- Offizielle Dividendenhistorie (Ex-Tag, Betrag, Frequenz, Zahltag, Record Date, Ankündigung): https://investors.nike.com/stock-info/dividends
- Erklärung vom 19.11.2026 (Betrag, Record Date, Zahltag): https://investors.nike.com/news-events/press-releases/detail/579/nike-inc-declares-0-41-quarterly-dividend
- Die offizielle IR-Dividendenhistorie führt den Ex-Tag 01.12.2026 ausdrücklich auf. Die separate Erklärung bestätigt Betrag, Record Date und Auszahlung; der Ex-Tag wird somit nicht aus dem Record Date abgeleitet.
- Eine read-only Prüfung ergab, dass NKE zu den 200 aktiven, verifizierten MVP-Unternehmen gehört und noch keine Ankündigung in `company_dividend_announcements` vorhanden ist.
- Die vorbereitete, idempotente Seed-Migration liegt auf dem Feature-Branch unter `supabase/migrations/20261226094500_add_nike_january_2027_dividend_announcement.sql`. Ein Regressionstest schützt Quelle, Beträge, bestätigte Daten, verifizierte Provider-Zuordnung und Konfliktverhalten.
- **Release-Grenze:** Die Migration wurde nicht auf Live-Supabase angewendet. Der Live-Kalender bleibt bei 34 Unternehmen / 33 zukünftigen Zahlungszeilen, bis die Migration separat geprüft, freigegeben und ausgeführt wird. Nach erfolgreicher Anwendung wären es 35 Unternehmen / 34 zukünftige Zahlungszeilen.


## 15. Persönlicher Kalender: Währung und Ereignisvalidierung · 26.12.2026

Der persönliche Dividendenkalender gibt bei fehlendem oder ungültigem Währungscode nicht mehr automatisch USD aus. Gültige ISO-4217-Codes werden normalisiert; andernfalls zeigt die Oberfläche den Betrag mit dem Hinweis „Währung unbekannt“. Solche Zahlungen werden in der Währungssummen-Zeile separat gezählt und nicht mit USD oder einer anderen Währung addiert.

Die Berechnung des persönlichen Kalenderwerts schließt außerdem nicht-endliche beziehungsweise nicht-positive Beträge und Ereignisse aus einem anderen Kalenderjahr aus. Sowohl im öffentlichen als auch im persönlichen Kalender müssen Zahlungstermine echte ISO-Kalendertage sein. Die Validierung berücksichtigt Monatslängen und Schaltjahre (z. B. ist der 29.02.1900 ungültig, der 29.02.2000 dagegen gültig).

Die Regressionstests prüfen die Währungsnormalisierung und die Datumsvalidierung direkt gegen die tatsächlichen Frontend-Funktionen. Fehlende Währungen werden nicht stillschweigend als USD dargestellt.

## 16. Kalender-Retry bei temporären API-Ausfällen · 26.12.2026

Der öffentliche Dividendenkalender bietet bei einem Ladefehler nun einen sichtbaren Knopf „Kalender erneut laden“. Er erscheint nur nach einem fehlgeschlagenen Abruf, ist während eines laufenden Abrufs deaktiviert/ausgeblendet und verschwindet nach erfolgreichem Laden wieder. Der Knopf ruft dieselbe request-ID-geschützte Ladefunktion auf wie die Jahresauswahl.

`tests/dividend-calendar.test.mjs` prüft, dass der Knopf bei einem API-Fehler eingeblendet und aktiviert wird, bei einem erfolgreichen Abruf verborgen bleibt und der Klick-Handler mit `loadDividendCalendar` verbunden ist.

Der vollständige Frontend-Regressionslauf ist für Commit `3ade9d4b99af2528dc995a0d97f223daa5a3cf95` mit **159/159 Tests erfolgreich**. Die dazugehörige Vercel-Preview steht auf `READY`.

**Release-Grenzen bleiben unverändert:** kein Merge nach `main`, keine Production-Promotion, keine Live-Supabase-Änderung und kein kostenpflichtiges Upgrade.
## 17. Kalender-Jahresauswahl und UTC-Grenzen · 26.12.2026

Die Jahresauswahl verwendet jetzt `getUTCFullYear()` und damit dieselbe Jahresbasis wie die öffentliche Kalender-Edge-Function. Vorher konnte in der ersten Stunde des neuen Jahres in Mitteleuropa lokal bereits das Folgejahr gelten, während die API wegen UTC noch das Vorjahr verwendete. Dadurch konnte am oberen Rand ein Jahr ausgewählt werden, das der Server noch zurückweist.

Die Auswahl bietet nun das Vorjahr (mindestens 2020), das aktuelle UTC-Jahr und die folgenden fünf Jahre; vorausgewählt bleibt das nächste UTC-Kalenderjahr. `tests/dividend-calendar.test.mjs` simuliert ausdrücklich eine lokale Jahreszahl, die der UTC-Jahreszahl bereits voraus ist, und prüft zusätzlich die Mindestgrenze 2020.

Für den Produkt-/Frontend-Stand `ad7114086569d21a27929629a919d6074342cf67` sind **160/160 Regressionstests erfolgreich**; die Vercel-Preview steht auf `READY`.

**Release-Grenzen bleiben unverändert:** kein Merge nach `main`, keine Production-Promotion, keine Live-Supabase-Änderung und kein kostenpflichtiges Upgrade.

## 18. GitHub-Actions-Runtimes aktualisiert · 26.12.2026

Der Frontend-Validierungsworkflow nutzt jetzt fest gepinnte, aktuelle Node-24-kompatible Releases:
- `actions/checkout@v7.0.1` — Commit `3d3c42e5aac5ba805825da76410c181273ba90b1`.
- `actions/setup-node@v7.2.0` — Commit `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`.

Der Testprozess selbst bleibt ausdrücklich auf Node.js 22 festgelegt. `persist-credentials: false` verhindert, dass der reine Lesetest den Checkout-Token nach dem Abruf im Git-Kontext behält; `package-manager-cache: false` deaktiviert nicht benötigtes automatisches npm-Caching.

Für den PR-Merge-Lauf `51930724450` wurden **160/160 Regressionstests erfolgreich** ausgeführt. Die bisherigen Node-20-Abkündigungswarnungen der alten Action-Versionen traten mit den neuen Runtimes nicht mehr auf. Die Actions-Versionen und ihre Release-Tags wurden vor dem Update gegen die offiziellen GitHub-Repositories geprüft.


## 19. Drei weitere offiziell bestätigte Januar-2027-Zahlungen · 26.12.2026

Die Kalenderabdeckung wurde um drei zusätzliche, offiziell angekündigte Stammaktien-Dividenden erweitert:

- **VICI Properties (VICI):** Ankündigung 03.12.2026; 0,46 USD je Aktie; Ex-Tag und Record Date 16.12.2026; Zahlung 07.01.2027. Primärquellen: [VICI-Dividendenhistorie](https://investors.viciproperties.com/stock-information/dividend-tax-info) und [offizielle Mitteilung vom 03.12.2026](https://investors.viciproperties.com/news-releases/news-release-details/vici-properties-inc-declares-regular-quarterly-dividend-25).
- **Regions Financial (RF):** Ankündigung 14.10.2026; 0,30 USD je Stammaktie; Record Date 01.12.2026; Zahlung 04.01.2027. Ein Ex-Tag wurde in der geprüften Primärmitteilung nicht explizit bestätigt und bleibt deshalb NULL. Quelle: [offizielle Mitteilung](https://ir.regions.com/news-events/press-releases/news-details/2026/Regions-Financial-Corp--Declares-Quarterly-Common-and-Preferred-Stock-Dividends-99c582f64/default.aspx).
- **Fifth Third Bancorp (FITB):** Ankündigung 08.12.2026; 0,42 USD je Stammaktie; Record Date 31.12.2026; Zahlung 15.01.2027. Ein Ex-Tag wurde in der geprüften Primärmitteilung nicht explizit bestätigt und bleibt deshalb NULL. Quelle: [offizielle Mitteilung](https://ir.53.com/news/news-details/2026/Fifth-Third-Bancorp-Announces-Cash-Dividends-8693e4ba1/default.aspx).

Eine read-only Live-Prüfung ergab, dass VICI, RF und FITB aktive, verifizierte NYSE-MVP-Zuordnungen besitzen und für keines dieser Unternehmen bereits ein Dividendenankündigungsdatensatz vorhanden ist. Die Migration `20261226100000_add_confirmed_january_2027_dividend_announcements.sql` filtert zusätzlich auf aktive, verifizierte `sparcero_iex`-Zuordnungen und verwendet `ON CONFLICT DO NOTHING`.

Die drei neuen Seeds ergänzen die zuvor vorbereitete Nike-Zahlung. Zusammen könnten beide Seed-Migrationen den aktuellen Live-Kalender von 34 Unternehmen / 33 zukünftigen Zahlungszeilen auf 38 Unternehmen / 37 zukünftige Zahlungszeilen erweitern. **Die vierte Release-Migration wurde nicht angewendet; Live-Supabase und die öffentliche Website bleiben unverändert.** Der Regressionstest `January 2027 dividend seeds cover VICI, Regions and Fifth Third with only sourced dates` ist Teil des erfolgreichen CI-Laufs 51931141389 (162/162).


## 20. Vollständige Broker-CSV-Fixtures und Dividendenabgrenzung · 26.12.2026

Die Import-Regressionstests enthalten jetzt zwei vollständige, synthetische Exportfixtures entlang der dokumentierten Broker-Spaltenlayouts:

- **Trade Republic:** 23 Spalten; Kauf, Teilverkauf, Cash-Dividende, Kapitalmaßnahme und Zinsbuchung. Erwartet werden zwei Bestandsbuchungen; Dividenden, Zinsen und Kapitalmaßnahme werden nicht als zusätzliche Aktienkäufe gezählt.
- **Scalable Capital:** 14 Spalten; ausgeführter Kauf, ausgeführter Verkauf, offener Auftrag, Aktiensplit und Dividendenbuchung. Nur die beiden ausgeführten Trades verändern den Bestand; offene Aufträge, Dividenden und Kapitalmaßnahmen werden nicht als normale Käufe/Verkäufe verarbeitet.
- Die UI erklärt ausdrücklich, dass sonstige Buchungen einschließlich Cash-Dividenden nicht in die Stückzahlberechnung einfließen. Kapitalmaßnahmen werden separat als noch nicht verrechnet ausgewiesen.
- **Grenze:** Dies sind synthetische Fixtures, die die erwarteten Exportfelder und Importregeln absichern. Sie ersetzen keine Prüfung realer, aktuell aus den jeweiligen Brokerkonten exportierter Dateien.

Der aktuelle Branch-Testlauf `51931572599` ist mit **164/164 Tests erfolgreich**. In der vorangegangenen Testiteration wurden die Zeilenumbrüche der neuen CSV-Fixtures korrigiert; beide Broker-Tests bestehen jetzt.

## 21. Preview-Synchronisierung nach CSV-Hinweisänderung · 26.12.2026

Der Branch enthält seit Commit `79db5263648e1ff69cfefbcc65a45a19a2a74cd4` einen präziseren Hinweis in der CSV-Importvorschau: Cash-Dividenden, Zinsen, Überweisungen und Kartenzahlungen verändern nicht die berechnete Aktien-Stückzahl. Dieser Hinweis ist durch die HTML-/Regressionstests abgesichert.

Die letzte verfügbare READY-Preview ist weiterhin Deployment `dpl_9uRWSwXJG8yiho7qhT1pQntXRQ2a` (Commit `c451315e6523bf29ed4a36e34d37a9ddd5f07f8d`). HTTP 200 wurde bestätigt, aber der ausgelieferte HTML-Inhalt enthält noch den vorherigen Hinweis. Eine Suche nach einem Preview-Deployment für Commit `79db526...` ergab bisher keinen Deployment-Datensatz. Der neueste GitHub-Stand bleibt mit 164/164 Tests grün. Es wurde kein kostenpflichtiger Tarif geändert und keine Production-Version veröffentlicht.

**Abnahmegrenze:** Der neue Hinweis gilt als im Branch implementiert und getestet, aber erst nach einer aktualisierten READY-Preview als ausgeliefert verifiziert. Synthetische Broker-Fixtures sind ebenfalls keine Abnahme echter, aus Nutzerkonten exportierter Dateien.


## 22. Aflac-Ausschüttung für März 2027 · 26.12.2026

Aflac Incorporated (NYSE: AFL) hat am 12.11.2026 die Dividende für das erste Quartal 2027 offiziell erklärt:

- 0,64 USD je Stammaktie, quartalsweise.
- Ex-Tag und Record Date: 17.02.2027.
- Zahltag: 01.03.2027.
- Primärquellen: [offizielle Mitteilung vom 12.11.2026](https://investors.aflac.com/press-releases/press-release-details/2026/Aflac-Incorporated-Announces-4-9-Increase-in-the-First-Quarter-2027-Dividend/default.aspx) und [offizielle Cash-Dividendenhistorie](https://investors.aflac.com/stock/cash-dividend-history/default.aspx).

Eine read-only Live-Prüfung bestätigt AFL als aktive NYSE-Security mit aktiver, verifizierter `sparcero_iex`-Zuordnung. In `company_dividend_announcements` existiert aktuell noch kein Eintrag für AFL. Die idempotente Migration `20261226103000_add_aflac_march_2027_dividend_announcement.sql` liegt auf dem Feature-Branch und verwendet denselben verifizierten Mapping-Guard wie die übrigen Seeds.

Zum damaligen Stand mit AFL waren fünf zusätzliche Unternehmen vorbereitet (39 Unternehmen / 38 zukünftige Zahlungszeilen nach Seed-Anwendung). Anschließend kamen Altria (MO) und BXP hinzu; der aktuelle Gesamtstand ist in Abschnitt 23 und in der Statusübersicht am Dokumentanfang mit 41 Unternehmen / 40 zukünftigen Zahlungszeilen ausgewiesen. **Die Aflac-, MO- und BXP-Migrationen wurden nicht angewendet; Live-Supabase bleibt unverändert.** Der Aflac-Test war im CI-Lauf 51931916626 enthalten (165/165); die späteren MO-/BXP-Tests sind im Lauf 51932068882 enthalten (166/166).


## 23. Altria und BXP: zwei weitere Januar-2027-Dividenden · 26.12.2026

Zwei weitere offizielle Stammaktien-Deklarationen wurden ergänzt:

- **Altria Group (MO):** Ankündigung 16.12.2026; 1,11 USD je Aktie; Ex- und Record Date 28.12.2026; Zahlung 11.01.2027. Quelle: [offizielle Altria-Mitteilung](https://investor.altria.com/press-releases/news-details/2026/Altria-Declares-Regular-Quarterly-Dividend-of-1-11-Per-Share/default.aspx).
- **BXP, Inc. (BXP):** Ankündigung 17.12.2026; 0,70 USD je Aktie; Record Date 31.12.2026; Zahlung 28.01.2027. Die geprüfte Erklärung nennt keinen Ex-Tag; dieser bleibt deshalb NULL. Quelle: [offizielle BXP-Mitteilung](https://investors.bxp.com/news-releases/news-release-details/bxp-declares-regular-quarterly-dividend-16).

Eine read-only Live-Prüfung bestätigt für MO und BXP aktive, verifizierte NYSE-MVP-Zuordnungen und jeweils null vorhandene Dividendendatensätze. Die Seed-Migration `20261226110000_add_confirmed_january_2027_mo_bxp_dividend_announcements.sql` filtert auf aktive, verifizierte `sparcero_iex`-Zuordnungen und nutzt `ON CONFLICT DO NOTHING`.

Die fünf bisherigen und zwei neuen Unternehmen ergeben sieben zusätzliche zukünftige Zahlungstermine: Nach Anwendung aller vier Seed-Migrationen wären es 41 Unternehmen / 40 zukünftige Zahlungszeilen. **Die MO-/BXP-Migration wurde nicht angewendet; Live-Supabase bleibt unverändert.** CI-Lauf 51932068882 enthält den Regressionstest und besteht mit 166/166.

## 24. Vier weitere bestätigte Zahlungen und Caterpillar-Ex-Tag · 26.12.2026

Vier weitere Unternehmen haben die folgenden Zahlungen offiziell erklärt:

- **Best Buy (BBY):** 0,96 USD je Aktie; angekündigt 25.11.2026; Record Date 15.12.2026; Zahlung 05.01.2027. [Offizielle Mitteilung](https://investors.bestbuy.com/News--Events/news/news-details/2026/Best-Buy-Announces-Regular-Quarterly-Cash-Dividend-bf0d2fad5/default.aspx).
- **Medtronic (MDT):** 0,72 USD je Aktie; angekündigt 03.12.2026; Ex- und Record Date 23.12.2026; Zahlung 15.01.2027. [Offizielle Mitteilung](https://news.medtronic.com/2026-12-03-Medtronic-announces-cash-dividend-for-third-quarter-of-fiscal-year-2027) und [offizielle Dividendenhistorie](https://investorrelations.medtronic.com/dividend-history).
- **Lowe's (LOW):** 1,25 USD je Aktie; angekündigt 13.11.2026; Record Date 20.01.2027; Zahlung 03.02.2027. [Offizielle Mitteilung](https://corporate.lowes.com/newsroom/press-releases/lowes-companies-inc-declares-cash-dividend).
- **TJX (TJX):** 0,48 USD je Aktie; angekündigt 08.12.2026; Record Date 11.02.2027; Zahlung 04.03.2027. [Offizielle Mitteilung](https://investor.tjx.com/news-releases/news-release-details/tjx-companies-inc-announces-quarterly-common-stock-dividend-78).

Die geprüften Erklärungen nennen bei BBY, LOW und TJX keine Ex-Tage; diese Felder bleiben bewusst NULL und werden nicht aus Record Dates abgeleitet. Bei Medtronic ist der Ex-Tag 23.12.2026 durch die separate offizielle Dividendenhistorie bestätigt. Eine read-only Live-Prüfung bestätigte für alle vier Unternehmen aktive, verifizierte NYSE-MVP-Zuordnungen und null bestehende Dividendendatensätze. Die Seed-Migration 20261226120000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql verwendet ausschließlich aktive, verifizierte Provider-Zuordnungen und ON CONFLICT DO NOTHING.

Zusätzlich bestätigt Caterpillars offizielle Dividendenhistorie den Ex-Tag 22.01.2027 für die bereits vorhandene Zahlung über 1,63 USD mit Record Date 22.01.2027 und Zahltag 19.02.2027. Die vorhandene Live-Ankündigung hatte bislang ex_date NULL. Die separate Migration 20261226111500_correct_caterpillar_february_2027_ex_date.sql ergänzt nur diesen exakten Datensatz und nur dann, wenn der Ex-Tag vom bestätigten Datum abweicht. Sie erzeugt keinen neuen Dividendeneintrag.

Der aktuelle CI-Lauf 51958819268 besteht mit 191/191 Tests. Alle sechs Seed-Migrationen und die Caterpillar-Korrektur bleiben unangewendet; Live-Supabase ist unverändert. Nach Anwendung aller sechs Seed-Migrationen würden 52 Unternehmen / 51 zukünftige Zahlungszeilen vorliegen.


## 26. Kontrollierter Supabase-Rollout · 26.12.2026

Das neue Runbook `docs/release-rollout-runbook.md` dokumentiert die spätere Veröffentlichung der neun vorbereiteten SQL-Migrationen und das anschließende gezielte Deployment der einzelnen Analyse-Edge-Function. Es enthält:
- eine ausschließlich lesende Vorprüfung mit `supabase migration list --remote` und `supabase db push --dry-run --remote`;
- die Erwartung von exakt neun ausstehenden Migrationen und 72 Versionen nach dem Rollout;
- die Reihenfolge Datenbank zuerst, dann `get-company-analysis`;
- Postchecks für Bank-View-Rechte, MVP-Suche, serverseitige MVP-Begrenzung, `valuation_facts` und die elf Dividendenseeds;
- Stopp- und Rückfallregeln.

**Freigabegrenze:** Das Runbook wurde nur dokumentiert. Kein Hosted-Befehl, keine Migration und kein Edge-Function-Deployment wurde ausgeführt. Live-Supabase bleibt unverändert.


## 27. DOM-sicheres Leeren des persönlichen Kalenders · 26.12.2026

Der persönliche Dividendenkalender entfernt seinen Inhalt nun durchgängig mit `replaceChildren()`; die letzte leere `innerHTML = ""`-Zuweisung wurde entfernt. Es wurden zuvor keine dynamischen Daten in diese Zuweisung geschrieben; die Änderung vereinheitlicht den DOM-Umgang und vermeidet HTML-String-APIs im Renderer.

Ein Regressionstest in `tests/portfolio-import.test.mjs` prüft, dass der persönliche Kalender-Renderer `grid.replaceChildren()` verwendet und keine `innerHTML`-Zuweisung enthält. Ergebnis: CI-Lauf 51934478169 mit **173/173 Tests erfolgreich**.

Die aktuell veröffentlichte READY-Preview enthält diesen letzten Cleanup noch nicht; die Preview muss vor einer Browserabnahme auf den aktuellen Branch-HEAD aktualisiert werden. Es wurde kein Production-Deployment ausgelöst.


## 28. Live-Such-RPC und öffentlicher MVP-Scope · 26.12.2026

Ein read-only Sicherheits- und API-Audit des Live-Supabase-Projekts hat eine echte, aber eng begrenzte Scope-Lücke bestätigt:

- Live liegen **10.333 aktive Wertpapiere** aus **7.938 Unternehmen** vor. Davon gehören genau **200 Wertpapiere/Unternehmen** durch ein aktives, verifiziertes `sparcero_iex`-Mapping zum kuratierten MVP; **10.133 aktive Wertpapiere** liegen außerhalb.
- Die alte öffentlich ausführbare RPC `public.search_securities(search_text, result_limit)` ist live noch nicht auf verifizierte MVP-Mappings begrenzt. Sie nutzt einen leeren `search_path`, begrenzt den Suchtext auf 80 Zeichen und die Ausgabe auf 50 Treffer, enthält aber noch keinen Join/Existenzfilter auf `provider_symbols`.
- Read-only Vergleich mit `search_securities('a', 50)`: **48 von 50 Ergebnissen außerhalb des MVP**. Die neuere `search_mvp_securities('a', 50)` lieferte **0 von 50 Ergebnissen außerhalb des MVP**.
- Die Website verwendet bereits `search_mvp_securities_with_valuation_filters_v4` für die Aktienfinder-Suche und `list_mvp_securities` für den Depotabgleich. Die aktuelle Oberfläche ist daher schon auf die MVP-RPCs umgestellt; die Legacy-RPC bleibt jedoch für externe öffentliche API-Aufrufer erreichbar. Die Live-Signatur wurde gegen die vorbereitete Migration geprüft: identische Argumente (`search_text text`, `result_limit integer`) und identische `TABLE`-Rückgabe mit neun Feldern; `STABLE SECURITY DEFINER` und leerer `search_path` bleiben erhalten. Die read-only ACL-Abfrage vom 27.12.2026 zeigt direkte `EXECUTE`-Rechte für `anon`, `authenticated`, `service_role` und den Funktions-Owner `postgres`; ein `PUBLIC`-Eintrag ist nicht vorhanden. Die vorbereitete Migration widerruft zusätzlich pauschale `PUBLIC`-Ausführung und vergibt `EXECUTE` explizit an `anon` und `authenticated`; bestehende privilegierte Owner-/Server-Rechte bleiben unberührt. Die Migration ändert damit nur Ergebnisscope und dokumentiert die vorgesehene PostgREST-Erreichbarkeit explizit.
- Direkte `SELECT`-Rechte auf alle **40 Relationen** des `public`-Schemas sind für `anon` und `authenticated` vollständig entzogen. Die bestätigte Lücke betrifft die bewusst veröffentlichte Wertpapier-Metadaten-RPC, nicht den direkten Tabellenzugriff.
- Supabase Security Advisor: 25 RLS-Tabellen ohne Policies (Default-Deny zusammen mit entzogenen Tabellenrechten), zwei Extensions im `public`-Schema (Warnung), 11 für `anon`/`authenticated` ausführbare `SECURITY DEFINER`-RPCs (10 bereits MVP-gefiltert, eine Legacy-RPC noch nicht). Performance Advisor meldet sieben derzeit ungenutzte Indizes als INFO; Health Advisor meldet keine Befunde.

**Release-Blocker:** Die vorbereitete Migration `20261225130000_scope_public_security_search_to_verified_mvp.sql` muss vor einer breiten öffentlichen Freigabe angewendet und mit 0/50 Nicht-MVP-Treffern nachgeprüft werden. Sie ist Teil der neun vorbereiteten Release-Migrationen und wurde nicht ausgeführt. Live-Supabase und Production sind unverändert.


## 29. Merge-Synchronisierung: drei doppelte SQL-Migrationsdateien auf `main` · 26.12.2026

Der aktuelle Feature-Branch liegt drei Commits hinter `main`. Zusätzlich weist GitHub für PR #1 **660 Commits, 132 geänderte Dateien, 21.234 Ergänzungen und 109 Löschungen** aus; der Compare-Status lautet `diverged` mit 660 Commits ahead und drei behind. Das ist technisch mergefähig, aber ein sehr großer Review- und Integrationsumfang. Vor einer Freigabe sollte die Arbeit in fachliche Review-Pakete konsolidiert oder in kleinere PRs getrennt werden; ich habe keine Branch-Neuanlage, Umstrukturierung oder Zusammenführung ausgeführt.

Die 132 geänderten Dateien verteilen sich auf:
- 72 SQL-Migrationen (63 historische Remote-Versionen, neun vorbereitete Release-Dateien),
- 9 Supabase-Edge-Functions,
- 24 Regressionstestdateien,
- 17 Projektdokumente,
- 7 archivierte historische Migrationstexte außerhalb des ausführbaren Migrationsordners,
- je eine GitHub-Workflowdatei, die Frontenddatei index.html und supabase/config.toml.

Für einen späteren Review bietet sich eine Trennung nach Datenbank-/Migrationsbasis, Edge-Functions/SEC-Datenpfad, Dividendenkalender/Seeds, Frontend/Portfolio-UX und begleitenden Tests/Dokumentation an. Diese Gruppierung ist eine Vorbereitung, keine bereits erfolgte PR-Aufteilung.

Die drei zusätzlichen SQL-Dateien auf `main` haben jeweils denselben Blob-SHA wie eine ältere, bereits in der Live-Remote-Migrationshistorie enthaltene Version im Feature-Branch:

| Neue Datei auf `main` | Bereits angewendete Live-Version im Feature-Branch | Identischer Blob-SHA |
|---|---|---|
| `20261224103000_add_verified_revenue_tag_approvals.sql` | `20261224100446_add_verified_revenue_tag_approvals.sql` | `76dbc120a4f97d4d06a6966394b10f84609110b2` |
| `20261224110000_add_bank_metric_history.sql` | `20261224101951_add_bank_metric_history.sql` | `a62daa4d7020fe6c5db9ab32a80f0e479a879324` |
| `20261224111500_bank_metric_history_quarter_only.sql` | `20261224102325_bank_metric_history_quarter_only.sql` | `56ad6e6a6a182fe14f85a994f772c8988b0817e7` |

Die read-only Remote-Migrationshistorie enthält ausschließlich die drei älteren Versionsnummern; die drei späteren Dateiversionen sind nicht registriert. Die zugrunde liegenden Tabellen und Views existieren bereits. Die beiden Approval-Dateien nutzen `ON CONFLICT DO UPDATE SET approved_at = now()`; ihre erneute Ausführung würde die Freigabezeitstempel ohne fachliche Änderung auffrischen. Die Quartalsmigration ersetzt die bereits gleiche View-Definition erneut.

**Merge-Blocker:** Vor einem späteren Sync/Merge mit `main` müssen diese drei Dateiversionen aus dem ausführbaren Release-Bestand reconciled werden. Ein Merge ohne Bereinigung würde drei zusätzliche, doppelte Pending-Versionen erzeugen und den erwarteten Dry Run von neun auf zwölf Dateien erhöhen. Nicht ausführen, nicht per `migration repair` registrieren und nicht unbesehen pushen. Die drei älteren Remote-Versionen bleiben kanonisch. Der aktuelle Branch enthält weiterhin 72 SQL-Dateien (63 Remote-Versionen + neun bewusst vorbereitete Release-Dateien), und der Live-Migrationsledger ist unverändert.

Der zusätzliche Regressionstest in `tests/release-rollout-runbook.test.mjs` schützt diese Warnung. CI-Lauf 51958819268 besteht mit **191/191 Tests** plus Deno-Typecheck. Es wurde kein Merge, keine Migration und keine Änderung an `main` ausgeführt.


## 30. SEC-Jahres-EPS separat abrufen · 26.12.2026

Ein read-only Audit der 200 aktiven, verifizierten MVP-Unternehmen zeigte, dass allgemeine SEC-Fakten ein gemeinsames 200er-Limit mit Cashflow-, CapEx-, Schulden- und Aktienanzahl-Daten teilten. Dadurch konnten passende EPS-Jahreswerte bei datenreichen Unternehmen aus der API-Antwort verdrängt werden.

Der Feature-Branch trennt EPS jetzt in eine eigene Abfrage:
- Allgemeine Rohfakten behalten ihr Limit von 200; EPS-Tags wurden aus dieser Abfrage entfernt.
- Separate Abfrage für vier SEC-EPS-Tags; exakte Aktienwährung `security.currency + '/shares'`; `period_start` und `fact_value` müssen vorhanden sein; `filed` und `period_end` müssen im 548-Tage-Fenster liegen; maximal 50 Zeilen.
- Live-Audit: 4.990 passende EPS-Fakten über den MVP; maximal 36 je Unternehmen. Die KGV-Such-RPC und die mit identischen Filtern ausgewählten Jahreswerte stimmen bei allen 195 Unternehmen mit frischem Jahres-EPS **ohne Abweichung** überein; 183 davon besitzen ein positives EPS.
- Fair Value matcht weiterhin Fact-Tag, Jahresperiodenende, Währung und Jahresdauer; Quartalswerte, Fremdwährungen, fehlende oder nicht positive Werte werden nicht als SEC-Jahres-EPS verwendet. Der gerundete Kurs/KGV-Fallback bleibt explizit als Näherung bezeichnet.

**Beispiele aus dem Live-Schema:** AAPL verwässertes EPS 8,98 USD, Geschäftsjahr bis 26.09.2026, 10-K vom 03.11.2026; MSFT verwässertes EPS 17,95 USD, Geschäftsjahr bis 30.06.2026, 10-K vom 29.07.2026.

**Noch nicht live:** Supabase `get-company-analysis` bleibt Version 28. Die neue getrennte EPS-Abfrage liegt nur im Feature-Branch; es wurde keine Edge Function deployed. CI-Lauf 51958819268 besteht mit **191/191 Node-Tests** und erfolgreichem Deno-Typecheck.


## 31. Deno-Typecheck für die Analyse-Edge-Function · 26.12.2026

Die bisherige CI führte Node-Regressionstests aus, prüfte die Supabase-Edge-Function aber nicht mit dem zugehörigen TypeScript-Compiler. Der Workflow ist jetzt ergänzt:
- Deno 2.9.9 wird über `denoland/setup-deno@v2.0.5` (fest gepinnter Commit-SHA) eingerichtet.
- Vor den Node-Tests läuft `deno check supabase/functions/get-company-analysis/index.ts`.
- Ein erster Versuch mit `--all` scheiterte ausschließlich an fehlenden WebAuthn-DOM-Typen in der transitiven Fremdabhängigkeit `@supabase/auth-js`; der lokale Code selbst war nicht die Fehlerquelle. Deshalb prüft CI den lokalen Edge-Function-Einstiegspunkt ohne das rekursive Typprüfen aller Remote-Abhängigkeiten.
- Der fokussierte Deno-Check ist erfolgreich; GitHub Actions Run 51958819268 besteht mit **191/191 Node-Regressionstests** und abgeschlossenem Deno-Typecheck.

Damit ist der Branch-Code technisch geprüft. Die Live-Edge-Function bleibt Version 28; es wurde weiterhin kein Supabase-Deployment ausgeführt.

- **Nachtrag AMT (27.12.2026):** American Tower hat am 03.12.2026 eine Ausschüttung von 1,79 USD je Aktie beschlossen, Record Date 29.12.2026, Zahlung 01.02.2027. SEC Form 8-K / Exhibit 99.1: https://www.sec.gov/Archives/edgar/data/1053507/000105350726000175/exhibit9912026q4dividend.htm. Aktive verifizierte NYSE-Stammaktienzuordnung und keine bestehende zukünftige Ankündigung wurden read-only bestätigt. Neue idempotente Migration `20261227230000_add_confirmed_february_2027_american_tower_dividend.sql` plus vier Regressionstests ergänzt. Ex-Tag bleibt NULL, da das Primärdokument keinen nennt. Migration ist vorbereitet, nicht angewendet.

- **Kalenderabgleich (27.12.2026):** Beim Gegencheck der 17 vorbereiteten Seed-Migrationen mit `docs/dividend-calendar-coverage.md` fehlten sechzehn bereits vorbereitete und live noch nicht vorhandene 2027-Zahlungen (NKE, RF, BBY, MO, FITB, MDT, BXP, LOW, AFL, TJX, KMB, EIX, GIS, CLX, HRL, CAG). Alle sechzehn Wertpapiere besitzen eine aktive, verifizierte MVP-Zuordnung; eine read-only Live-Prüfung ergab null bestehende zukünftige Ankündigungen. Die sechzehn Termine und Primärquellen sind jetzt in der Kalenderabdeckung ergänzt. Der dokumentierte 2027-Kalender umfasst damit **64 Zahlungen aus 64 Unternehmen**. Die Migrationen bleiben unverändert vorbereitet und wurden nicht angewendet.

- **Seed-Preflight (read-only, 27.12.2026):** Aggregatprüfung aller 33 vorbereiteten Dividendenseed-Ticker: 33/33 besitzen genau ein aktives Aktienlisting und genau eine aktive, verifizierte `sparcero_iex`-Zuordnung; 33/33 haben noch keine zukünftige Dividendendeklaration. Mapping-Ausnahmen: 0; mögliche Seed-Duplikate: 0. Die SQL-Abfrage war ausschließlich lesend.


## 32. Vollständiger Read-only-Abgleich der SEC-Jahres-EPS-Basis · 27.12.2026

Die KGV-Datenbasis wurde erneut über alle aktiven, verifizierten `sparcero_iex`-MVP-Wertpapiere geprüft. Anders als bei einem einzelnen RPC-Aufruf mit maximal 50 Ergebnissen reproduzierte die SQL-Abfrage die Auswahlregeln der aktuellen `search_mvp_securities_with_valuation_filters_v4` direkt über den vollständigen MVP-Bestand:

- **200/200** aktive, verifizierte MVP-Wertpapiere haben einen gespeicherten Tageskurs innerhalb der letzten sieben Tage.
- **183/200** besitzen ein positives, für die KGV-Berechnung geeignetes Jahres-EPS in derselben Währung wie der aktuelle Kurs.
- Bei **allen 183/183** positiven KGV-Fällen existiert genau ein passender SEC-Rohfakt mit identischem Fact-Tag, Geschäftsjahresende, Filing-Datum und Aktienwährung sowie einer Jahresdauer von 350–380 Tagen.
- Fehlende passende Rohfakten: **0** bei den positiven KGV-Fällen. Doppelte passende Rohfakten: **0**. Kurs-/Aktienwährungsabweichungen: **0**.
- Die übrigen **17/200** werden nicht als positives KGV ausgegeben: Bei **12** liegt ein passender, aber nicht positiver Jahres-EPS-Rohwert vor (CAG, DOW, F, FMC, GIS, HAS, IFF, INTC, IP, KHC, LYB, SJM). Bei **5** fehlt ein passender aktueller Jahres-EPS-Fakt unter den Filterbedingungen (EXC, FCX, HSY, REG, V).
- Es wurde ausschließlich lesend geprüft. Keine Facts wurden importiert oder geändert; es gab keinen Backfill, keine Migration und kein Edge-Function-Deployment.

Die Prüfung bestätigt damit für den aktuellen Live-Bestand die exakte Zuordnung der 183 positiven KGV-Werte zur SEC-Rohdatenbasis. Sie ist eine datierte Bestandsaufnahme und keine Garantie, dass künftige Filing-Updates ohne erneute Prüfung korrekt sind.


---

## 33. Konsolidierter Release-Checkpoint · 31.12.2026

Dieser Abschnitt ersetzt für den Stand zum Jahreswechsel ältere Momentaufnahmen in diesem Audit. Er ist ein read-only Abgleich von GitHub, CI, Vercel und dem Live-Supabase-Projekt. Die folgenden Live-Daten wurden nicht verändert.

### Branch, PR und Deployments

- Maßgeblicher Entwicklungsstand: `improve/analysis-performance-and-ux`, Branch-Head `0c41bdedb8cf848b5976619f363d2f8fdf45e3c9`.
- PR [#1 – Analyse beschleunigen und Dividendenpilot benutzerfreundlicher gestalten](https://github.com/Dividendenpilot/dividendenpilot/pull/1) bleibt offen und ungemergt. Die Feature-/Integrationsbäume waren beim Abgleich inhaltlich identisch (179 Dateien).
- Der jüngste produktive Vercel-Build stammt weiterhin von `main`, Commit `c3e20cdcbeed27b08014fcdfe00d5857d031ddde`, vom 24.12.2026. Das Produktionsalias `dividendenpilot.vercel.app` zeigt somit noch nicht den Feature-Stand.
- Der Feature-Branch hat einen READY-Preview-Build für Commit `c72354737b3b3b815652afd14357b05b94a014d3`: https://dividendenpilot-6xgze27ay-dividendenpilot1.vercel.app. Der letzte Branch-Commit `0c41bdedb8cf848b5976619f363d2f8fdf45e3c9` ergänzt ausschließlich Regressionstest-Abdeckung und ändert die ausgelieferte Oberfläche nicht.
- GitHub Actions auf dem aktuellen Branch-Head: Frontend-Workflow erfolgreich (369/369 Node-Regressionstests; alle sechs Deno-Checks bzw. Deno-Tests erfolgreich), PostgreSQL-17-Migrationsparser erfolgreich. Der vorherige rote Lauf war auf eine bestehende Assertion zum Statusvariablennamen zurückzuführen; die Implementierung wurde angepasst, die Suite lief danach vollständig grün.
- Es gab keinen Merge nach `main`, keine Production-Promotion und kein Vercel-Tarifupgrade.

### Neu behobener Release-Fehler: REIT-KGV aus dem älteren Live-RPC

Ein read-only Aufruf des Live-RPC `search_mvp_securities_with_valuation_filters_v5` zeigte VICI trotz REIT-Klassifizierung mit EPS-KGV 9,23 und Status `current`. Der Titel wurde dadurch sogar von einem KGV-Filter 8–12 zurückgegeben. Die Korrektur ist als Migration `20261228000000_make_reit_pe_not_applicable.sql` vorbereitet, aber noch nicht live.

Bis diese Migration nach dem freigegebenen Migrationslauf angewendet wurde, schützt die Oberfläche den Feature-Preview zusätzlich:

- REITs werden bei KGV-Sortierung als nicht anwendbar behandelt.
- Suchkarten, Unternehmensdetail und Vergleich unterdrücken ein altes, vom RPC zurückgegebenes EPS-KGV unabhängig vom veralteten RPC-Status.
- Bei gesetztem KGV-Mindest- oder Höchstwert werden falsch zurückgelieferte REIT-Treffer clientseitig ausgeschlossen.
- Das EPS-Fair-Value-Modell bleibt bei REIT-Klassifizierung bereits deaktiviert; FFO/AFFO bleiben die getrennte Bewertungsbasis.
- Drei neue Regressionstests decken Sortierung, Karten/Filter, Unternehmensdetail und Vergleich ab.

### Live-Datenlage der 200 MVP-Wertpapiere

| Bereich | Live-Stand am 31.12.2026 | Einordnung |
|---|---:|---|
| Aktive, verifizierte MVP-Aktien | 200/200 | Abgrenzung des öffentlichen MVP-Suchuniversums |
| Gespeicherte positive Tageskurse | 200/200 | Letzter gespeicherter Handelstag 29.12.; der IEX-Tagesjob läuft werktags um 18:00 UTC und fragt bis zum Vortag ab |
| Dividenden-Datenstatus | 192 aktuell, 8 teilweise | Keine fehlenden Werte als laufende Rendite schätzen |
| Fundamentaldaten-Status | 197 aktuell, 3 teilweise | FITB, GS und RF besitzen separate Bankkennzahlen bis Q3 2026 |
| REIT-Kennzahlen | 13 von 14 MVP-REITs | Letzte gespeicherte Quartalsperiode Q3 2026; VNO ohne FFO-/AFFO-Datensätze |
| REIT-spezifische Dividendenreihen | 5 von 14 MVP-REITs | Abdeckung ungleichmäßig; nicht hochrechnen |
| Monatliche REIT-Zahlungsreihen | 2 von 14 MVP-REITs | Monatliche Historie nur dort ausweisen, wo vorhanden |
| Zukünftige Kalenderereignisse | 33 Zahlungszeilen / 33 Unternehmen | Erwartet 66 zukünftige Zeilen nach Ausführung der vorbereiteten Seeds |

Die acht partiellen Dividendenhistorien sind AMP, BXP, DHR, HSY, INTC, IR, LEN und SLB. DHR und IR besitzen jeweils eine aktuelle Einzelankündigung in `company_dividend_announcements`; bei sechs Titeln ist die verfügbare SEC-Historie tatsächlich alt bzw. unvollständig (AMP, BXP, HSY, INTC, LEN, SLB). Die Oberfläche muss den Teilstatus sichtbar lassen und die Historie nicht als vollständig ausgeben.

Die drei partiellen allgemeinen Fundamentaldatenfälle sind FITB, GS und RF: Der Standard-Umsatz-Tag fehlt, während die separate Bank-Quartalsansicht eigene Kennzahlen enthält. Die Bank-View enthält live 1.208 Zeilen, davon 1.174 eindeutige Unternehmens-/Kennzahl-/Quartalsende-Kombinationen. Alle 34 Dublettengruppen wurden geprüft: 34 enthalten identische Werte, keine Gruppe widersprüchliche Werte. Die vorbereitete Migration `20261225120000_bank_metric_quarter_dedup.sql` baut die Quartals-View mit Filing-Rangfolge neu auf; sie ist noch nicht live.

### Automatisierung und Datenaktualität

- Die SEC-Fakten-Automatisierung ist aktiv. Am 30.12.2026 wurden 195 MVP-Unternehmen eingeplant; alle 195 Jobs wurden erfolgreich abgeschlossen. Die täglichen Läufe am 29.12. und 31.12. ergaben jeweils 0 neue Jobs, weil keine weiteren geeigneten Datensätze anstanden. 5.166 alte Jobs sind als `skipped` markiert, weil sie außerhalb des verifizierten 200er-MVP lagen; sie sind keine 5.166 fehlgeschlagenen Datenimporte.
- Der IEX-Kursjob ist aktiv. Seine aktuelle Cron-Zeit liegt bei 18:00 UTC an Werktagen; der Zeitraum endet auf dem Vortag. Der Datenstand bis 29.12. am 31.12. vor dem nächsten Lauf ist deshalb erklärbar, nicht automatisch ein Importfehler.
- Supabase Security-, Performance- und Health-Advisor melden keine Critical Findings. Die wenigen öffentlichen `SECURITY DEFINER`-Funktionen sind die beabsichtigten, begrenzten MVP-Einstiegspunkte und haben eigene Regressionstests.

### Noch offene Release-Gates für Januar 2027

1. **Migrations-Preflight:** Live-Ledger aktuell 67 Versionen bis `20261227200905`; im Feature-Branch liegen 91 SQL-Dateien, davon 24 noch nicht live angewendet. Der vollständige lokale Clean-Replay ist weiterhin blockiert, weil die erste Migration eine bereits vorhandene Basistabelle `public.data_import_jobs` voraussetzt. Vor einem Live-Push muss die fehlende Baseline aus der tatsächlichen Projekt-Historie wiederhergestellt und ein echter CLI-Dry-Run mit genau den erwarteten Versionen durchgeführt werden. CI-Syntaxprüfung allein ist kein Ersatz.
2. **Migrationen und Postchecks:** Die 24 vorbereiteten Migrationen umfassen unter anderem Dividendenseeds, Dividendenausreißer- und Suspended-Status-Regeln, Bank-Quartalsbereinigung sowie REIT-KGV-Korrektur und Portfolio-Resolver-Limits. Keine Migration und kein `migration repair` ohne Baseline, Dry-Run und gesonderte Freigabe ausführen.
3. **Edge Function:** `get-company-analysis` ist live weiterhin Version 28. Die neue getrennte SEC-Jahres-EPS-Abfrage aus dem Feature-Branch ist erst nach erfolgreichem DB-Migrationslauf mit AAPL, MSFT und einem nicht verifizierten Listing zu testen und dann gezielt zu deployen.
4. **UI-Abnahme:** Preview in Desktop- und Mobilansicht manuell testen: Suche und Filter (insbesondere VICI mit KGV 8–12), Detailanalyse, REIT-Ampel, Vergleich, Merkliste, Dividendenseite, Depot-CSV, lokaler Speicher und Fehler-/Leerezustände. Die 369 automatisierten Tests ersetzen diese Browserabnahme nicht.
5. **Broker-Import:** Je einen aktuellen, anonymisierten Originalexport von Trade Republic und Scalable Capital testen. Bisher belegen Parser-Regressionstests die bekannten Formate, nicht die neueste reale Broker-Datei.
6. **Rechtliches:** Im Repository existiert ein technisches Datenschutzinventar, aber noch keine fertigen öffentlichen Seiten für Impressum und Datenschutzerklärung. Betreiberangaben, tatsächliche Datenverarbeitung, Supabase/Vercel und weitere eingesetzte Dienste müssen vor Veröffentlichung vollständig und korrekt angegeben werden.
7. **Production:** Erst nach bestandenen Postchecks, rechtlicher Vollständigkeit und expliziter Freigabe den PR integrieren und das Produktionsalias aktualisieren. Bis dahin bleibt `main`/Production unverändert.

**Gesamturteil:** Der technische MVP-Umfang ist weit fortgeschritten und ein aktueller Feature-Preview ist verfügbar. Ein öffentlicher Januar-Release ist erreichbar, aber noch nicht freigabefähig. Hauptblocker sind der fehlende reproduzierbare Migrations-Baseline-/Dry-Run, die Live-Anwendung der 24 freigegebenen Migrationen, das anschließende gezielte Edge-Function-Deployment sowie Browser-, Broker-CSV- und Rechtsabnahme. Es wurde in diesem Checkpoint ausschließlich auf dem Feature-Branch gearbeitet; die Live-Datenbank und Production sind unverändert.


---

## 34. Integrations- und CI-Nachtrag · 31.12.2026

Der Offline-Migrationspreflight wurde im PR-Merge-Kontext ausgeführt. Er zeigt einen echten Integrationsfehler des ursprünglichen PR-Head, den ein reiner Branch-Checkout nicht sichtbar macht:

- Frontend-CI: **371/371 Tests bestanden**, Deno-Typechecks und Auth-Guard-Tests erfolgreich.
- Python-Preflight-Unit-Tests: **7/7 bestanden**.
- PostgreSQL-17-Parser: erfolgreich; GitHub prüfte im PR-Merge-Tree 94 SQL-Dateien und 395 Top-Level-Anweisungen.
- Danach blockiert der Ledger-Validator korrekt: drei zusätzliche, byteidentische Migrationen erscheinen durch die Zusammenführung von main und PR #1 als scheinbar neue Pending-Versionen:
  - 20261224103000_add_verified_revenue_tag_approvals.sql identisch mit der kanonischen Remote-Datei 20261224100446_add_verified_revenue_tag_approvals.sql.
  - 20261224110000_add_bank_metric_history.sql identisch mit 20261224101951_add_bank_metric_history.sql.
  - 20261224111500_bank_metric_history_quarter_only.sql identisch mit 20261224102325_bank_metric_history_quarter_only.sql.
- Der Validator wurde erweitert, damit er byteidentische SQL-Dateien auch bei unterschiedlichen Zeitstempel-Präfixen erkennt. Die Unit-Tests beweisen genau diesen Fall.

### Reconciliierter Integrationszweig aktualisiert

Der Zweig integration/reconcile-migration-duplicates wurde anschließend mit dem geprüften Feature-Tree synchronisiert: **182 Dateien, 91 SQL-Migrationen, null Blob-Unterschiede** zum Feature-Stand f1a8ac933634a92a718ef3c6c980aa8a2ec3ab7a. Die drei doppelten SQL-Dateien aus main bleiben ausgeschlossen. Die Branch-Abstammung zeigt main als Vorfahren (0 Commits behind); der Branch trägt den aktuellen Feature-Dateibaum mit bereinigter Migrationshistorie.

**Merge-Entscheidung:** PR #1 zeigt weiterhin auf improve/analysis-performance-and-ux. Sein Merge-Tree enthält die drei Duplikate und bleibt deshalb blockiert. Der synchronisierte Integrationszweig ist die vorbereitete Grundlage für eine spätere separate Zusammenführung. Es wurde kein PR umgehängt, kein neuer PR erstellt, kein Merge nach main durchgeführt und keine Production-Promotion ausgelöst.

Die Migrations-Baseline vor 20261222141955 bleibt unabhängig davon ungelöst. Der Offline-Ledger-Snapshot ersetzt weder diese Baseline noch den späteren Live-CLI-Dry-Run.


---

## 35. Direkte Quellzweig-CI und finale Integrationsprüfung · 31.12.2026

Die beiden Validierungsworkflows wurden so erweitert, dass sie neben Pull-Request-Merge-Checks auch direkte Pushes auf improve/* und integration/* prüfen. Dadurch werden Quellzweig und GitHub-Merge-Tree getrennt bewertet.

### Vollständig grüner Lauf auf dem reconcilierten Integrationszweig

- Integrations-Branch-Head: fcd715381bb5499e13f7d73ea355b1cb9c8ee17a.
- Feature-Branch-Head zum selben Abgleich: 24eeeb072acc0d98bd4d994bd1c2ebc083def5c5.
- Beide Dateibäume: **182 Dateien, 91 SQL-Migrationen, null Blob-Unterschiede**.
- Frontend-CI: **373/373 Node-Regressionstests bestanden**, Deno-Typechecks und Auth-Guard-Tests erfolgreich.
- SQL-Migrations-CI: PostgreSQL-17-Parser erfolgreich (**91 SQL-Dateien, 377 Top-Level-Anweisungen**); Python-Preflight-Unit-Tests **7/7** bestanden; Offline-Ledger-Abgleich erfolgreich (**67 angewendet, 91 lokal, 24 ausstehend**).
- Direkte CI-Runs auf integration/reconcile-migration-duplicates: Frontend Run 52956226557 und Migration Run 52956226520.

### Getrenntes PR-Ergebnis

PR #1 auf improve/analysis-performance-and-ux bleibt offen und ungemergt. Sein GitHub-Merge-Tree enthält wegen der drei neueren main-Dateien 94 statt 91 SQL-Migrationen. Der Validator weist die drei byteidentischen SQL-Paare aus und blockiert die Integration. Das ist beabsichtigtes Verhalten und kein Fehler der bereinigten 91-Dateien-Quelle.

### Preview und Live-Schutz

- READY-Preview für den aktuellen Feature-Commit 24eeeb072acc0d98bd4d994bd1c2ebc083def5c5: https://dividendenpilot-jfctb2e5y-dividendenpilot1.vercel.app.
- Production bleibt auf main unverändert.
- Live-Supabase blieb unverändert: keine Migration, keine Migration-Reparatur, kein Schema-Reset, kein Edge-Function-Deployment.
- Die historische Ausgangs-Baseline vor 20261222141955 fehlt weiterhin. Der vollständige Clean-Replay und ein echter CLI-Dry-Run bleiben deshalb vor jeder Live-Anwendung erforderlich.

**Ergebnis:** Die bereinigte Integrationsspur ist auf Quellzweig-Ebene vollständig grün und exakt mit dem aktuellen Feature-Dateibaum synchronisiert. Die bisherige PR #1 kann unverändert nicht gemergt werden, weil ihr Merge-Tree die drei doppelt nummerierten SQL-Dateien aus main enthält. Es wurde kein neuer PR erstellt und keine Zusammenführung nach main ausgelöst.


---

## 36. REIT-Ampel: fehlende AFFO-Basis von veralteten Daten trennen · 31.12.2026

Ein zusätzlicher UI-Audit des live verfügbaren REIT-MVP hat einen ungenauen Status erkannt: REITs ohne AFFO-je-Aktie-Kennzahl wurden bisher als „Datenbestand veraltet“ bezeichnet. Bei ESS, PSA, SPG und UDR liegen aktuelle unternehmensspezifische FFO-Varianten vor, aber keine AFFO-je-Aktie-Daten. Diese Varianten dürfen weiterhin nicht ersatzweise als AFFO verwendet werden.

Die Feature-Oberfläche unterscheidet jetzt drei Zustände:

- **Keine AFFO-Basis hinterlegt:** Für die AFFO-basierte Ausschüttungsquote und Ampel fehlt ein passender AFFO-je-Aktie-Wert. FFO, Core FFO, Real Estate FFO und FFO as adjusted werden ausdrücklich nicht umgedeutet.
- **Datenbestand veraltet:** Ein echter AFFO-je-Aktie-Wert ist vorhanden, aber sein Quartalsende liegt mehr als 180 Tage zurück.
- **Berichtsdatum nicht prüfbar:** Ein vorhandener AFFO-Wert besitzt ein ungültiges oder zukünftiges Berichtsdatum.

Nur eine gültige AFFO-Basis innerhalb der 180-Tage-Grenze darf die AFFO-Ampel tragen. Fehlende AFFO-Kennzahlen erhalten eine graue Ampel mit klarer Begründung; sie werden nicht als positive, negative oder veraltete Geschäftskennzahl gewertet.

Dazu wurden Datums-/Statusfälle als Helper-Tests aufgenommen (fehlend, aktuell, veraltet, ungültiges Format, unmögliches Kalenderdatum, zukünftiger Zeitraum bzw. ungültige Jetzt-Zeit) sowie ein Renderer-Regressionstest. CI auf dem Feature-Commit 391e9cce36a211975b66622385871862fbcc7e69:

- Frontend: **376/376 Tests bestanden**, Deno-Typechecks und Auth-Guard-Tests erfolgreich.
- Migrations-Workflow: PostgreSQL-17-Parser erfolgreich, 7/7 Ledger-Unit-Tests und 67/91/24 Offline-Abgleich erfolgreich.
- Die Korrektur wurde auf integration/reconcile-migration-duplicates übertragen. Sie verändert weder REIT-Rohdaten noch Live-Metriken oder die Datenbank.

**Unverändert:** Keine Live-Migration, kein Edge-Function-Deployment, kein Merge nach main und keine Production-Promotion.


---

## 37. Broker-CSV: Asset-Class-Schutz und doppelte Warnzähler beseitigt · 31.12.2026

Ein zusätzlicher Sicherheitscheck des Trade-Republic-Exports hat gezeigt, dass die CSV-Spalte asset_class bisher nicht zur Buchungszuordnung verwendet wurde. Im verifizierten 200er-MVP gibt es ETF-Ticker BTC und ETH sowie die Aktie LINK. Eine Krypto- oder Derivatebuchung mit einem solchen Symbol darf nicht allein aufgrund des gleichen Tickers als Aktienbestand importiert werden.

Die Feature-Version prüft nun die Asset-Klasse vor jeder Zuordnung:
- STOCK: Import über eindeutige ISIN, ersatzweise eindeutigen Ticker.
- FUND: nur mit gültiger ISIN; eine bloße Ticker-/Namensauflösung wird nicht verwendet.
- CRYPTO, DERIVATIVE, BOND und andere nicht unterstützte nicht leere Klassen: werden nicht als Aktienbestände importiert und erhalten einen eigenen Vorschauhinweis.
- Bei älteren Exporten ohne asset_class bleibt die bisherige Kompatibilitätslogik bestehen.

Drei neue Regressionstestfälle belegen unter anderem, dass CRYPTO/BTC nicht auf den Grayscale-Bitcoin-ETF-Ticker BTC fällt und DERIVATIVE/LINK nicht der Interlink-Aktie zugeordnet wird. Ein Fonds mit gültiger ISIN bleibt über diese eindeutige Kennung zuordenbar.

Außerdem zählt die Importvorschau Kapitalmaßnahmen, unbekannte DELIVERY-Bewegungen und nicht unterstützte Asset-Klassen nicht mehr zusätzlich in den allgemeinen Warnzählern. Die spezifischen Warnungen bleiben erhalten, jede Buchung wird in der Vorschau aber nur einer passenden Warnkategorie zugerechnet.

CI auf Feature-Commit 84ad2e7c539dc69184a5e77c05a4a05a26126573:
- Frontend: **378/378 Tests bestanden**, Deno-Typechecks und Auth-Guard-Tests erfolgreich.
- Migrations-CI: PostgreSQL-17-Parser erfolgreich, 7/7 Ledger-Unit-Tests und Offline-Abgleich 67 angewendet / 91 lokal / 24 ausstehend erfolgreich.

**Weiterhin offener Realdatei-Test:** Je ein vollständig anonymisierter Originalexport von Trade Republic und Scalable Capital fehlt. Der Test mit repräsentativen Fixtures ersetzt diesen letzten End-to-End-Abgleich nicht.


---

## 38. Schlanker Release-Kandidat auf main-Basis · 31.12.2026

Nach der abgeschlossenen Feature-/Integrationsvalidierung wurde ein separater Release-Kandidat erstellt, um die 1.236 Commits umfassende Vorbereitungs-Historie des Integrationszweigs nicht als spätere PR-Historie nach main zu tragen.

- Branch: release/january-2027-candidate
- Parent: aktueller main-Commit c3e20cdcbeed27b08014fcdfe00d5857d031ddde
- Git-Graph: genau **1 Commit ahead, 0 behind** gegenüber main. Der Branch-Head enthält stets einen vollständigen Snapshot des zuletzt geprüften Feature-Dateibaums.
- Dateibaum beim letzten validierten Snapshot: **182 Dateien**, darunter **91 SQL-Migrationen**; entspricht exakt dem Feature-/Integrationsbaum.
- Stabiler Preview-Alias des Branches: https://dividendenpilot-git-release-january-202-55d430-dividendenpilot1.vercel.app
- Letzter abgeschlossener Release-CI-Lauf: Frontend **378/378 Tests bestanden**, Deno-Typechecks und Auth-Guard-Tests erfolgreich; Migration **91 Dateien / 91 eindeutige Versionen / 377 SQL-Anweisungen** erfolgreich geparst; 7/7 Ledger-Unit-Tests erfolgreich; 67 angewendet / 91 lokal / 24 ausstehend erfolgreich abgeglichen.

Der Branch wird bei Änderungen jeweils als ein Snapshot-Commit direkt auf dem aktuellen main-Elterncommit gehalten. Es wurde kein Pull Request eröffnet, kein Merge nach main durchgeführt und keine Production-Promotion ausgeführt. Live-Supabase ist unverändert. Der ursprüngliche PR #1 bleibt als Entwicklungs- und Review-Spur offen; wegen seiner drei zusätzlichen byteidentischen SQL-Dateien darf er nicht unverändert gemergt werden.

**Offene Januar-Gates bleiben unverändert:** historische Datenbank-Ausgangs-Baseline vor 20261222141955 wiederfinden; aktuellen Live-CLI-Migrationsvergleich und Dry-Run ausführen; 24 Migrationen fachlich abnehmen; get-company-analysis gezielt nach Freigabe deployen; Browser-/Broker-CSV-Abnahme mit echten anonymisierten Exporten; Impressum und Datenschutzerklärung vervollständigen. Dieser Release-Kandidat ist eine geprüfte technische Snapshot-Basis, noch keine Produktionsfreigabe.


---

## 39. Dividend-Status-Override nach REIT-RPC-Update abgesichert · 31.12.2026

Beim erneuten Review der 24 noch offenen Migrationen wurde eine Reihenfolge-Regression gefunden: Die Migration `20261227180000_add_dividend_status_event_guard.sql` führt einen issuer-bestätigten Aussetzungs-/Wiederaufnahme-Status ein und berücksichtigt ihn zunächst in der Bewertungs-Suchfunktion v4. Die nachfolgende Migration `20261228000000_make_reit_pe_not_applicable.sql` definiert v4 und die vom Aktienfinder verwendete v5 erneut, hatte dabei aber die Statusprüfung nicht übernommen. Nach Ausführung beider Migrationen hätte daher die spätere RPC-Version eine alte SEC-Dividendenrate trotz FMC-Aussetzung wieder als aktuell behandeln können.

### Korrektur im Quellstand

- Beide RPC-Versionen v4 und v5 lesen jetzt das jüngste Statusereignis mit `effective_date <= current_date`; die Sortierung erfolgt deterministisch nach Wirksamkeits- und Ankündigungsdatum.
- Bei `suspended` werden annualisierte Dividende und Rendite unterdrückt und der Datenstatus als `suspended` ausgewiesen. Ein späteres, wirksames `reinstated`-Ereignis kann die Aussetzung entsprechend der zeitlichen Reihenfolge wieder aufheben.
- Die Tabelle `public.company_dividend_status_events` aktiviert jetzt ausdrücklich Row Level Security. Die bestehenden Rechte bleiben backend-only: `public`, `anon` und `authenticated` werden widerrufen; `service_role` behält die benötigten Schreib-/Leserechte.
- Ein zusätzlicher Node-Regressionstest prüft den RLS-Schutz, die FMC-Quelle und beide RPC-Funktionskörper. Er läuft automatisch über `node --test tests/*.test.mjs`.

### Verifikation und Grenzen

Die Quelländerungen werden in Feature-, Integrations- und Release-Zweig synchronisiert. Die Korrektur verändert die Gesamtzahl der Migrationen nicht: weiterhin 91 lokale SQL-Dateien, 67 im Live-Ledger registriert und 24 ausstehend. Die neue RLS-Regel und die Statusfunktion wurden **nicht** live angewendet; die Live-Datenbank bleibt unverändert. Ein vollständiger Clean-Replay und der echte Supabase-CLI-Dry-Run bleiben wegen der fehlenden historischen Baseline weiterhin offen.

Unabhängiger Folgepunkt: `get-company-analysis` läuft live weiterhin auf Version 28 und enthält noch nicht alle Sicherheits- und Bewertungsabfragen des aktuellen Release-Quellstands. Es wurde kein Edge-Function-Deployment durchgeführt.


---

## 40. Dividendenaussetzung auch in der Unternehmensdetailanalyse beachten · 31.12.2026

Ein weiterer Abgleich hat eine zweite Ausgabestrecke identifiziert: Die Aktienfinder-RPCs unterdrücken bei einer offiziell ausgesetzten Dividende die laufende Rendite bereits korrekt. Die eigenständige Edge Function `get-company-analysis` berechnet ihre TTM- und annualisierten Kennzahlen jedoch separat. Ohne zusätzliche Prüfung könnte die Detailansicht daher trotz Aussetzungsstatus noch eine annualisierte laufende Rendite oder einen zuvor gespeicherten nächsten Zahlungstermin zeigen.

Der noch nicht deployte Quellstand wurde ergänzt:

- Die Edge Function liest das jüngste wirksame Ereignis aus `company_dividend_status_events` – nur mit `effective_date <= heute` und deterministischer Sortierung nach Wirksamkeits- und Ankündigungsdatum.
- Bei `suspended` werden die annualisierte laufende Dividendenrate und der nächste Zahlungstermin ausgeblendet.
- Die TTM-Summe bleibt als historische Rückschau erhalten; die Warnung macht ausdrücklich klar, dass sie keine laufende Ausschüttung oder Prognose darstellt.
- Der API-Response erhält `dividend_data_status` und die ausgewählten, für die Anzeige nötigen Statusereignisfelder. Die vorhandene Detailoberfläche rendert `dividend_data_warning` bereits als sichtbaren Hinweis.
- Ein zusätzlicher Regressionstest prüft API-Abfrage, Wirksamkeitsfilter, Ausblendung, TTM-Erhalt und die Warnungsdarstellung.

**Wichtig:** Live läuft `get-company-analysis` weiterhin auf Version 28. Die neue Edge Function setzt die Tabelle aus Migration `20261227180000` voraus und darf erst nach gesicherter Datenbank-Baseline, geprüftem CLI-Dry-Run, erfolgreicher Live-Migration und gesonderter Deployment-Freigabe veröffentlicht werden. Es wurde kein Edge-Function-Deployment durchgeführt.


---

## 41. Öffentliche SECURITY-DEFINER-RPCs: Eingabegrenzen und Zugriffsumfang geprüft · 31.12.2026

Der aktuelle Supabase-Security-Advisor meldet drei bewusst öffentlich ausführbare `SECURITY DEFINER`-Funktionen: `get_mvp_search_filter_options()`, `resolve_mvp_portfolio_positions(text[],text[])` und `search_mvp_securities_with_valuation_filters_v5(...)`. Die Funktionsrechte werden für den MVP benötigt: Filteroptionen für die Suche, automatische Zuordnung von Brokerpositionen und die öffentliche Aktien-/Bewertungssuche. Die Advisor-Warnung allein bedeutet hier nicht, dass die Funktionen entfernt werden sollen; ihre SQL-Definitionen und Eingabegrenzen müssen aber eng bleiben.

### Befund und Korrektur

- Alle drei Live-Funktionen besitzen `SET search_path = ''`; Tabellenzugriffe sind vollständig schemaqualifiziert.
- Die Suchfilteroptionen lesen ausschließlich Sektor- und Branchenwerte aus aktiven, verifizierten MVP-Zuordnungen und nehmen keine Benutzereingaben entgegen.
- Die Bewertungs-/Aktien-Suche liefert maximal 50 Treffer und verwendet nur aktive Securities mit aktiver, verifizierter Sparcero-IEX-Zuordnung. Die neueste vorbereitete Funktion begrenzt zusätzlich Suchtext auf 80, Sektor auf 120 und Branche auf 160 Zeichen.
- Der Depot-Resolver sucht ausschließlich gegen aktive, verifizierte MVP-Zuordnungen und gibt Kennungen nur bei genau einem Unternehmenstreffer zurück. Die Datenbank-Funktion begrenzt jetzt die Verarbeitung auf maximal 50 geordnete ISIN-/Namenspaare; ISIN-Eingaben werden auf 32, Namen auf 256 Zeichen begrenzt. Ein übergroßes Namensarray führt fail-closed zu keiner Zuordnung.
- Die Browseroberfläche sendet regulär höchstens 50 Paare pro RPC-Aufruf. Die Datenbankgrenze schützt zusätzlich direkte REST-/RPC-Aufrufe, die den Browser umgehen.

### Verbleibende Advisor-Hinweise

- Die drei `SECURITY DEFINER`-Warnungen bleiben erwartungsgemäß sichtbar, bis öffentliche RPC-Ausführung durch eine andere API-Architektur ersetzt wird. Die Funktionen sind für die MVP-Website vorgesehen; ihre öffentliche Angriffsfläche wurde begrenzt, nicht pauschal entfernt.
- 25 Tabellen mit aktiviertem RLS ohne Policies sind interne Backendtabellen. Der zusätzliche ACL-Abgleich fand keine direkten Tabellenrechte für `anon`, `authenticated` oder `PUBLIC`; Service-Rollen-/Owner-Zugriffe bleiben davon unberührt.
- `pg_trgm` und `pg_net` liegen weiterhin im Schema `public`; ein Extension-Umzug wurde bewusst nicht als Teil dieser Release-Prüfung durchgeführt.
- Fünf ungenutzte Indizes sind INFO-Hinweise. Keine Indexlöschung ohne workload-basierte Analyse.

Die Anpassungen sind noch nicht live. Sie erfolgen innerhalb einer bereits ausstehenden Migration; Anzahl und Ledger-Zuordnung bleiben daher **91 lokale SQL-Dateien, 67 angewendet und 24 ausstehend**. Live-RPCs und Datenbank wurden nicht verändert.


---

## 42. Kalenderabdeckung: fehlende GD-/ABT-Datenbank-Seeds ergänzt · 31.12.2026

Ein Abgleich der 66 dokumentierten Zahlungstermine mit dem tatsächlichen Datenbankpfad der öffentlichen Kalender-Edge-Function hat zwei Lücken offengelegt. Die Kalender-API liest ausschließlich aus `company_dividend_announcements` und beschränkt die Ausgabe auf aktive, verifizierte MVP-Zuordnungen. General Dynamics (GD) und Abbott (ABT) standen bereits in der geprüften Kalenderdokumentation, hatten aber noch keinen passenden Live-Ankündigungsdatensatz. Beide Listings selbst sind aktiv und besitzen eine aktive, verifizierte `sparcero_iex`-Zuordnung.

### Gegenprobe anhand der Primärquellen

- **GD:** General Dynamics veröffentlichte die Erklärung am 02.12.2026: 1,59 USD je Aktie, Record Date 15.01.2027, Zahlung 05.02.2027. Quelle: https://www.gd.com/news/press-release/general-dynamics-board-declares-dividend/
- **ABT:** Abbott veröffentlichte die Erklärung am 11.12.2026: 0,67 USD je Aktie, Record Date 15.01.2027, Zahlung 16.02.2027. Quelle: https://abbott.mediaroom.com/2026-12-11-Abbott-increases-quarterly-dividend-for-55th-consecutive-year
- Beide geprüften Erklärungen nennen keinen Ex-Tag. Die Seeds setzen `ex_date = NULL`; ein Ex-Tag wird nicht aus dem Record Date abgeleitet.

### Änderung und Regression

Die beiden Einträge wurden zur bereits ausstehenden Sammelmigration `20261226130000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql` ergänzt. Sie verwenden wie die übrigen Seeds nur aktive Wertpapiere mit aktiver, verifizierter IEX-Zuordnung und `ON CONFLICT DO NOTHING`. Dadurch steigt die Anzahl der lokalen Migrationsdateien nicht; es bleiben **91 lokal / 67 registriert / 24 ausstehend**.

Die Kalender-Regressionstests prüfen jetzt zusätzlich, dass beide dokumentierten Termine auch tatsächlich in einer Datenbank-Seed-Migration enthalten sind. Die erwartete Zahl eindeutiger 2027-Seed-Ticker über die Migrationshistorie erhöht sich von 52 auf 54; die öffentliche Kalenderdokumentation bleibt bei 66 Zahlungsterminen.

**Live unverändert:** Die beiden Seeds sind noch nicht angewendet. Die Datenbank-Liveabfrage hatte zuvor für GD und ABT keinen Ankündigungsdatensatz ergeben; nach einem freigegebenen Migrationslauf muss die Kalender-API beide Termine in einem Postcheck zurückgeben. Die vorhandene historische Baseline- und Dry-Run-Sperre bleibt bestehen.


---

## 43. View- und RPC-Verträge gegen Live-Schema abgeglichen · 31.12.2026

Ein read-only Vergleich von `information_schema.columns`, `pg_get_viewdef`, `pg_get_function_result` und den ACLs prüfte die Kompatibilität der noch ausstehenden `CREATE OR REPLACE VIEW`- und `CREATE OR REPLACE FUNCTION`-Definitionen mit dem tatsächlichen Live-Schema.

### Views

- `company_bank_metric_quarters`: Live und vorbereitete Migration verwenden dieselben 15 Ausgabespalten in derselben Reihenfolge und mit denselben Typen (u. a. `company_id uuid`, Quartalsdaten `date`, Kennzahl `numeric`, Herkunftsmetadaten `text/date`).
- `company_dividend_quarters`: 13 Ausgabespalten bleiben erhalten. Die abhängige View `company_dividend_analysis` liest weiterhin genau die benötigten Felder wie `quarter_start`, `quarter_end`, `dividend_per_share`, `unit`, `fiscal_year`, `filed` und `source`.
- `company_dividend_declarations`: alle 18 vorhandenen Spalten bleiben in Reihenfolge und Typ erhalten.
- Alle drei Live-Views besitzen bereits `security_invoker=true`. Der ACL-Abgleich fand als Berechtigte nur `postgres` und `service_role`; keine direkten Grants an `PUBLIC`, `anon` oder `authenticated`. Die Bankmigration setzt die Rechte anschließend gezielt auf `SELECT` für `service_role`; die zwei Dividendensichten behalten durch `CREATE OR REPLACE VIEW` ihre vorhandenen Grants.

### RPC-Funktionssignaturen

- `search_mvp_securities_with_valuation_filters_v4` und `_v5` behalten ihre acht Parameter und dieselbe 24-spaltige Tabellenrückgabe.
- `resolve_mvp_portfolio_positions(text[],text[])` behält seine bestehenden zwei Array-Parameter und alle 12 Ergebnisfelder. Die neuen Eingabegrenzen ändern nicht die API-Signatur.
- Die drei Funktionen laufen live als `SECURITY DEFINER` unter Eigentümer `postgres` mit leerem `search_path`; die vorbereiteten Definitionen behalten diese Sicherheitskonfiguration bei.

**Einordnung:** Dieser Abgleich reduziert das Risiko von Spalten- oder Rückgabetyp-Inkompatibilitäten bei den vorbereiteten Ersetzungen. Er beweist weder einen vollständigen Clean-Replay noch die Ausführbarkeit sämtlicher abhängiger SQL-/PLpgSQL-Körper. Dafür bleiben die fehlende historische Baseline, ein echter CLI-Dry-Run und die gesonderte Live-Freigabe erforderlich. Die Datenbank wurde nur gelesen.


---

## 44. Legacy-Such-RPC v4 bleibt nach der letzten Migration intern · 31.12.2026

Beim Abgleich der ACLs ist eine letzte Reihenfolge-Regression aufgefallen: Die Härtungsmigration `20261227200905_harden_legacy_public_mvp_search_rpcs.sql` entzieht der älteren Suchfunktion v4 den öffentlichen Zugriff. Die spätere REIT-KGV-Migration `20261228000000_make_reit_pe_not_applicable.sql` hätte diesen Zugriff durch ein erneutes `GRANT EXECUTE` an `anon` und `authenticated` wieder aktiviert.

Die finale Migration ist korrigiert:

- `search_mvp_securities_with_valuation_filters_v4` widerruft nun explizit `PUBLIC`, `anon` und `authenticated`; nur `service_role` bleibt berechtigt.
- `search_mvp_securities_with_valuation_filters_v5` bleibt die bewusst öffentliche, für den Browser verwendete MVP-Suchfunktion. Sie besitzt die zusätzlichen Eingabegrenzen und die Status-/REIT-Korrekturen.
- Der Depot-Resolver und die Filteroptionen bleiben die zwei weiteren bewusst öffentlichen MVP-RPCs.
- Die neue Regression prüft die ACL-Sektion der letzten Migration direkt. Der Live-Abgleich hatte bereits den korrekten aktuellen Zustand gezeigt: v4 nur `postgres/service_role`, v5 weiterhin für `anon/authenticated`.

Damit stellt die letzte Migration den durch die vorangehende Härtungsmigration gewünschten Zugriffsumfang wieder her, statt ihn am Ende der Kette versehentlich aufzuweichen. Die Änderung ist nur im Migrationsquelltext; die Live-Datenbank wurde nicht geschrieben.


---

## 45. Finaler Readiness- und Remote-Status zum Jahresende · 31.12.2026

Der abschließende read-only Abgleich nach den letzten Test-, Sicherheits-, Kalender- und Dokumentationskorrekturen ergibt folgenden Stand:

### Quellstand und CI

- Feature-, Integrations- und Release-Zweig besitzen denselben Git-Dateibaum (`b4e7a6b0b778bf8c26196908b28e186f7e825ca2`).
- Der schlanke Release-Zweig liegt genau **1 Commit vor / 0 hinter `main`**. Sein Parent bleibt der unveränderte Main-Commit `c3e20cdcbeed27b08014fcdfe00d5857d031ddde`.
- Frontend-CI auf dem Release-Stand: **388/388 Tests bestanden**. Darin enthalten sind unter anderem die Dividendenaussetzungs- und TTM-Anzeige, die v4/v5-RPC-ACLs, die 50er-Resolvergrenze, die GD-/ABT-Kalender-Seeds, Runbook- und Datenschutzinventar-Konsistenz.
- Migrations-CI: **91/91 SQL-Dateien**, 91 eindeutige Versionen und **378 PostgreSQL-17-Anweisungen** geparst; Ledger-Preflight-Unit-Tests **7/7**; datierter Offline-Ledger-Abgleich erfolgreich (**67 angewendet / 91 lokal / 24 ausstehend**).

### Vercel und Production

- Für den aktuellen Release-Commit meldet Vercel weiterhin `build-rate-limit`. Ein neuer Preview-Build wurde daher nicht fertiggestellt. Die zuvor READY gewordenen Previews basieren auf älteren Commits und sind kein Nachweis für die allerletzte UI-/Dokumentationsänderung.
- Es wurde kein Tarifupgrade und kein kostenpflichtiger Build-Umweg ausgelöst.
- Production bleibt READY auf `main`, Commit `c3e20cdcbeed27b08014fcdfe00d5857d031ddde`, Deployment `dpl_HXXgHfknCodpGYeZpVtmdEj3Ema7`. Kein Merge und keine Production-Promotion.

### Live-Supabase

- Remote-Ledger: weiterhin 67 registrierte Migrationen bis `20261227200905`; die 24 vorbereiteten Migrationen bleiben ausstehend.
- Die Tabelle `public.company_dividend_status_events` existiert live noch nicht. Die FMC-Aussetzung und ihre RLS-Regeln sind ausschließlich im vorbereiteten Quellstand.
- `get-company-analysis` läuft live weiterhin auf Version 28. Die neue Aussetzungsabfrage in der Detailanalyse ist noch nicht deployed.
- Es wurden keine Migrationen, keine ACL-Änderungen, keine Datenbank-Reparaturen und keine Edge Functions live verändert.
- Supabase meldet keine Entwicklungszweige. Die historische Ausgangs-Baseline vor `20261222141955` bleibt weiterhin nicht wiederhergestellt.

### Freigabeurteil

Der aktuelle Quellstand ist auf Feature-, Integrations- und Release-Zweig vollständig CI-grün. Das ist noch keine öffentliche Produktionsfreigabe. Vor dem Januar-Release bleiben zwingend: historische Baseline wiederfinden bzw. als tatsächlich abgesicherte Wiederherstellungsgrundlage belegen, Live-CLI-Migrationsliste und Dry-Run mit genau 24 erwarteten Migrationen, explizite Live-Freigabe, Migration und gezielte Edge-Function-Postchecks, aktueller Preview-/Browserabnahmetest, reale anonymisierte Broker-CSV-Tests sowie vollständige rechtliche Seiten mit echten Betreiber- und Dienstleisterangaben.

**Unverändert:** keine Live-Datenbankmutation, kein Edge-Function-Deployment, kein PR-Merge, kein Production-Deploy und keine zusätzliche Kostenfreigabe.
