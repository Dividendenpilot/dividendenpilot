# Dividendenpilot – Release-Readiness-Audit

**Aktueller Prüfstand: 26. Dezember 2026 · maßgeblicher Entwicklungsstand**
- **Feature-Branch:** `improve/analysis-performance-and-ux` · aktueller geprüfter Produkt-/Test-Stand `51227846438270803838b237f9b4d3296fed8463`.
- **Haupt-PR:** [PR #1](https://github.com/Dividendenpilot/dividendenpilot/pull/1), offen, ungemergt und zusammenführbar.
- **Letzter READY-Preview vor der Quellenpräzisierung:** https://dividendenpilot-lbmyjp1vm-dividendenpilot1.vercel.app · Deployment `dpl_HGKkK4W6MjAS5aJdfkYh9HpfsW3H`, Commit `51227846438270803838b237f9b4d3296fed8463`.
- **Automatisierte Regressionstests:** **156 bestanden, 0 fehlgeschlagen** (GitHub Actions Run [51929665907](https://github.com/Dividendenpilot/dividendenpilot/actions/runs/51929665907), Commit `51227846438270803838b237f9b4d3296fed8463`). Die Suite deckt unter anderem Such-/Vergleichs-Races, öffentliche API-/MVP-Grenzen, fehlende Dividendwährungen, ungültige Kalenderbeträge und echte ISO-Datumsvalidierung ab.
- **Migrationsabgleich:** 63/63 Remote-Versionen sind mit exakt passender Versions-/Namensdatei abgebildet. Der ausführbare Migrationsordner enthält 66 SQL-Dateien: 63 Remote-Versionen plus drei vorbereitete, noch nicht angewendete Release-Migrationen (Bankquartals-Deduplizierung, Scope der öffentlichen Legacy-Suche und bestätigte Nike-Zahlung am 04.01.2027). Sechs nicht registrierte lokale Varianten liegen außerhalb des ausführbaren Migrationsordners unter `docs/migration-reconciliation/archive/`.
- **Dividendendaten – Zusatz:** NKE wurde anhand der offiziellen IR-Mitteilung und der offiziellen Dividendenhistorie geprüft: 0,41 USD je Aktie, quartalsweise, Ankündigung 19.11.2026, Ex-Tag und Record Date 01.12.2026, Zahlung 04.01.2027. Die Seed-Migration ist vorbereitet, aber nicht angewendet. Der Live-Kalender bleibt bei 34 Unternehmen / 33 zukünftigen Zahlungszeilen.
- **Bank-View:** Die read-only Simulation reduziert 1.208 Live-Zeilen auf 1.174 eindeutige Unternehmens-/Kennzahl-/Quartalsende-Kombinationen. Alle 1.174 ausgewählten Werte existieren bereits identisch in der Live-View; 34 zusätzliche Duplikatzeilen würden entfallen.
- **Öffentliche Suche:** Die vorbereitete Legacy-Suchmigration würde die fünf Live-Treffer für „Apple“ auf die verifizierte MVP-Zuordnung AAPL begrenzen. Sie ist noch nicht angewendet.
- **Sicherheitsprüfung:** Alle elf öffentlichen SECURITY-DEFINER-RPCs verwenden ein leeres `search_path`; zehn sind bereits auf aktive, verifizierte MVP-Zuordnungen begrenzt. Direkte Tabellenrechte für `anon` und `authenticated` sind auf den geprüften RLS-Tabellen entzogen. Advisor-Hinweise und Grenzen sind im Migrationsaudit dokumentiert.
- **Persönlicher Dividendenkalender:** Fehlende oder ungültige Währungen werden nicht pauschal als USD ausgegeben. Unbekannte Währungen werden separat kenntlich gemacht und nicht in Währungssummen vermischt. Beträge werden auf endliche positive Werte beschränkt und Zahlungstermine müssen echte ISO-Kalendertage sein, inklusive korrekter Schaltjahrregeln.
- **Migrationsabgleich:** 63/63 Remote-Versionen sind mit exakt passender Versions-/Namensdatei abgebildet. Der ausführbare Migrationsordner enthält jetzt 66 SQL-Dateien: 63 Remote-Versionen plus drei vorbereitete, noch nicht angewendete Release-Migrationen (Bankquartals-Deduplizierung, Scope der öffentlichen Legacy-Suche und bestätigte Nike-Zahlung am 04.01.2027). Sechs nicht registrierte lokale Varianten liegen unverändert außerhalb des ausführbaren Migrationsordners unter `docs/migration-reconciliation/archive/`.

- **Dividendendaten – Zusatz:** NKE wurde anhand der offiziellen IR-Mitteilung vom 19.11.2026 verifiziert (0,41 USD je Aktie, Record Date 01.12.2026, Zahlung 04.01.2027). Die neue Migration ist vorbereitet, aber nicht angewendet; der Live-Kalender bleibt deshalb bei 34 Unternehmen / 33 zukünftigen Zahlungszeilen. Der Ex-Tag bleibt NULL, da er in der geprüften Primärmitteilung nicht genannt wird.
- **Bank-View:** Die read-only Simulation reduziert 1.208 Live-Zeilen auf 1.174 eindeutige Unternehmens-/Kennzahl-/Quartalsende-Kombinationen. Alle 1.174 ausgewählten Werte existieren bereits identisch in der Live-View; 34 zusätzliche Duplikatzeilen würden entfallen.
- **Öffentliche Suche:** Die vorbereitete Legacy-Suchmigration würde die fünf Live-Treffer für „Apple“ auf die verifizierte MVP-Zuordnung AAPL begrenzen. Sie ist noch nicht angewendet.
- **Sicherheitsprüfung:** Alle elf öffentlichen SECURITY-DEFINER-RPCs verwenden ein leeres `search_path`; zehn sind bereits auf aktive, verifizierte MVP-Zuordnungen begrenzt. Direkte Tabellenrechte für `anon` und `authenticated` sind auf den geprüften RLS-Tabellen entzogen. Advisor-Hinweise und Grenzen sind im Migrationsaudit dokumentiert.
- **Rekonstruktionshinweis:** Fehlende bzw. abweichende Remote-Migrationsquellen wurden aus gespeicherten SQL-Statements des Supabase-Migrationsprotokolls wiederhergestellt. Das sind rekonstruierte Statement-Dateien, nicht zwingend byteidentische frühere Git-Originale.
- **Release-Grenzen:** `main`, Production und Live-Supabase sind unverändert. Keine Migration, kein DDL, kein Edge-Function-Deployment, kein Backfill, keine Production-Promotion und kein kostenpflichtiges Upgrade wurde ausgeführt.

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

1. **Migrationen final freigeben:** Die Versions-/Namenszuordnung ist 63/63 hergestellt; einige Quellen sind aber Rekonstruktionen statt ursprünglicher Git-Dateien, und der Ursprung des live vorhandenen ISIN-RPC bleibt ungeklärt. Die zwei neuen Release-Migrationen müssen fachlich freigegeben werden. Bis dahin kein pauschales db push und keine Migration-Reparatur.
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


### Lizenzstatus der US-Kursdaten · aktualisiert am 25.12.2026

Der kostenlose Sparcero-Personal-Tarif erlaubt US-IEX-Daten nur für ein kleines Projekt, das von einer einzelnen Person und nicht von einer Firma betrieben wird und unter 500 USD Monatsumsatz bleibt. Personal-Starter/Growth heben diese Grenze nicht auf. Bei einer Gesellschaftsbetreibung oder Erreichen der Umsatzgrenze ist ein Business-/Enterprise-Tarif nötig; die veröffentlichte Preisseite nennt Commercial Starter ab 49 USD/Monat, Commercial Growth ab 99 USD/Monat und Enterprise ab 199 USD/Monat. Für den aktuellen MVP wurde kein Upgrade gebucht. Die separate EU-/UK-MiFID-II-Ausnahme gilt nicht automatisch für den hier verwendeten US-IEX-Feed.

Die Website enthält bereits die sichtbare Sparcero-/IEX-Attribution samt Terms-Link und kennzeichnet IEX als einzelnen Handelsplatzfeed ohne Split-/Dividendenbereinigung. Ein Regressionstest schützt diese Pflichttexte. Vor kommerzieller Vermarktung muss die konkrete deutsche Betreiberform mit Sparcero geklärt werden; eine Attribution allein ersetzt keine Lizenz. Details: docs/market-data-provider-selection.md.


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
