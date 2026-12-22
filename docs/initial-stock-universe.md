# Dividendenpilot – Startuniversum (MVP)

**Stand:** 22. Dezember 2026  
**Umfang:** 200 ausgewählte, bekannte Aktien für den ersten Website-Test; initiale IEX-Kurshistorie erfolgreich importiert.

## Auswahl und Datenbankabgleich

- 200 eindeutige Tickersymbole.
- Alle 200 sind als aktive Aktien in `public.securities` vorhanden.
- Alle 200 sind mit jeweils einem Unternehmen in `public.companies` verknüpft.
- Börsenplätze: 164 NYSE und 36 Nasdaq.
- Die Auswahl ist bewusst US-lastig, weil der kostenlose Sparcero-IEX-Feed US-Ticker abdeckt. Sie ist kein repräsentativer Weltmarktindex und keine Anlageempfehlung.
- Alle 200 Symbole wurden im Sparcero-IEX-Feed für den Testzeitraum 14.–21.12.2026 mit je sechs Tagesdatensätzen gefunden. Es gab 200 erfolgreiche und 0 fehlgeschlagene Abrufe.
- Alle 200 Provider-Symbole wurden exakt über Ticker + Listing-Börsenplatz zugeordnet und als verifiziert gespeichert (200 matched, 0 ambiguous, 0 unmatched).
- Die europäische MiFID-II-Erweiterung wird separat vorbereitet. Im aktuellen Wertpapierbestand sind nur wenige europäische Listings mit belastbaren ISIN-/MIC-Daten vorhanden.

## Startauswahl

1. AAPL · ABBV · ABT · ACN · ADP · AEP · AFL · AMGN · AMT · AON · APD · APH · AVGO · AXP · BAC · BDX · BEN · BLK · BMY · BRO
2. C · CAT · CB · CCI · CHD · CL · CLX · CME · CMCSA · CMI · CMS · CNP · COP · COST · CPB · CSCO · CSX · CVS · CVX · D
3. DE · DHI · DHR · DOV · DOW · ECL · ED · EIX · EMR · EOG · ES · ESS · ETN · ETR · EVRG · EXC · F · FAST · FCX · FDS
4. FDX · FE · FITB · FMC · GD · GILD · GIS · GL · GLW · GOOG · GPC · GPN · GS · GWW · HAS · HD · HIG · HON · HRL · HSY
5. IBM · ICE · IFF · INTC · IP · ITW · JNJ · JPM · KHC · KEY · KMB · KMI · KO · KR · L · LEN · LLY · LOW · LNT · LMT
6. LNC · LYB · MA · MCD · MCHP · MDT · MET · MKC · MMM · MO · MOS · MRK · MS · MSFT · NEE · NEM · NKE · NOC · NSC · NUE
7. NVDA · O · OKE · ORCL · OXY · PAYX · PEP · PFE · PG · PGR · PH · PM · PNC · PNW · PRU · PSA · QCOM · REG · RF · RMD
8. ROP · RSG · RTX · SBUX · SCHW · SHW · SJM · SLB · SNA · SO · SPG · SRE · STT · SWK · SYK · T · TGT · TJX · TMO · TSCO
9. TXN · UDR · UNH · UNP · UPS · USB · V · VFC · VICI · VLO · VMC · VNO · VZ · WEC · WFC · WM · WMB · WMT · XEL · XOM
10. ZBH · AIG · AIZ · ALL · AMCR · AME · AMP · ATO · AWK · BBY · BXP · CAG · FRT · GLPI · HII · HPQ · IR · IRM · JCI · KDP

## IEX-Kursdatenimport

- Sparcero Free Personal Plan für das kleine Einzelpersonenprojekt aktiviert; keine kostenpflichtige Buchung.
- Die Website-Vorschau enthält den sichtbaren Credit „US stock data by Sparcero“ sowie den vorgeschriebenen IEX-Hinweis und Terms-Link.
- Datenbank-Gate: `provider='sparcero_iex'`, `enabled=true` und `external_display_authorized=true`.
- Initialer Backfill: 22.12.2025 bis 21.12.2026.
- Ergebnis: 200/200 Aufträge erfolgreich, 0 Fehler, 50.000 Tageskurs-Datensätze für 200 Wertpapiere.
- Tägliche Aktualisierung: Cron `dp-market-data-daily-refresh` erzeugt werktags um 18:00 UTC einen gleitenden Sechs-Tage-Auftrag; `dp-market-data-worker-every-minute` verarbeitet fällige Jobs in Batches zu 50.
- Usage-API-Messung am 22.12.2026 um 18:16 UTC: 296 Anfragen und 1.467.591 Bytes verbraucht; 704 Anfragen und 50.961.209 Bytes verblieben.
- Der Worker prüft vor jeder Job-Übernahme das Free-IEX-Kontingent. Er hält eine Reserve von 100 Anfragen und 5 MB und kalkuliert vorsorglich 25 KB je Abruf; bei knappem Kontingent bleiben Jobs in der Warteschlange.
- Der Free-IEX-Tarif hat 1.000 Anfragen und 50 MB pro Tag. Die tatsächliche Nutzung wird vor jeder Worker-Charge über die Usage-API geprüft.
- Die historische Kursreihe ist IEX-Handelsplatzvolumen, nicht der konsolidierte US-Markt. Kurse sind nicht um Splits oder Dividenden bereinigt.

## SEC-Datenabdeckung

Letzter Datenbankcheck am 22.12.2026 um 20:50 UTC:
- SEC-Neuimport für das komplette MVP: 200 von 200 Unternehmen verarbeitet; 400 Aufträge erfolgreich, keine offenen oder fehlgeschlagenen MVP-Aufträge.
- Fundamentaldaten: 195 von 200 Unternehmen mit Status `current`, 5 mit `partial`; 484.142 SEC-Fakten für alle 200 Unternehmen gespeichert.
- Dividenden: 198 von 200 Unternehmen mit Status `current`, 2 mit `partial`.
- Die teilweise fehlenden Dividenden-pro-Aktie-Angaben betreffen DHR und IR. In den geprüften SEC CompanyFacts sind keine geeigneten standardisierten Werte je Aktie vorhanden. Gesamtzahlungen werden nicht ohne belastbare Aktienzahl in eine Dividende je Aktie umgerechnet.
- Die partiellen Fundamentaldaten betreffen FITB, GS, RF, SJM und VLO. Bei Banken und Finanzinstituten (FITB, GS, RF) wird kein gewöhnlicher Umsatz-Standardtag erzwungen. Bei SJM und VLO sind Umsatz-/Net-Sales-Werte in den Berichten sichtbar, aber ein passender, sicher zuordenbarer CompanyFacts-Standardtag ist noch nicht in der Import-Allowlist enthalten. Die Analyse kennzeichnet diese Fälle daher weiter als teilweise unvollständig, statt Umsätze zu schätzen.
- Die SEC-Dividendenansichten priorisieren deklarierte per-share-Werte und nutzen Cash-paid-Fallbacks nur für exakt passende, ansonsten fehlende Berichtszeiträume. Damit werden deklarierte und gezahlte Werte nicht für denselben Zeitraum doppelt gezählt.
- Die Dividendendeklarationen decken im aktuellen Import 98 Unternehmen mit deklarierten per-share-Daten und 54 Unternehmen mit ergänzenden paid-fallback-Daten ab. Diese Gruppen überschneiden sich; sie addieren sich nicht zu einer Unternehmensabdeckung.
- Die SEC-Enqueue- und Worker-Jobs sind auf die 200 verifizierten `sparcero_iex`-MVP-Zuordnungen begrenzt. Bereits vorhandene Aufträge außerhalb des MVP bleiben für eine spätere Erweiterung erhalten, werden aktuell aber nicht verarbeitet.

## Dividendenhistorie und angekündigte Zahlungen

- Tatsächlich gezahlte Monatsdividenden und aktuell angekündigte Ausschüttungen werden getrennt gespeichert. TTM basiert auf tatsächlich gezahlten bzw. berichteten Ausschüttungen; die annualisierte laufende Rate kann eine neuere Unternehmensankündigung berücksichtigen.
- Neue backendgeschützte Tabelle `company_dividend_announcements` speichert Veröffentlichungsdatum, Record Date, Zahlungstag, Betrag je Aktie, Währung, Häufigkeit und Quellenbeleg. RLS ist aktiviert; anonyme und angemeldete Nutzer erhalten keinen direkten Tabellenzugriff.
- Für Realty Income (O) wurde die Unternehmensmitteilung vom 08.12.2026 erfasst: 0,2745 USD je Aktie monatlich, Record Date 31.12.2026, Zahlung am 15.01.2027. Die daraus annualisierte laufende Dividende beträgt 3,294 USD je Aktie.
- Die tatsächlichen Zahlungen von Januar bis Dezember 2026 ergeben für O eine TTM-Summe von 3,2515 USD je Aktie. Diese wird nicht durch die für Januar 2027 angekündigte, aber noch nicht gezahlte Dividende erhöht.
- Die Analysefunktion v18 berücksichtigt die neueste gültige wiederkehrende Unternehmensankündigung für die annualisierte Rate und gibt die nächste angekündigte Zahlung separat zurück. Sonderdividenden werden nicht als laufende Jahresrate annualisiert.

## Noch offen

1. Umsatz-Tags für SJM und VLO gezielt ergänzen, sobald die konkreten CompanyFacts-Tags und Einheiten belastbar verifiziert sind; Bank- und Versicherungswerte getrennt behandeln.
2. Alternative, belastbare Dividenden-pro-Aktie-Quellen für DHR und IR prüfen.
3. Vollständigen Browser-End-to-End-Test der Vorschau durchführen. Die Vorschau wurde statisch geprüft und erfolgreich deployed; ein echter Klick-/Suchtest im Browser ist noch nicht abgeschlossen.
4. Europäische Wertpapiere separat über den MiFID-II-Feed mit ISIN + Operating MIC ergänzen.
5. Historie bei Bedarf schrittweise weiter zurückfüllen, ohne Tageslimits zu überschreiten; IEX-Splits-/Dividendenanpassung vor Renditeberechnungen ergänzen.


6. Unternehmenslogos für die 200 MVP-Aktien in Suchtreffern und Analyse-Kopfbereich ergänzen. Logoquelle erst nach Prüfung der Nutzungsrechte auswählen; keine kostenpflichtige Lizenz ohne Zustimmung. Bei fehlendem oder nicht freigegebenem Logo wird ein neutrales Ticker-Kürzel als Fallback angezeigt.

7. Persönlichen Dividendenkalender für das Nutzerportfolio entwickeln: Nutzer können Wertpapier und Stückzahl hinterlegen; der Kalender bündelt erwartete Zahlungstermine und berechnet die voraussichtlichen Bruttozahlungen je Position und insgesamt. **Gestaltung:** klassische Monatsansicht als Wandkalender mit Wochentags-Spalten und einzelnen Tagesfeldern; zusätzlich eine Jahresübersicht mit zwölf Monatskacheln und Navigation zwischen den Monaten. Dividenden erscheinen direkt am tatsächlichen/erwarteten Zahlungstag als kompakte Ticker-/Logo-Marker mit Betrag. Ein Klick öffnet Details zur Position, Stückzahl, Bruttozahlung, Währung sowie Ex-Tag und Record Date. Bestätigte Unternehmensankündigungen werden klar von prognostizierten Terminen unterschieden; Zahlungstage ohne Bestätigung werden nur als Schätzung mit transparenter Kennzeichnung angezeigt.


**Lizenzrahmen:** Die Nutzung erfolgt über Sparcero Free Personal Plan. Die veröffentlichte Definition erlaubt kleine Projekte, die von einer einzelnen Person und nicht von einer Firma betrieben werden und unter 500 USD monatlichen Einnahmen bleiben. Vor Gründung/Übertragung an eine Gesellschaft oder beim Erreichen der Umsatzgrenze muss auf einen passenden Business-Tarif gewechselt werden. Der API-Schlüssel liegt serverseitig als Supabase Secret `SPARCERO_API_KEY`; er wird nicht im Frontend offengelegt.
