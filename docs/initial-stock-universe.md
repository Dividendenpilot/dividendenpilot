# Dividendenpilot – Startuniversum (MVP)

**Stand:** 22. Dezember 2026  
**Umfang:** 200 ausgewählte, bekannte Aktien für den ersten Website-Test.

## Auswahl und Datenbankabgleich

- 200 eindeutige Tickersymbole.
- Alle 200 sind als aktive Aktien in `public.securities` vorhanden.
- Alle 200 sind mit einem Unternehmen in `public.companies` verknüpft.
- Börsenplätze: 164 NYSE und 36 Nasdaq.
- Die Auswahl ist bewusst US-lastig, weil der kostenlose Sparcero-IEX-Feed US-Ticker abdeckt. Sie ist kein repräsentativer Weltmarktindex und keine Anlageempfehlung.
- Die Auswahl ist noch **nicht** als Provider-Mapping verifiziert. Ein vorhandener Ticker in unserer Datenbank bedeutet nicht automatisch, dass Sparcero/IEX für dieses Symbol tatsächlich einen brauchbaren Feed liefert.
- Die europäische MiFID-II-Erweiterung wird separat vorbereitet. Aktuell sind in unserem Wertpapierbestand nur sehr wenige europäische Listings mit belastbaren ISIN-/MIC-Daten vorhanden.

## Startauswahl

1. AAPL · ABBV · ABT · ACN · ADP · AEP · AFL · AMGN · AMT · AON · APD · APH · AVGO · AXP · BAC · BDX · BEN · BLK · BMY · BRO
2. C · CAT · CB · CCI · CHD · CL · CLX · CME · CMCSA · CMI · CMS · CNP · COP · COST · CPB · CSCO · CSX · CVS · CVX · D
3. DE · DHI · DHR · DOV · DOW · ECL · ED · EIX · EMR · EOG · ES · ESS · ETN · ETR · EVRG · EXC · F · FAST · FCX · FDS
4. FDX · FE · FITB · FMC · GD · GILD · GIS · GL · GLW · GOOG · GPC · GPN · GS · GWW · HAS · HD · HES · HIG · HON · HRL
5. HSY · IBM · ICE · IFF · INTC · IP · ITW · JNJ · JPM · KHC · KEY · KMB · KMI · KO · KR · L · LLY · LOW · LNT · LMT
6. LNC · LYB · MA · MCD · MCHP · MDT · MET · MKC · MMM · MO · MOS · MRK · MS · MSFT · NEE · NEM · NKE · NOC · NSC · NUE
7. NVDA · O · OKE · ORCL · OXY · PAYX · PEP · PFE · PG · PGR · PH · PM · PNC · PNW · PRU · PSA · QCOM · REG · RF · RMD
8. ROP · RSG · RTX · SBUX · SCHW · SHW · SJM · SLB · SNA · SO · SPG · SRE · STT · SWK · SYK · T · TGT · TJX · TMO · TSCO
9. TXN · UDR · UNH · UNP · UPS · USB · V · VFC · VICI · VLO · VMC · VNO · VZ · WEC · WFC · WM · WMB · WMT · XEL · XOM
10. ZBH · AIG · AIZ · ALL · AMCR · AME · AMP · ATO · AWK · BBY · BXP · CAG · FRT · GLPI · HII · HPQ · IR · IRM · JCI · KDP

## Datenabdeckung zum Prüfzeitpunkt

Für die 200 Unternehmen lagen im Statusregister zuletzt vor:
- Fundamentaldaten: 40 current, 1 partial, 158 queued, 1 ohne Status.
- Dividenden: 40 current, 1 partial; die übrigen 159 hatten noch keinen aktuellen Statusdatensatz.
- Die 159 vorhandenen SEC-Fundamentaldaten-Aufträge wurden auf Priorität 1 gesetzt, damit diese Startauswahl vor der übrigen SEC-Warteschlange verarbeitet wird.

## Noch offen

1. Sparcero Free-Account/API-Schlüssel einrichten und als Supabase Secret `SPARCERO_API_KEY` hinterlegen.
2. Prüfen, welche der 200 Symbole tatsächlich im IEX-Feed vorhanden sind und brauchbare Daten liefern.
3. Nur erfolgreiche, eindeutig zugeordnete Symbole als Provider-Mappings verifizieren.
4. Sichtbare Quellen-/Lizenzhinweise in der Website ergänzen.
5. Provider-Gate erst öffnen, wenn die Free-Plan-Bedingungen für den konkreten Website-Betrieb bestätigt sind.

**Wichtig:** Bis zur Freigabe bleiben `market_data_provider_config.enabled` und `external_display_authorized` deaktiviert. Es wurden noch keine externen Kursdaten abgerufen und keine Marktdaten in `daily_prices` geschrieben.
