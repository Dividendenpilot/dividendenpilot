# Datenqualitäts-Audit – 200er-MVP

**Stand: 24.12.2026**

## Umfang und Identität

- 200 aktive, verifizierte Sparcero-IEX-Wertpapierzuordnungen sind für das MVP vorhanden.
- Börsenabdeckung: 164 NYSE und 36 Nasdaq.
- Alle 200 MVP-Wertpapiere haben eine verknüpfte Gesellschaft und SEC-CIK.

## Sektor- und Branchenstammdaten · 24.12.2026

Alle 200 aktiven, verifizierten MVP-Unternehmen verfügen jetzt über eine SEC-basierte SIC-Klassifikation. Die Originaldaten stammen aus der offiziellen SEC-Submissions-API und wurden gegen den jeweiligen MVP-Ticker geprüft: 200/200 Ticker bestätigt, 200/200 SIC-Codes und Beschreibungen vorhanden, 0 Abweichungen und 0 Importfehler. Es liegen 103 unterschiedliche SIC-Codes vor.

- Die Originalfelder `sic` und `sicDescription` werden getrennt in `company_sic_classifications` mit CIK, Ticker, direkter SEC-Quell-URL und Abrufzeitpunkt gespeichert.
- `companies.industry` enthält die originale SEC-SIC-Beschreibung. `companies.sector` und `securities.sector` enthalten eine eigene, elfteilige Dividendenpilot-Sektorgruppe.
- Verteilung: Basiskonsumgüter 23, Energie 10, Finanzen 36, Gesundheitswesen 19, Immobilien 14, Industrie 29, Kommunikationsdienste 4, Rohstoffe 14, Technologie 17, Versorger 20, Zyklischer Konsum 14.
- Die Zuordnung ist eine regelbasierte Oberkategorie mit gezielten Unternehmensausnahmen. Sie ist ausdrücklich keine GICS-Klassifikation und keine unabhängige manuelle Unternehmensanalyse. Die originale SEC-Branchenbeschreibung bleibt unverändert sichtbar.
- Die Analyse-API liefert Sektor und Branche bereits im `company`-Objekt. Suchtreffer verwenden zusätzlich die read-only RPC `search_mvp_securities_with_sector`; Suchtreffer und Aktienanalyse zeigen Sektor und SEC-Branche mit Erklärung der Klassifikationsgrundlage.
- `search_mvp_securities_with_sector` ist eine öffentliche, schreibgeschützte SECURITY-DEFINER-Such-RPC mit leerem `search_path`. Sie gibt nur aktive, verifizierte MVP-Wertpapiere zurück und begrenzt die Trefferzahl auf maximal 50; die Original-Such-RPC bleibt unverändert. Security Advisor: 25 RLS-Tabellen ohne Nutzer-Policies (direkte anon/authenticated-Rechte entzogen), vier bewusst freigegebene read-only Such-RPCs, zwei Extensions im public-Schema. Health Advisor: keine Lints.
- Die Tabelle `company_sic_classifications` hat RLS aktiviert; anon/authenticated besitzen keine Tabellenrechte, nur `service_role` kann sie lesen und ändern. Der interne Import-Worker ist durch den vorhandenen Worker-Schlüssel geschützt; kein zusätzlicher Cron wurde eingerichtet.
- Dokumentation: `docs/company-sector-classification.md`. Primärquelle: [SEC EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces).

## Fundamentaldaten

- SEC CompanyFacts enthält insgesamt 484.394 Fact-Zeilen für die 200 MVP-Gesellschaften nach dem gezielten SJM-/VLO-Nachimport am 24.12.2026.
- Im verifizierten 200er-MVP sind nach gezieltem SEC-Nachimport 197 Gesellschaften beim Datentyp `fundamentals` als `current` markiert; 3 bleiben `partial`.
- Die drei weiterhin partiellen Fälle sind FITB, GS und RF. SJM und VLO wurden über einen unternehmensbezogen freigegebenen standardisierten SEC-Umsatz-Tag ergänzt.
- Die drei partiellen Fälle besitzen aktuelle SEC-Fakten, unter anderem Gewinn je Aktie, Nettogewinn, Bilanzdaten und/oder Cashflow-Kennzahlen. Bei FITB, GS und RF fehlt weiterhin ein fachlich vergleichbarer, konsolidierter Bank-Umsatz-Tag. Bei SJM und VLO wurde `RevenueFromContractWithCustomerIncludingAssessedTax` nach Prüfung der aktuellen SEC-Belege gezielt für genau diese Unternehmen freigegeben und importiert.
- Es wird kein Ersatzwert aus Nettogewinn, Bilanzsumme oder operativem Cashflow als Umsatz ausgegeben. Die drei Banken bleiben deshalb `partial`, obwohl ihre branchenspezifischen Kennzahlen separat verfügbar sind; diese ersetzen keinen Industrie-Umsatz.

## Dividendenhistorie und angekündigte Zahlungstermine

- 192 Gesellschaften sind beim Datentyp `dividends` als `current` markiert; 8 Gesellschaften sind `partial` (davon 6 mit mehr als 18 Monate alten SEC-Zeiträumen und 2 ohne geeignete standardisierte SEC-Historie).
- Die SEC-Fakten werden über `company_dividend_declarations`, `company_dividend_quarters` und `company_dividend_analysis` verwendet. `company_dividend_quarters` enthält 10.524 Quartalszeilen von 198 Unternehmen, die Analyseansicht 3.302 Zeilen mit berechnetem TTM-Wert.
- Die separate Tabelle `dividends` ist derzeit leer; sie wird nicht als Quelle der SEC-Dividendenanalyse verwendet. SEC CompanyFacts liefern häufig Dividenden je Aktie über Berichtsperioden, aber keine verlässlichen Ex- und Zahlungstage für jede historische Ausschüttung.
- Die zentrale Ankündigungstabelle `company_dividend_announcements` enthält nach dem Audit 32 bestätigte Zahlungstermine aus 32 Unternehmen für 2027 sowie 2 bestätigte Zahlungstermine für 2026.
- Die zwei partiellen SEC-Fälle sind Danaher (DHR) und Ingersoll Rand (IR). Für beide wurden offizielle IR-Mitteilungen separat als Unternehmensankündigungen hinterlegt:
  - DHR: 0,40 USD je Aktie, Erklärung 08.12.2026, Record Date 23.12.2026, Zahlung 29.01.2027.
  - IR: 0,02 USD je Aktie, Erklärung 22.10.2026, Record Date 12.11.2026, Zahlung 03.12.2026.
- Der SEC-CompanyFacts-Status bleibt bei DHR und IR bewusst `partial`, weil eine historische standardisierte SEC-Faktenreihe weiterhin fehlt. Die ergänzenden IR-Einzelmeldungen werden nicht fälschlich als vollständige SEC-Historie deklariert.
- Ex-Tage werden ausschließlich gespeichert, wenn die Unternehmens- oder SEC-Primärquelle sie ausdrücklich nennt.

## Tageskurshistorie

- 50.200 Kurseinträge in `daily_prices`.
- Alle 200 Wertpapiere haben genau 251 Tageszeilen.
- Abgedeckter Zeitraum: 22.12.2025 bis 22.12.2026.
- Datenquelle: Sparcero IEX.
- Der IEX-Import liefert keinen Provider-`adjusted_close_price`; die Rohwerte in `daily_prices` bleiben unverändert und sind nicht um Aktiensplits oder Dividenden bereinigt. Für zwei primärquellenbestätigte Splits existiert inzwischen die separate private View `daily_prices_split_adjusted` (siehe unten). Sie berechnet ausschließlich Split-Faktoren, keine Dividendenanpassung und keinen Total Return.
- IEX ist ein einzelner Handelsplatz und kein konsolidierter US-Marktfeed. Diese Quelleinschränkung muss bei Kursanzeigen sichtbar bleiben.

## Datenqualität und nächste Verbesserungen

1. **Revenue-Abdeckung der drei partiellen Banken:** Der generische Industrie-Umsatz bleibt bewusst `partial`; Bankkennzahlen werden als eigener Datentyp angezeigt und nicht in die Umsatzreihe gemischt.
2. **Historische Dividendendaten:** Unternehmensmitteilungen mit Ex- und Zahlungstagen ergänzen, wo Primärquellen die Termine liefern. SEC-Berichtsperioden nicht als echte Ausschüttungstage umdeuten.
3. **Kursbereinigung:** Bestätigte Aktiensplits in der separaten Split-View pflegen. Ein öffentlicher Adjusted-Close-/Total-Return-Datenfeed bleibt offen, bis eine dafür passende öffentliche Datenlizenz vorliegt. Bis dahin keine Total-Return-Performance ausgeben.
4. **IR-Quellenabdeckung:** Der GlobeNewswire-RSS-Feed ist nur ein zusätzlicher Hinweis-Kanal mit einem rollierenden 20-Meldungs-Fenster. Er ersetzt keine gezielte Prüfung offizieller Unternehmens-IR-Kanäle.

## Verifikationsregeln

- Fehlende Daten bleiben als fehlend markiert.
- Ein Zahlungstag wird nie aus einem historischen Quartalsmuster hochgerechnet.
- SEC-Fakten und Unternehmensmeldungen behalten ihre jeweilige Primärquelle.
- Keine kostenpflichtigen Datenanbieter oder Tarif-Upgrades ohne ausdrückliche Freigabe.


## Live-Verifikation der ergänzten IR-Daten

Am 24.12.2026 wurden die beiden Datensätze zusätzlich über die bestehende `get-company-analysis`-API geprüft:

- DHR: HTTP 200; die jüngste offizielle IR-Erklärung wird als Quelle der annualisierten Rate mit 0,40 USD × 4 = 1,60 USD je Aktie verwendet. Der nächste angekündigte Zahlungstermin wird mit 29.01.2027 erkannt.
- IR: HTTP 200; die jüngste offizielle IR-Erklärung wird als Quelle der annualisierten Rate mit 0,02 USD × 4 = 0,08 USD je Aktie verwendet. Der Zahlungstermin 03.12.2026 liegt bereits zurück, daher wird kein nächster Zahlungstermin ausgegeben.
- Bei beiden bleibt `dividend_ttm_per_share` bewusst `NULL`, weil keine geeignete SEC-Dividendenreihe für eine belastbare TTM-Berechnung vorhanden ist. Die annualisierte aktuelle Rate und der TTM-Wert werden nicht miteinander verwechselt.


## Aktualitätsprüfung der SEC-Dividendenhistorie · 24.12.2026

Der SEC-Fakten-Worker prüfte den Dividendenstatus zuvor nur darauf, ob mindestens ein geeigneter Dividenden-je-Aktie-Fakt existierte. Ein sehr alter Datensatz konnte dadurch fälschlich als `current` erscheinen.

Die Regel ist jetzt korrigiert:
- `dp-sec-facts-worker` Version 8 setzt den SEC-Dividendenstatus nur dann auf `current`, wenn der letzte geeignete SEC-Berichtszeitraum höchstens 548 Tage (18 Monate) zurückliegt.
- Fehlen geeignete Fakten, fehlt ein auswertbarer Zeitraum oder ist der letzte Zeitraum älter als 18 Monate, lautet der Status `partial`.
- Die 18-Monats-Grenze lässt jährliche und halbjährliche Meldezyklen zu, verhindert aber, dass jahrelang unveränderte Reihen als aktuell gelten.
- Die historischen Fakten werden nicht gelöscht oder überschrieben. Der Status weist lediglich auf fehlende Aktualität bzw. Abdeckung hin.

Bei der Prüfung der 200 verifizierten MVP-Titel wurden sechs zuvor fälschlich aktuelle Reihen auf `partial` gesetzt:
- HSY: letzter geeigneter Zeitraum 04.04.2010.
- SLB: 30.06.2012.
- LEN: 31.05.2023.
- AMP: 31.12.2023.
- INTC: 28.12.2024.
- BXP: 31.12.2024.

DHR und IR bleiben die zwei bereits bekannten `partial`-Fälle ohne geeignete standardisierte SEC-Historie. Gesamtstand: 192/200 `current`, 8/200 `partial`.

Zusätzliche Schutzmechanismen der Analyse-API (Version 27): Ein SEC-TTM-Wert wird nur aus Berichts-/Einreichungsdaten der letzten 210 Tage übernommen. Dieselbe Frischeprüfung gilt jetzt auch für alle alternativen TTM-Wege: aktuelle YTD-Meldungen, SEC-Quartalsreihen, Monatszahlungen und REIT-Quartalszahlungen. Für SEC-Fakten müssen sowohl Berichtszeitraum als auch Einreichung frisch sein (210 Tage für TTM, 180 Tage für die annualisierte aktuelle Rate); Monats- und REIT-Zahlungen benötigen ebenfalls einen frischen letzten Zeitraum. Eine aktuelle Unternehmens-IR-Ankündigung bleibt als eigenständige Primärquelle nutzbar.


Live-API-Smoke-Tests nach der Aktualisierung der TTM-Frischeprüfung:
- HSY und AMP: jeweils HTTP 200; Dividendenstatus `partial`; SEC-TTM und annualisierte Rate `null`, obwohl historische SEC-Dividendenwerte vorhanden sind.
- DHR: HTTP 200; Dividendenstatus `partial`; TTM `null`, aber annualisierte aktuelle Rate 1,60 USD je Aktie aus der offiziellen IR-Erklärung vom 08.12.2026. Eine frische Unternehmensmeldung bleibt somit nutzbar, ohne eine nicht vorhandene SEC-TTM-Historie vorzutäuschen.

## Anzeige in der Aktienanalyse

- Die Analyse-API liefert je Unternehmen zusätzlich den Status für `fundamentals` und `dividends` aus `company_data_status`.
- Die Aktienanalyse zeigt beide Datenbereiche unter „Datenqualität“ getrennt an.
- `current` wird mit dem letzten erfassten Berichtszeitraum erklärt.
- `partial` bei Fundamentaldaten weist darauf hin, dass ein vergleichbarer standardisierter Umsatzwert fehlen kann; fehlende Werte werden nicht geschätzt.
- `partial` bei Dividenden weist auf eine unvollständige SEC-Historie hin. Separat bestätigte Unternehmensmeldungen können dennoch angezeigt werden; eine TTM-Rendite wird nur mit vollständiger Historie berechnet.
- Live-API-Tests für DHR, VLO und AAPL am 24.12.2026: jeweils HTTP 200; Statusdaten wurden korrekt geliefert.
- Die Vercel-Vorschau für Commit `a225d5c3681f18317c2c1aa0cb7f71c4739aff9c` ist `READY`. Der ausgelieferte HTML-Inhalt wurde auf die neue Datenqualitätsanzeige und ihre Hinweistexte geprüft.


## Verifizierte Aktiensplits und splitbereinigte Kursreihe

Am 24.12.2026 wurden zwei auffällige Kurswechsel mit Primärquellen abgeglichen:

- **Amphenol (APH):** 2:1-Aktiensplit. Die zusätzlichen Aktien wurden am 02.09.2026 verteilt; die Aktie handelte ab 03.09.2026 auf der neuen Basis. Der IEX-Schlusskurs vom 02.09.2026 beträgt 160,085 USD und wird in der separaten Split-Ansicht mit 0,5 auf 80,0425 USD umgerechnet. Der Kurs vom 03.09.2026 (82,065 USD) bleibt unverändert. Quelle: [Amphenol Investor Relations](https://investor.amphenol.com/news-and-events/news-details/2026/Amphenol-Announces-Two-for-One-Stock-Split-and-Third-Quarter-2026-Dividend/default.aspx).
- **Amcor (AMCR):** 1:5-Reverse-Split, rechtlich wirksam am 14.01.2026. Der erste IEX-Tageskurs auf der neuen Preisbasis liegt am 15.01.2026. Daher wird der Schlusskurs vom 14.01.2026 (8,825 USD) in der separaten Split-Ansicht mit 5 auf 44,125 USD umgerechnet; der Kurs vom 15.01.2026 (44,13 USD) bleibt unverändert. Quelle: [Amcor SEC Form 10-K](https://www.sec.gov/Archives/edgar/data/1748790/000174879026000022/amcr-20260630.htm).

Technische Umsetzung:
- Neue private Tabelle `security_corporate_actions` speichert Split-Verhältnis, wirksamen ersten Handelstag auf neuer Preisbasis, Verifikationsstatus und Primärquellen-URL.
- Neue private View `daily_prices_split_adjusted` berechnet einen **splitbereinigten Schlusskurs** aus den bestätigten Split-Ereignissen. Die Originaldaten in `daily_prices` werden nicht verändert.
- Test mit 50.200 Kurseinträgen: 191 historische Tageszeilen aus zwei Wertpapieren werden angepasst; alle aktuellen Kurse und alle übrigen Wertpapiere behalten Faktor 1.
- Der Split-Faktor ist getrennt von Dividendenanpassungen. Es ist **keine Total-Return-Reihe** und darf nicht als solche bezeichnet werden.
- Ein privater Kandidaten-View `daily_price_split_candidates` markiert zusätzliche Kurswechsel nahe typischen Split-Verhältnissen für manuelle Prüfung. Er erzeugt keine Kapitalmaßnahmen und verändert keine Kurse. Die engere 3-%-Toleranz lässt weiterhin neun ungeklärte historische Kandidaten; diese sind nicht als Splits bestätigt.
- Die kostenlose EODHD- und Twelve-Data-Nutzung ist nach den Anbieterbedingungen nicht für öffentliche Website-/Produktanzeige lizenziert. Ein solcher Free-Tarif wird deshalb nicht für Dividendenpilot genutzt. Vor einem späteren öffentlichen Adjusted-Close-/Total-Return-Datenfeed ist eine passende Lizenz erforderlich.
- Sparcero IEX bleibt die vorhandene lizenzgeprüfte MVP-Quelle für Tages-OHLCV. Ihre rohe historische Reihe wird nicht künstlich durch rückwirkende Preisfaktoren überschrieben.



## Unternehmensbezogene SEC-Umsatzfreigabe · 24.12.2026

Nach Taxonomieprüfung und gezieltem SEC-Nachimport sind zwei der fünf früher partiellen Fälle geschlossen:

- **J.M. Smucker (SJM):** Der aktuelle SEC-Tag `RevenueFromContractWithCustomerIncludingAssessedTax` wird als konsolidierter Umsatz verwendet. Die jüngste 10-Q-Einreichung vom 24.11.2026 meldet 2,2832 Mrd. USD für das Quartal 01.08.–31.10.2026 und 4,5025 Mrd. USD für die sechs Monate 01.05.–31.10.2026. Die Umsatz-View liefert die Quartalswerte getrennt und verwendet bei kumulierten Meldungen die dokumentierte Differenzbildung.
- **Valero Energy (VLO):** Derselbe standardisierte SEC-Tag wird gezielt freigegeben. Die 10-Q-Einreichung vom 28.10.2026 meldet 46,098 Mrd. USD für das Quartal 01.07.–30.09.2026 und 122,955 Mrd. USD für die ersten neun Monate 2026.
- **Keine globale Freigabe:** Die neue Tabelle `company_revenue_tag_approvals` verwaltet die Freigabe je Unternehmen und Faktentag. Der Tag wird ausschließlich für SJM und VLO als Umsatz anerkannt. Das schützt insbesondere FITB und RF vor Fehlklassifikation älterer, engerer Gebühren-/Dienstleistungserlöse als Gesamtumsatz.
- **Banken bleiben partiell:** FITB, GS und RF besitzen zwar zusätzliche Zins- und Dividendeneinnahme-Fakten. Diese sind fachlich keine unmittelbar vergleichbare Industrie-Umsatzkennzahl. Sie werden daher nicht in `company_revenue_quarters` als Umsatz ausgegeben. Die branchenspezifischen Kennzahlen werden inzwischen separat über `company_bank_metric_quarters` mit eindeutigen Labels und eigener Quartalslogik dargestellt; sie bleiben bewusst außerhalb der allgemeinen Umsatz-View. Details siehe `docs/bank-metric-history.md`.
- **Gezielter Nachimport:** Für SJM und VLO wurden zwei reguläre SEC-Fakten-Aufträge angelegt und erfolgreich abgeschlossen. `import-sec-facts` Version 9 und `dp-sec-facts-worker` Version 8 sind aktiv. Beide Unternehmen sind in `company_data_status` nun `current`; SJM aktuell bis 31.10.2026, VLO bis 30.09.2026.
- **MVP-Abdeckung nach Import:** 197/200 Fundamentaldatenstatus `current`, 3/200 `partial` (FITB, GS, RF); 192/200 Dividendenstatus `current`, 8/200 `partial` (DHR, IR, HSY, SLB, LEN, AMP, INTC, BXP).
- Primärdatenquelle: SEC CompanyFacts für [SJM, CIK 0000091419](https://data.sec.gov/api/xbrl/companyfacts/CIK0000091419.json) und [VLO, CIK 0001035002](https://data.sec.gov/api/xbrl/companyfacts/CIK0001035002.json).


## Prüfung aller auffälligen Kurssprünge · 24.12.2026

Die neun Kandidaten aus der engen 3-%-Split-Musterprüfung wurden mit Markt- und Unternehmensmeldungen abgeglichen:

- **Kein Split (acht Marktreaktionen):** NVDA (23.11.2026; deutliche Rally), FMC (30.10.2026; Q3-Ergebnisse/Ausblick), EIX (31.08.2026; kalifornische Wildfire-Haftungsrisiken), IBM (14.07.2026; schwächerer Ausblick/IT-Budgetverschiebungen), ACN (18.06.2026; reduzierter Jahresausblick), INTC (24.04.2026; Quartalszahlen), FMC (05.02.2026; schwache Ergebnisse/strategische Überprüfung) und UNH (27.01.2026; Ergebnis- und Ausblicksbelastungen).
- **Andere Kapitalmaßnahme, kein Split:** FDX (01.06.2026) – FedEx Freight begann den eigenständigen Börsenhandel nach Abspaltung. Die Kurswirkung darf nicht als Aktiensplit behandelt werden. Eine künftige Performance-/Total-Return-Reihe benötigt hierfür eine eigenständige Spin-off-Behandlung.
- Neue private Tabelle `daily_price_anomaly_reviews` speichert Datum, Entscheidung, Begründung und Quellen-URL. Die Tabelle ist RLS-geschützt; anon/authenticated besitzen keine Leserechte.
- Der interne View `daily_price_split_candidates` blendet dokumentierte Entscheidungen aus. Verifikation: 9 überprüfte Ereignisse, 8 als Nicht-Split, 1 als andere Kapitalmaßnahme, **0 ungeklärte Split-Kandidaten**.
- Die Entscheidungen verändern keine einzige Rohkurszeile und keinen Split-Faktor. Nur die beiden bestätigten Splits APH und AMCR bleiben in `security_corporate_actions` als Kursanpassungen erfasst.
- Quellenbeispiele: [NVIDIA-Kursrally](https://www.marketwatch.com/story/short-sellers-get-smoked-as-nvidia-tallies-biggest-one-day-gain-in-stock-market-history-e9dc6e9c), [FMC Q3-Mitteilung](https://investors.fmc.com/news/news-details/2026/FMC-Corporation-Reports-Third-Quarter-2026-Results-and-Revised-Fourth-Quarter-Outlook/default.aspx), [Edison-Kursrückgang](https://www.fool.com/investing/2026/08/31/why-edison-international-stock-just-crashed/), [IBM-Ausblick](https://www.investing.com/news/stock-market-news/ibm-expects-secondquarter-revenue-below-estimates-4790496), [Accenture-Ausblick](https://www.reuters.com/legal/transactional/accenture-take-majority-stake-acquire-cybersecurity-firms-418-billion-deal-2026-06-18/), [FedEx Freight Spin-off](https://www.investing.com/news/stock-market-news/fedex-freight-set-for-market-debut-as-spinoff-nears-completion-4718393), [Intel-Quartalszahlen](https://finance.yahoo.com/markets/stocks/articles/intel-corp-intc-soars-time-013844036.html), [FMC strategische Überprüfung](https://www.fool.com/investing/2026/02/05/why-fmc-corporation-plunged-today/) und [UnitedHealth-Ausblick](https://www.nasdaq.com/articles/stock-market-today-jan-27-unitedhealth-group-plunges-almost-20-after-weak-earnings).


## Separate Bankkennzahlen · FITB, GS und RF · 24.12.2026

Die drei weiterhin partiellen Umsatzfälle sind jetzt mit einer eigenen, getrennten SEC-Bankkennzahlen-Historie ausgestattet. Die allgemeine Umsatz-View und der allgemeine Status `fundamentals=partial` bleiben unverändert.

### Freigegebene Kennzahlen

Für genau FITB (Fifth Third Bancorp), GS (Goldman Sachs) und RF (Regions Financial) sind diese fünf US-GAAP-Fakten unternehmensbezogen freigegeben:

- `InterestIncomeExpenseNet`: Nettozinsertrag.
- `NoninterestIncome`: zinsunabhängige Erträge.
- `NoninterestExpense`: zinsunabhängige Aufwendungen.
- `ProvisionForLoanLeaseAndOtherLosses`: Kredit- und sonstige Risikovorsorge.
- `NetIncomeLoss`: Nettogewinn.

Aus den zwei gemeldeten Ertragskomponenten wird eine sechste Anzeigegröße gebildet: **Gesamtertrag = Nettozinsertrag + zinsunabhängige Erträge**. Sie ist eine klar gekennzeichnete abgeleitete Kennzahl, wird nicht als Industrie-Umsatz ausgegeben und enthält keine zusätzliche FTE-Korrektur.

### Q3 2026 – Quartal bis 30.09.2026

Alle folgenden Werte stammen aus den jeweiligen SEC-10-Q-Einreichungen, nicht aus Schätzungen:

| Kennzahl | FITB | GS | RF |
|---|---:|---:|---:|
| Nettozinsertrag | 2,271 Mrd. USD | 3,770 Mrd. USD | 1,298 Mrd. USD |
| Zinsunabhängige Erträge | 1,008 Mrd. USD | 14,909 Mrd. USD | 0,675 Mrd. USD |
| Gesamtertrag (Summe der zwei Komponenten) | 3,279 Mrd. USD | 18,679 Mrd. USD | 1,973 Mrd. USD |
| Kredit- und sonstige Risikovorsorge | 0,122 Mrd. USD | 0,368 Mrd. USD | 0,068 Mrd. USD |
| Zinsunabhängige Aufwendungen | 2,049 Mrd. USD | 11,308 Mrd. USD | 1,118 Mrd. USD |
| Nettogewinn | 0,866 Mrd. USD | 5,294 Mrd. USD | 0,631 Mrd. USD |

Primärquellen:
- FITB: [Fifth Third – Q3 2026 Results](https://ir.53.com/news/news-details/2026/Fifth-Third-Bancorp-Reports-Third-Quarter-2026-Earnings/default.aspx), SEC 10-Q vom 03.11.2026.
- GS: [Goldman Sachs – Q3 2026 Form 10-Q](https://www.sec.gov/Archives/edgar/data/886982/000088698226000532/gs-20260930.htm), eingereicht am 02.11.2026.
- RF: [Regions – Q3 2026 Results](https://ir.regions.com/news-events/press-releases/news-details/2026/Regions-Reports-Earnings-of-611-Million-and-EPS-of-0-71-in-3Q-2026/default.aspx), SEC 10-Q vom 09.11.2026.

### Technische Umsetzung und Verifikation

- Neue private Freigabetabelle `company_bank_metric_approvals` mit 15 Zuordnungen (5 Kennzahlen × 3 Unternehmen). Die Freigaben sind auf genau FITB, GS und RF begrenzt.
- Neue private View `company_bank_metric_quarters` liefert die sechs Kennzahlen als getrennte Quartalsreihen.
- Einzelquartale werden direkt aus SEC-Berichtsperioden übernommen oder – wenn ein Bericht nur kumulierte YTD-Werte meldet – durch Differenz zweier aufeinanderfolgender YTD-Werte abgeleitet. Die View gibt keine Jahreswerte als Quartale aus; der Jahresbericht kann aber zur Herleitung eines Q4 dienen.
- Der Gesamtertrag wird als separate abgeleitete Zeile aus Nettozinsertrag und zinsunabhängigen Erträgen gebildet. Bei Kreditvorsorge können negative Werte eine Auflösung bzw. Gutschrift darstellen und werden mit ihrem SEC-Vorzeichen übernommen.
- Nachimport für FITB, GS und RF erfolgreich: jeweils Status `succeeded`, Importer `import-sec-facts` Version 9 aktiv. Die Analyse-API ist Version 26 aktiv.
- Live-API-Tests für FITB, GS und RF am 24.12.2026: jeweils HTTP 200 und 72 Bankkennzahlen-Zeilen in der API-Antwort; die letzten Quartalswerte reichen bis 30.09.2026. Der globale Fundamentaldatenstatus bleibt bei allen drei Unternehmen korrekt `partial`.
- Sicherheit: Die Freigabetabelle hat RLS aktiviert. Anon- und Authenticated-Rollen besitzen keine Leserechte; nur `service_role` kann die Freigaben und die Bankkennzahlen-View lesen.
- Die Aktienanalyse zeigt einen separaten Abschnitt „Bankkennzahlen“. Die Daten bleiben sichtbar von der allgemeinen Umsatzhistorie getrennt. Quelle und USD-Einheit werden erläutert.


## Deutsche SEC-SIC-Branchenbezeichnungen (24.12.2026)

- Für alle 103 unterschiedlichen SEC-SIC-Beschreibungen wurde eine deutsche Anzeigeübersetzung hinterlegt; alle 200 MVP-Unternehmen erhalten dadurch eine deutsche Branchenanzeige.
- Die Originalbeschreibung bleibt unverändert in `company_sic_classifications.sic_description` und `companies.industry`; die Übersetzung liegt separat in `industry_de`.
- Neue read-only Such-RPC `search_mvp_securities_with_sector_v2` gibt Sektor, SEC-Originalbranche und deutsche Branchenanzeige zurück. Die bisherige RPC bleibt aus Kompatibilitätsgründen bestehen.
- `get-company-analysis` Version 28 liefert zusätzlich `company.industry_de`.
- Die Oberfläche zeigt die deutsche Branchenbezeichnung; die Detailanalyse führt die originale SEC-Bezeichnung zusätzlich als Quellenangabe.
- Die deutsche Bezeichnung ist eine redaktionelle Übersetzung der SEC-SIC-Beschreibung, keine neue GICS-Klassifikation oder manuelle Geschäftsmodellanalyse.


## Sektor- und Branchenfilter in der Aktiensuche · 24.12.2026

- Die Suchoberfläche kombiniert Freitextsuche mit exaktem Dividendenpilot-Sektor und deutscher Branchenbezeichnung. Eine Sektorwahl begrenzt die angebotenen Branchen im Dropdown auf die zugehörigen Kombinationen; Filter lassen sich miteinander kombinieren und zurücksetzen.
- Neue read-only RPCs: `get_mvp_search_filter_options()` (108 vorhandene Sektor-Branchen-Kombinationen aus 11 Sektoren und 103 Branchen) und `search_mvp_securities_with_filters(search_text, sector_filter, industry_filter, result_limit)`.
- Die Such-RPC liefert ausschließlich aktive, exakt verifizierte Sparcero-IEX-MVP-Zuordnungen. Alle Filter werden serverseitig angewendet; die Trefferzahl ist auf maximal 50 begrenzt.
- SQL-Smoke-Tests: Finanzsektor liefert 36 Titel; die kombinierte Suche GOOG + Kommunikationsdienste + passende deutsche Branche liefert exakt GOOG; Options-RPC meldet 11 Sektoren, 103 Branchen und 108 Sektor-Branchen-Kombinationen.
- Beide Funktionen sind read-only, `SECURITY DEFINER` mit leerem `search_path`, und `EXECUTE` ist explizit nur für anon, authenticated und service_role freigegeben; `PUBLIC` ist widerrufen.
- Die Implementierung wird in einem gebündelten Branch-Commit bereitgestellt. Ein neuer Vercel-Preview-Build kann wegen der aktuell erreichten Hobby-Deployment-Grenze erst nach Wiederfreigabe durch Vercel erfolgreich erstellt werden.


### Sortierung der Aktien-Suchergebnisse · 24.12.2026
- Die Suchtreffer können ohne erneute Datenbankabfrage nach Relevanz, Unternehmensname (A–Z) oder Ticker (A–Z) sortiert werden.
- „Relevanz“ behält die ursprüngliche Reihenfolge der serverseitigen Suche bei. Die alphabetischen Varianten sortieren nur die bereits gefilterte Trefferliste (maximal 50 Einträge) im Browser.
- Es wurde keine zusätzliche RPC, Tabelle, externe Datenquelle oder kostenpflichtige Funktion ergänzt.


### Benutzerfreundlichere Suchergebnisdarstellung · 24.12.2026
- Suchtreffer werden als responsive Karten in einem zweispaltigen Desktop-Raster und einspaltig auf schmalen Displays dargestellt.
- Unternehmensname, Ticker und Börsenplatz sind visuell getrennt; Sektor und Branche werden als eigene Informationszeilen ausgegeben.
- Jede Karte hat eine eindeutige barrierearme Beschriftung sowie eine klar benannte Schaltfläche zum Öffnen der Unternehmensanalyse.
- Es werden ausschließlich Felder aus der bestehenden Such-RPC verwendet. Keine Kennzahlen werden ergänzt oder geschätzt; Datenbankabfrage und maximale Trefferzahl (50) bleiben unverändert.
- Animationen werden bei aktivierter Betriebssystem-Einstellung „Bewegung reduzieren“ deaktiviert.


### Strukturierte Unternehmensdetailanalyse · 24.12.2026
- Die Detailansicht wurde in klar getrennte Überblicksgruppen gegliedert: Börseninformationen, Dividendenüberblick und Geschäftsentwicklung. Nicht verfügbare Datenbereiche werden nicht künstlich mit Kennzahlen aufgefüllt.
- Finanzhistorie und erklärte Dividendenquartale sind mit eigenen Überschriften und Hinweisen auf Berichtszeitraum bzw. Datenbedeutung versehen.
- Ein optional aufklappbarer Leitfaden erläutert TTM, annualisierte Ausschüttungsraten, Quartals-/Geschäftsjahreswerte und den Umgang mit fehlenden Angaben.
- Häufige Kennzahlen haben direkt an der jeweiligen Kennzahlenkarte eine aufklappbare Erklärung (u. a. Dividendenrendite TTM, annualisierte Rate, Umsatz, Nettogewinn, operativer Cashflow und Margen).
- Bestehende Datenqualitätsanzeigen, Bankkennzahlen, REIT-FFO/AFFO-Prüfungen, Quellenhinweise und die Regel „keine Schätzwerte“ bleiben erhalten. Es wurden keine API- oder Datenbankfelder verändert.


### Visuelle Verlaufsdiagramme in der Unternehmensanalyse · 24.12.2026
- Die Detailansicht enthält native SVG-Verläufe für Umsatz, Nettogewinn, operativen Cashflow und erklärte Dividenden je Aktie, soweit jeweils mindestens zwei gültige Datenpunkte verfügbar sind.
- Finanzdiagramme verwenden ausschließlich die tatsächlichen API-Periodentypen `annual` oder `quarterly` und die Währung des jüngsten Berichts. Unbekannte Periodentypen und abweichende Währungen werden ausgeschlossen, nicht vermischt. Die RPC-Rückgabewerte wurden direkt geprüft; ein Live-Datenabruf von Apple bestätigte beide Periodentypen.
- Es werden höchstens zwölf chronologisch sortierte Zeitpunkte gezeigt. Fehlende Werte werden ausgelassen; negative Gewinne und Cashflows bleiben mit sichtbarer Nulllinie darstellbar.
- Die Dividendengrafik zeigt ausschließlich positive erklärte Einzelquartalsbeträge in derselben Währung. Währungsangaben werden vor dem Vergleich normalisiert; YTD-Summen und künftige Ausschüttungen werden nicht als Einzelzahlungen interpretiert.
- Jeder Diagrammpunkt besitzt einen Tooltip; die Grafik enthält zugängliche Beschriftungen und Beschreibungen. Die bisherigen Tabellen bleiben als exakte Zahlenansicht erhalten.
- Reproduzierbare Node.js-Tests prüfen die vollständige Inline-JavaScript-Syntax, Perioden- und Währungstrennung, chronologische Sortierung, Zwölf-Punkte-Grenze, Datumslabels, SVG-Barrierefreiheit, Tooltips sowie Null- und Negativwerte.
- Ein GitHub-Actions-Workflow führt die Tests bei Pull Requests nach `main`, direkten Pushes auf `main` und manuell aus. Keine zusätzlichen Abhängigkeiten, Secrets, API-Änderungen, kostenpflichtigen Dienste oder Vercel-Deployments.


### Lokale Depot-Datensicherung und verbesserte CSV-Prüfung · 24.12.2026
- Versioniertes JSON-Backup für vollständige Brokerbuchungen, manuelle Wertpapierzuordnungen und manuelle Stückzahlkorrekturen. Export und Prüfung laufen ausschließlich im Browser; es werden keine persönlichen Depotdaten an den Server übertragen.
- Wiederherstellung validiert zuerst Dateiformat und Version, Transaktions-IDs, Broker, ISIN, Datum, Stückzahl, Zuordnungsschlüssel und manuelle Bestände. Das lokale Depot wird erst nach sichtbarer Vorschau und expliziter Bestätigung ersetzt.
- CSV-Dateien mit nicht geschlossenen Anführungszeichen, leeren oder doppelt vorhandenen Spaltenüberschriften werden vor dem Import abgewiesen. Unmögliche Kalenderdaten wie der 31. Februar werden nicht als gültige Transaktionsdaten übernommen.
- Die Depotübersicht trennt nicht zugeordnete Wertpapiere von negativen Stückzahlen. Negative Salden werden gezählt und ausdrücklich als möglicher Hinweis auf fehlende historische Käufe, Überträge oder nicht unterstützte Kapitalmaßnahmen markiert.
- Regressionstests decken CSV-Parsing, deutsches und englisches Zahlenformat, Trade-Republic- und Scalable-Capital-Buchungen, automatische Zuordnung, manuelle Bestandskorrekturen, negative Salden sowie Backup-Export und -Validierung ab.
- Die Wiederherstellung benötigt keine neue Datenbank, API, Benutzerregistrierung, Abhängigkeit oder kostenpflichtige Funktion.


### Depotimport – Zeitraum und Bestandsprüfung · 24.12.2026
- In der CSV-Vorschau wird nun der früheste und letzte erkannte Transaktionstag angezeigt. So kann vor der Übernahme geprüft werden, ob die exportierte Historie den Zeitraum seit Kontoeröffnung abdeckt.
- Die Zählung „aktuelle Positionen“ umfasst nur eindeutig zugeordnete positive Bestände. Nicht zugeordnete Titel und negative Stückzahlen werden separat gezählt.
- Backup-Validierung prüft manuelle Wertpapier-IDs als UUIDs, passend zum Datenbanktyp der Sicherheits-IDs; ungültige oder prototyprelevante Schlüssel werden abgewiesen.
- Nach einer erfolgreichen Wiederherstellung werden gegebenenfalls offene CSV-Vorschauen verworfen, damit keine zuvor berechnete Importvorschau versehentlich das frisch wiederhergestellte Depot überschreibt.

### Lokale Aktien-Merkliste · 24.12.2026
- Suchergebnisse können in einer Merkliste gespeichert und später direkt zur Unternehmensanalyse geöffnet werden.
- Gespeichert werden Wertpapierkennung, Ticker, Unternehmensname, Börsenplatz und vorhandene Sektor-/Branchenbezeichnungen. Keine Depotbuchungen, Kontodaten oder Kursdaten.
- Speicherung ausschließlich im Browser-Local-Storage, ohne Supabase-Übertragung oder Benutzerkonto. Maximal 200 Einträge; doppelte Wertpapierkennungen werden verhindert.
- Browserdaten können beim Löschen von Website-Daten verloren gehen. Eine geräteübergreifende Synchronisierung ist nicht enthalten.
- Regressionstests prüfen Normalisierung, Laden, Speichern, Entfernen, Duplikate, Größenlimit und beschädigte Speicherformate.

### Bewertungsfilter und Unternehmensvergleich · 24.12.2026
- Die Suche bietet Mindest-Dividendenrendite von 3 %, 4 % oder 5 %, KGV-Unter- und Obergrenzen sowie Sortierung nach Relevanz, Name, Ticker, höchster Rendite und niedrigstem KGV.
- Die annualisierte Dividendenrendite verwendet die zuletzt gemeldete positive SEC-Dividendenrate, einen als `current` klassifizierten Dividendenstatus und einen höchstens sieben Tage alten Schlusskurs in derselben Währung. Es handelt sich um eine annualisierte Momentaufnahme, nicht um TTM-Rendite oder eine garantierte künftige Zahlung.
- Die Datenbank enthält derzeit nur 34 offizielle Dividendenankündigungen aus 34 Unternehmen; alle 34 sind als quarterly oder monthly klassifiziert. Ein flächendeckendes, belastbares Kennzeichen für Sonderdividenden liegt nicht vor. Sonderzahlungen können daher nicht bei allen Emittenten sicher automatisch ausgeschlossen werden. Die Suchoberfläche weist auf diese Grenze hin; vor einer Anlageentscheidung ist die Dividendenhistorie zu prüfen.
- Der KGV-Filter prüft zuerst das zuletzt veröffentlichte Jahres-EPS (verwässert bevorzugt, Basic als Fallback), auch wenn es null oder negativ ist. Nur bei positivem EPS wird ein KGV berechnet. Berichtsperiode: 350–380 Tage; Filing und Periodenende: höchstens 548 Tage alt; Schlusskurs: höchstens sieben Tage alt und in derselben Währung. Es ist kein prognostiziertes oder automatisch berechnetes TTM-KGV.
- Fehlende oder veraltete Kennzahlen bleiben leer; ein aktiver Mindest-/Höchstfilter schließt Unternehmen ohne belastbare Werte aus. Suchergebnisse zeigen jetzt auch den letzten Schlusskurs mit Kursdatum.
- Der Unternehmensvergleich lädt zwei bis drei Einzelanalysen, zeigt Finanzkennzahlen in der jeweiligen Berichtswährung und trennt Quartals- von Geschäftsjahreswerten. Bei REITs wird auf die höhere Aussagekraft von FFO/AFFO hingewiesen.

### EPS-basierter KGV-Filter · 24.12.2026
- Die SEC-Faktenbank enthält EPS-Angaben (US-GAAP `EarningsPerShareDiluted` und IFRS `DilutedEarningsLossPerShare`); diese wurden bislang nicht für die Suche aufbereitet.
- KGV = letzter täglicher Schlusskurs / zuletzt gemeldetes Jahres-EPS je Aktie. Bevorzugt wird verwässertes EPS; Basic EPS dient nur als Fallback. Das zuletzt gemeldete EPS wird auch bei null oder negativ berücksichtigt; nur bei positivem EPS wird ein KGV ausgewiesen. Dadurch kann ein aktuelles Verlustjahr nicht durch ein älteres positives EPS verdeckt werden.
- Es werden nur Jahresperioden von 350–380 Tagen, SEC-Einreichungen und Periodenenden innerhalb der letzten 548 Tage sowie ein höchstens 7 Tage alter Kurs in derselben Währung berücksichtigt.
- Die Anzeige benennt den EPS-Berichtszeitraum ausdrücklich. Es ist kein prognostiziertes KGV und nicht als TTM-Wert zu verstehen.
- Für REITs wird auf die eingeschränkte Aussagekraft des GAAP-KGV gegenüber FFO/AFFO hingewiesen.

### Sicherheitsbewertung der Such-RPCs · 24.12.2026
- Die Bewertungs-Suchfunktionen sind bewusst öffentlich ausführbare, read-only `SECURITY DEFINER`-RPCs, da die zugrunde liegenden Finanz-/Faktentabellen nicht direkt für `anon` freigegeben sind.
- Die Funktionen verwenden `search_path = ''`, begrenzen Treffer serverseitig auf maximal 50, lesen nur aktive Wertpapiere mit exakt verifizierter Sparcero-IEX-Zuordnung und geben ausschließlich öffentliche Unternehmens-/Finanzkennzahlen aus.
- `PUBLIC` hat keine EXECUTE-Berechtigung; nur `anon`, `authenticated` und `service_role` erhalten EXECUTE. Die Supabase-Security-Advisor-Hinweise für öffentlich ausführbare SECURITY-DEFINER-Suchfunktionen sind daher beabsichtigt und dokumentiert.

### Serverseitige Suchsortierung · 24.12.2026
- Die Sortierung (Relevanz, Unternehmen A–Z, Ticker A–Z, höchste annualisierte Rendite, niedrigstes KGV) erfolgt in RPC v3 vor dem Ergebnislimit von maximal 50 Treffern. Dadurch bezieht sich die Sortierung auf alle zur jeweiligen Suche passenden aktiven Wertpapiere, nicht nur auf einen zuvor beliebig begrenzten Teil.
- Bei Rendite- und KGV-Sortierung stehen fehlende Werte zuletzt; Gleichstände werden stabil über den Ticker aufgelöst.
- Die bisherigen RPC-Versionen bleiben aus Kompatibilitätsgründen bestehen; das Frontend nutzt v4.

## Ergänzung: Statusdarstellung in der Unternehmensanalyse

Die Detailanalyse unterscheidet nun ausdrücklich zwischen einem fehlenden Qualitätsdatensatz, den Statuswerten `unknown`, `unsupported`, `not_available`, `queued` und `error` sowie einem als `current` eingestuften Datenbestand. Ein fehlender Status wird nicht mehr stillschweigend ausgeblendet. „Aktuell“ beschreibt die Einstufung der Datenquelle und ist keine Vollständigkeitsgarantie für jede Kennzahl.

Soweit vorhanden, zeigt die Oberfläche neben dem letzten erfassten Berichtszeitraum auch den Zeitpunkt des letzten erfolgreichen Datenabrufs. Diese beiden Zeitangaben sind bewusst getrennt: Der Abrufzeitpunkt sagt aus, wann der Import erfolgreich war; der Berichtszeitraum beschreibt, auf welchen Zeitraum sich die Unternehmensangaben beziehen. Fehlende Daten werden nicht als Nullwerte interpretiert und aus `unsupported` wird keine wirtschaftliche Aussage über das Unternehmen abgeleitet.

Die Regressionstests prüfen die sichtbaren Erklärungen für fehlende, unbekannte und nicht unterstützte Datenstatus sowie die Anzeige des erfolgreichen Abrufzeitpunkts.


### Nicht positives EPS in der KGV-Suche · 24.12.2026
- Neue RPC v4 wählt zuerst den letzten geeigneten Jahres-EPS-Datensatz, ohne positive Werte vorab herauszufiltern. EPS mit Wert null oder darunter verhindert deshalb ein KGV aus einem älteren Geschäftsjahr.
- Bei nicht positivem EPS liefert die Suche pe_ratio = NULL und pe_data_status = 'non_positive_eps'; die Oberfläche erklärt den Status in Suchkarte, Detailanalyse und Vergleich. Ein aktiver KGV-Mindest-/Höchstfilter schließt diese Unternehmen aus.
- Live-SQL-Stichproben: CAG, DOW, F, FMC, GIS und KHC zeigen jeweils non_positive_eps mit dem passenden letzten Geschäftsjahresende und ohne KGV. VICI bleibt bei KGV 9,10 und Status current; ein KGV-Mindestfilter schließt KHC wie erwartet aus.
- Die neue RPC ist zusätzlich zu v3 angelegt; v3 bleibt für Kompatibilität bestehen. Die Migration 20261224142633_handle_non_positive_annual_eps.sql stimmt exakt mit der im Supabase-Projekt registrierten Versionsnummer überein.
- GitHub Actions auf dem aktuellen Branch-HEAD: 62 Tests bestanden, 0 fehlgeschlagen.


### Zuordnung persönlicher Dividendenkalender · 24.12.2026
- Live-SQL-Prüfung der 200 aktiven, exakt verifizierten Sparcero-IEX-MVP-Listings: 200 unterschiedliche Wertpapierkennungen und 200 unterschiedliche `company_id`-Werte; aktuell gibt es keine mehrfachen MVP-Listings derselben Gesellschaft.
- Der Kalender-Endpunkt liefert bestätigte Zahlungstermine auf Gesellschaftsebene und ergänzt die verifizierten Ticker. Die persönliche Kalenderansicht aggregiert Bestände nach `company_id`; für den aktuellen 200er-MVP werden dadurch derzeit keine Aktienklassen oder parallelen Listings zusammengeworfen.
- Das gilt nur für den verifizierten MVP-Bestand. Nicht zugeordnete Wertpapiere außerhalb dieses Verzeichnisses erhalten keine persönliche Dividendenschätzung.
- Die CSV-Zuordnung akzeptiert eine vorhandene ISIN nur bei genau einem Treffer. Eine unbekannte oder mehrdeutige ISIN wird nicht über Ticker/Firmenname auf ein anderes Wertpapier umgebogen. Ticker werden nur ohne ISIN verwendet; Firmennamen nur ohne ISIN und Ticker. Mehrdeutige Fälle benötigen eine manuelle Zuordnung.
