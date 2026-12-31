# REIT-Kennzahlen-Backfill – Q3 2026

**Recherche-Stand:** 28. Dezember 2026  
**Periode:** 01.07.2026 bis 30.09.2026  
**Status:** Quellen und Kandidaten geprüft; noch keine Migration erstellt oder ausgeführt.

**Aktueller Live-Abgleich:** 28.12.2026, read-only rechecked. Seit dem ursprünglichen Preflight wurden die historischen Backfills tatsächlich in der Live-Datenbank ergänzt. Die ältere Aussage „0/12 bestehende Metrikdatensätze“ beschreibt ausschließlich den damaligen Ausgangsstand und ist kein aktueller Status.

## Aktueller Live-Abgleich – REIT-Abdeckung

Die read-only Prüfung der 14 aktiven MVP-REIT-Stammaktien ergibt:

| Ticker | Live-Zeilen | Berichtsperioden | Letzte Periode |
|---|---:|---:|---|
| O | 20 | 5 | 30.09.2026 |
| VICI | 20 | 5 | 30.09.2026 |
| AMT | 10 | 5 | 30.09.2026 |
| BXP | 10 | 5 | 30.09.2026 |
| CCI | 10 | 5 | 30.09.2026 |
| ESS | 10 | 5 | 30.09.2026 |
| FRT | 10 | 5 | 30.09.2026 |
| GLPI | 14 | 5 | 30.09.2026 |
| IRM | 10 | 5 | 30.09.2026 |
| PSA | 5 | 5 | 30.09.2026 |
| REG | 10 | 5 | 30.09.2026 |
| SPG | 10 | 5 | 30.09.2026 |
| UDR | 10 | 5 | 30.09.2026 |
| VNO | 0 | 0 | – |

**Ergebnis:** 13 von 14 REITs sind mit jeweils fünf Berichtsperioden bis Q3 2026 abgedeckt. In `reit_metrics` befinden sich für diese 14 Unternehmen insgesamt 149 Zeilen. Die Berichtsperioden sind Q3 2025, Q4 2025, Q1 2026, Q2 2026 und Q3 2026. Nur Vornado (VNO) besitzt noch keine REIT-Metriken. Sein aktives NYSE-Listing und genau ein aktives, verifiziertes `sparcero_iex`-Mapping (Ticker VNO, Konfidenz 0,99) wurden read-only bestätigt.

## Abgrenzung: vollständiger REIT-Metrikbestand gegenüber dem 14er-MVP-Set

Eine zusätzliche read-only Abfrage vom 28.12.2026 hat den **gesamten** Tabellenbestand `reit_metrics` geprüft. Er enthält aktuell **264 Zeilen für 25 REIT-Unternehmen**, und jedes dieser Unternehmen hat Datensätze für alle fünf Quartalsenden von 30.09.2025 bis 30.09.2026.

- **13 der 25 Unternehmen** besitzen ein aktives, verifiziertes `sparcero_iex`-Mapping und gehören damit zum aktuell verifizierten REIT-MVP-Suchuniversum.
- **12 weitere Unternehmen** haben zwar gespeicherte Kennzahlen, aber derzeit kein aktives, verifiziertes Provider-Mapping. Sie sind deshalb nicht automatisch als suchbare MVP-Unternehmen zu behandeln.
- Die 14 priorisierten REIT-Stammaktien aus der Tabelle oben bleiben unverändert bei **13/14 mit Kennzahlen** und **149 Zeilen**; VNO ist der einzige fehlende Titel.
- Für den vollständigen Tabellenbestand ergab die Strukturprüfung **0 doppelte Schlüssel**, **0 fehlende oder unsichere HTTPS-Quellenlinks**, **0 fehlende `period_start`-Werte** und **0 fehlende Einheiten**.

Die breitere Tabellenabdeckung ist kein Grund, zusätzliche Titel ungeprüft in das 200er-MVP aufzunehmen. Dafür sind zuerst Provider-Mapping, Wertpapierart, Datenquellenlizenz und die fachliche Zuordnung der gespeicherten Kennzahlentypen zu verifizieren.

### Technische Strukturprüfung der 149 Live-Zeilen

- 0 fehlende bzw. nicht sichere HTTPS-Quellenlinks.
- 0 fehlende `period_start`-Werte.
- 0 Perioden außerhalb der fünf dokumentierten Quartalsenden.
- 0 Einheitenkonflikte zwischen Gesamtwerten und Werten je Aktie.
- 0 doppelte Schlüssel nach der Live-Unique-Regel `(company_id, metric_type, period_start, period_end, source)`.

Diese Prüfung bestätigt die strukturelle Konsistenz, **nicht** automatisch die inhaltliche Richtigkeit jedes einzelnen Zahlenwerts. Die Werte müssen weiterhin gegen die jeweilige Originalveröffentlichung abgeglichen werden. Besonders bei veröffentlichten, gerundeten Gesamtbeträgen darf eine gerundete Mio.-Angabe nicht ohne Beleg als exakter Wert ausgegeben werden.

### Letzter fehlender Titel: Vornado (VNO)

Die offiziellen Vornado-Ergebnisberichte enthalten FFO und FFO je Aktie sowie eine separate Kennzahl „FFO as adjusted“. VNO veröffentlicht in diesen Unterlagen keine AFFO-Kennzahl. Die Daten dürfen deshalb nicht als AFFO gespeichert oder für eine AFFO-Ausschüttungsquote verwendet werden.

| Bericht | FFO | FFO je Aktie | FFO as adjusted je Aktie | Veröffentlichungsdatum |
|---|---:|---:|---:|---|
| Q3 2026 | 122.646.000 USD | 0,62 USD | 0,65 USD | 02.11.2026 |
| Q2 2026 | 144.078.000 USD | 0,74 USD | 0,67 USD | 03.08.2026 |
| Q1 2026 | 96.263.000 USD | 0,49 USD | 0,52 USD | 04.05.2026 |
| Q4 2025 | 112.927.000 USD | 0,56 USD | 0,55 USD | 09.02.2026 |
| Q3 2025 | 117.372.000 USD | 0,58 USD | 0,57 USD | 03.11.2025 |

Primärquellen: [VNO Q3 2026](https://investors.vno.com/news-releases/news-release-details/vornado-announces-third-quarter-2026-financial-results), [VNO Q2 2026](https://investors.vno.com/news-releases/news-release-details/vornado-announces-second-quarter-2026-financial-results), [VNO Q1 2026](https://investors.vno.com/news-releases/news-release-details/vornado-announces-first-quarter-2026-financial-results), [VNO Q4 2025](https://investors.vno.com/news-releases/news-release-details/vornado-announces-fourth-quarter-2025-financial-results), [VNO Q3 2025](https://investors.vno.com/news-releases/news-release-details/vornado-announces-third-quarter-2025-financial-results).

Die Quellenprofile und die Darstellung der separaten FFO-Varianten wurden im Feature-Branch ergänzt. Die fünf VNO-Quartale sind **noch nicht** in `reit_metrics` eingetragen. Dafür ist eine separat vorbereitete, idempotente Migration mit drei Kennzahltypen je Quartal erforderlich: `FFO`, `FFO_PER_SHARE` und `FFOA_PER_SHARE`. Ein AFFO-Wert wird ausdrücklich nicht erfunden.


#### VNO – vorbereitete, nicht ausgeführte Backfill-Vorlage

Read-only-Schemaabgleich am 27.12.2026:
- company_id: 59b55d79-e592-4e3f-a2aa-b6a02783fa57 (VORNADO REALTY TRUST).
- Aktives Wertpapier: f60df563-d648-4a90-8b67-0ed169c09ba8, NYSE:VNO.
- Aktives Provider-Mapping: sparcero_iex, mapping_status=verified, mapping_method=ticker_exchange, mapping_confidence=0.99.
- reit_metrics akzeptiert laut Live-CHECK FFO, FFO_PER_SHARE und FFOA_PER_SHARE. FFOA_PER_SHARE ist ausdrücklich vorhanden; es gibt keinen freigegebenen Typ für FFOA als Gesamtbetrag. AFFO und AFFO_PER_SHARE werden für VNO nicht verwendet.
- Live-Unique-Key: (company_id, metric_type, period_start, period_end, source). id wird generiert; currency und created_at haben Defaults. Die Vorlage setzt period_start dennoch explizit.

Die folgende Tabelle beschreibt **15 Seed-Kandidaten**, drei Kennzahlen je Quartal. Sie ist Dokumentation und keine ausgeführte SQL-Migration.

| period_start | period_end | reported_at | metric_type | metric_value | unit | source |
|---|---|---|---|---:|---|---|
| 2026-07-01 | 2026-09-30 | 2026-11-02 | FFO | 122646000 | USD | Vornado Q3 2026 earnings release – FFO |
| 2026-07-01 | 2026-09-30 | 2026-11-02 | FFO_PER_SHARE | 0.62 | USD/share | Vornado Q3 2026 earnings release – diluted FFO/share |
| 2026-07-01 | 2026-09-30 | 2026-11-02 | FFOA_PER_SHARE | 0.65 | USD/share | Vornado Q3 2026 earnings release – diluted FFO as adjusted/share |
| 2026-04-01 | 2026-06-30 | 2026-08-03 | FFO | 144078000 | USD | Vornado Q2 2026 earnings release – FFO |
| 2026-04-01 | 2026-06-30 | 2026-08-03 | FFO_PER_SHARE | 0.74 | USD/share | Vornado Q2 2026 earnings release – diluted FFO/share |
| 2026-04-01 | 2026-06-30 | 2026-08-03 | FFOA_PER_SHARE | 0.67 | USD/share | Vornado Q2 2026 earnings release – diluted FFO as adjusted/share |
| 2026-01-01 | 2026-03-31 | 2026-05-04 | FFO | 96263000 | USD | Vornado Q1 2026 earnings release – FFO |
| 2026-01-01 | 2026-03-31 | 2026-05-04 | FFO_PER_SHARE | 0.49 | USD/share | Vornado Q1 2026 earnings release – diluted FFO/share |
| 2026-01-01 | 2026-03-31 | 2026-05-04 | FFOA_PER_SHARE | 0.52 | USD/share | Vornado Q1 2026 earnings release – diluted FFO as adjusted/share |
| 2025-10-01 | 2025-12-31 | 2026-02-09 | FFO | 112927000 | USD | Vornado Q4 2025 earnings release – FFO |
| 2025-10-01 | 2025-12-31 | 2026-02-09 | FFO_PER_SHARE | 0.56 | USD/share | Vornado Q4 2025 earnings release – diluted FFO/share |
| 2025-10-01 | 2025-12-31 | 2026-02-09 | FFOA_PER_SHARE | 0.55 | USD/share | Vornado Q4 2025 earnings release – diluted FFO as adjusted/share |
| 2025-07-01 | 2025-09-30 | 2025-11-03 | FFO | 117372000 | USD | Vornado Q3 2025 earnings release – FFO |
| 2025-07-01 | 2025-09-30 | 2025-11-03 | FFO_PER_SHARE | 0.58 | USD/share | Vornado Q3 2025 earnings release – diluted FFO/share |
| 2025-07-01 | 2025-09-30 | 2025-11-03 | FFOA_PER_SHARE | 0.57 | USD/share | Vornado Q3 2025 earnings release – diluted FFO as adjusted/share |

**Primärquellen je Quartal:** [VNO Q3 2026](https://investors.vno.com/news-releases/news-release-details/vornado-announces-third-quarter-2026-financial-results), [VNO Q2 2026](https://investors.vno.com/news-releases/news-release-details/vornado-announces-second-quarter-2026-financial-results), [VNO Q1 2026](https://investors.vno.com/news-releases/news-release-details/vornado-announces-first-quarter-2026-financial-results), [VNO Q4 2025](https://investors.vno.com/news-releases/news-release-details/vornado-announces-fourth-quarter-2025-financial-results), [VNO Q3 2025](https://investors.vno.com/news-releases/news-release-details/vornado-announces-third-quarter-2025-financial-results).

**Vor Anwendung noch erforderlich:** offizielle Supabase-CLI-/Migrationsumgebung verfügbar machen, die Seed-Vorlage als Migration mit dem Projekt-Workflow scaffolden, danach ON CONFLICT gegen den tatsächlichen Unique-Key vorsehen und die Migration erst nach ausdrücklicher Freigabe auf das Live-Projekt anwenden. Bis dahin bleibt die Live-Abdeckung bei 13/14 REITs.

### Offene Inhaltsprüfung des bestehenden Bestands

Die 149 Zeilen bestehen die Strukturprüfung; eine vollständige manuelle Primärquellenprüfung sämtlicher 149 Zahlen bleibt ein eigener Arbeitsschritt. Auffällig für den nächsten Abgleich sind insbesondere:
- GLPI und FRT: gespeicherte Gesamtwerte sind auf volle bzw. Zehntel Millionen gerundet; der Zahlenwert muss zur Genauigkeit der konkreten Quelle passen.
- CCI: der gespeicherte AFFO-Gesamtwert ist eine gerundete Veröffentlichungsangabe und darf nicht als präziser Betrag interpretiert werden, solange die Detailquelle keine höhere Genauigkeit bestätigt.
- PSA, ESS, SPG und UDR: es werden unternehmensspezifische FFO-Varianten verwendet. Core FFO, Real Estate FFO und FFO as adjusted sind in der Anzeige getrennt zu halten und dürfen nicht als Nareit FFO oder AFFO umetikettiert werden.
- REG: AFFO je Aktie wurde aus dem berichteten Gesamt-AFFO und gewichteten verwässerten Aktien abgeleitet. Die Anzeige muss Berechnungsmethode und gerundete Genauigkeit kenntlich machen.

### Primärquellen-Stichprobe Q3 2026 – Abgleich mit den Live-Zeilen

Am 27.12.2026 wurden dreizehn Originalberichte bzw. Quartals-Supplements direkt gegen die aktuellen Live-Werte verglichen. Die Stichprobe ergänzt die Strukturprüfung; sie ist noch kein Voll-Audit aller 149 Zeilen.

| Ticker | Im Originalbericht ausgewiesen | Live-Wert | Prüfung / Konsequenz |
|---|---|---|---|
| FRT | Nareit FFO 162,995 Mio. USD; FFO je Aktie 1,87 USD. Core FFO ist in diesem Quartal identisch. | FFO 163,000 Mio. USD; FFO je Aktie 1,87 USD. | Die FFO-Gesamtsumme liegt 5.000 USD über der detaillierten Tabelle und entspricht der gerundeten Schlagzeilenangabe 163,0 Mio. USD. Der Per-Share-Wert stimmt. Nicht als exakte FFO-Gesamtsumme behandeln. |
| CCI | AFFO 530 Mio. USD; AFFO je Aktie 1,24 USD. | AFFO 530,000 Mio. USD; AFFO je Aktie 1,24 USD. | Der Bericht gibt den Gesamtbetrag auf volle Millionen gerundet an. Der Per-Share-Wert ist direkt gemeldet und der für die AFFO-Ausschüttungsquote maßgebliche Wert. |
| GLPI | Detaillierte SEC-Tabelle: FFO 275,890 Mio. USD / 0,92 USD je Aktie; AFFO 311,670 Mio. USD / 1,04 USD je Aktie. | FFO 275,900 Mio. USD / 0,92 USD; AFFO 311,700 Mio. USD / 1,04 USD. | Die Gesamtbeträge liegen um 10.000 bzw. 30.000 USD über den detaillierten SEC-Tabellenwerten und entsprechen gerundeten Headlines. Beide Per-Share-Werte stimmen exakt mit dem Bericht. Die gespeicherten Gesamtsummen bleiben als gerundete Werte zu kennzeichnen. |
| REG | Nareit FFO 230,798 Mio. USD / 1,23 USD je Aktie; Core Operating Earnings 220,619 Mio. USD / 1,18 USD je Aktie; AFFO 193,605 Mio. USD. Verwässerte gewichtete Aktien: 187,305 Mio. | FFO und AFFO stimmen mit den Gesamtbeträgen überein; FFO/Aktie 1,23 USD; AFFO/Aktie 1,033635 USD. | AFFO/Aktie wird aus 193,605 Mio. / 187,305 Mio. Aktien = 1,03363498 USD berechnet und auf sechs Nachkommastellen gespeichert. Es ist kein direkt gemeldeter Per-Share-Wert. Core Operating Earnings (1,18 USD) ist nicht AFFO. |
| IRM | AFFO 458,420 Mio. USD; AFFO je Aktie 1,53 USD. | Dieselben Werte in der Live-Datenbank. | Detailtabelle und Live-Werte stimmen überein; die Pressemitteilung rundet die Headline auf 458 Mio. USD. |
| PSA | Core FFO je Aktie 4,34 USD. | Core FFO je Aktie 4,34 USD. | Der direkt veröffentlichte Core-FFO-Wert stimmt überein. Er bleibt getrennt und wird nicht als AFFO bezeichnet. |
| SPG | FFO je Aktie 3,09 USD; Real Estate FFO je Aktie 3,37 USD. | Dieselben beiden Kennzahltypen und Werte in der Live-Datenbank. | Beide Werte stimmen überein; Real Estate FFO bleibt ein eigener Kennzahltyp und wird nicht mit Nareit FFO vermischt. |
| UDR | FFO je verwässerte Aktie 0,62 USD; FFO as Adjusted (FFOA) je Aktie 0,65 USD. | Dieselben beiden Kennzahltypen und Werte in der Live-Datenbank. | Beide Werte stimmen überein; FFOA wird ausdrücklich nicht in AFFO umbenannt. |
| AMT | AFFO 1.335 Mio. USD; AFFO je Aktie 2,87 USD. | AFFO 1.335 Mio. USD; AFFO je Aktie 2,87 USD. | Gesamt-AFFO und Per-Share-Wert stimmen mit dem offiziellen Quartalsbericht überein. |
| BXP | FFO 302,240 Mio. USD; FFO je verwässerte Aktie 1,89 USD. | FFO 302,240 Mio. USD; FFO je Aktie 1,89 USD. | Detaillierte SEC-Tabelle und Live-Zeilen stimmen exakt überein. |
| ESS | Total FFO 3,98 USD und Core FFO 4,00 USD je verwässerte Aktie. | FFO je Aktie 3,98 USD; Core FFO je Aktie 4,00 USD. | Beide verschiedenen Per-Share-Kennzahlen stimmen überein. Core FFO wird nicht als AFFO interpretiert. |
| O | FFO 1.041,026 Mio. USD / 1,10 USD je Aktie; AFFO 1.061,097 Mio. USD / 1,12 USD je Aktie. | Dieselben vier Werte in den Live-Daten. | Die Werte stimmen mit der SEC-Ergebnistabelle und dem Quartals-Supplement überein; der bestehende Fünf-Quartals-Quellencheck bleibt aktiv. |
| VICI | FFO 342,534 Mio. USD / 0,31 USD je Aktie; AFFO 685,205 Mio. USD / 0,62 USD je Aktie. | Dieselben vier Werte in den Live-Daten. | Die detaillierte Ergebnistabelle weist alle Werte exakt aus; der bestehende Fünf-Quartals-Quellencheck bleibt aktiv. |

**Primärquellen:**
- [Federal Realty – Q3 2026](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter): Detailtabelle weist Nareit FFO 162,995 Mio. USD und Core FFO 162,995 Mio. USD aus; beide je Aktie 1,87 USD.
- [Crown Castle – Q3 2026](https://investor.crowncastle.com/news-releases/news-release-details/crown-castle-reports-third-quarter-2026-results-and-updates): AFFO 530 Mio. USD und AFFO je Aktie 1,24 USD; Gesamtbetrag auf volle Millionen gerundet.
- [GLPI – SEC Exhibit 99.1, Q3 2026](https://www.sec.gov/Archives/edgar/data/1575965/000157596526000075/glpi-2026930ex991final.htm): Detailtabelle führt FFO 275,890 Tsd. USD und AFFO 311,670 Tsd. USD, dazu direkt berichtete Werte von 0,92 bzw. 1,04 USD je Aktie.
- [Regency Centers – SEC Exhibit 99.1, Q3 2026](https://www.sec.gov/Archives/edgar/data/910606/000119312526450159/reg-ex99_1.htm): AFFO-Überleitung mit 193,605 Tsd. USD und verwässerten gewichteten Aktien von 187,305 Tsd.; separate Core Operating Earnings von 1,18 USD je Aktie.
- [Iron Mountain – Q3 2026](https://investors.ironmountain.com/news/news-details/2026/Iron-Mountain-Reports-Third-Quarter-2026-Results/default.aspx): AFFO 458,420 Mio. USD und 1,53 USD je Aktie in der Detailtabelle; die Überschrift rundet den Gesamtbetrag auf 458 Mio. USD.
- [Public Storage – SEC Exhibit 99.1, Q3 2026](https://www.sec.gov/Archives/edgar/data/1393311/000162828026067283/psa-102626xex99_1.htm): Core FFO je Aktie 4,34 USD.
- [Simon Property Group – SEC Exhibit 99.1, Q3 2026](https://www.sec.gov/Archives/edgar/data/1063761/000110465926123325/tm2627777d2_ex99-1.htm): FFO je Aktie 3,09 USD und Real Estate FFO je Aktie 3,37 USD.
- [UDR – SEC Exhibit 99.1, Q3 2026](https://www.sec.gov/Archives/edgar/data/74208/000007420826000084/udr-ex99d1.htm): FFO je verwässerte Aktie 0,62 USD und FFO as Adjusted (FFOA) je Aktie 0,65 USD.
- [American Tower – Q3 2026](https://americantower.gcs-web.com/news-releases/news-release-details/american-tower-corporation-reports-third-quarter-2026-financial): AFFO von 1.335 Mio. USD und 2,87 USD je Aktie.
- [BXP – SEC Exhibit 99.2, Q3 2026](https://www.sec.gov/Archives/edgar/data/1037540/000103754026000041/q32026pressrelease.htm): detaillierte FFO-Tabelle mit 302,240 Mio. USD und 1,89 USD je verwässerte Aktie.
- [Essex Property Trust – SEC Exhibit 99.1, Q3 2026](https://www.sec.gov/Archives/edgar/data/1053059/000114036126040903/ef20084268_ex99-1.htm): Total FFO 3,98 USD und Core FFO 4,00 USD je verwässerte Aktie.
- [Realty Income – SEC Exhibit 99.1, Q3 2026](https://www.sec.gov/Archives/edgar/data/726728/000072672826000056/o-991q32026.htm) sowie [Finanz-Supplement](https://www.sec.gov/Archives/edgar/data/726728/000072672826000056/realtyincomeq32026supple.htm): FFO und AFFO inklusive Per-Share-Werte.
- [VICI Properties – Q3 2026](https://investors.viciproperties.com/news-releases/news-release-details/vici-properties-inc-announces-third-quarter-2026-results): detaillierte Überleitung mit FFO 342,534 Mio. USD / 0,31 USD je Aktie und AFFO 685,205 Mio. USD / 0,62 USD je Aktie.

**UI-/Datenregel:** Dreizehn Q3-2026-Quellenprofile (O, VICI, AMT, BXP, ESS, IRM, PSA, SPG, UDR, FRT, CCI, GLPI und REG) gleichen die im Live-Bestand vorhandenen Werte im REIT-Analysebereich ab; VNO besitzt zusätzlich ein fünf Quartale umfassendes separates FFO-/FFOA-Profil. FRT und GLPI zeigen eine Quellenabweichung bei gerundeten Gesamtbeträgen; die Per-Share-Werte bleiben bestätigt. CCI ist beim Gesamt-AFFO gerundet. AMT, BXP, ESS, IRM, PSA, SPG, UDR, O und VICI stimmen mit den in den Berichten ausgewiesenen Werten überein. REG kennzeichnet den berechneten AFFO-je-Aktie-Wert ausdrücklich als mathematisch abgeleitet. Es wurde keine Korrektur an den Live-Zeilen vorgenommen; eine spätere Änderung wäre ein separater, freizugebender Datenbankschritt.


## Ziel und Grenzen

Historischer Ausgangs-Preflight vor den anschließenden Backfills: Damals besaßen nur Realty Income (O) und VICI Properties (VICI) REIT-Metriken. Für die folgenden zwölf zusätzlichen Titel waren zu diesem Zeitpunkt jeweils ein aktives Listing, ein aktives verifiziertes `sparcero_iex`-Mapping und 0/12 bestehende Metrikdatensätze bestätigt. Der aktuelle Stand steht im vorangestellten Live-Abgleich:

`AMT`, `BXP`, `CCI`, `ESS`, `FRT`, `GLPI`, `IRM`, `PSA`, `REG`, `SPG`, `UDR`, `VNO`.

Die folgenden Werte stammen aus offiziellen Q3-2026-Unternehmensveröffentlichungen. Die Kennzahlen sind seed-fähige Kandidaten, nicht live importierte Daten. Der einheitliche Berichtszeitraum ist Q3 2026. Werte in Tausend USD wurden für die Darstellung in USD umgerechnet.

## Bestätigte Kennzahlen-Kandidaten

| Ticker | Kennzahl | Wert | Währung | Einheit | Berichtsdatum | Quelle |
|---|---|---:|---|---|---|---|
| IRM | FFO | 250287000 | USD | USD | 2026-11-05 | [Q3 2026 Ergebnisbericht](https://investors.ironmountain.com/news/news-details/2026/Iron-Mountain-Reports-Third-Quarter-2026-Results/default.aspx) |
| IRM | FFO_PER_SHARE | 0.83 | USD | USD/share | 2026-11-05 | [Q3 2026 Ergebnisbericht](https://investors.ironmountain.com/news/news-details/2026/Iron-Mountain-Reports-Third-Quarter-2026-Results/default.aspx) |
| IRM | AFFO | 458420000 | USD | USD | 2026-11-05 | [Q3 2026 Ergebnisbericht](https://investors.ironmountain.com/news/news-details/2026/Iron-Mountain-Reports-Third-Quarter-2026-Results/default.aspx) |
| IRM | AFFO_PER_SHARE | 1.53 | USD | USD/share | 2026-11-05 | [Q3 2026 Ergebnisbericht](https://investors.ironmountain.com/news/news-details/2026/Iron-Mountain-Reports-Third-Quarter-2026-Results/default.aspx) |
| BXP | FFO_PER_SHARE | 1.89 | USD | USD/share | 2026-10-27 | [Q3 2026 Ergebnisbericht](https://investors.bxp.com/news-releases/news-release-details/bxp-announces-third-quarter-2026-results) |
| FRT | FFO | 162995000 | USD | USD | 2026-10-30 | [Q3 2026 Ergebnisbericht](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter) |
| FRT | FFO_PER_SHARE | 1.87 | USD | USD/share | 2026-10-30 | [Q3 2026 Ergebnisbericht](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter) |
| REG | FFO | 230798000 | USD | USD | 2026-11-05 | [Q3 2026 Ergebnisbericht](https://investors.regencycenters.com/node/27956) |
| REG | FFO_PER_SHARE | 1.23 | USD | USD/share | 2026-11-05 | [Q3 2026 Ergebnisbericht](https://investors.regencycenters.com/node/27956) |
| SPG | FFO_PER_SHARE | 3.09 | USD | USD/share | 2026-11-05 | [Q3 2026 Ergebnisbericht](https://investors.simon.com/news-releases/news-release-details/simonr-reports-third-quarter-2026-results-increases-guidance) |
| VNO | FFO | 122646000 | USD | USD | 2026-11-02 | [Q3 2026 Ergebnisbericht](https://investors.vno.com/news-releases/news-release-details/vornado-announces-third-quarter-2026-financial-results) |
| VNO | FFO_PER_SHARE | 0.62 | USD | USD/share | 2026-11-02 | [Q3 2026 Ergebnisbericht](https://investors.vno.com/news-releases/news-release-details/vornado-announces-third-quarter-2026-financial-results) |
| PSA | FFO | 722212000 | USD | USD | 2026-10-26 | [Q3 2026 Ergebnisbericht](https://investors.publicstorage.com/news-events/press-releases/news-details/2026/Public-Storage-Reports-Third-Quarter-2026-Results-and-Raises-Guidance/default.aspx) |
| PSA | FFO_PER_SHARE | 3.81 | USD | USD/share | 2026-10-26 | [Q3 2026 Ergebnisbericht](https://investors.publicstorage.com/news-events/press-releases/news-details/2026/Public-Storage-Reports-Third-Quarter-2026-Results-and-Raises-Guidance/default.aspx) |
| AMT | AFFO_PER_SHARE | 2.87 | USD | USD/share | 2026-10-27 | [Q3 2026 Ergebnisbericht](https://americantower.gcs-web.com/news-releases/news-release-details/american-tower-corporation-reports-third-quarter-2026-financial) |
| CCI | AFFO_PER_SHARE | 1.24 | USD | USD/share | 2026-10-21 | [Q3 2026 Ergebnisbericht](https://investor.crowncastle.com/news-releases/news-release-details/crown-castle-reports-third-quarter-2026-results-and-updates) |
| ESS | FFO | 264693000 | USD | USD | 2026-10-27 | [SEC Exhibit 99.1 – Q3 2026 Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1053059/000114036126040903/ef20084268_ex99-1.htm) |
| ESS | FFO_PER_SHARE | 3.98 | USD | USD/share | 2026-10-27 | [SEC Exhibit 99.1 – Q3 2026 Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1053059/000114036126040903/ef20084268_ex99-1.htm) |
| GLPI | FFO | 275890000 | USD | USD | 2026-10-29 | [SEC Exhibit 99.1 – Q3 2026 Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1575965/000157596526000075/glpi-2026930ex991final.htm) |
| GLPI | FFO_PER_SHARE | 0.92 | USD | USD/share | 2026-10-29 | [SEC Exhibit 99.1 – Q3 2026 Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1575965/000157596526000075/glpi-2026930ex991final.htm) |
| GLPI | AFFO | 311670000 | USD | USD | 2026-10-29 | [SEC Exhibit 99.1 – Q3 2026 Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1575965/000157596526000075/glpi-2026930ex991final.htm) |
| GLPI | AFFO_PER_SHARE | 1.04 | USD | USD/share | 2026-10-29 | [SEC Exhibit 99.1 – Q3 2026 Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1575965/000157596526000075/glpi-2026930ex991final.htm) |
| UDR | FFO_PER_SHARE | 0.62 | USD | USD/share | 2026-11-02 | [SEC Exhibit 99.1 – Q3 2026 Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/74208/000007420826000084/udr-ex99d1.htm) |

**Summe:** 23 Einzelkennzahlen über zwölf Unternehmen. Vollständige FFO-Paare aus Gesamtbetrag und je Aktie liegen für sechs Titel vor (FRT, ESS, REG, VNO, PSA, GLPI); bei IRM liegen beide FFO- und AFFO-Paare vor. AMT, BXP, CCI, SPG und UDR sind in dieser Kandidatenliste nur mit direkt veröffentlichten Per-Share-Werten vertreten. Gerundete Gesamtbeträge werden nicht als exakte Datenbankwerte übernommen.

## Definitions- und Qualitätsregeln

- **AMT:** Es wird nur AFFO je Aktie von 2,87 USD verwendet. Der aggregierte AFFO-Betrag ist in der Veröffentlichung in Millionen und auf eine Dezimalstelle gerundet; er wird deshalb nicht als exakter Gesamtwert übernommen.
- **CCI:** Es wird nur AFFO je Aktie von 1,24 USD verwendet. Der Gesamtbetrag ist in der Pressemitteilung auf volle Millionen gerundet und wird nicht als exakter Datenbankwert übernommen.
- **ESS:** Der SEC-Exhibit weist die Gesamtwerte ausdrücklich in Tausend USD aus: 264.693 Tsd. USD FFO und 3,98 USD FFO je Aktie. Core FFO beträgt 4,00 USD je Aktie und bleibt eine separate Kennzahl; sie wird nicht als Nareit FFO gespeichert.
- **GLPI:** Die SEC-Überleitungsrechnung weist alle Werte in Tausend USD aus. FFO beträgt 275.890 Tsd. USD bzw. 0,92 USD je Aktie; AFFO beträgt 311.670 Tsd. USD bzw. 1,04 USD je Aktie. Das sind die exakten Q3-Spaltenwerte der detaillierten Tabelle.
- **UDR:** Es wird nur FFO je Aktie von 0,62 USD übernommen. FFO as Adjusted (FFOA) beträgt 0,65 USD, ist eine andere Unternehmenskennzahl und wird nicht als AFFO umbenannt.
- **IRM:** `FFO` bezeichnet ausdrücklich Nareit FFO (250,287 Tsd. USD / 0,83 USD je Aktie), nicht das separat ausgewiesene FFO (Normalized) von 316,121 Tsd. USD / 1,05 USD je Aktie. AFFO wird aus der eigenen AFFO-Zeile übernommen (458,420 Tsd. USD / 1,53 USD je Aktie).
- **BXP:** Die Pressemitteilung weist FFO von 302,2 Mio. USD und 1,89 USD je diluted share aus. Da der Gesamtbetrag im HTML-Release gerundet ist, wird nur der exakte Per-Share-Wert als Kandidat geführt.
- **FRT:** Es wird Nareit FFO geführt. Core FFO ist für Q3 in diesem Bericht identisch, aber kein zusätzlicher Datensatz.
- **REG:** Es wird Nareit FFO geführt. Core Operating Earnings von 1,18 USD je Aktie sind eine andere Kennzahl und werden nicht als FFO gespeichert.
- **SPG:** Es wird das allgemein ausgewiesene FFO von 3,09 USD je Aktie verwendet, nicht Real Estate FFO von 3,37 USD je Aktie. Der Gesamtbetrag 1,172 Mrd. USD ist im Presse-Release gerundet und wird nicht als exakter Gesamtwert übernommen.
- **VNO:** Es wird das unbereinigte FFO von 122,646 Mio. USD / 0,62 USD je Aktie verwendet. Das separat ausgewiesene „FFO, as adjusted“ von 126,656 Mio. USD / 0,65 USD je Aktie wird nicht zusätzlich als FFO gespeichert.
- **PSA:** Es wird Nareit FFO von 722,212 Tsd. USD / 3,81 USD je Aktie verwendet, nicht Core FFO von 822,758 Tsd. USD / 4,34 USD je Aktie. FAD von 688,621 Tsd. USD ist nicht AFFO und wird ausdrücklich nicht so umbenannt.

## Technische Einordnung

Das Live-Schema erlaubt acht Kennzahltypen: `FFO`, `AFFO`, `FFO_PER_SHARE`, `AFFO_PER_SHARE`, `CORE_FFO_PER_SHARE`, `REAL_ESTATE_FFO_PER_SHARE`, `FFOA_PER_SHARE` und `NORMALIZED_FFO_PER_SHARE`. Die Unique-Constraint lautet:

`(company_id, metric_type, period_start, period_end, source)`.

Für alle 23 Kandidaten sind `period_start = 2026-07-01`, `period_end = 2026-09-30`, `currency = USD`; die Einheit ist `USD` beziehungsweise `USD/share`. Die geprüften Berichtsveröffentlichungsdaten stehen in der Tabelle. Eine spätere Seed-Migration sollte `ON CONFLICT` auf der vorhandenen Eindeutigkeitsregel verwenden und die aktive, verifizierte Mapping-Zuordnung für jedes Unternehmen voraussetzen.

### Exakte Live-Schema-Bindung (read-only rechecked am 27.12.2026)

Die Spaltennamen und Constraints wurden direkt im Live-Katalog geprüft. Die spätere Seed-Migration muss diese tatsächlichen Spalten verwenden:

| Spalte | Live-Typ / Regel | Seed-Verwendung |
|---|---|---|
| `id` | `uuid NOT NULL DEFAULT gen_random_uuid()` | Nicht angeben; Datenbank erzeugt die ID. |
| `company_id` | `uuid NOT NULL`, FK auf `companies.id` | Aus der eindeutigen aktiven Unternehmens-/Wertpapierzuordnung auflösen; keine UUIDs fest eincodieren. |
| `metric_type` | `text NOT NULL`, Check auf acht Typen einschließlich `CORE_FFO_PER_SHARE`, `REAL_ESTATE_FFO_PER_SHARE`, `FFOA_PER_SHARE` und `NORMALIZED_FFO_PER_SHARE` | Nur die im jeweiligen Originalbericht tatsächlich verwendete Kennzahl speichern. |
| `period_start` | `date NULL` | Für alle Seeds ausdrücklich `2026-07-01`. |
| `period_end` | `date NOT NULL` | Für alle Seeds ausdrücklich `2026-09-30`. |
| `metric_value` | `numeric NOT NULL` | Den exakt veröffentlichten Kandidatenwert setzen. Die Spalte heißt nicht `value`. |
| `currency` | `text NULL DEFAULT 'USD'` | Explizit `USD` setzen. |
| `unit` | `text NOT NULL DEFAULT 'USD'` | Explizit `USD` oder `USD/share` setzen. |
| `source` | `text NOT NULL` | Den eindeutigen Namen der offiziellen Unternehmensveröffentlichung setzen. |
| `source_document_url` | `text NULL` | Offizielle Quellen-URL; die Spalte heißt nicht `source_url`. |
| `reported_at` | `date NULL` | Veröffentlichungsdatum des Berichts; die Spalte heißt nicht `report_date`. |
| `created_at`, `updated_at` | `timestamptz NULL DEFAULT now()` | Nicht angeben. |

Die zusammengesetzte Unique-Constraint ist exakt:

`(company_id, metric_type, period_start, period_end, source)`

Ein bereits vorhandener Datensatz darf bei erneutem Ausführen nicht still überschrieben werden. Für die spätere idempotente Seed-Datei ist daher `ON CONFLICT (company_id, metric_type, period_start, period_end, source) DO NOTHING` vorgesehen. Vor dem Einspielen ist erneut zu prüfen, dass alle zwölf Zuordnungen aktiv/verifiziert sind, der Kandidaten-CTE genau 23 eindeutige Schlüssel erzeugt und noch keine Zielkonflikte existieren. Nach einer separat freigegebenen Anwendung muss die Kontrollabfrage genau 23 neue Zeilen für zwölf Unternehmen und ausschließlich die 23 dokumentierten Werte nachweisen.

**Historischer Live-Preflight vor dem Backfill:** Die zwölf damaligen Kandidaten hatten 0 Metrikzeilen. Dieser Ausgangszustand wurde inzwischen durch die oben dokumentierten Live-Zeilen abgelöst; aktuell ist nur VNO noch ohne Metrikzeilen.

**Nächster technischer Schritt:** VNOs 15 bestätigte Werte (5 Perioden × 3 Kennzahltypen) als Kandidaten im Branch und gegen die Quellen prüfen; anschließend erst nach Verfügbarkeit des Supabase-CLI mit `supabase migration new` eine idempotente Seed-Migration erzeugen. Das Supabase-CLI war in der bisherigen Arbeitsumgebung nicht verfügbar; deshalb wurde bewusst keine Migrationsdatei von Hand erzeugt. Es wurde in diesem Arbeitsschritt keine Live-Supabase-Schreiboperation ausgeführt.

## Freigabestatus

- Aktueller read-only Live-Preflight: 13/14 REITs mit fünf Quartalen und insgesamt 149 Metrikzeilen; VNO 0 Zeilen, aber aktives verifiziertes Mapping.
- Strukturelle Prüfung: 0 fehlende HTTPS-Quellen, 0 fehlende Periodenstarts, 0 doppelte Seed-Schlüssel.
- Keine Live-Supabase-Schreiboperation in diesem Arbeitsschritt.
- Keine Änderung an `main`, keine Production-Veröffentlichung und kein kostenpflichtiges Upgrade.


---

## Live-Kennzahltypen je REIT und Dividendendaten-Abdeckung · 31.12.2026

Ein erneuter typisierter Live-Abgleich zeigt, dass die fünf Quartalsperioden je REIT nicht bedeuten, dass alle Unternehmen dieselbe Kombination aus Gesamtwerten und Werten je Aktie veröffentlichen. Die Oberfläche muss die vorhandenen Typen getrennt darstellen.

| Ticker | Metrikzeilen | Hinterlegte Kennzahltypen | Gesamtbeträge |
|---|---:|---|---|
| AMT | 10 | AFFO, AFFO_PER_SHARE | AFFO in 5/5 Perioden |
| BXP | 10 | FFO, FFO_PER_SHARE | FFO in 5/5 Perioden |
| CCI | 10 | AFFO, AFFO_PER_SHARE | AFFO in 5/5 Perioden |
| ESS | 10 | FFO_PER_SHARE, CORE_FFO_PER_SHARE | Keine Gesamtbeträge; 2 Per-Share-Typen in 5/5 Perioden |
| FRT | 10 | FFO, FFO_PER_SHARE | FFO in 5/5 Perioden |
| GLPI | 14 | AFFO, AFFO_PER_SHARE, FFO, FFO_PER_SHARE | AFFO in 5/5 Perioden; FFO in 2/5 Perioden |
| IRM | 10 | AFFO, AFFO_PER_SHARE | AFFO in 5/5 Perioden |
| O | 20 | FFO, FFO_PER_SHARE, AFFO, AFFO_PER_SHARE | FFO und AFFO jeweils in 5/5 Perioden |
| PSA | 5 | CORE_FFO_PER_SHARE | Nur Core FFO je Aktie in 5/5 Perioden |
| REG | 10 | AFFO, AFFO_PER_SHARE | AFFO in 5/5 Perioden |
| SPG | 10 | FFO_PER_SHARE, REAL_ESTATE_FFO_PER_SHARE | Zwei getrennte Per-Share-Typen in 5/5 Perioden |
| UDR | 10 | FFO_PER_SHARE, FFOA_PER_SHARE | Zwei getrennte Per-Share-Typen in 5/5 Perioden |
| VICI | 20 | FFO, FFO_PER_SHARE, AFFO, AFFO_PER_SHARE | FFO und AFFO jeweils in 5/5 Perioden |
| VNO | 0 | – | Keine Metriken; separat vorbereiteter FFO-/FFOA-Backfill bleibt ausstehend |

**Interpretation:** Die 149 Live-Zeilen für die 13 abgedeckten REITs besitzen zusammen weiterhin fünf Quartalsperioden bis Q3 2026. Gesamtbeträge fehlen nicht automatisch deshalb, weil ein Unternehmen nur Per-Share-Werte veröffentlicht oder im geprüften Supplement nur diese Kennzahlvariante vorliegt. Es werden keine Gesamtbeträge aus Aktienzahl oder gerundeten Schlagzeilen zurückgerechnet, solange die Quelle keinen belastbaren Wert dafür liefert. GLPI wird mit AFFO als vollständiger Fünf-Quartals-Reihe geführt; seine nur zwei vorhandenen FFO-Perioden bleiben als Teilreihe sichtbar und werden nicht künstlich aufgefüllt.

### REIT-spezifische Ausschüttungsreihen

Die separaten REIT-Dividenden- und Zahlungstabellen sind noch schmaler als die Kennzahlenabdeckung:

| Ticker | REIT-Quartalszeilen | Monatliche Zahlungen |
|---|---:|---:|
| BXP | 5 | 0 |
| FRT | 5 | 0 |
| O | 4 | 24 |
| REG | 5 | 0 |
| UDR | 5 | 6 |

Damit besitzen **5 von 14** MVP-REITs eine separate REIT-Dividendenreihe; nur O und UDR haben zusätzlich monatliche Zahlungsdatensätze. Bei den übrigen Titeln werden Dividendendaten aus den dafür vorgesehenen SEC- und Unternehmensankündigungsquellen getrennt gehalten. Fehlende REIT-spezifische Zahlungszeilen dürfen nicht als 0 USD interpretiert werden.

### Strukturprüfung

Für die 149 Metrikzeilen der 13 abgedeckten MVP-REITs ergab die aktuelle Prüfung:

- 0 fehlende oder unsichere HTTPS-Quellenlinks.
- 0 fehlende period_start-Werte.
- 0 fehlende Einheiten.
- 0 doppelte Live-Unique-Schlüssel.
- Letzte Berichtsperiode für alle 13 Unternehmen: 30.09.2026.

Diese Prüfung bestätigt die Struktur und Quellen-URL, nicht die unabhängige Richtigkeit aller 149 Zahlen. Die Einzelquellenprüfung und die in diesem Dokument notierten Rundungsabweichungen bleiben deshalb erhalten.
