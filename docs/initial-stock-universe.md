# Dividendenpilot – Startuniversum (MVP)

**Stand:** 22. Dezember 2026  
**Umfang:** 200 ausgewählte, bekannte Aktien für den ersten Website-Test.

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

## Datenabdeckung zum Prüfzeitpunkt

Für die 200 Unternehmen lagen im Statusregister zuletzt vor:
- Fundamentaldaten: 60 current, 1 partial und 139 queued.
- Dividenden: 58 current, 3 partial und 139 ohne Statusdatensatz.
- Die SEC-Fundamentaldaten-Aufträge für diese Auswahl wurden auf Priorität 1 gesetzt, damit sie vor der übrigen SEC-Warteschlange verarbeitet werden.

## Noch offen

1. Free-Plan-Bedingung für IEX vor öffentlicher Anzeige bestätigen: Das Free-Angebot ist laut Anbieter auf kleine Projekte einer einzelnen Person (keine Firma) mit unter 500 USD monatlichem Umsatz beschränkt.
2. Den sichtbaren Sparcero- und IEX-Hinweis samt historischem IEX-Terms-Link ergänzen, bevor historische Kursdaten auf der Website angezeigt werden.
3. Nach Freigabe den ersten historischen Kursimport über die bestehende Queue starten und mit kleinen Batches verifizieren.

**Wichtig:** Der API-Schlüssel wurde als Supabase Secret `SPARCERO_API_KEY` hinterlegt und vom Worker erkannt. Die Testabrufe wurden nur lesend ausgeführt: keine Daten wurden in `daily_prices` gespeichert. `market_data_provider_config.enabled=false` und `external_display_authorized=false`; es gibt noch keine Importjobs. Der Free-IEX-Plan darf laut Sparcero nur in kleinen, persönlich betriebenen Projekten genutzt werden; die Bedingungen für die spätere öffentliche Website-Anzeige müssen wir vor dem Öffnen des Gates bestätigen.
