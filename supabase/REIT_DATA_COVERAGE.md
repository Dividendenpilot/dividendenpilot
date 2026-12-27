# REIT-Datenabdeckung – Stand 27.12.2026

## Datenbestand

`public.reit_metrics` enthält **94 Datensätze für sieben REITs**. Jeder Eintrag enthält Unternehmen, Kennzahltyp, Zeitraum, Wert, Währung/Einheit, Quelle, Berichtslink und Veröffentlichungsdatum.

| Unternehmen | Kürzel | Abdeckung | Kennzahlen | Datensätze |
|---|---:|---|---|---:|
| Realty Income | O | Q3 2025–Q3 2026, 5 Quartale | FFO, FFO/Aktie, AFFO, AFFO/Aktie | 20 |
| VICI Properties | VICI | Q3 2025–Q3 2026, 5 Quartale | FFO, FFO/Aktie, AFFO, AFFO/Aktie | 20 |
| Gaming & Leisure Properties | GLPI | Q3 2025–Q3 2026, 5 AFFO-Quartale; FFO zusätzlich für Q3 2025 und Q3 2026 | FFO, FFO/Aktie, AFFO, AFFO/Aktie | 14 |
| American Tower | AMT | Q3 2025 Vergleich plus Q4 2025–Q3 2026 lückenlos | AFFO, AFFO/Aktie | 10 |
| Crown Castle | CCI | Q3 2025 Vergleich plus Q4 2025–Q3 2026 lückenlos | AFFO, AFFO/Aktie | 10 |
| Iron Mountain | IRM | Q3 2025 Vergleich plus Q4 2025–Q3 2026 lückenlos | AFFO, AFFO/Aktie | 10 |
| Agree Realty | ADC | Q3 2025–Q3 2026, 5 Quartale | AFFO, AFFO/Aktie | 10 |
| **Gesamt** | | | | **94** |

AMT, CCI, GLPI und IRM verfügen nun für Q4 2025, Q1 2026, Q2 2026 und Q3 2026 über vier aufeinanderfolgende AFFO-Quartale; Q3 2025 ist zusätzlich als Vorjahresvergleich gespeichert. ADC deckt ebenfalls Q3 2025 bis Q3 2026 mit fünf aufeinanderfolgenden AFFO-Quartalen ab. Damit ist eine TTM-Ausschüttungsquote möglich, ohne Quartale zu schätzen oder zu interpolieren.

Das idempotente Datenskript `supabase/reit_metrics_q3_2026_seed.sql` enthält den vollständigen 94-Zeilen-Datenbestand. Es fügt nur Zeilen ein, für die die Kombination aus Unternehmen, Kennzahltyp und Quartalsende noch nicht existiert.

Für ADC liegen zusätzlich 15 monatliche Dividendenzahlungen von Juli 2025 bis September 2026 sowie fünf Quartalsaggregate vor. Sie sind im separaten, ebenfalls idempotenten Skript `supabase/reit_dividends_monthly_seed.sql` dokumentiert. Die beiden Skripte wurden erneut ausgeführt; dabei wurden keine doppelten Einträge erzeugt.

## Originalberichte

Alle folgenden Links führen zu Unternehmensveröffentlichungen oder SEC-Einreichungen. Der Frontend-Abgleich prüft jeden hinterlegten Zeitraum anhand des passenden Unternehmensberichts. Bei allen sieben Unternehmen sind fünf Quartale als explizite Sollwerte hinterlegt und im Testlauf bestätigt. Die Bestätigung gilt nur für die konkret hinterlegten Kennzahltypen und Zeiträume.

### Realty Income (O)
- [Q3 2026 – Finanz-Supplement](https://www.realtyincome.com/sites/realty-income/files/2026-11/realty-income-earnings-release-and-supplemental-information-q3-2026-v2.pdf)
- [Q2 2026 – Quartalsbericht](https://www.realtyincome.com/sites/realty-income/files/realty-income/press-releases/08%2005%2026%20Realty%20Income%20Announces%20Operating%20Results%20for%20the%20Three%20and%20Six%20Months%20Ended%20June%2030,%202026.pdf)
- [Q1 2026 – Quartalsbericht](https://www.realtyincome.com/sites/realty-income/files/2026-05/05-06-26-realty-income-announces-operating-results-for-the-three-months-ended-march-31-2026.pdf)
- [Q4 2025 – Quartalsbericht](https://www.realtyincome.com/sites/realty-income/files/2026-02/02-24-26-realty-income-announces-operating-results-for-the-three-months-and-year-ended-december-31-2025.pdf)

### VICI Properties (VICI)
- [Q3 2026 – Financial Supplement](https://investors.viciproperties.com/static-files/8c323d8b-8cba-49bc-bc9b-680632632829)

### American Tower (AMT)
- [Q4 2025](https://americantower.gcs-web.com/news-releases/news-release-details/american-tower-corporation-reports-fourth-quarter-and-full-21)
- [Q1 2026](https://americantower.gcs-web.com/news-releases/news-release-details/american-tower-corporation-reports-first-quarter-2026-financial)
- [Q2 2026](https://americantower.gcs-web.com/node/29136)
- [Q3 2026](https://americantower.gcs-web.com/news-releases/news-release-details/american-tower-corporation-reports-third-quarter-2026-financial)

### Crown Castle (CCI)
- [Q4 2025 – Financial Supplement](https://investor.crowncastle.com/static-files/bea23792-6649-4b95-9395-aa837e68396c)
- [Q1 2026](https://investor.crowncastle.com/node/29061)
- [Q2 2026](https://investor.crowncastle.com/news-releases/news-release-details/crown-castle-reports-second-quarter-2026-results-and-updates)
- [Q3 2026](https://investor.crowncastle.com/news-releases/news-release-details/crown-castle-reports-third-quarter-2026-results-and-updates)

### Gaming & Leisure Properties (GLPI)
- [Q4 2025 – SEC-Earnings-Release](https://www.sec.gov/Archives/edgar/data/1575965/000157596526000035/glpi-20251231ex991.htm)
- [Q1 2026](https://investors.glpropinc.com/news-releases/news-release-details/gaming-and-leisure-properties-reports-record-first-quarter-2026)
- [Q2 2026](https://investors.glpropinc.com/news-releases/news-release-details/gaming-and-leisure-properties-reports-record-second-quarter/)
- [Q3 2026 – SEC-Earnings-Release](https://www.sec.gov/Archives/edgar/data/1575965/000157596526000075/glpi-2026930ex991final.htm)

### Iron Mountain (IRM)
- [Q4 2025](https://investors.ironmountain.com/news/news-details/2026/Iron-Mountain-Reports-Fourth-Quarter-and-Full-Year-2025-Results/default.aspx)
- [Q1 2026](https://investors.ironmountain.com/news/news-details/2026/Iron-Mountain-Reports-First-Quarter-2026-Results/default.aspx)
- [Q2 2026](https://investors.ironmountain.com/news/news-details/2026/Iron-Mountain-Reports-Second-Quarter-2026-Results/default.aspx)
- [Q3 2026](https://investors.ironmountain.com/news/news-details/2026/Iron-Mountain-Reports-Third-Quarter-2026-Results/default.aspx)

### Agree Realty (ADC)
- [Q3 2025](https://investors.agreerealty.com/press-releases/press-releases-details/2025/Agree-Realty-Corporation-Reports-Third-Quarter-2025-Results/)
- [Q4 2025](https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Fourth-Quarter-and-Full-Year-2025-Results/default.aspx)
- [Q1 2026](https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-First-Quarter-2026-Results/default.aspx)
- [Q2 2026](https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Second-Quarter-2026-Results/default.aspx)
- [Q3 2026](https://investors.agreerealty.com/press-releases/press-releases-details/2026/Agree-Realty-Corporation-Reports-Third-Quarter-2026-Results/default.aspx)

Die automatische Prüfung bestätigt keine Kennzahlen, die nicht explizit im jeweiligen Prüfprofil hinterlegt sind. Für AMT, CCI und IRM liegen hier FFO-Daten nicht als geprüfte Paare vor; deshalb zeigt Dividendenpilot dort bewusst AFFO, nicht einen geschätzten FFO. Auch bei den anderen Gesellschaften sind FFO/AFFO-Kennzahlen nur dort geprüft, wo sie explizit im jeweiligen Originalberichtprofil hinterlegt sind.

## AFFO-Ausschüttungsquote und Ampel – Datenstand Q3 2026

Die TTM-Quote vergleicht die Dividenden der letzten zwölf Monate bis zum jeweiligen AFFO-Quartalsende mit der Summe des AFFO je Aktie aus denselben vier Quartalen. Bei monatlich zahlenden REITs werden die zwölf Zahlungen genau auf dieses Quartalsende abgegrenzt. Für Realty Income und Agree Realty summiert Dividendenpilot die tatsächlichen drei Monatszahlungen des Quartals und zwölf Monate bis zum AFFO-Berichtsquartal. So werden spätere Monate nicht versehentlich in einen früheren AFFO-Zeitraum eingerechnet.

| Kürzel | AFFO/Aktie Q3 2026 | AFFO/Aktie YoY | Quartalsquote Q3 2026 | TTM-Quote | Ampel |
|---|---:|---:|---:|---:|---|
| O | 1,12 USD | +3,70 % | 72,6 % | 73,4 % | Grün |
| VICI | 0,62 USD | +3,33 % | 74,2 % | 73,9 % | Grün |
| AMT | 2,87 USD | +3,24 % | 62,4 % | 63,2 % | Grün |
| CCI | 1,24 USD | +10,71 % | 85,7 % | 94,3 % | Rot |
| GLPI | 1,04 USD | +7,22 % | 78,8 % | 78,4 % | Grün |
| IRM | 1,53 USD | +15,91 % | 56,5 % | 59,2 % | Grün |
| ADC | 1,15 USD | +4,55 % | 69,7 % | 69,9 % | Grün |

### Dividendenwachstum im Vergleich zum Vorjahreszeitraum

| Kürzel | Q3 2026 Dividende/Aktie | Veränderung zum Vorjahreszeitraum |
|---|---:|---:|
| O | 0,813 USD (Summe Juli–September) | +1,67 % (Dezember 2026 gegenüber Dezember 2025, Monatsvergleich) |
| VICI | 0,46 USD | +2,22 % |
| AMT | 1,79 USD | +5,29 % |
| CCI | 1,063 USD | 0,00 % |
| GLPI | 0,82 USD | +5,13 % |
| IRM | 0,864 USD | +10,06 % |
| ADC | 0,801 USD (Summe Juli–September) | +4,30 % (September 2026 gegenüber September 2025, Monatsvergleich) |

**Einordnung:** Die Ampel ist ein vereinfachtes Kennzahlensignal und keine Kauf-/Verkaufsempfehlung. CCI fällt wegen einer TTM-AFFO-Ausschüttungsquote von 94,3 % in die rote Stufe, obwohl AFFO je Aktie im Q3-Jahresvergleich gestiegen ist. Das ist ein Hinweis auf geringe Ausschüttungsspielräume, kein eigenständiges Urteil über die langfristige Qualität oder den Wert des Unternehmens.

Für die Quartalsquote bei O und ADC wird die Summe der jeweiligen drei Monatszahlungen verwendet. Die TTM-Zahlungssumme wird jeweils aus zwölf aufeinanderfolgenden Monatszahlungen bis September 2026 gebildet. Bei den übrigen Unternehmen verwendet Dividendenpilot den zum Quartal passenden SEC-TTM-Wert oder eine gleichwertige Folge von vier aufeinanderfolgenden berichteten Quartalen.

## Datenqualitätsregeln im Frontend

Die Ampel bleibt grau, wenn Daten strukturell unzuverlässig sind oder auch nur ein gespeicherter Berichtszeitraum nicht mit dem hinterlegten Originalbericht übereinstimmt. Geprüft werden:

- eindeutige Zeilen je Kennzahltyp und Quartal,
- vollständiges AFFO-/AFFO-je-Aktie-Paar,
- einheitlicher Berichtszeitraum von 70 bis 105 Tagen,
- positive Werte und gleiche Währung für AFFO/AFFO je Aktie,
- Quellenangabe und HTTPS-Link zum Bericht,
- Soll-Ist-Abgleich aller konkret hinterlegten Perioden.

Ein absichtlich veränderter historischer GLPI-Wert wurde im Test erkannt und führte zu einer grauen Ampel. Die Frontend-Skripte bestehen den JavaScript-Syntaxcheck. Der Datenbestand wurde auf doppelte Quartals-/Kennzahlzeilen geprüft; es wurden keine Duplikate gefunden. Die beiden Idempotenz-Skripte wurden erneut ausgeführt und erzeugten keine zusätzlichen Datensätze.

## Nächste Ausbaustufe

Die nächste sinnvolle Erweiterung ist die Abdeckung weiterer aktiver REITs aus dem vorhandenen Unternehmensuniversum, beispielsweise Public Storage (PSA), Simon Property Group (SPG), Essex Property Trust (ESS), Regency Centers (REG), UDR und Federal Realty (FRT). Dazu sollten je Gesellschaft mindestens vier aufeinanderfolgende AFFO-Quartale samt Vorjahresvergleich aus offiziellen Berichten ergänzt werden. FFO/AFFO-Definitionen sind unternehmensspezifisch und dürfen nicht ohne Prüfung zwischen Emittenten gleichgesetzt werden.
