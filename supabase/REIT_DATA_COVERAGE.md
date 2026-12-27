# REIT-Datenabdeckung – Stand 27.12.2026

## Datenbestand

`public.reit_metrics` enthält **264 Datensätze für fünfundzwanzig REIT-Unternehmen**. Jeder Eintrag enthält Unternehmen, Kennzahltyp, Zeitraum, Wert, Währung/Einheit, Quelle, Berichtslink und Veröffentlichungsdatum.

| Unternehmen | Kürzel | Abdeckung | Kennzahlen | Datensätze |
|---|---:|---|---|---:|
| Realty Income | O | Q3 2025–Q3 2026, 5 Quartale | FFO, FFO/Aktie, AFFO, AFFO/Aktie | 20 |
| VICI Properties | VICI | Q3 2025–Q3 2026, 5 Quartale | FFO, FFO/Aktie, AFFO, AFFO/Aktie | 20 |
| Gaming & Leisure Properties | GLPI | Q3 2025–Q3 2026, 5 AFFO-Quartale; FFO zusätzlich für Q3 2025 und Q3 2026 | FFO, FFO/Aktie, AFFO, AFFO/Aktie | 14 |
| American Tower | AMT | Q3 2025 Vergleich plus Q4 2025–Q3 2026 lückenlos | AFFO, AFFO/Aktie | 10 |
| Crown Castle | CCI | Q3 2025 Vergleich plus Q4 2025–Q3 2026 lückenlos | AFFO, AFFO/Aktie | 10 |
| Iron Mountain | IRM | Q3 2025 Vergleich plus Q4 2025–Q3 2026 lückenlos | AFFO, AFFO/Aktie | 10 |
| Agree Realty | ADC | Q3 2025–Q3 2026, 5 Quartale | AFFO, AFFO/Aktie | 10 |
| Regency Centers | REG | Q3 2025–Q3 2026, 5 Quartale | AFFO, AFFO/Aktie | 10 |
| Federal Realty | FRT | Q3 2025–Q3 2026, 5 Quartale | Nareit FFO, FFO/Aktie | 10 |
| Essex Property Trust | ESS | Q3 2025–Q3 2026, 5 Quartale | Nareit FFO/Aktie, Core FFO/Aktie | 10 |
| Public Storage | PSA | Q3 2025–Q3 2026, 5 Quartale | Core FFO/Aktie | 5 |
| Simon Property Group | SPG | Q3 2025–Q3 2026, 5 Quartale | Nareit FFO/Aktie, Real Estate FFO/Aktie | 10 |
| Boston Properties | BXP | Q3 2025–Q3 2026, 5 Quartale | Nareit FFO, FFO/Aktie | 10 |
| UDR, Inc. | UDR | Q3 2025–Q3 2026, 5 Quartale | Nareit FFO/Aktie, FFO as Adjusted/Aktie | 10 |
| NNN REIT | NNN | Q3 2025–Q3 2026, 5 Quartale | AFFO, AFFO/Aktie | 10 |
| W. P. Carey | WPC | Q3 2025–Q3 2026, 5 Quartale | AFFO, AFFO/Aktie | 10 |
| Prologis | PLD | Q3 2025–Q3 2026, 5 Quartale | AFFO, berechnetes AFFO/Aktie, Core FFO/Aktie | 15 |
| Welltower | WELL | Q3 2025–Q3 2026, 5 Quartale | Normalized FFO/Aktie | 5 |
| Ventas | VTR | Q3 2025–Q3 2026, 5 Quartale | Normalized FFO/Aktie | 5 |
| Extra Space Storage | EXR | Q3 2025–Q3 2026, 5 Quartale | Nareit FFO/Aktie, Core FFO/Aktie | 10 |
| Essential Properties Realty Trust | EPRT | Q3 2025–Q3 2026, 5 Quartale | AFFO, AFFO/Aktie | 10 |
| Four Corners Property Trust | FCPT | Q3 2025–Q3 2026, 5 Quartale | AFFO, AFFO/Aktie | 10 |
| NETSTREIT | NTST | Q3 2025–Q3 2026, 5 Quartale | AFFO, AFFO/Aktie | 10 |
| EPR Properties | EPR | Q3 2025–Q3 2026, 5 Quartale | AFFO, AFFO/Aktie | 10 |
| Broadstone Net Lease | BNL | Q3 2025–Q3 2026, 5 Quartale | AFFO, AFFO/Aktie | 10 |
| **Gesamt** | | | | **264** |

O, VICI, AMT, CCI, GLPI, IRM, ADC, REG, NNN, WPC, PLD, EPRT, FCPT, NTST, EPR und BNL verfügen über vier aufeinanderfolgende AFFO-Quartale Q4 2025 bis Q3 2026 sowie Q3 2025 als Vorjahresvergleich. Damit ist eine TTM-Ausschüttungsquote möglich, ohne Quartale zu schätzen oder zu interpolieren. FRT, ESS, PSA, SPG, BXP, UDR, WELL, VTR und EXR werden mit den jeweiligen FFO-Varianten separat geführt und erhalten keine AFFO-basierte Ausschüttungsquote, solange keine passende AFFO-Reihe vorliegt.

Das idempotente Datenskript `supabase/reit_metrics_q3_2026_seed.sql` enthält den vollständigen 244-Zeilen-Datenbestand. Es fügt nur Zeilen ein, für die die Kombination aus Unternehmen, Kennzahltyp und Quartalsende noch nicht existiert.

Die Datenbank-Constraint-Erweiterung für `CORE_FFO_PER_SHARE`, `REAL_ESTATE_FFO_PER_SHARE`, `FFOA_PER_SHARE` und `NORMALIZED_FFO_PER_SHARE` ist in `supabase/REIT_METRIC_TYPE_EXTENSIONS.sql` dokumentiert und wurde im Entwicklungsprojekt angewendet. Dadurch bleiben unternehmenseigene FFO-Varianten wie Core FFO, Real Estate FFO, FFO as Adjusted und Normalized FFO technisch getrennt von AFFO.

Die 84 Quartalsdividenden sind mit `supabase/reit_dividends_quarterly_seed.sql` separat dokumentiert. Monatliche Zahlungen sind getrennt gespeichert: O, ADC, FCPT und EPR in `supabase/reit_dividends_monthly_seed.sql`, UDR in `supabase/reit_dividends_udr_monthly_seed.sql`. Beide Importarten sind idempotent.

## Neu ergänzter REIT: Regency Centers (REG)

Regency Centers veröffentlicht AFFO ausdrücklich als ausschüttungsrelevante Kennzahl und stellt in den Quartalsberichten eine Überleitung vom Core Operating Earnings zu Adjusted Funds from Operations bereit. Die vier AFFO-Gesamtbeträge Q4 2025 bis Q3 2026 sowie Q3 2025 als Vorjahresvergleich wurden aus den jeweiligen Originalberichten übernommen.

**Wichtig zur Methodik:** Regency weist in den ausgewerteten Tabellen AFFO als Gesamtbetrag, aber keine separat gerundete AFFO-je-Aktie-Kennzahl aus. Dividendenpilot berechnet AFFO je Aktie daher als AFFO-Gesamtbetrag geteilt durch die im selben Bericht angegebenen gewichteten durchschnittlichen verwässerten Aktien/Units. Diese Werte sind im Datenfeld `source` ausdrücklich als berechnet gekennzeichnet und werden nicht als direkt vom Unternehmen ausgewiesene Kennzahl ausgegeben.

| Quartal | AFFO gesamt | Gewichtete verwässerte Aktien/Units | Berechnetes AFFO je Aktie |
|---|---:|---:|---:|
| Q3 2025 | 176,522 Mio. USD | 185,494 Mio. | 0,9516 USD |
| Q4 2025 | 169,399 Mio. USD | 186,950 Mio. | 0,9061 USD |
| Q1 2026 | 197,534 Mio. USD | 187,220 Mio. | 1,0551 USD |
| Q2 2026 | 185,340 Mio. USD | 187,190 Mio. | 0,9901 USD |
| Q3 2026 | 193,605 Mio. USD | 187,305 Mio. | 1,0336 USD |

Die Monats-/Quartalsdividende wird anhand der von Regency veröffentlichten Quartalsbeschlüsse erfasst. Für Q4 2025 bis Q3 2026 waren jeweils 0,755 USD je Aktie beschlossen. Der im November 2026 beschlossene Satz von 0,80 USD ist eine Ausschüttung für Q4 2026 und gehört nicht in die AFFO-Periode bis 30.09.2026.

## Originalberichte

Alle Links führen zu Unternehmensveröffentlichungen, SEC-Einreichungen oder offiziellen Investor-Relations-Unterlagen. Der Frontend-Abgleich bestätigt nur die konkret hinterlegten Kennzahltypen und Perioden. Bei allen zwanzig Unternehmen sind fünf Quartale als explizite Sollwerte hinterlegt und im aktuellen Testlauf bestätigt.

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

### Regency Centers (REG)
- [Q3 2025](https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-reports-third-quarter-2025-results-and-increases?rp=1775460777)
- [Q4 2025](https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-reports-fourth-quarter-and-full-year-2025?rp=1782293608)
- [Q1 2026](https://investors.regencycenters.com/node/27486)
- [Q2 2026](https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-reports-second-quarter-2026-results)
- [Q3 2026](https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-reports-third-quarter-2026-results-and-increases)
- [Dividend history](https://investors.regencycenters.com/stock-information/dividends-splits)

## Neu ergänzter FFO-REIT: Federal Realty (FRT)

Federal Realty wird bewusst als **Nareit-FFO** geführt. Die fünf Quartalswerte wurden aus den offiziellen Ergebnisveröffentlichungen ergänzt. Sie sind nicht AFFO und werden deshalb nicht in eine AFFO-basierte Ausschüttungsquote oder eine grüne/gelbe/rote AFFO-Ampel umgedeutet.

| Quartal | Nareit FFO gesamt | Nareit FFO je Aktie |
|---|---:|---:|
| Q3 2025 | 153,0 Mio. USD | 1,77 USD |
| Q4 2025 | 159,2 Mio. USD | 1,84 USD |
| Q1 2026 | 162,6 Mio. USD | 1,88 USD |
| Q2 2026 | 162,8 Mio. USD | 1,88 USD |
| Q3 2026 | 163,0 Mio. USD | 1,87 USD |

Der Frontend-Quellencheck bestätigt alle fünf Quartale. FRT zeigt die FFO-Kennzahlen und den Dividendensatz, erhält aber keine AFFO-Ampelfarbe, solange keine vergleichbare AFFO-Reihe vorliegt.

### Federal Realty (FRT) – Originalberichte
- [Q3 2025 – Vergleichsdaten im Q3-2026-Bericht](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter)
- [Q4 2025](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-fourth-quarter-and-full)
- [Q1 2026](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-first-quarter-2026)
- [Q2 2026](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-second-quarter-2026)
- [Q3 2026](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter)

## Weitere veröffentlichte FFO-Kennzahlen jenseits von AFFO

Für diese neun Unternehmen werden die veröffentlichten FFO-Varianten separat gespeichert. Sie werden ausdrücklich **nicht** als AFFO behandelt und fließen daher nicht in die AFFO-basierte Ausschüttungsquote oder die grün/gelb/rote AFFO-Ampel ein. Die Kennzahlen und Berichtsperioden sind im Frontend jeweils fünf Quartale lang mit Originalbericht-Sollwerten hinterlegt.

| Unternehmen | Kürzel | Q3 2026 – ausgewiesene Kennzahl(en) je Aktie | Gegenüber Q3 2025 |
|---|---:|---|---:|
| Federal Realty | FRT | Nareit FFO 1,87 USD | +5,65 % |
| Essex Property Trust | ESS | Nareit FFO 3,98 USD; Core FFO 4,00 USD | Nareit -1,24 %; Core +0,76 % |
| Public Storage | PSA | Core FFO 4,34 USD | +0,70 % |
| Simon Property Group | SPG | Nareit FFO 3,09 USD; Real Estate FFO 3,37 USD | Nareit -4,92 %; Real Estate +4,66 % |
| Boston Properties | BXP | Nareit FFO 1,89 USD | +8,62 % |
| UDR, Inc. | UDR | Nareit FFO 0,62 USD; FFO as Adjusted 0,65 USD | Nareit 0,00 %; FFOA 0,00 % |
| Welltower | WELL | Normalized FFO 1,67 USD | +24,63 % |
| Ventas | VTR | Normalized FFO 0,99 USD | +10,00 % |
| Extra Space Storage | EXR | Nareit FFO 2,12 USD; Core FFO 2,17 USD | Nareit +5,47 %; Core +4,33 % |

**Methodik:** Bei ESS, PSA und SPG veröffentlichen die Quartalsberichte die jeweiligen Kennzahlen je verwässerter Aktie direkt; sie werden daher als Per-Share-Werte gespeichert, ohne einen Gesamtbetrag zu erfinden. FRT weist Nareit FFO sowohl als Gesamtbetrag als auch je Aktie aus. Alle neun Unternehmen erhalten bei der AFFO-Ampel bewusst den Status „Noch keine ausreichenden Daten“, solange keine passende AFFO-Reihe vorliegt. Das ist keine negative Bewertung des Unternehmens, sondern eine Abgrenzung der Datenbasis.

### Federal Realty (FRT) – Originalberichte
- [Q3 2025 Vergleich und Q3 2026](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter)
- [Q4 2025](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-fourth-quarter-and-full)
- [Q1 2026](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-first-quarter-2026)
- [Q2 2026](https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-second-quarter-2026)

### Essex Property Trust (ESS) – Originalberichte
- [Q3 2025 Vergleich und Q3 2026](https://www.sec.gov/Archives/edgar/data/1053059/000114036126040903/ef20084268_ex99-1.htm)
- [Q4 2025](https://www.sec.gov/Archives/edgar/data/920522/000114036126003709/ef20064474_ex99-1.htm)
- [Q1 2026](https://www.sec.gov/Archives/edgar/data/1053059/000114036126017477/ef20071359_ex99-1.htm)
- [Q2 2026](https://www.sec.gov/Archives/edgar/data/1053059/000114036126030060/ef20078746_ex99-1.htm)

### Public Storage (PSA) – Originalberichte
- [Q3 2025 Vergleich und Q3 2026](https://www.sec.gov/Archives/edgar/data/1393311/000162828026067283/psa-102626xex99_1.htm)
- [Q4 2025](https://investors.publicstorage.com/news-events/press-releases/news-details/2026/Public-Storage-Reports-Fourth-Quarter-and-Full-Year-2025-Results/default.aspx)
- [Q1 2026](https://www.sec.gov/Archives/edgar/data/1393311/000162828026027486/psaq1268-k425filing.htm)
- [Q2 2026](https://www.sec.gov/Archives/edgar/data/1393311/000162828026050608/psa-072926xex99_1.htm)

### Simon Property Group (SPG) – Originalberichte
- [Q3 2025 Vergleich und Q3 2026](https://www.sec.gov/Archives/edgar/data/1063761/000110465926123325/tm2627777d2_ex99-1.htm)
- [Q4 2025](https://investors.simon.com/news-releases/news-release-details/simonr-reports-fourth-quarter-and-full-year-2025-results)
- [Q1 2026](https://investors.simon.com/news-releases/news-release-details/simonr-reports-first-quarter-2026-results-increases-full-year)
- [Q2 2026](https://simonpg.gcs-web.com/news-releases/news-release-details/simonr-reports-second-quarter-2026-results-and-increases)

## Abgrenzung der zusätzlichen FFO-Varianten

Die FFO-Typen werden nicht zusammengeführt:

- **Nareit FFO:** standardisierte REIT-Kennzahl nach Nareit-Definition.
- **Core FFO:** vom jeweiligen Unternehmen bereinigte Variante; Anpassungen können je Emittent abweichen.
- **Real Estate FFO:** Simon-eigene Definition; nicht mit AFFO oder Core FFO gleichzusetzen.
- **AFFO:** ausschüttungsorientierte, ebenfalls unternehmensspezifische Kennzahl.

ESS, PSA und SPG veröffentlichen in den hier geprüften Quartalsübersichten ihre FFO-Kennzahlen je verwässerter Aktie. Diese direkt berichteten Per-Share-Werte werden als solche gespeichert; es werden keine Gesamtbeträge aus Aktienkursen oder aus unpassenden SEC-Fundamentaldaten zurückgerechnet. Bei FRT liegen Nareit-FFO-Gesamtbetrag und Per-Share-Wert vor.

Im Frontend werden die separaten Kennzahltypen und Vorjahresveränderungen dargestellt. Die AFFO-Ampel bleibt bei diesen vier Gesellschaften grau mit „Noch keine ausreichenden Daten“ – nicht weil die FFO-Daten fehlen, sondern weil die Ampel ausdrücklich die AFFO-basierte Ausschüttung beurteilt und diese Datenreihe noch nicht vorliegt.

## AFFO-Ausschüttungsquote und Ampel – Datenstand Q3 2026

Die TTM-Quote vergleicht die Dividenden der letzten zwölf Monate bis zum jeweiligen AFFO-Quartalsende mit der Summe des AFFO je Aktie aus denselben vier Quartalen. Bei monatlich zahlenden REITs werden die zwölf Zahlungen genau auf dieses Quartalsende abgegrenzt. Für O und ADC werden die tatsächlichen monatlichen Zahlungen verwendet; bei quartalsweise zahlenden REITs werden vier aufeinanderfolgende Quartalsdividenden herangezogen. Welltower erhält zusätzlich eine separate TTM-Ausschüttungsquote auf Basis des Normalized FFO; sie ist ausdrücklich kein AFFO-Maß und bleibt außerhalb der AFFO-Ampel.

| Kürzel | AFFO/Aktie Q3 2026 | AFFO/Aktie YoY | Quartalsquote Q3 2026 | TTM-Quote | Ampel |
|---|---:|---:|---:|---:|---|
| O | 1,12 USD | +3,70 % | 72,6 % | 73,4 % | Grün |
| VICI | 0,62 USD | +3,33 % | 74,2 % | 73,9 % | Grün |
| AMT | 2,87 USD | +3,24 % | 62,4 % | 63,2 % | Grün |
| CCI | 1,24 USD | +10,71 % | 85,7 % | 94,3 % | Rot |
| GLPI | 1,04 USD | +7,22 % | 78,8 % | 78,4 % | Grün |
| IRM | 1,53 USD | +15,91 % | 56,5 % | 59,2 % | Grün |
| ADC | 1,15 USD | +4,55 % | 69,7 % | 69,9 % | Grün |
| REG | 1,0336 USD* | +8,62 % | 73,0 % | 75,8 % | Grün |

*REG: AFFO je Aktie aus veröffentlichtem AFFO-Gesamtbetrag und gewichteten verwässerten Aktien/Units berechnet.*

### Dividendenwachstum im Vergleich zum Vorjahreszeitraum

| Kürzel | Q3 2026 Dividende/Aktie | Veränderung zum Vorjahreszeitraum |
|---|---:|---:|
| O | 0,813 USD (Summe Juli–September) | +1,67 % (Dezember 2026 gegenüber Dezember 2025, Monatsvergleich) |
| VICI | 0,46 USD | +2,22 % |
| AMT | 1,79 USD | +5,29 % |
| CCI | 1,063 USD | 0,00 % |
| GLPI | 0,82 USD | +5,13 % |
| IRM | 0,864 USD | +10,06 % |
| ADC | 0,801 USD (Summe Juli–September) | +4,30 % |
| REG | 0,755 USD | +7,09 % |

**Einordnung:** Die Ampel ist ein vereinfachtes Kennzahlensignal und keine Kauf-/Verkaufsempfehlung. CCI fällt wegen einer TTM-AFFO-Ausschüttungsquote von 94,3 % in die rote Stufe, obwohl AFFO je Aktie im Q3-Jahresvergleich gestiegen ist. Das ist ein Hinweis auf geringe Ausschüttungsspielräume, kein eigenständiges Urteil über die langfristige Qualität oder den Wert des Unternehmens.

Für die Quartalsquote bei O und ADC wird die Summe der jeweiligen drei Monatszahlungen verwendet. Die TTM-Zahlungssumme wird jeweils aus zwölf aufeinanderfolgenden Monatszahlungen bis September 2026 gebildet. Bei den übrigen Unternehmen verwendet Dividendenpilot den zum Quartal passenden SEC-TTM-Wert oder eine gleichwertige Folge von vier aufeinanderfolgenden berichteten Quartalsdividenden.

## Datenqualitätsregeln im Frontend

Die Ampel bleibt grau, wenn Daten strukturell unzuverlässig sind oder auch nur ein gespeicherter Berichtszeitraum nicht mit dem hinterlegten Originalbericht übereinstimmt. Geprüft werden:

- eindeutige Zeilen je Kennzahltyp und Quartal,
- vollständiges AFFO-/AFFO-je-Aktie-Paar,
- einheitlicher Berichtszeitraum von 70 bis 105 Tagen,
- positive Werte und gleiche Währung für AFFO/AFFO je Aktie,
- Quellenangabe und HTTPS-Link zum Bericht,
- Soll-Ist-Abgleich aller konkret hinterlegten Perioden.

Ein absichtlich veränderter historischer GLPI-Wert wurde im Test erkannt und führte zu einer grauen Ampel. Die Frontend-Skripte bestehen den JavaScript-Syntaxcheck. Der Datenbestand wurde auf doppelte Quartals-/Kennzahlzeilen geprüft; es wurden keine Duplikate gefunden. Die Importskripte für Kennzahlen und Quartals-/Monatsdividenden wurden erneut ausgeführt und erzeugten keine zusätzlichen Datensätze.

## Nächste Ausbaustufe

Die nächste sinnvolle Erweiterung ist die Abdeckung weiterer aktiver REITs aus dem vorhandenen Unternehmensuniversum, sofern ihre veröffentlichten Kennzahlen periodengenau mit Originalberichten abgleichbar sind. Bei PSA, SPG, ESS und FRT veröffentlichen die Unternehmen teilweise Core FFO oder Real Estate FFO statt AFFO. Diese Kennzahlen sollten als eigene Typen gespeichert und nicht stillschweigend mit AFFO gleichgesetzt werden. Erst nach einer getrennten, fachlich passenden Auswertung sollte dafür eine eigene FFO-basierte Ausschüttungsquote eingeführt werden.


## Neu ergänzte FFO-REITs: BXP und UDR

BXP und UDR erweitern die FFO-Abdeckung auf insgesamt sieben Unternehmen ohne derzeit vergleichbare AFFO-Reihe. Ihre FFO-Kennzahlen werden angezeigt, aber nicht in eine AFFO-basierte Ausschüttungsquote oder Ampelfarbe umgerechnet.

### Boston Properties (BXP)

BXP weist Nareit FFO als Gesamtbetrag attributable to BXP, Inc. und je verwässerter Aktie aus. Die Werte für Q3 2025 bis Q3 2026 sind gespeichert und mit den offiziellen Veröffentlichungen im Frontend abgeglichen.

| Quartal | Nareit FFO gesamt | Nareit FFO je verwässerter Aktie |
|---|---:|---:|
| Q3 2025 | 276,674 Mio. USD | 1,74 USD |
| Q4 2025 | 280,155 Mio. USD | 1,76 USD |
| Q1 2026 | 252,236 Mio. USD | 1,59 USD |
| Q2 2026 | 283,412 Mio. USD | 1,78 USD |
| Q3 2026 | 302,240 Mio. USD | 1,89 USD |

**Originalberichte und Dividendenquelle**
- [Q3 2026 – SEC-Ergebnisbericht (enthält Q3-2025-Vergleich)](https://www.sec.gov/Archives/edgar/data/1037540/000103754026000041/q32026pressrelease.htm)
- [Q4 2025 – Ergebnisbericht](https://investors.bxp.com/news-releases/news-release-details/bxp-announces-fourth-quarter-and-full-year-2025-results/)
- [Q1 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1037540/000103754026000015/q12026pressrelease.htm)
- [Q2 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1037540/000103754026000031/q22026pressrelease.htm)
- [Historie der regulären Dividenden](https://bostonproperties.gcs-web.com/stock-information/dividend-history)

BXP zahlte in den fünf gespeicherten Quartalen jeweils 0,70 USD je Aktie. Die im Dezember 2026 erklärte Ausschüttung für Q4 2026 wird nicht als bereits abgeschlossenes Quartal in die Daten bis Q3 2026 aufgenommen.

### UDR, Inc. (UDR)

UDR veröffentlicht Nareit FFO je verwässerter Aktie und zusätzlich eine unternehmenseigene Kennzahl **FFO as Adjusted (FFOA)**. FFOA wird in Dividendenpilot als eigener Typ `FFOA_PER_SHARE` gespeichert. Es wird weder zu AFFO noch zu Core FFO umbenannt.

| Quartal | Nareit FFO je Aktie | FFO as Adjusted (FFOA) je Aktie |
|---|---:|---:|
| Q3 2025 | 0,62 USD | 0,65 USD |
| Q4 2025 | 0,62 USD | 0,64 USD |
| Q1 2026 | 0,63 USD | 0,62 USD |
| Q2 2026 | 0,60 USD | 0,64 USD |
| Q3 2026 | 0,62 USD | 0,65 USD |

**Originalberichte und Dividendenquellen**
- [Q3 2026 – SEC-Ergebnisbericht (enthält Q3-2025-Vergleich)](https://www.sec.gov/Archives/edgar/data/74208/000007420826000084/udr-ex99d1.htm)
- [Q4 2025 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/74208/000007420826000009/udr-20260209xex99d1.htm)
- [Q1 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/74208/000007420826000045/udr-20260429xex99d1.htm)
- [Q2 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/74208/000007420826000070/udr-20260727xex99d1.htm)
- [Q3 2025 – Dividendenbeschluss (syndizierte Originalmitteilung)](https://www.nasdaq.com/press-release/udr-declares-quarterly-dividends-2025-09-18)

UDR zahlte bis Q1 2026 quartalsweise; ab Q2 2026 wurde auf monatliche Zahlungen von 0,145 USD je Aktie umgestellt. Die Quartalsaggregate Q2 und Q3 2026 betragen jeweils 0,435 USD. Die sechs Monatsraten Juli bis Dezember 2026 sind separat in `supabase/reit_dividends_udr_monthly_seed.sql` hinterlegt.

**Wichtig:** BXP und UDR erhalten weiterhin keine AFFO-Ampelfarbe. Die fehlende AFFO-Reihe verhindert eine nicht vergleichbare Ausschüttungsquote; sie ist kein negatives Urteil über das Unternehmen.


## Neu ergänzte AFFO-REITs: NNN REIT und W. P. Carey

NNN REIT, W. P. Carey, Essential Properties, Four Corners und NETSTREIT erweitern die AFFO-basierte Abdeckung auf vierzehn REITs. Diese fünf Unternehmen veröffentlichen AFFO als Gesamtbetrag und als verwässerten Per-Share-Wert. Deshalb können für sie die AFFO-Ampel und die TTM-Ausschüttungsquote ohne eigene Rückrechnung der Kennzahl genutzt werden.

### NNN REIT (NNN)

| Quartal | AFFO gesamt | AFFO je verwässerter Aktie | Dividende je Aktie |
|---|---:|---:|---:|
| Q3 2025 | 161,063 Mio. USD | 0,86 USD | 0,60 USD |
| Q4 2025 | 164,977 Mio. USD | 0,87 USD | 0,60 USD |
| Q1 2026 | 165,679 Mio. USD | 0,87 USD | 0,60 USD |
| Q2 2026 | 170,020 Mio. USD | 0,90 USD | 0,60 USD |
| Q3 2026 | 174,366 Mio. USD | 0,91 USD | 0,62 USD |

**Originalberichte**
- [Q3 2026 – SEC-Ergebnisbericht (mit Q3-2025-Vergleich)](https://www.sec.gov/Archives/edgar/data/751364/000075136426000002/nnn-ex99_1.htm)
- [Q4 2025 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/751364/000119312526045612/nnn-ex99_1.htm)
- [Q1 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/751364/000119312526194205/nnn-ex99_1.htm)
- [Q2 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/751364/000119312526333958/nnn-ex99_1.htm)
- [Q2 2026 – Quartalsabschluss mit Dividendenangaben](https://www.sec.gov/Archives/edgar/data/751364/000119312526333967/nnn-20260630.htm)

NNN weist die AFFO-Daten direkt aus. Die Werte werden unverändert gespeichert; es wird weder AFFO aus Core FFO hergeleitet noch eine Per-Share-Kennzahl aus Aktienkursen rekonstruiert.

### W. P. Carey (WPC)

| Quartal | AFFO gesamt | AFFO je verwässerter Aktie | Dividende je Aktie |
|---|---:|---:|---:|
| Q3 2025 | 276,629 Mio. USD | 1,25 USD | 0,91 USD |
| Q4 2025 | 281,124 Mio. USD | 1,27 USD | 0,92 USD |
| Q1 2026 | 288,657 Mio. USD | 1,30 USD | 0,93 USD |
| Q2 2026 | 305,444 Mio. USD | 1,34 USD | 0,94 USD |
| Q3 2026 | 308,235 Mio. USD | 1,33 USD | 0,95 USD |

**Originalberichte**
- [Q3 2026 – SEC-Ergebnisbericht (mit Q3-2025-Vergleich)](https://www.sec.gov/Archives/edgar/data/1025378/000102537826000129/wpc2026q38-kerexh991.htm)
- [Q4 2025 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1025378/000102537826000036/wpc2025q48-kerexh991.htm)
- [Q1 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1025378/000102537826000074/wpc2026q18-kerexh991.htm)
- [Q2 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1025378/000102537826000114/wpc2026q28-kerexh991.htm)
- [Q3 2025 – SEC-Ergebnisbericht und Dividendendetails](https://www.sec.gov/Archives/edgar/data/1025378/000102537825000141/wpc2025q38-kerexh991.htm)

Auch bei W. P. Carey entsprechen AFFO-Gesamtbetrag und AFFO je verwässerter Aktie den veröffentlichten Tabellen. Die Quartalsdividenden werden separat gespeichert und nicht aus der annualisierten Dividende rückgerechnet.


## Neu ergänzter AFFO-REIT: Prologis (PLD)

Prologis veröffentlicht AFFO als Gesamtbetrag und Core FFO je verwässerter Aktie. Eine separate AFFO-je-Aktie-Zahl wird in der verwendeten Tabelle nicht direkt ausgewiesen. Dividendenpilot berechnet diese Kennzahl daher transparent aus dem AFFO-Gesamtbetrag und den im selben Bericht angegebenen gewichteten verwässerten Aktien.

| Quartal | AFFO gesamt | Verwässerte Aktien (Tsd.) | Berechnetes AFFO je Aktie | Core FFO je Aktie | Dividende je Aktie |
|---|---:|---:|---:|---:|---:|
| Q3 2025 | 1.063,691 Mio. USD | 956.603 | 1,111946 USD | 1,49 USD | 1,01 USD |
| Q4 2025 | 1.151,521 Mio. USD | 958.019 | 1,201981 USD | 1,44 USD | 1,01 USD |
| Q1 2026 | 1.471,893 Mio. USD | 957.561 | 1,537127 USD | 1,50 USD | 1,07 USD |
| Q2 2026 | 1.322,967 Mio. USD | 957.884 | 1,381135 USD | 1,63 USD | 1,07 USD |
| Q3 2026 | 1.206,832 Mio. USD | 968.511 | 1,246069 USD | 1,60 USD | 1,07 USD |

**Methodik:** AFFO gesamt und gewichtete verwässerte Aktien stammen aus demselben Quartalsbericht; beide Werte sind in Tausend angegeben. AFFO je Aktie = AFFO gesamt / gewichtete verwässerte Aktien. Der Datensatz ist als berechnet gekennzeichnet und wird nicht als vom Unternehmen separat ausgewiesene AFFO-je-Aktie-Kennzahl ausgegeben.

Auf Basis der vier Quartale Q4 2025 bis Q3 2026 liegt die berechnete TTM-AFFO-Ausschüttungsquote bei **78,64 %**. AFFO je Aktie stieg gegenüber Q3 2025 um **12,06 %**. Die TTM-Ampel verwendet den Vier-Quartals-Vergleich; die einzelne Quartalsquote Q3 2026 liegt bei rund 85,9 %.

**Originalberichte**
- [Q3 2026 – SEC-Supplement (enthält Q3-2025-Vergleich)](https://www.sec.gov/Archives/edgar/data/1045610/000119312526422375/pld-ex99_1.htm)
- [Q4 2025 – Prologis Ergebnisbericht](https://ir.prologis.com/news-events/press-releases/detail/1029/prologis-reports-fourth-quarter-and-full-year-2025-results)
- [Q1 2026 – SEC-Supplement](https://www.sec.gov/Archives/edgar/data/1045610/000119312526157977/pld-ex99_1.htm)
- [Q2 2026 – SEC-Supplement](https://www.sec.gov/Archives/edgar/data/1045610/000119312526305416/pld-ex99_1.htm)

## Neu ergänzte FFO-Reihe: Welltower (WELL)

Welltower veröffentlicht Nareit FFO und zusätzlich eine eigene Kennzahl **Normalized FFO**. Dividendenpilot speichert Normalized FFO je verwässerter Aktie als `NORMALIZED_FFO_PER_SHARE`. Sie wird ausdrücklich weder als AFFO noch als Core FFO umetikettiert.

| Quartal | Normalized FFO je verwässerter Aktie | Quartalsdividende je Aktie |
|---|---:|---:|
| Q3 2025 | 1,34 USD | 0,74 USD |
| Q4 2025 | 1,45 USD | 0,74 USD |
| Q1 2026 | 1,47 USD | 0,74 USD |
| Q2 2026 | 1,60 USD | 0,74 USD |
| Q3 2026 | 1,67 USD | 0,85 USD |

Die separat berechnete Normalized-FFO-Ausschüttungsquote der letzten vier Quartale beträgt **49,60 %** (3,07 USD Dividende / 6,19 USD Normalized FFO je Aktie). Diese Quote wird als eigene Kennzahl gezeigt, aber nicht mit der AFFO-Ampel vermischt. Das Normalized FFO je Aktie stieg gegenüber Q3 2025 um **24,63 %**.

**Originalberichte und Dividendenquelle**
- [Q3 2026 – SEC Earnings Release & Supplement](https://www.sec.gov/Archives/edgar/data/766704/000076670426000043/a3q26combinedearningsrel.htm)
- [Q2 2026 – SEC Earnings Release](https://www.sec.gov/Archives/edgar/data/766704/000076670426000026/a2q26earningsrelease991.htm)
- [Q1 2026 – SEC Earnings Release](https://www.sec.gov/Archives/edgar/data/766704/000076670426000018/a1q26earningsrelease991.htm)
- [Q4 2025 – SEC Earnings Release](https://www.sec.gov/Archives/edgar/data/766704/000076670426000005/a4q25earningsrelease991.htm)
- [Q3 2025 – SEC Earnings Release](https://www.sec.gov/Archives/edgar/data/766704/000076670425000037/a3q25earningsrelease991.htm)
- [Welltower – offizielle Dividendenhistorie](https://welltower.com/investors/dividend-history/)

**Wichtig:** Welltower erhält weiterhin keine AFFO-Ampelfarbe. Die Normalized-FFO-Kennzahl und ihre Ausschüttungsquote bleiben separat sichtbar und dienen nicht als Ersatz für fehlende AFFO-Daten.



## Neu ergänzte AFFO-Reihen: EPR Properties (EPR) und Broadstone Net Lease (BNL)

Beide Unternehmen veröffentlichen AFFO als Gesamtbetrag und je verwässerter Aktie. Für EPR verwenden wir durchgehend die im Q3-2026-Supplement rückwirkend angepasste Definition: EPR änderte im dritten Quartal 2026 seine AFFO-Berechnung und nahm die zuvor abgezogenen Instandhaltungsinvestitionen aus der Definition heraus. Alle dargestellten Vergleichsquartale wurden vom Unternehmen neu berechnet.

### EPR Properties (EPR)

| Quartal | AFFO gesamt | AFFO je verwässerter Aktie | Erklärte Dividende |
|---|---:|---:|---:|
| Q3 2025 | 108,634 Mio. USD | 1,39 USD | 0,885 USD |
| Q4 2025 | 102,905 Mio. USD | 1,32 USD | 0,885 USD |
| Q1 2026 | 100,342 Mio. USD | 1,29 USD | 0,900 USD |
| Q2 2026 | 112,259 Mio. USD | 1,43 USD | 0,930 USD |
| Q3 2026 | 121,069 Mio. USD | 1,54 USD | 0,930 USD |

Die TTM-AFFO-Ausschüttungsquote beträgt **65,32 %** (3,645 USD erklärte Dividende / 5,58 USD AFFO je Aktie). AFFO je Aktie stieg gegenüber Q3 2025 um rund **10,79 %**. Die 15 einzelnen Monatsbeträge sind zusätzlich in `reit_dividend_payments` hinterlegt.

**Quellen**
- [Q3 2026 SEC-Ergebnisbericht mit revidierter AFFO-Definition](https://www.sec.gov/Archives/edgar/data/1045450/000104545026000050/ex991-eprx9302026earningsr.htm)
- [Q3 2026 Supplement mit fünf Quartalen und revidierter AFFO-Reihe](https://d1io3yog0oux5.cloudfront.net/_b696341f4a5d10778bfa13750061f7aa/eprkc/db/3706/34920/supplemental_operating_and_financial_data/Ex_99.3-EPR-9.30.2026_Supplemental.pdf)
- [Offizielle EPR-Dividendenhistorie](https://investors.eprkc.com/stock-information/dividends)
- [EPR-Steuerstatus der 2025-Ausschüttungen](https://investors.eprkc.com/news/detail/594/epr-properties-announces-tax-status-of-2025-distributions)

### Broadstone Net Lease (BNL)

| Quartal | AFFO gesamt | AFFO je verwässerter Aktie | Erklärte Dividende |
|---|---:|---:|---:|
| Q3 2025 | 74,314 Mio. USD | 0,37 USD | 0,290 USD |
| Q4 2025 | 75,846 Mio. USD | 0,38 USD | 0,290 USD |
| Q1 2026 | 76,850 Mio. USD | 0,38 USD | 0,2925 USD |
| Q2 2026 | 78,211 Mio. USD | 0,39 USD | 0,2925 USD |
| Q3 2026 | 77,805 Mio. USD | 0,39 USD | 0,2925 USD |

Die TTM-AFFO-Ausschüttungsquote beträgt **75,81 %** (1,1675 USD erklärte Dividende / 1,54 USD AFFO je Aktie). AFFO je Aktie stieg gegenüber Q3 2025 um rund **5,41 %**.

**Quellen**
- [Q3 2026 SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1424182/000142418226000079/bnl-20260930xexx991.htm)
- [Q3 2026 Supplemental mit fünf Quartalen AFFO und Dividenden](https://s205.q4cdn.com/607960604/files/content_files/Q32026_Supplemental.pdf)
- [Q2 2026 SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1424182/000142418226000061/bnl-20260630xexx991.htm)
- [Q1 2026 Supplemental](https://s205.q4cdn.com/607960604/files/doc_financials/2026/q1/Q12026_Supplemental.pdf#page=8)

**Wichtig:** Die TTM-Quoten vergleichen die letzten vier vollständig berichteten Quartale. Sie sind unternehmensspezifische Kennzahlen und keine automatische Anlageempfehlung.

## Neu ergänzte FFO-Reihen: Ventas (VTR) und Extra Space Storage (EXR)

Beide Unternehmen werden bewusst außerhalb der AFFO-Ampel geführt. Ventas verwendet **Normalized FFO**; Extra Space Storage weist **Nareit FFO** und **Core FFO** aus. Die Kennzahlen sind nicht gleichbedeutend mit AFFO und werden daher als eigene Typen gespeichert.

### Ventas (VTR) – Normalized FFO je Aktie

| Quartal | Normalized FFO je Aktie | Dividende je Aktie |
|---|---:|---:|
| Q3 2025 | 0,90 USD* | 0,48 USD |
| Q4 2025 | 0,89 USD | 0,48 USD |
| Q1 2026 | 0,94 USD | 0,52 USD |
| Q2 2026 | 0,97 USD | 0,52 USD |
| Q3 2026 | 0,99 USD | 0,52 USD |

*Vent﻿as aktualisierte die Berechnung des Normalized FFO ab Q1 2026 um den Ausschluss nicht zahlungswirksamer aktienbasierter Vergütungsaufwendungen und passte Vorperioden entsprechend an. Deshalb verwenden wir für Q3 2025 den im Q3-2026-Bericht ausgewiesenen Vergleichswert von 0,90 USD statt des ursprünglich im Q3-2025-Bericht genannten Werts von 0,88 USD. Das hält die Reihe methodisch vergleichbar.

Die eigenständige Normalized-FFO-Ausschüttungsquote der letzten vier Quartale beträgt **53,8 %** (2,04 USD Dividende / 3,79 USD Normalized FFO je Aktie). Das Normalized FFO je Aktie liegt im Q3-2026-Vergleich rund **10 %** über dem angepassten Vorjahreswert.

**Originalberichte und Dividendenquelle**
- [Q3 2026 – SEC-Bericht mit aktualisiertem Q3-2025-Vergleich](https://www.sec.gov/Archives/edgar/data/740260/000074026026000026/q32026earningsrelease.htm)
- [Q4 2025 – SEC-Jahresbericht](https://www.sec.gov/Archives/edgar/data/740260/000074026026000003/fullyear2025earningsrelease.htm)
- [Q1 2026 – SEC-Bericht](https://www.sec.gov/Archives/edgar/data/740260/000074026026000016/q12026earningsrelease.htm)
- [Q2 2026 – SEC-Bericht](https://www.sec.gov/Archives/edgar/data/740260/000074026026000022/q22026earningsrelease.htm)
- [Offizielle Ventas-Dividendenhistorie](https://ir.ventasreit.com/stock-info/dividend-history/default.aspx)

### Extra Space Storage (EXR) – Nareit FFO und Core FFO je Aktie

| Quartal | Nareit FFO je Aktie | Core FFO je Aktie | Dividende je Aktie |
|---|---:|---:|---:|
| Q3 2025 | 2,01 USD | 2,08 USD | 1,62 USD |
| Q4 2025 | 1,99 USD | 2,08 USD | 1,62 USD |
| Q1 2026 | 1,97 USD | 2,04 USD | 1,62 USD |
| Q2 2026 | 2,07 USD | 2,15 USD | 1,62 USD |
| Q3 2026 | 2,12 USD | 2,17 USD | 1,62 USD |

Auf Basis der vier Quartale Q4 2025 bis Q3 2026 liegt die separate **Core-FFO-Ausschüttungsquote bei 76,8 %** (6,48 USD Dividende / 8,44 USD Core FFO je Aktie). Der Wert ist ausdrücklich keine AFFO-Ampelfarbe. Core FFO je Aktie stieg gegenüber Q3 2025 um rund **4,3 %**.

**Originalberichte**
- [Q3 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1289490/000128949026000061/q32026ex991earningsrelease.htm)
- [Q2 2026 – offizieller Ergebnisbericht](https://extraspace.gcs-web.com/news-releases/news-release-details/extra-space-storage-inc-reports-2026-second-quarter-results)
- [Q1 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1289490/000128949026000034/q12026ex991earningsrelease.htm)
- [Q4 2025 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1289490/000128949026000007/q42025ex991earningsrelease.htm)
- [Q3 2025 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1289490/000128949025000020/q32025ex991earningsrelease.htm)

**Wichtig:** Ventas und Extra Space Storage erhalten keine AFFO-Ampelfarbe, solange keine vergleichbare AFFO-Reihe vorliegt. Ihre eigenen FFO-Kennzahlen und Ausschüttungsquoten bleiben davon getrennt.

 
## Drei weitere REITs mit vollständiger AFFO-Reihe

Mit Essential Properties (EPRT), Four Corners Property Trust (FCPT) und NETSTREIT (NTST) sind drei weitere Unternehmen mit fünf aufeinanderfolgenden AFFO-Quartalen Q3 2025 bis Q3 2026 ergänzt. Je Unternehmen werden AFFO-Gesamtbetrag und AFFO je verwässerter Aktie getrennt gespeichert. Die Beträge in den Originaltabellen sind in Tausend USD ausgewiesen und wurden für die Datenbank in volle USD umgerechnet. Die Per-Share-Werte sind direkt aus den Unternehmensberichten übernommen.

### Essential Properties Realty Trust (EPRT)

| Quartal | AFFO gesamt | AFFO je verwässerter Aktie | Dividende je Aktie |
|---|---:|---:|---:|
| Q3 2025 | 96,213 Mio. USD | 0,48 USD | 0,30 USD |
| Q4 2025 | 99,696 Mio. USD | 0,49 USD | 0,31 USD |
| Q1 2026 | 105,804 Mio. USD | 0,50 USD | 0,31 USD |
| Q2 2026 | 110,117 Mio. USD | 0,50 USD | 0,32 USD |
| Q3 2026 | 111,908 Mio. USD | 0,51 USD | 0,32 USD |

Die TTM-Ausschüttungsquote auf AFFO-Basis beträgt **63,0 %** (1,26 USD Dividende / 2,00 USD AFFO je Aktie). AFFO je Aktie liegt im Q3-2026-Vergleich rund **6,25 %** über Q3 2025.

**Originalberichte**
- [Q3 2026 – Ergebnisbericht mit Q3-2025-Vergleich](https://investors.essentialproperties.com/news/essential-properties-announces-third-quarter-2026-results/f825d21c-4d6e-432c-bc9a-75075c4a7276)
- [Q4 2025](https://investors.essentialproperties.com/news/essential-properties-announces-fourth-quarter-2025-results/20450aeb-f092-4315-bf74-a02635282e21)
- [Q1 2026](https://investors.essentialproperties.com/news/essential-properties-announces-first-quarter-2026-results/5ea27a9c-a58d-42d4-ae62-ae950db06bde)
- [Q2 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1728951/000172895126000049/earningsreleaseex991-worki.htm)

### Four Corners Property Trust (FCPT)

| Quartal | AFFO gesamt | AFFO je verwässerter Aktie | Quartalsdividende je Aktie |
|---|---:|---:|---:|
| Q3 2025 | 46,448 Mio. USD | 0,45 USD | 0,3550 USD |
| Q4 2025 | 48,113 Mio. USD | 0,45 USD | 0,3665 USD |
| Q1 2026 | 49,690 Mio. USD | 0,45 USD | 0,3665 USD |
| Q2 2026 | 49,486 Mio. USD | 0,45 USD | 0,3665 USD |
| Q3 2026 | 50,322 Mio. USD | 0,46 USD | 0,3666 USD* |

Die TTM-Ausschüttungsquote auf AFFO-Basis beträgt **81,0 %** (1,4661 USD Dividende / 1,81 USD AFFO je Aktie). Das ist knapp oberhalb der grünen 80-%-Grenze der AFFO-Ampel und wird daher gelb eingeordnet. AFFO je Aktie liegt im Q3-2026-Vergleich rund **2,2 %** über Q3 2025.

*FCPT wechselte ab Q3 2026 auf monatliche Dividenden. Die Quartalssumme 0,3666 USD ergibt sich aus drei veröffentlichten Monatsbeträgen zu je 0,1222 USD. Diese drei Monatszahlungen sind zusätzlich separat in der Zahlungstabelle hinterlegt, damit der Dividendenkalender den monatlichen Rhythmus abbilden kann.

**Originalberichte**
- [Q3 2025](https://investors.fcpt.com/news/news-details/2025/FCPT-Announces-Third-Quarter-2025-Financial-and-Operating-Results/default.aspx)
- [Q4 2025](https://investors.fcpt.com/news/news-details/2026/FCPT-Announces-Fourth-Quarter-2025-Financial-and-Operating-Results/default.aspx)
- [Q1 2026](https://investors.fcpt.com/news/news-details/2026/FCPT-Announces-First-Quarter-2026-Financial-and-Operating-Results/)
- [Q2 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1650132/000119312526324153/fcpt-ex99_1.htm)
- [Q3 2026](https://investors.fcpt.com/news/news-details/2026/FCPT-Announces-Third-Quarter-2026-Financial-and-Operating-Results/default.aspx)

### NETSTREIT (NTST)

| Quartal | AFFO gesamt | AFFO je verwässerter Aktie | Dividende je Aktie |
|---|---:|---:|---:|
| Q3 2025 | 28,049 Mio. USD | 0,33 USD | 0,215 USD |
| Q4 2025 | 28,167 Mio. USD | 0,33 USD | 0,215 USD |
| Q1 2026 | 33,224 Mio. USD | 0,34 USD | 0,220 USD |
| Q2 2026 | 35,491 Mio. USD | 0,35 USD | 0,220 USD |
| Q3 2026 | 37,506 Mio. USD | 0,35 USD | 0,225 USD |

Die TTM-Ausschüttungsquote auf AFFO-Basis beträgt **64,2 %** (0,88 USD Dividende / 1,37 USD AFFO je Aktie). AFFO je Aktie liegt im Q3-2026-Vergleich rund **6,1 %** über Q3 2025.

**Originalberichte und Vergleichsdaten**
- [Q3 2026 Supplemental Financial Information – Fünf-Quartals-Vergleich](https://www.sec.gov/Archives/edgar/data/1798100/000162828026066715/a3q26_formattedsupplemen.htm)
- [Q4 2025 – Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1798100/000162828026006843/netstreitearningsrelease-q.htm)
- [Q1 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1798100/000162828026026004/a1q26formattedsupplement.htm)
- [Q2 2026 – SEC-Ergebnisbericht](https://www.sec.gov/Archives/edgar/data/1798100/000162828026049210/netstreitearningsrelease.htm)

**Datenabgrenzung:** Für alle drei Unternehmen werden ausschließlich die veröffentlichten AFFO-Zahlen verwendet. FCPTs Umstellung auf monatliche Dividenden wird durch Quartalsaggregation und separate Monatszahlungen abgebildet; derselbe Betrag wird nicht doppelt als zwei unterschiedliche Ausschüttungen gezählt.

 
## Aktienfinder: Filter und Dividendendaten-Qualität

Der MVP-Aktienfinder nutzt die verifizierte Datenbasis der 200 Wertpapierzuordnungen und `search_mvp_securities_with_valuation_filters_v5`. Unterstützte Suchkriterien sind Name/Ticker, Sektor, Branche, Mindest-Dividendenrendite, KGV-Unter- und Obergrenze sowie Sortierung nach Rendite, KGV, Name oder Ticker.

Die Rendite wird nur angezeigt, wenn Kurswährung, Dividendenwährung und Aktualität zusammenpassen. Zusätzlich prüft v5 auffällige Werte aus SEC CompanyFacts: Per-Share-Angaben über 25 USD oder annualisierte Raten über 100 USD werden als `review_scale` verborgen. Ein Anstieg des letzten erklärten Dividendenbetrags um mehr als 50 % gegenüber der vorherigen Meldung wird als `review_change` gekennzeichnet und ebenfalls nicht in eine Renditeberechnung aufgenommen. Rohdaten werden dadurch nicht gelöscht oder umgeschrieben.

Diese konservative Regel reduziert falsch-positive Renditen. Sie kann echte, ungewöhnlich hohe Ausschüttungssteigerungen vorübergehend ebenfalls zurückhalten; solche Fälle benötigen eine Prüfung anhand der Originalmeldung. KGV basiert auf dem letzten verfügbaren Jahres-EPS und wird nur bei positiver EPS-Basis angezeigt.

 
**Detailanalyse:** Die Unternehmensdetailansicht nutzt denselben SEC-Dividenden-Schutzfilter wie der Aktienfinder. Verdächtige letzte Meldungen werden dort ebenfalls nicht als TTM-Basis oder REIT-Ausschüttungsquote verwendet, sondern mit einem Hinweis versehen. Die SEC-Rohdaten bleiben unverändert.
