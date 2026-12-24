# Datenqualitäts-Audit – 200er-MVP

**Stand: 24.12.2026**

## Umfang und Identität

- 200 aktive, verifizierte Sparcero-IEX-Wertpapierzuordnungen sind für das MVP vorhanden.
- Börsenabdeckung: 164 NYSE und 36 Nasdaq.
- Alle 200 MVP-Wertpapiere haben eine verknüpfte Gesellschaft und SEC-CIK.

## Fundamentaldaten

- SEC CompanyFacts enthält insgesamt 484.142 Fact-Zeilen für die 200 MVP-Gesellschaften.
- 195 Gesellschaften sind beim Datentyp `fundamentals` als `current` markiert; 5 bleiben `partial`.
- Die fünf partiellen Fälle sind FITB, GS, RF, SJM und VLO.
- Die fünf Fälle besitzen aktuelle SEC-Fakten, unter anderem Gewinn je Aktie, Nettogewinn, Bilanzdaten und/oder Cashflow-Kennzahlen. In den importierten Facts fehlt jedoch ein vom aktuellen Revenue-View akzeptierter standardisierter Umsatz-Tag. Bei Banken ist der Umsatzbegriff fachlich anders strukturiert; bei den weiteren Fällen liefert die aktuelle SEC-CompanyFacts-Auswahl ebenfalls keinen passenden Standardtag.
- Es wird kein Ersatzwert aus Nettogewinn, Bilanzsumme oder operativem Cashflow als Umsatz ausgegeben. Die Statusmarkierung bleibt `partial`, bis eine belastbare und fachlich vergleichbare Quelle gefunden wurde.

## Dividendenhistorie und angekündigte Zahlungstermine

- 198 Gesellschaften sind beim Datentyp `dividends` als `current` markiert; 2 Gesellschaften bleiben `partial`.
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
- Kein Datensatz besitzt aktuell einen `adjusted_close_price`. Die Kurse sind daher nicht um Aktiensplits oder Dividenden bereinigt und eignen sich nicht für eine als Total Return dargestellte Performanceberechnung.
- IEX ist ein einzelner Handelsplatz und kein konsolidierter US-Marktfeed. Diese Quelleinschränkung muss bei Kursanzeigen sichtbar bleiben.

## Datenqualität und nächste Verbesserungen

1. **Revenue-Abdeckung der fünf partiellen Unternehmen:** Eine fachlich vergleichbare, standardisierte Umsatzdefinition finden oder die Branchenmetrik klar als separate Kennzahl ausweisen. Keine unpassenden Ersatzwerte.
2. **Historische Dividendendaten:** Unternehmensmitteilungen mit Ex- und Zahlungstagen ergänzen, wo Primärquellen die Termine liefern. SEC-Berichtsperioden nicht als echte Ausschüttungstage umdeuten.
3. **Kursbereinigung:** Einen kostenlosen und rechtlich nutzbaren Weg für Corporate Actions / Adjusted Close prüfen. Bis dahin keine Total-Return-Performance aus unbereinigten Kursen ausgeben.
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


## Anzeige in der Aktienanalyse

- Die Analyse-API liefert je Unternehmen zusätzlich den Status für `fundamentals` und `dividends` aus `company_data_status`.
- Die Aktienanalyse zeigt beide Datenbereiche unter „Datenqualität“ getrennt an.
- `current` wird mit dem letzten erfassten Berichtszeitraum erklärt.
- `partial` bei Fundamentaldaten weist darauf hin, dass ein vergleichbarer standardisierter Umsatzwert fehlen kann; fehlende Werte werden nicht geschätzt.
- `partial` bei Dividenden weist auf eine unvollständige SEC-Historie hin. Separat bestätigte Unternehmensmeldungen können dennoch angezeigt werden; eine TTM-Rendite wird nur mit vollständiger Historie berechnet.
- Live-API-Tests für DHR, VLO und AAPL am 24.12.2026: jeweils HTTP 200; Statusdaten wurden korrekt geliefert.
- Die Vercel-Vorschau für Commit `a225d5c3681f18317c2c1aa0cb7f71c4739aff9c` ist `READY`. Der ausgelieferte HTML-Inhalt wurde auf die neue Datenqualitätsanzeige und ihre Hinweistexte geprüft.
