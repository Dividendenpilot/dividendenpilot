# Markt-Datenanbieter – Lizenz- und Technikprüfung

**Prüfdatum:** 22. Dezember 2026  
**Status:** Sparcero Free Personal Plan für den 200-Aktien-MVP aktiviert. Kein kostenpflichtiger Tarif gebucht. Stand 22.12.2026: 50.000 IEX-Tageskursdatensätze für 200 Aktien erfolgreich importiert.

## Anforderungen von Dividendenpilot

Dividendenpilot ist als Website mit Aktienanalyse und Kursdatenanzeige konzipiert. Dafür muss ein Tarif gewählt werden, der die konkrete Anzeige erlaubt. Laut aktueller Sparcero-Definition darf der Free Personal Plan kleine Projekte anzeigen, wenn sie von einer einzelnen Person (nicht von einer Firma) betrieben werden und unter 500 USD monatlichen Einnahmen bleiben. Für Firmen oder Projekte, die eine dieser Bedingungen nicht erfüllen, ist ein Business-Tarif erforderlich. Vor jedem Tarifwechsel und bei geänderter Betreiberstruktur sind die aktuellen Bedingungen erneut zu prüfen:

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

**Status:** Sparcero Free Personal Plan für den 200-Aktien-MVP aktiviert. Der API-Schlüssel ist als Supabase Secret `SPARCERO_API_KEY` hinterlegt. Der Initialimport ist abgeschlossen: 50.000 Tageskurs-Datensätze für 200 Wertpapiere, alle 200 Importjobs erfolgreich.

**EU/UK MiFID-II-Feed:** kostenlos auf allen Tarifen, 38 Handelsplätze, etwa 15 Minuten verzögerte Transaktionsdaten sowie tägliche OHLCV-Bars. Instrumente werden über ISIN und Operating MIC identifiziert. Der EOD-Endpunkt liefert die tägliche Historie; der laufende Tag und als unvollständig markierte Tage müssen aus Statistiken ausgeschlossen werden. Historische Daten sind nicht um Splits oder Dividenden bereinigt. Für die Anzeige und kostenlose Weitergabe gilt eine eigene MiFID-II-Lizenz; indirekte Erlöse wie Werbung sind zulässig, ein Verkauf oder eine Bezahlschranke für die Daten nicht. Sichtbarer Quellenhinweis: „Market data by Sparcero“. UK-Handelsplätze können zusätzliche venue-spezifische Bedingungen haben; Cboe verlangt für Redistribution eine Vereinbarung.

**US-IEX-Feed:** kostenloser Tarif mit 1.000 API-Anfragen und 50 MB pro Tag; 15 Minuten verzögerte Quotes, tägliche OHLCV-Historie seit Dezember 2016 und Abfrage von bis zu 200 aktuellen Quotes pro Request. Ein täglicher OHLCV-Dateiabruf ist je Ticker ein API-Request. Das ist ausschließlich IEX-Handelsplatzdatenvolumen und kein konsolidierter US-Marktfeed. Volumen und Schlusskurse können deshalb von marktweiten Referenzkursen abweichen. Historische Tageskurse sind nicht um Splits oder Dividenden bereinigt und müssen bei Corporate Actions entsprechend gekennzeichnet oder durch eine spätere Split-Bereinigung ergänzt werden. Die freien IEX-Daten dürfen laut Sparcero in kleinen Projekten genutzt werden, die von einer einzelnen Person (nicht von einer Firma) betrieben werden und unter 500 USD monatlichen Einnahmen bleiben. Die tatsächliche Betreiber-/Rechtsform (Einzelperson ohne Gesellschaft versus gewerbliche oder gesellschaftliche Betreiberstruktur) wurde in diesem Prüfstand nicht rechtsförmlich bestätigt. Der Free Personal Plan ist nur zulässig, solange beide veröffentlichten Bedingungen tatsächlich erfüllt sind: Betrieb durch eine einzelne natürliche Person (nicht durch eine Firma) und weniger als 500 USD monatliche Verkäufe bzw. Einnahmen. Vor öffentlicher Vermarktung ist die konkrete deutsche Betreiberstruktur schriftlich mit Sparcero abzuklären. Falls eine der Bedingungen nicht erfüllt ist, ist ein passender Business-/Enterprise-Tarif erforderlich; ein bezahlter Personal-Tarif hebt diese Grenze nicht auf. Sichtbarer Quellenhinweis: `US stock data by Sparcero`. Für historische Daten ist zusätzlich der IEX-Hinweis mit Link auf `https://www.iexexchange.io/legal/hist-data-terms` erforderlich.

**Preis:** 0 USD für die beiden genannten Free-Feeds. Die veröffentlichte Preisseite nennt zusätzlich 49 USD/Monat für Commercial Starter (externe Anzeige in kommerziellen Produkten); das erweitert die US-IEX-Kontingente, ändert aber nicht die MiFID-II-Lizenzbedingungen. Keine Buchung ohne Zustimmung.

**Erfolgreicher Feed-Test und Backfill (22.12.2026):** Zuerst lieferten 200 Startsymbole im Zeitraum 14.–21.12.2026 jeweils sechs Tagesdatensätze; 200/200 erfolgreich, 0 Fehler. Alle 200 Provider-Mappings wurden exakt über Ticker + Börsenplatz verifiziert (200 matched, 0 ambiguous, 0 unmatched). Anschließend wurden 200 Backfill-Aufträge für 22.12.2025–21.12.2026 verarbeitet: 200/200 erfolgreich, 0 Fehler, insgesamt 50.000 Tageskurs-Datensätze für 200 Wertpapiere.
- `sparcero_mifid`: `provider_symbol` = `ISIN@MIC` (z. B. `DE0007164600@XETR`); das MIC wird separat aus dem Schlüssel gelesen, während `exchange` in der bestehenden Mapping-Tabelle die kanonische Dividendenpilot-Börse bleibt; `currency` = Listingwährung.
- `sparcero_iex`: `provider_symbol` = US-Ticker, `currency` = USD.

Der Worker verarbeitet die JSONL-Tagesdateien des IEX-Feeds und die EOD-JSON-Antwort des MiFID-Feeds. Der tatsächliche Börsenzeitpunkt wird nur gespeichert, wenn der Anbieter ihn liefert. Der API-Schlüssel ist serverseitig als Supabase Secret hinterlegt. Das Datenbank-Gate ist für `sparcero_iex` aktiviert. Die Vorschau zeigt `US stock data by Sparcero` und den vorgeschriebenen IEX-Hinweis samt Terms-Link.

**Einschätzung:** Bester Kandidat für den kostenfreien MVP, solange die Small-Project-Bedingungen erfüllt bleiben. Für US-Titel IEX ausdrücklich als Ein-Börsenplatz-Datenquelle kennzeichnen; für europäische Titel nur Listings mit ISIN und verifiziertem MIC verwenden. Die Datenbankarchitektur bleibt für eine spätere Erweiterung auf Tausende Wertpapiere bestehen. Das Free-IEX-Kontingent beträgt 1.000 Anfragen und 50 MB (52.428.800 Bytes) pro UTC-Tag. Die Usage-API-Messung am 22.12.2026 um 18:16 UTC zeigte 296 Anfragen und 1.467.591 Bytes verbraucht; 704 Anfragen und 50.961.209 Bytes verblieben. Der Worker fragt die Usage-API vor jeder Job-Übernahme ab, reserviert 100 Requests und 5 MB und kalkuliert vorsorglich 25 KB je Abruf; bei knappem Kontingent bleiben Jobs in der Warteschlange.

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

Die Freigabe ist für `sparcero_iex` **aktiviert** (`enabled=true`, `external_display_authorized=true`). Der Preview-Frontendaufruf sendet ausdrücklich `include_iex_daily=true`; die veröffentlichte `main`-Frontendversion sendet dieses Opt-in nicht und erhält deshalb den IEX-Fallback noch nicht. Der Importworker läuft werktags über Cron: täglich 18:00 UTC werden neue Sechs-Tage-Aufträge erzeugt; der Worker verarbeitet fällige Aufträge minütlich in 50er-Batches. Der Worker-Endpunkt prüft zusätzlich sein internes Secret.

## Nächster Entscheidungspunkt

Der kostenlose Sparcero-Feed ist technisch für die ersten 200 US-Symbole validiert und der Ein-Jahres-Backfill ist abgeschlossen. Weiterhin offen: Datenvolumen im Free-Tarif beobachten, Historie bei Bedarf in sicheren Tageskontingenten erweitern, europäische MiFID-II-Listings ergänzen und die Free-Plan-Bedingungen erneut prüfen, sobald Eigentümerstruktur oder Einnahmen sich ändern. Kein kostenpflichtiger Tarif ohne Zustimmung.

## Nachtrag Lizenzprüfung anhand der offiziellen Bedingungen · 25. Dezember 2026

Die aktuellen offiziellen Sparcero-Preise und Nutzungsbedingungen wurden erneut geprüft. Dieser Nachtrag ersetzt für den US-IEX-Feed ältere Preis-/Lizenzformulierungen weiter oben, falls sie davon abweichen.

### US-IEX: Grenze des kostenlosen Personal-Tarifs

- Der Free Personal Plan kostet 0 USD und enthält für US-IEX bis zu 1.000 API-Anfragen sowie 50 MB pro UTC-Tag.
- Die Personal-Pläne (Free, Starter und Growth) sind nur für „small projects“ vorgesehen. Die veröffentlichte Definition verlangt gleichzeitig, dass das Projekt von einer einzelnen natürlichen Person und nicht von einer Firma betrieben wird und unter 500 USD monatlichen Verkäufen bzw. Einnahmen bleibt.
- Sobald eine der beiden Bedingungen nicht mehr erfüllt ist – etwa durch Betrieb über eine Gesellschaft oder durch Erreichen der Umsatzgrenze – ist ein Business-/Enterprise-Tarif erforderlich. Ein Wechsel von Free auf einen bezahlten Personal-Tarif löst diese Betreiber-/Umsatzgrenze nicht.
- Die Preisseite nennt Commercial Starter mit 49 USD/Monat und Commercial Growth mit 99 USD/Monat; Enterprise beginnt bei 199 USD/Monat. Das sind veröffentlichte Einstiegspreise, keine individuell bestätigte Lizenzofferte für jeden konkreten Markt-/Redistributionsfall.
- Alle Tarife außer Enterprise erfordern sichtbare Sparcero-Attribution. Für historische IEX-Daten gilt zusätzlich der eigene IEX-Quellenhinweis samt Terms-Link.

**Wichtig für Dividendenpilot:** Die MiFID-II-Lizenz für EU-/UK-Handelsplätze ist eine eigene Datenlizenz. Ihre Sonderregel, wonach der Small-Project-Umsatz-/Betreiber-Test nicht gilt, bezieht sich nicht automatisch auf den separaten US-IEX-Feed. Für die US-Kursdaten bleibt die Small-Project-Regel maßgeblich. Eine spätere Nutzung von EU-MiFID-Daten hebt die US-IEX-Bedingungen nicht auf.

### Bereits umgesetzte Anzeigehinweise

Der Feature-Branch enthält im Website-Footer bereits:
- den sichtbaren Hinweis US stock data by Sparcero;
- den IEX-Text „Data provided for free by IEX. By accessing or using IEX Historical Data, you agree to the“;
- den direkt verlinkten Hinweis IEX Historical Data Terms of Use.

Die Unternehmensanalyse weist außerdem ausdrücklich darauf hin, dass der Feed nur IEX-Trades abbildet, nicht den konsolidierten US-Markt, und dass historische Tagesdaten nicht um Splits oder Dividenden bereinigt sind. Ein Regressionstest schützt diese Quellenhinweise und Einschränkungen vor versehentlicher Entfernung.

### Entscheidung und offene Betreiberklärung

Für den aktuellen kleinen MVP kann der Free Personal Plan weiterhin passen, **sofern** die tatsächliche Betreiberstruktur die veröffentlichte Definition einer einzelnen Person (nicht Firma) erfüllt und die Einnahmen unter 500 USD pro Monat bleiben. Die genaue Einordnung einer möglichen deutschen Gewerbe-/Unternehmensstruktur sollte vor einer öffentlichen Vermarktung bei Sparcero schriftlich geklärt werden. Die Website ist technisch attribuiert; diese Attribution allein ersetzt jedoch keine passende Lizenz.

Es wurde kein kostenpflichtiger Tarif gebucht und keine Tarifänderung vorgenommen. Vor einem Business-/Enterprise-Wechsel ist eine ausdrückliche Freigabe erforderlich.

Offizielle Quellen (erneut geprüft am 25.12.2026):
- Sparcero Preise: https://sparcero.com/pricing/
- Sparcero Nutzungsbedingungen / Definition „small project“: https://sparcero.com/terms-and-conditions/
- US-IEX-Feed, Kontingent, Verzögerung und Attribution: https://sparcero.com/documentation/us-stocks-iex/
- Separate EU-/UK-MiFID-II-Datenlizenz: https://sparcero.com/mifid-ii-data-licence/


## Aktualisierung der Lizenzprüfung · 28. Dezember 2026

Die offiziellen Sparcero-Seiten wurden erneut geprüft:

- Der **Free Personal Plan** ist mit 0 USD ausgewiesen. Für den US-IEX-Feed sind 1.000 API-Anfragen und 50 MB pro UTC-Tag ausgewiesen; die Daten stammen ausschließlich vom IEX-Handelsplatz und sind kein konsolidierter US-Marktfeed.
- Sparcero definiert ein „small project“ als von einer einzelnen Person und nicht von einer Firma betriebenes Projekt mit weniger als 500 USD monatlichen Verkäufen bzw. Einnahmen. Diese Bedingungen sind kumulativ. Die technische Aktivierung von `external_display_authorized` ersetzt diese vertragliche Prüfung nicht.
- Der veröffentlichte **Commercial Starter** beginnt bei 49 USD/Monat für externe Anzeige in kommerziellen Produkten. Das ist ein Listenpreis, keine individuell bestätigte Lizenzofferte für jede Börse und jede Form der Weiterverteilung. Es wird kein Upgrade automatisch gebucht.
- Die EU-/UK-MiFID-II-Datenlizenz ist eine separate Lizenz. Sie ändert nicht automatisch die Bedingungen des US-IEX-Feeds.
- Der Website-Footer enthält bereits `US stock data by Sparcero` sowie den von IEX verlangten Text „Data provided for free by IEX…“ mit direktem Link auf die Historical Data Terms. `tests/market-data-attribution.test.mjs` schützt beide Hinweise und die Erklärung, dass es sich nur um IEX-Trades und unadjustierte historische Tagesdaten handelt.
- Read-only geprüft: 200/200 verifizierte MVP-Wertpapiere haben einen Kurs innerhalb der letzten sieben Tage; jüngster gespeicherter Kursstand ist 24.12.2026. Keine Tarifänderung oder Lizenzbuchung vorgenommen.

**Release-Gate:** Der Free Personal Plan bleibt nur dann als zulässige Veröffentlichungsbasis eingestuft, wenn die konkrete Betreiber-/Rechtsform die aktuelle „small project“-Definition erfüllt. Vor öffentlicher Vermarktung soll Sparcero die konkrete deutsche Betreiberstruktur und die geplante Freemium-Nutzung schriftlich bestätigen. Ohne diese Bestätigung darf das Projekt die Lizenz als technische Konfiguration, nicht aber als abschließend rechtlich bestätigte Freigabe behandeln.

Offizielle Bedingungen: https://sparcero.com/pricing/ · https://sparcero.com/documentation/us-stocks-iex/ · https://sparcero.com/mifid-ii-data-licence/ · https://www.iexexchange.io/legal/hist-data-terms
