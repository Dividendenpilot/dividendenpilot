# Markt-Datenanbieter – Lizenz- und Technikprüfung

**Prüfdatum:** 22. Dezember 2026  
**Status:** Kein Anbieter beauftragt, kein kostenpflichtiger Tarif aktiviert, keine externen Kursdaten abgerufen.

## Anforderungen von Dividendenpilot

Dividendenpilot ist als Website mit Aktienanalyse und Kursdatenanzeige konzipiert. Deshalb reicht ein Tarif für rein persönliche oder interne Nutzung nicht aus. Vor jeder Aktivierung müssen schriftlich geklärt sein:

- Externe Anzeige von End-of-Day-Kursen in einer eigenen Website/App, auch für nicht angemeldete Besucher.
- Speicherung und Caching in der eigenen Datenbank, historische Zeitreihen und tägliche Aktualisierung.
- Nutzung der Daten für abgeleitete Kennzahlen/Charts; Regeln für Downloads/Export und Weitergabe.
- Abdeckung der tatsächlich vorhandenen Börsenplätze (USA, OTC, Europa/XETRA/Euronext etc.), inklusive der konkreten Börsenlizenzen.
- Corporate Actions: Splits und Dividenden, plus adjusted close und die Methodik dafür.
- Referenzdaten und Symbol-/Börsenplatz-Mapping, möglichst ISIN und MIC; genaue Regeln für mehrere Listings mit identischen Kürzeln.
- Attribution, Datenverzögerung, Aufbewahrung nach Vertragsende, maximale Nutzerzahl/Traffic und zulässige Aktualisierungsfrequenz.

Der aktuelle Wertpapierbestand umfasst rund 10.333 aktive Listings. Die vorhandenen ISIN-Felder sind nur bei sehr wenigen Listings gefüllt; deshalb ist eine belastbare Symbol- und Börsenplatz-Zuordnung entscheidend. Ein Ticker allein darf nicht automatisch als Identität gelten.

## Anbieter

## Sparcero – bevorzugter kostenloser Startanbieter

**Status:** Technisch erfolgreich mit 200 Startsymbolen geprüft. Der API-Schlüssel ist als Supabase Secret `SPARCERO_API_KEY` hinterlegt. Das öffentliche Kursdaten-Gate bleibt geschlossen; Testabrufe wurden nur lesend ausgeführt und nicht gespeichert.

**EU/UK MiFID-II-Feed:** kostenlos auf allen Tarifen, 38 Handelsplätze, etwa 15 Minuten verzögerte Transaktionsdaten sowie tägliche OHLCV-Bars. Instrumente werden über ISIN und Operating MIC identifiziert. Der EOD-Endpunkt liefert die tägliche Historie; der laufende Tag und als unvollständig markierte Tage müssen aus Statistiken ausgeschlossen werden. Historische Daten sind nicht um Splits oder Dividenden bereinigt. Für die Anzeige und kostenlose Weitergabe gilt eine eigene MiFID-II-Lizenz; indirekte Erlöse wie Werbung sind zulässig, ein Verkauf oder eine Bezahlschranke für die Daten nicht. Sichtbarer Quellenhinweis: „Market data by Sparcero“. UK-Handelsplätze können zusätzliche venue-spezifische Bedingungen haben; Cboe verlangt für Redistribution eine Vereinbarung.

**US-IEX-Feed:** kostenloser Tarif mit 1.000 API-Anfragen und 50 MB pro Tag; 15 Minuten verzögerte Quotes, tägliche OHLCV-Historie seit Dezember 2016 und Abfrage von bis zu 200 aktuellen Quotes pro Request. Ein täglicher OHLCV-Dateiabruf ist je Ticker ein API-Request. Das ist ausschließlich IEX-Handelsplatzdatenvolumen und kein konsolidierter US-Marktfeed. Volumen und Schlusskurse können deshalb von marktweiten Referenzkursen abweichen. Historische Tageskurse sind nicht um Splits oder Dividenden bereinigt und müssen bei Corporate Actions entsprechend gekennzeichnet oder durch eine spätere Split-Bereinigung ergänzt werden. Die freien IEX-Daten dürfen laut Sparcero nur in kleinen Projekten genutzt werden, die von einer einzelnen Person (nicht von einer Firma) betrieben werden und unter 500 USD monatlichem Umsatz bleiben. Das ist vor einer öffentlichen Anzeige im konkreten Fall zu bestätigen. Sichtbarer Quellenhinweis: `US stock data by Sparcero`. Für historische Daten ist zusätzlich der IEX-Hinweis mit Link auf `https://www.iexexchange.io/legal/hist-data-terms` erforderlich.

**Preis:** 0 USD für die beiden genannten Free-Feeds. Die veröffentlichte Preisseite nennt zusätzlich 49 USD/Monat für Commercial Starter (externe Anzeige in kommerziellen Produkten); das erweitert die US-IEX-Kontingente, ändert aber nicht die MiFID-II-Lizenzbedingungen. Keine Buchung ohne Zustimmung.

**Erfolgreicher Feed-Test (22.12.2026):** Der Supabase Worker hat 200 Startsymbole im Zeitraum 14.–21.12.2026 abgefragt. 200/200 lieferten jeweils sechs Tagesdatensätze bis einschließlich 21.12.2026; 0 fehlgeschlagene Abrufe. Die 200 Provider-Mappings wurden anschließend mit exaktem Ticker+Börsenplatz verifiziert (200 matched, 0 ambiguous, 0 unmatched). Die Testdaten wurden nicht gespeichert.
- `sparcero_mifid`: `provider_symbol` = `ISIN@MIC` (z. B. `DE0007164600@XETR`); das MIC wird separat aus dem Schlüssel gelesen, während `exchange` in der bestehenden Mapping-Tabelle die kanonische Dividendenpilot-Börse bleibt; `currency` = Listingwährung.
- `sparcero_iex`: `provider_symbol` = US-Ticker, `currency` = USD.

Der Worker verarbeitet die JSONL-Tagesdateien des IEX-Feeds und die EOD-JSON-Antwort des MiFID-Feeds. Der tatsächliche Börsenzeitpunkt wird nur gespeichert, wenn der Anbieter ihn liefert. Der API-Schlüssel ist hinterlegt; alle 200 Mappings sind verifiziert. Das Datenbank-Gate bleibt dennoch geschlossen, bis die Free-Plan-Bedingungen für den konkreten Website-Betrieb bestätigt und die UI-Quellenhinweise ergänzt sind.

**Einschätzung:** Bester Kandidat für einen kostenfreien MVP. Zuerst 150–200 bekannte Titel auswählen und ihre tatsächliche Feed-Abdeckung verifizieren. Für US-Titel IEX ausdrücklich als Ein-Börsenplatz-Datenquelle kennzeichnen; für europäische Titel nur Listings mit ISIN und verifiziertem MIC verwenden. Die Datenbankarchitektur bleibt für eine spätere Erweiterung auf Tausende Wertpapiere bestehen.

Quellen:
- https://sparcero.com/pricing/
- https://sparcero.com/documentation/mifid-ii-api/
- https://sparcero.com/documentation/us-stocks-iex/
- https://sparcero.com/apis/eu-uk-exchanges/

### Twelve Data

**Technik:** Die Business-Tarife bieten je nach Stufe externe Anzeige, globale EOD-Daten, Fundamentaldaten und Batch-Abfragen. Die Batch-API unterstützt mehrere Symbole in einem Request; jedes Symbol verbraucht jedoch weiterhin eigene API-Credits. Für Tageszeitreihen kann der Zeitraum über `start_date` und `end_date` abgefragt werden.

**Lizenz-/Preisrisiko:** Die Business-Preise nennen Venture-Stufen von 149, 299 bzw. 499 USD monatlich (bei jährlicher Zahlung günstiger); Enterprise beginnt bei 1.099 USD monatlich. Diese Zahlen sind keine vollständige Lizenzofferte für Dividendenpilot. Die Preisseite weist die externe Verteilung von EOD-Kursen als individuelle Zusatzlizenz aus. Twelve Data erklärt zudem, dass das Einspeisen von EOD-Daten in das System eines anderen Unternehmens – auch unter dessen Marke – Enterprise+ benötigt. Für Märkte außerhalb der USA ist eine zusätzliche kommerzielle Freigabe erforderlich. Daher muss Twelve Data den konkreten Website-Einsatz einschließlich Deutschland/EU und US schriftlich bestätigen.

**Einschätzung:** Technisch ein guter Kandidat, aber nicht davon ausgehen, dass ein Venture- oder normales Enterprise-Abo die erforderlichen EOD-Anzeigerechte abdeckt.

Quellen:
- https://twelvedata.com/pricing-business
- https://support.twelvedata.com/en/articles/12682324-end-of-day-eod-pricing-market-data
- https://support.twelvedata.com/en/articles/5203360-batch-api-requests
- https://support.twelvedata.com/en/articles/5214728-getting-historical-data

### EOD Historical Data (EODHD)

**Technik:** EODHD bietet End-of-Day-OHLCV einschließlich adjusted close, globale Börsen- und Symbolverzeichnisse sowie einen Bulk-Endpunkt für ganze Börsen-Tagesbestände. Die Symbolkonvention verwendet Börsensuffixe; die Exchange-API liefert Börsencodes und Operating MICs. Die Dokumentation weist darauf hin, dass adjusted close sowohl Splits als auch Dividenden berücksichtigt und sich rückwirkend ändern kann.

**Lizenz-/Preisrisiko:** Die veröffentlichte kommerzielle Enterprise-Stufe kostet derzeit 2.499 USD monatlich bzw. 24.990 USD jährlich. Sie umfasst laut Preistabelle Bulk-Abruf für Tausende Symbole und einen Data Services Agreement. Der 499-USD-Tarif ist ausschließlich für interne Nutzung; externe Anzeige/Weitergabe ist damit nicht erlaubt. Vor Auswahl muss EODHD schriftlich bestätigen, welche Börsen- und Website-Anzeigerechte für die tatsächliche Nutzung enthalten sind.

**Einschätzung:** Technisch sehr attraktiv für den initialen Datenbestand und die tägliche Aktualisierung großer Märkte; preislich deutlich höher. Externe Anzeige muss im Data Services Agreement ausdrücklich abgedeckt sein.

Quellen:
- https://eodhd.com/commercial-pricing
- https://eodhd.com/help/commercial
- https://eodhd.com/financial-apis/bulk-api-eod-splits-dividends
- https://eodhd.com/financial-apis/exchanges-api-list-of-tickers-and-trading-hours
- https://eodhd.com/financial-apis/api-for-historical-data-and-volumes

### Financial Modeling Prep (FMP)

Die aktuellen Nutzungsbedingungen (wirksam seit 17. November 2026) untersagen kommerzielle Nutzung in Individual-Tarifen. Die Nutzung in einem Produkt/einer Website und die Anzeige oder Verteilung von Marktdaten an andere benötigen einen separaten Commercial-/Enterprise-Vertrag. Ein normaler API-Plan genügt für Dividendenpilot nicht.

**Einschätzung:** Nur mit schriftlichem Angebot und klaren Rechten weiterverfolgen.

Quelle:
- https://site.financialmodelingprep.com/terms-of-service

## Technische Vorbereitung in Dividendenpilot

Die Datenbank enthält jetzt:

- `market_data_provider_config`: Ein einzelner Anbieter kann erst aktiviert werden, wenn `enabled`, `external_display_authorized` und `approved_at` explizit gesetzt sind.
- `provider_symbol_candidates`, `provider_symbols` und `provider_exchange_aliases`: Staging, exakt verifizierte Symbole und überprüfte Börsenplatz-Aliase.
- `market_data_import_jobs`: Listingbezogene Aufträge, Lease-Timeouts, paralleles Claiming und Wiederholungen.
- Erweiterte `daily_prices`: OHLC, adjusted close, Volumen, Währung und optionaler tatsächlicher Provider-Zeitstempel.
- Edge Function `dp-market-data-worker`: Adapter für `sparcero_mifid`, `sparcero_iex`, `twelve_data` und `eodhd`; speichert nur, wenn Provider, Mapping, Zeitraum, OHLC und Währung validiert sind.

Die Freigabe ist aktuell **deaktiviert**. Ein interner Worker-Test lieferte HTTP 200 mit `provider_enabled=false` und bestätigte, dass keine externen Kursdaten abgerufen wurden.

## Nächster Entscheidungspunkt

Der kostenlose Sparcero-Feed ist technisch für die ersten 200 US-Symbole validiert. Vor öffentlicher Anzeige muss die Free-Plan-Definition (Einzelperson, nicht Firma, unter 500 USD Monatsumsatz) für das konkrete Projekt bestätigt werden. Danach sichtbare Attribution und IEX-Terms-Link ergänzen und erst dann das Provider-Gate öffnen. Keine kostenpflichtige Buchung ohne Zustimmung.