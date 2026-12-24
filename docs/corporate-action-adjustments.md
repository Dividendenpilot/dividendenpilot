# Verifizierte Kapitalmaßnahmen und Kursanpassungen

**Stand: 24.12.2026**

## Grundsatz

Dividendenpilot speichert Provider-Kurse in `daily_prices` unverändert als Rohdaten. Bestätigte Aktiensplits werden separat erfasst. Eine eigene Datenbank-View berechnet daraus einen splitbereinigten Schlusskurs, ohne Rohdaten zu überschreiben.

Ein Split-adjustierter Kurs ist nicht automatisch ein dividendenbereinigter Kurs. Die derzeitige Reihe berücksichtigt nur bestätigte Aktiensplits und ist deshalb keine Total-Return-Reihe.

## Bestätigte Ereignisse

| Wertpapier | Kapitalmaßnahme | Erste Handelssitzung auf neuer Basis | Anpassung älterer Kurse | Quelle |
|---|---|---:|---:|---|
| APH · Amphenol | 2:1 Split | 03.09.2026 | × 0,5 | [Amphenol IR, 06.08.2026](https://investor.amphenol.com/news-and-events/news-details/2026/Amphenol-Announces-Two-for-One-Stock-Split-and-Third-Quarter-2026-Dividend/default.aspx) |
| AMCR · Amcor | 1:5 Reverse-Split | 15.01.2026 (erste IEX-Session auf neuer Basis; rechtlich wirksam 14.01.2026) | × 5,0 | [Amcor SEC Filing](https://www.sec.gov/Archives/edgar/data/1748790/000174879026000022/amcr-20260630.htm) |

### Rechenregel

Das gespeicherte Verhältnis beschreibt neue Aktien je alter Aktie:

- 2:1 Split: ältere Kurse × 1/2.
- 1:5 Reverse-Split: ältere Kurse × 5.

Die erste Handelssitzung auf der neuen Preisbasis wird nicht angepasst. Nur Datensätze mit einem früheren Kursdatum erhalten den Faktor.

## Technische Objekte und Schutz

- Tabelle: `security_corporate_actions`
- View: `daily_prices_split_adjusted`
- Privater Prüf-View: `daily_price_split_candidates`
- Die Tabelle hat RLS aktiviert. Direkte Rechte für `anon` und `authenticated` sind entzogen; Zugriff verbleibt bei `service_role`.
- Die beiden Ereignisse haben jeweils eine konkrete Primärquelle und stehen auf `confirmed`.
- Rohdaten in `daily_prices` bleiben unberührt.
- Die Prüf-View markiert nur auffällige Preisverhältnisse. Keine Erkennung wird automatisch als Split gespeichert oder zur Kursänderung benutzt.

## Verifikation am 24.12.2026

- `daily_prices`: 50.200 rohe historische Kurszeilen.
- `daily_prices_split_adjusted`: dieselben 50.200 Zeilen plus separater Split-Faktor und splitbereinigter Schlusskurs.
- 191 historische Zeilen aus APH und AMCR werden angepasst; das entspricht den vor der jeweiligen Umstellung gespeicherten Handelstagen.
- APH: 160,085 USD am 02.09.2026 → 80,0425 USD splitbereinigt; 82,065 USD am 03.09.2026 bleibt unverändert.
- AMCR: 8,825 USD am 14.01.2026 → 44,125 USD splitbereinigt; 44,13 USD am 15.01.2026 bleibt unverändert.
- Die engere Kandidatenprüfung zeigt neun weitere ungeklärte Kurssprünge. Diese bleiben unbestätigt und werden nicht angepasst.

## Lizenzgrenzen

Der kostenlose EODHD-Tarif ist für persönliche/private Nutzung vorgesehen und untersagt die Bereitstellung der Daten in öffentlichen Websites, Apps oder anderen Produkten. Auch die kostenlose Twelve-Data-Stufe ist nicht als allgemeine öffentliche Datenlizenz zu verstehen. Daher werden diese Free-Tarife nicht zur Versorgung einer öffentlichen Dividendenpilot-Seite verwendet.

Sparcero IEX bleibt für die bestehende, unter den dokumentierten MVP-Bedingungen freigegebene Rohdatenversorgung im Einsatz. Es liefert jedoch keine split- oder dividendenbereinigte Schlusskursreihe. Für öffentliche Adjusted-Close- oder Total-Return-Daten ist vor der Einbindung eine ausdrücklich passende Datenlizenz erforderlich.



## Prüfung weiterer auffälliger Kurswechsel · 24.12.2026

Neun Kandidaten wurden recherchiert und als keine weiteren Aktiensplits eingestuft:

- Acht Ereignisse waren Marktreaktionen auf Unternehmensnachrichten (NVDA, FMC zweimal, EIX, IBM, ACN, INTC und UNH).
- FDX am 01.06.2026 war die Abspaltung von FedEx Freight und damit eine andere Kapitalmaßnahme, kein Split. Für eine spätere Total-Return-Reihe muss eine Spin-off-Behandlung gesondert umgesetzt werden.
- Die Entscheidungen sind in `daily_price_anomaly_reviews` mit Quellen und Begründung dokumentiert. Die Tabelle ist privat (RLS, keine anon/authenticated-Leserechte).
- `daily_price_split_candidates` zeigt nach der Prüfung null ungeklärte Kandidaten.
- Keine der neun Entscheidungen verändert Rohkurse oder Split-Faktoren. Die Kurskorrektur bleibt auf zwei bestätigte Aktiensplits begrenzt (APH und AMCR).
- Detaillierte Quellen und Ereignisbeschreibungen stehen in `docs/data-quality-audit.md`.
