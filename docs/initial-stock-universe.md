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
- Alle 200 Provider-Symbole wurden anschließend exakt über Ticker + Listing-Börsenplatz zugeordnet und als verifiziert gespeichert (200 matched, 0 ambiguous, 0 unmatched).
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

## Datenabdeckung zum Prüfzeitpunkt

Für die 200 Unternehmen lagen im Statusregister zuletzt vor:
- Fundamentaldaten: 60 current, 1 partial und 139 queued.
- Dividenden: 58 current, 3 partial und 139 ohne Statusdatensatz.
- Die SEC-Fundamentaldaten-Aufträge für diese Auswahl wurden auf Priorität 1 gesetzt, damit sie vor der übrigen SEC-Warteschlange verarbeitet werden.

## Noch offen

1. Datenvolumen und Abrufkontingent im Sparcero-Dashboard regelmäßig kontrollieren (maximal 1.000 IEX-Anfragen und 50 MB pro Tag).
2. Historie bei Bedarf schrittweise weiter zurückfüllen, ohne Tageslimits zu überschreiten.
3. Europäische Wertpapiere separat über den MiFID-II-Feed mit ISIN + Operating MIC ergänzen.
4. SEC-Fundamentaldaten- und Dividendenabdeckung der 200 Titel weiter vervollständigen.

**Lizenzrahmen:** Die Nutzung erfolgt über Sparcero Free Personal Plan. Die veröffentlichte Definition erlaubt kleine Projekte, die von einer einzelnen Person und nicht von einer Firma betrieben werden und unter 500 USD monatlichen Einnahmen bleiben. Vor Gründung/Übertragung an eine Gesellschaft oder beim Erreichen der Umsatzgrenze muss auf einen passenden Business-Tarif gewechselt werden. Der API-Schlüssel liegt serverseitig als Supabase Secret `SPARCERO_API_KEY`; er wird nicht im Frontend offengelegt.
