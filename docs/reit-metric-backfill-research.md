# REIT-Kennzahlen-Backfill – Q3 2026

**Recherche-Stand:** 27. Dezember 2026  
**Periode:** 01.07.2026 bis 30.09.2026  
**Status:** Quellen und Kandidaten geprüft; noch keine Migration erstellt oder ausgeführt.

## Ziel und Grenzen

Die Live-Prüfung hat 14 aktive, verifizierte REIT-MVP-Wertpapiere ergeben. Derzeit besitzt `reit_metrics` nur für Realty Income (O) und VICI Properties (VICI) Quartalsdaten. Für die folgenden sieben zusätzlichen Titel bestätigt eine read-only-Abfrage jeweils genau ein aktives Listing, genau ein aktives verifiziertes `sparcero_iex`-Mapping und null vorhandene `reit_metrics`-Datensätze:

`IRM`, `BXP`, `FRT`, `REG`, `SPG`, `VNO`, `PSA`.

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

**Summe:** 14 Einzelkennzahlen über sieben Unternehmen. Die vollständigen FFO/AFFO-Paare liegen für fünf Titel vor; BXP und SPG haben in dieser Kandidatenliste jeweils nur den direkt und exakt veröffentlichten Wert je Aktie. Bei beiden nennt die Pressemitteilung den aggregierten FFO-Betrag nur gerundet (BXP: 302,2 Mio. USD; SPG: 1,172 Mrd. USD). Diese gerundeten Gesamtbeträge werden nicht als exakte Datenbankwerte übernommen.

## Definitions- und Qualitätsregeln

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

Für alle Kandidaten sind `period_start = 2026-07-01`, `period_end = 2026-09-30`, `currency = USD`; die Einheit ist `USD` beziehungsweise `USD/share`. Die geprüften Berichtsveröffentlichungsdaten stehen in der Tabelle. Eine spätere Seed-Migration sollte `ON CONFLICT` auf der vorhandenen Eindeutigkeitsregel verwenden und die aktive, verifizierte Mapping-Zuordnung für jedes Unternehmen voraussetzen.

**Nächster technischer Schritt:** Eine Seed-Migration darf erst nach Erzeugung über `supabase migration new` angelegt werden. Das Supabase-CLI ist in der aktuellen Arbeitsumgebung nicht verfügbar; deshalb wurde hier bewusst keine Migrationsdatei von Hand erzeugt. Die Recherche ist dokumentiert, aber weder eine Migration noch ein Backfill wurde erstellt oder angewendet.

## Freigabestatus

- Read-only Live-Preflight: 7/7 aktive Listings, 7/7 aktive verifizierte Mappings, 0/7 bestehende Metrikdatensätze.
- Keine Live-Supabase-Schreiboperationen.
- Keine Änderung an `main`, keine Production-Veröffentlichung und kein kostenpflichtiges Upgrade.
