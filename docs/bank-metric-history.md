# Bankkennzahlen aus SEC CompanyFacts

**Stand: 24.12.2026**

## Zweck und Abgrenzung

Fifth Third Bancorp (FITB), Goldman Sachs (GS) und Regions Financial (RF) werden in Dividendenpilot bei allgemeinen Fundamentaldaten weiterhin als `partial` geführt, weil ein mit Industrieunternehmen vergleichbarer Gesamtumsatz nicht vorliegt.

Für diese drei Banken gibt es deshalb einen eigenen Kennzahlenblock. Diese Kennzahlen sind keine Ersatz-Umsätze und fließen nicht in `company_revenue_quarters` ein.

## Kennzahlen und SEC-Fakten

| Anzeige | US-GAAP-Fakt | Behandlung |
|---|---|---|
| Nettozinsertrag | `InterestIncomeExpenseNet` | direkt berichteter Wert |
| Zinsunabhängige Erträge | `NoninterestIncome` | direkt berichteter Wert |
| Gesamtertrag | Nettozinsertrag + zinsunabhängige Erträge | abgeleitete Summe; keine FTE-Korrektur |
| Kredit- und sonstige Risikovorsorge | `ProvisionForLoanLeaseAndOtherLosses` | direkt berichteter Wert, SEC-Vorzeichen bleibt erhalten |
| Zinsunabhängige Aufwendungen | `NoninterestExpense` | direkt berichteter Wert |
| Nettogewinn | `NetIncomeLoss` | direkt berichteter Wert |

Die Freigabe ist unternehmensbezogen in `company_bank_metric_approvals` gespeichert. Sie gilt nur für die drei genannten NYSE-Ticker.

## Q3 2026 – Quartal bis 30.09.2026

Alle Beträge in USD.

| Kennzahl | Fifth Third (FITB) | Goldman Sachs (GS) | Regions Financial (RF) |
|---|---:|---:|---:|
| Nettozinsertrag | 2,271 Mrd. | 3,770 Mrd. | 1,298 Mrd. |
| Zinsunabhängige Erträge | 1,008 Mrd. | 14,909 Mrd. | 0,675 Mrd. |
| Gesamtertrag, aus Komponenten | 3,279 Mrd. | 18,679 Mrd. | 1,973 Mrd. |
| Kredit- und sonstige Risikovorsorge | 0,122 Mrd. | 0,368 Mrd. | 0,068 Mrd. |
| Zinsunabhängige Aufwendungen | 2,049 Mrd. | 11,308 Mrd. | 1,118 Mrd. |
| Nettogewinn | 0,866 Mrd. | 5,294 Mrd. | 0,631 Mrd. |

Primärquellen:
- FITB: [Fifth Third – Q3 2026 Results](https://ir.53.com/news/news-details/2026/Fifth-Third-Bancorp-Reports-Third-Quarter-2026-Earnings/default.aspx).
- GS: [Goldman Sachs – Q3 2026 Form 10-Q](https://www.sec.gov/Archives/edgar/data/886982/000088698226000532/gs-20260930.htm).
- RF: [Regions – Q3 2026 Results](https://ir.regions.com/news-events/press-releases/news-details/2026/Regions-Reports-Earnings-of-611-Million-and-EPS-of-0-71-in-3Q-2026/default.aspx).

## Periodenlogik

Die View `company_bank_metric_quarters` gibt ausschließlich Quartalswerte zurück:

- Direkt gemeldete Quartalswerte werden unverändert übernommen.
- Wenn ein 10-Q/10-K nur kumulierte Jahreswerte (YTD) enthält, wird das Einzelquartal aus der Differenz zum vorherigen kumulierten Berichtszeitraum gebildet.
- Ein Jahreswert wird nicht als Quartal angezeigt. Der Jahresbericht kann zur Ermittlung des vierten Quartals dienen.
- Negative Kreditvorsorgewerte werden nicht auf null gesetzt oder im Betrag umgedreht. Sie können eine Auflösung früherer Vorsorge darstellen.

Die Datenbank-View speichert zusätzlich Berechnungsmethode, SEC-Formular, Einreichungsdatum, Fact-Tag und Accession Number.

## Technische Objekte und Rechte

- Tabelle `company_bank_metric_approvals`: 15 Freigaben (5 Kennzahlen × 3 Banken).
- View `company_bank_metric_quarters`: separate Quartalshistorie und Gesamtertrag aus Komponenten.
- Importer `import-sec-facts`: Version 9 aktiv; die vier zusätzlichen Fakten-Tags werden für alle Importe berücksichtigt, aber nur für die drei genehmigten Banken in der Bankkennzahlen-View verwendet.
- Analyse-API `get-company-analysis`: Version 27 aktiv; liefert `bank_metrics` nur für FITB, GS und RF.
- Beide Datenbankobjekte sind für den öffentlichen Zugriff gesperrt. RLS ist aktiviert; anon/authenticated besitzen keine Leserechte. Der API-Server greift mit `service_role` zu.
- Die UI zeigt die Bankkennzahlen in einem eigenen Abschnitt. Der generische Status `fundamentals=partial` bleibt bewusst bestehen.

## Abgrenzung des Gesamtertrags

Der angezeigte Gesamtertrag ist die Summe aus dem standardisierten SEC-Nettozinsertrag und den zinsunabhängigen Erträgen. Er wird nicht automatisch mit einer FTE-adjusted Total-Revenue-Angabe gleichgesetzt. Beispiel: Fifth Third berichtet zusätzlich einen FTE-adjusted Gesamtwert; der Dividendenpilot-Gesamtertrag bleibt die klar dokumentierte Summe der beiden SEC-Komponenten.
