# Datenschutz – technische Bestandsaufnahme

**Interne Arbeitsunterlage – Stand 31.12.2026**  
**Nicht als Datenschutzerklärung veröffentlichen.** Diese Datei dokumentiert den im Branch sichtbaren technischen Datenfluss. Sie ist keine Rechtsberatung und ersetzt weder die Prüfung der Auftragsverarbeitungsverträge noch die Prüfung der tatsächlichen Hosting-/Log-Einstellungen.

## 1. Kurzbefund

Dividendenpilot läuft im aktuellen MVP ohne Registrierung, Nutzerkonto oder Cloud-Depot-Synchronisierung. Die Depot-CSV wird im Browser verarbeitet. Transaktionen, manuelle Zuordnungen, Depotkorrekturen und die zugehörigen lokalen Wertpapier-Stammdaten werden im Browser gespeichert. Die CSV-Datei und Transaktionsdetails werden nicht an Supabase übertragen. Für die automatische Wertpapierzuordnung sendet das Frontend allerdings in begrenztem Umfang Wertpapierkennungen (ISIN und Name) an Supabase; diese Angaben können erkennen lassen, welche Emittenten im Depot vorkommen.

Für die Website sind dennoch externe Dienste eingebunden: Das Supabase-JavaScript-SDK wird von jsDelivr geladen; Such- und Analyseabfragen gehen an das Supabase-Projekt. Die Website enthält im geprüften HTML keine eingebundenen Analytics-/Werbe-Tracker und keinen erkennbaren direkten Cookie-Zugriff. Das ist eine statische Codeprüfung, kein vollständiger Laufzeit- oder Browsernetzwerk-Test.

## 2. Browserseitige Verarbeitung

### Lokaler Speicher

| Schlüssel | Inhalt laut Code | Übertragung |
|---|---|---|
| `dividendenpilot.portfolio.v1` | Transaktionen, manuelle Wertpapierzuordnungen, manuelle Bestandsüberschreibungen und ein Cache der zugeordneten Wertpapier-Stammdaten (z. B. Ticker, Börsenplatz, Name, Währung) | Bleibt im `localStorage`; CSV-Datei, Transaktionsliste und Stückzahlen werden nicht hochgeladen. Begrenzte ISIN-/Namensabfragen zur Zuordnung werden separat an Supabase gesendet |
| `dividendenpilot.watchlist.v1` | Merkliste mit öffentlichen Unternehmens-/Wertpapierkennungen | Bleibt im `localStorage`; keine Konto-Synchronisierung |

Der lokale Speicher ist nicht verschlüsselt. Andere Personen mit Zugriff auf dasselbe Browserprofil bzw. Gerät können die gespeicherten Angaben sehen. Das Löschen der Website-Daten oder des Browserprofils kann sie entfernen. Das JSON-Depotbackup wird lokal erzeugt und gelesen und ist ausdrücklich nicht verschlüsselt.

### Anfragen an Supabase

Das Frontend verwendet die öffentliche Publishable-Key-Konfiguration des eigenen Supabase-Projekts. Im untersuchten HTML wurden keine Service-Role-, Sparcero- oder FMP-Geheimschlüssel gefunden.

Der Code übermittelt im Wesentlichen:

- Aktienfinder-Suche: Suchtext sowie optionale Sektor-, Branchen-, Dividendenrendite- und KGV-Filter über die öffentliche RPC `search_mvp_securities_with_valuation_filters_v5`.
- Depotabgleich: Für die automatische Zuordnung sendet der Browser höchstens 250 unterschiedliche ISIN-/Wertpapiernamensangaben, aufgeteilt in RPC-Batches mit jeweils höchstens 50 Positionen, an `resolve_mvp_portfolio_positions`. Die Datenbankfunktion begrenzt zusätzlich die Verarbeitung pro Aufruf auf 50 Einträge sowie ISINs auf 32 und Namen auf 256 Zeichen. Es werden weder Transaktionsdaten noch Stückzahlen, Kauf-/Verkaufsrichtungen, Kurse, Gebühren, Daten oder Broker-Referenzen mitgesendet. Die Abfrage kann dennoch Rückschlüsse auf die im Depot enthaltenen Emittenten zulassen.
- Manuelle Depotpflege: Bei der Suche nach einem Wertpapier wird der eingegebene Suchbegriff wie bei der öffentlichen Aktien-Suche an `search_mvp_securities_with_valuation_filters_v5` gesendet.
- Unternehmensanalyse: ausgewählten Ticker, Börsenplatz und die Option `include_iex_daily`. Der Browser sendet zusätzlich `mvp_only: true` aus Kompatibilitätsgründen; die Edge Function liest diese clientseitige Option nicht aus und erzwingt den 200er-MVP-Scope serverseitig unabhängig davon. Ein Aufrufer kann den Scope daher weder durch Weglassen noch durch Manipulation des Feldes erweitern.
- Dividendenkalender: das angefragte Kalenderjahr.
- Unternehmensvergleich: ausgewählte Ticker und Börsenplätze.

Die lokalen Depottransaktionen, CSV-Dateien, Stückzahlen, Käufe/Verkäufe, Kurse, Gebühren, Broker-Referenzen und Portfolio-Backups sind nicht Bestandteil der übertragenen Daten. Ausnahme sind die oben beschriebenen, begrenzten Wertpapierkennungen für den Abgleich sowie der manuell eingegebene Suchbegriff. Der persönliche Dividendenkalender wird aus den lokalen Depotdaten und dem lokalen Stammdatencache im Browser mit den öffentlichen Kalenderdaten abgeglichen.

### Drittanbieter-Skript im Browser

Das untersuchte HTML lädt ein externes Laufzeit-Skript:

- `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2`

Der Abruf dieses Skripts geht direkt vom Browser an jsDelivr. Der CDN-Anbieter kann dabei übliche Verbindungs-/Request-Metadaten erhalten. Eine genaue Aussage zu Speicherfristen, Empfängern und Rechtsgrundlagen ist anhand des Repository-Codes allein nicht möglich und muss anhand der aktuellen Anbieterbedingungen und der tatsächlichen Einbindung geprüft werden.

### Cookies und Tracking

In `index.html` wurden keine Verwendungen von `document.cookie`, Google Analytics/Tag Manager, Meta Pixel, Hotjar, Plausible oder Matomo gefunden. Es gibt keine gefundenen Authentifizierungsaufrufe über `supabaseClient.auth`. Diese Aussage gilt für den geprüften Branch-Code und ersetzt keinen Browsernetzwerk-Test auf dem bereitgestellten Preview.

## 3. Serverseitige Dienste und Datenquellen

| System / Domain | Verwendung im Repository | Einordnung |
|---|---|---|
| Supabase-Projekt (`eu-west-1`) | Datenbank, öffentliche Such-RPCs und Edge Functions. Für das Frontend sind insbesondere die Aktien-Suche v5, der Portfolio-Identifier-Abgleich und die Sektor-/Branchenfilter relevant. | Nimmt Suchparameter, begrenzte ISIN-/Namensangaben sowie die oben beschriebenen Analyse-/Kalenderparameter entgegen; tatsächliche Log- und Aufbewahrungseinstellungen separat prüfen |
| Vercel | Hosting und Preview-/Production-Deployments der Website | Hosting- und Zugriffsdaten sowie deren Aufbewahrung in Projekt-/Vertragseinstellungen prüfen |
| Sparcero IEX / MiFID | Marktpreis- und historische Kursdaten; serverseitiger Worker | Provider-Anfragen werden serverseitig anhand verifizierter Wertpapierzuordnungen ausgelöst |
| Twelve Data / EODHD | Im Market-Data-Worker vorhandene Provider-Adapter | Code-Unterstützung vorhanden; tatsächliche Nutzung hängt von aktiver Provider-Zuordnung und Secrets ab |
| Financial Modeling Prep | Optionaler Profil-/Kurs-Fallback in `get-company-analysis` | Aufruf ist serverseitig und von Konfiguration bzw. verfügbarem Profil abhängig |
| U.S. SEC (`data.sec.gov`, `www.sec.gov`) | CompanyFacts, Emittentenmeldungen und Klassifikationsdaten | Öffentliche Unternehmensdaten; Hintergrund-/Importabrufe |
| GlobeNewswire | Dividend-Newswire-Feed | Serverseitiger Feed-Abruf |

Die Provider-Adapter in der Codebasis bedeuten nicht automatisch, dass jeder Anbieter aktuell aktiv genutzt wird. Für eine öffentliche Erklärung ist der tatsächlich konfigurierte und im Betrieb verwendete Dienstestand zu bestätigen. API-Schlüssel für Datenanbieter und der Supabase-Service-Role-Key müssen ausschließlich serverseitig als Secrets verbleiben.

## 4. Was vor Veröffentlichung der Rechtstexte noch geprüft werden muss

1. **Verantwortlicher und Kontakt:** tatsächlicher Betreiber (Privatperson oder Unternehmen), vollständige ladungsfähige Anschrift, Kontakt-E-Mail und – sofern einschlägig – Register-, Vertretungs- und Umsatzsteuerangaben.
2. **Hosting und Auftragsverarbeitung:** aktuelle Verträge/AVV, Speicherorte, Unterauftragnehmer und Einstellungen zur Protokollierung bei Vercel, Supabase und jsDelivr/CDN-Einbindung prüfen.
3. **Protokolle und Aufbewahrung:** festhalten, welche Request-, Fehler- und Zugriffslogs tatsächlich entstehen, wer sie einsehen kann und wie lange sie gespeichert werden.
4. **Provider-Liste:** anhand aktiver Secrets, Provider-Mappings, Cron-Jobs und Vercel-/Supabase-Konfiguration bestätigen, welche Datenanbieter in Produktion tatsächlich angesprochen werden.
5. **Laufzeitprüfung:** Browser-Netzwerkverkehr auf dem Preview prüfen; insbesondere Cookies, Local Storage, Drittanbieter-Requests, Fehlertelemetrie und mögliche SDK-Nebeneffekte.
6. **Rechtstexte und Links:** eigenständige Impressums- und Datenschutzerklärungsseiten erstellen und im Footer verlinken. Keine Platzhalter oder erfundenen Betreiberangaben veröffentlichen.
7. **Änderungsprozess:** vor Einführung von Analytics, Werbung, Login, Cloud-Synchronisierung, Supportformularen oder Zahlungsabwicklung diese Bestandsaufnahme aktualisieren und die Rechts-/Einwilligungsfragen erneut bewerten.

## 5. Prüfpunkte, die der Code bereits absichert

- Die Depot-CSV wird lokal verarbeitet; die Importvorschau kann vor Übernahme abgebrochen werden.
- Portfolio- und Watchlist-Daten werden unter getrennten Local-Storage-Schlüsseln gespeichert.
- Das Frontend enthält einen Supabase-Publishable-Key, keinen Service-Role-Key oder Datenanbieter-Schlüssel.
- Das persönliche Dividendenkalender-API erhält das Kalenderjahr; die lokale Transaktionsliste bleibt im Browser.
- Die Website lädt im untersuchten HTML nur das Supabase-JavaScript-SDK als externes Laufzeit-Skript.
- Es wurden keine Analytics-/Werbe-Tracker oder direkten Cookie-Zugriffe im HTML gefunden.

**Offener Release-Punkt:** Diese Bestandsaufnahme reduziert Unsicherheit über den technischen Datenfluss. Sie ist kein Nachweis vollständiger DSGVO-/TTDSG-Konformität. Die öffentlichen Rechtstexte dürfen erst nach Bestätigung der Betreiberangaben, tatsächlichen Anbieter-/Log-Einstellungen und fachlicher Prüfung veröffentlicht werden.
