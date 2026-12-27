# REIT-Kennzahlen-Backfill – Q3 2026

**Recherche-Stand:** 27. Dezember 2026  
**Periode:** 01.07.2026 bis 30.09.2026  
**Status:** Quellen und Kandidaten geprüft; noch keine Migration erstellt oder ausgeführt.

## Ziel und Grenzen

Die Live-Prüfung hat 14 aktive, verifizierte REIT-MVP-Wertpapiere ergeben. Derzeit besitzt `reit_metrics` nur für Realty Income (O) und VICI Properties (VICI) Quartalsdaten. Für die folgenden zwölf zusätzlichen Titel bestätigen zwei read-only-Abfragen jeweils genau ein aktives Listing, genau ein aktives verifiziertes `sparcero_iex`-Mapping und null vorhandene `reit_metrics`-Datensätze:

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

Das Live-Schema erlaubt genau die Kennzahltypen `FFO`, `AFFO`, `FFO_PER_SHARE` und `AFFO_PER_SHARE`. Die Unique-Constraint lautet:

`(company_id, metric_type, period_start, period_end, source)`.

Für alle 23 Kandidaten sind `period_start = 2026-07-01`, `period_end = 2026-09-30`, `currency = USD`; die Einheit ist `USD` beziehungsweise `USD/share`. Die geprüften Berichtsveröffentlichungsdaten stehen in der Tabelle. Eine spätere Seed-Migration sollte `ON CONFLICT` auf der vorhandenen Eindeutigkeitsregel verwenden und die aktive, verifizierte Mapping-Zuordnung für jedes Unternehmen voraussetzen.

### Exakte Live-Schema-Bindung (read-only rechecked am 27.12.2026)

Die Spaltennamen und Constraints wurden direkt im Live-Katalog geprüft. Die spätere Seed-Migration muss diese tatsächlichen Spalten verwenden:

| Spalte | Live-Typ / Regel | Seed-Verwendung |
|---|---|---|
| `id` | `uuid NOT NULL DEFAULT gen_random_uuid()` | Nicht angeben; Datenbank erzeugt die ID. |
| `company_id` | `uuid NOT NULL`, FK auf `companies.id` | Aus der eindeutigen aktiven Unternehmens-/Wertpapierzuordnung auflösen; keine UUIDs fest eincodieren. |
| `metric_type` | `text NOT NULL`, Check auf `FFO`, `AFFO`, `FFO_PER_SHARE`, `AFFO_PER_SHARE` | Einen der vier freigegebenen Typen setzen. |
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

**Live-Preflight:** Die zwölf Stammaktien besitzen jeweils genau ein aktives Listing und genau ein aktives, verifiziertes `sparcero_iex`-Mapping. Für alle zwölf Unternehmen gibt es derzeit null `reit_metrics`-Zeilen. Realty Income und VICI liefern mit je 20 vorhandenen Zeilen das Format-Referenzmuster.

**Nächster technischer Schritt:** Eine Seed-Migration darf erst nach Erzeugung über `supabase migration new` angelegt werden. Das Supabase-CLI ist in der aktuellen Arbeitsumgebung nicht verfügbar; deshalb wurde hier bewusst keine Migrationsdatei von Hand erzeugt. Die Recherche ist dokumentiert, aber weder eine Migration noch ein Backfill wurde erstellt oder angewendet.

## Freigabestatus

- Read-only Live-Preflight: 12/12 aktive Listings, 12/12 aktive verifizierte Mappings, 0/12 bestehende Metrikdatensätze.
- Keine Live-Supabase-Schreiboperationen.
- Keine Änderung an `main`, keine Production-Veröffentlichung und kein kostenpflichtiges Upgrade.
