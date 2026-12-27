# REIT-Datenabdeckung – Stand 27.12.2026

## Datenbestand

Die Tabelle `public.reit_metrics` enthält 60 Datensätze für sechs REIT-Unternehmen. Alle gespeicherten Kennzahlen haben eine Quellenangabe, eine HTTPS-URL zum Bericht, einen Berichtszeitraum und ein Berichtsdatum.

| Unternehmen | Kürzel | Zeiträume | Kennzahlen | Datensätze |
|---|---:|---|---|---:|
| Realty Income | O | Q3 2025 bis Q3 2026 (5 Quartale) | FFO, FFO/Aktie, AFFO, AFFO/Aktie | 20 |
| VICI Properties | VICI | Q3 2025 bis Q3 2026 (5 Quartale) | FFO, FFO/Aktie, AFFO, AFFO/Aktie | 20 |
| Gaming & Leisure Properties | GLPI | Q3 2025 und Q3 2026 | FFO, FFO/Aktie, AFFO, AFFO/Aktie | 8 |
| American Tower | AMT | Q3 2025 und Q3 2026 | AFFO, AFFO/Aktie | 4 |
| Crown Castle | CCI | Q3 2025 und Q3 2026 | AFFO, AFFO/Aktie | 4 |
| Iron Mountain | IRM | Q3 2025 und Q3 2026 | AFFO, AFFO/Aktie | 4 |

Die Daten sind in `supabase/reit_metrics_q3_2026_seed.sql` als wiederholbar ausführbares, idempotentes SQL-Skript dokumentiert. Es fügt nur Zeilen ein, für die noch keine Kombination aus Unternehmen, Kennzahltyp und Quartalsende vorhanden ist.

## Quellen

- **Realty Income:** [Q3 2026 SEC-Supplement](https://www.sec.gov/Archives/edgar/data/726728/000072672826000056/realtyincomeq32026supple.htm)
- **VICI Properties:** [Q3 2026 Financial Supplement](https://investors.viciproperties.com/static-files/8c323d8b-8cba-49bc-bc9b-680632632829)
- **GLPI:** [Q3 2026 SEC-Earnings-Release](https://www.sec.gov/Archives/edgar/data/1575965/000157596526000075/glpi-2026930ex991final.htm)
- **American Tower:** [Q3 2026 Financial Results](https://americantower.gcs-web.com/news-releases/news-release-details/american-tower-corporation-reports-third-quarter-2026-financial)
- **Crown Castle:** [Q3 2026 Results](https://investor.crowncastle.com/news-releases/news-release-details/crown-castle-reports-third-quarter-2026-results-and-updates)
- **Iron Mountain:** [Q3 2026 Results](https://investors.ironmountain.com/news/news-details/2026/Iron-Mountain-Reports-Third-Quarter-2026-Results/default.aspx)

Die Q3-2026- und Q3-2025-Kennzahlen der vier neu ergänzten Unternehmen wurden mit den verlinkten Originalberichten abgeglichen. Der Frontend-Abgleich bestätigt nur die jeweils hinterlegten Kennzahltypen und Perioden; er behauptet nicht, dass nicht hinterlegte FFO-Kennzahlen ebenfalls geprüft wurden.

## Aktuelle Aussagekraft der Ampel

Die REIT-Ampel verwendet derzeit drei Signale:

1. AFFO-Ausschüttungsquote auf Basis von vier aufeinanderfolgenden AFFO-je-Aktie-Quartalen (TTM).
2. Wachstum des AFFO je Aktie gegenüber dem Vorjahresquartal.
3. Dividendenwachstum im vergleichbaren Vorjahreszeitraum.

Für AMT, CCI, GLPI und IRM liegen zunächst zwei vergleichbare AFFO-Perioden (Q3 2025 und Q3 2026) vor. Deshalb können AFFO-Wachstum und Dividendenwachstum berechnet werden; eine TTM-Ausschüttungsquote und eine endgültige Ampel sind noch nicht verfügbar. Das Ergebnis wird als **vorläufig** ausgewiesen. Fehlende Quartale werden nicht interpoliert.

| Kürzel | AFFO/Aktie Q3 2026 | AFFO/Aktie YoY | Dividende Q3 2026 | Dividende YoY | AFFO-Ausschüttungsquote Q3 |
|---|---:|---:|---:|---:|---:|
| AMT | 2,87 USD | +3,24 % | 1,79 USD | +5,29 % | 62,4 % |
| CCI | 1,24 USD | +10,71 % | 1,063 USD | 0,00 % | 85,7 % |
| GLPI | 1,04 USD | +7,22 % | 0,82 USD | +5,13 % | 78,8 % |
| IRM | 1,53 USD | +15,91 % | 0,864 USD | +10,06 % | 56,5 % |

Die Quartals-Ausschüttungsquote ist eine Momentaufnahme für dasselbe Berichtsquartal. Sie ersetzt nicht die TTM-Quote und sollte nicht isoliert als Nachhaltigkeitsurteil verwendet werden.

## Datenqualitätsregeln im Frontend

Die REIT-Ampel wird grau gehalten, wenn die jüngste Periode strukturell unzuverlässig ist. Geprüft werden unter anderem:

- eindeutige Zeilen je Kennzahltyp und Quartal,
- vollständiges AFFO-/AFFO-je-Aktie-Paar,
- übereinstimmender Quartalszeitraum (70 bis 105 Tage),
- positive Werte und gleiche Währung,
- vorhandene Quellenangaben mit HTTPS-Berichtslink,
- Abweichungen vom hinterlegten Originalbericht.

Die Datenprüfung ist eine technische Plausibilitätskontrolle. Sie ersetzt weder eine vollständige manuelle Prüfung aller Unternehmensangaben noch die qualitative Analyse eines REITs.

## Nächste sinnvolle Ausbaustufe

Für AMT, CCI, GLPI und IRM sollten Q4 2025, Q1 2026 und Q2 2026 aus den jeweiligen Originalberichten ergänzt werden. Erst danach kann für diese vier Unternehmen die TTM-Ausschüttungsquote auf Basis von vier lückenlosen AFFO-Quartalen berechnet und die Ampel um das dritte Signal ergänzt werden. Die Daten sollten je Unternehmen einzeln geprüft werden; AFFO-Definitionen sind nicht in jedem Fall vollständig vergleichbar.
