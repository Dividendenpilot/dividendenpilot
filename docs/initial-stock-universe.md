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

## MVP-Funktionsprüfung und Datenstand (23.12.2026)

### Suche und öffentliche Analyse-API
- Die Vorschau nutzt jetzt ausschließlich `search_mvp_securities`. Die Suche gibt nur aktive Wertpapiere mit einer aktiven und exakt verifizierten `sparcero_iex`-Zuordnung zurück; das sind exakt 200 Listings (164 NYSE, 36 Nasdaq). Der frühere größere SEC-Stammdatenbestand bleibt für spätere Erweiterungen erhalten. Die unveränderte `main`-Website verwendet weiterhin die bisherige Suche.
- Die neue RPC ist read-only, auf höchstens 50 Treffer begrenzt, verwendet einen festen SQL-Query ohne dynamisches SQL und einen leeren `search_path`. `SECURITY DEFINER` ist hier bewusst erforderlich, weil `provider_symbols` backend-only bleiben soll. Der Supabase-Linter meldet deshalb erwartungsgemäß einen Hinweis auf die öffentliche Ausführbarkeit; die Funktion darf nur die freigegebenen 200 Listing-Datensätze liefern.
- Die Analyse-Edge-Function `get-company-analysis` ist Version 22. `verify_jwt=false` ist nötig, weil die Website ohne Registrierung den neuen Publishable Key verwendet, der kein JWT ist. Der Handler prüft den `apikey`-Header gegen die serverseitig gesetzten Projekt-Publishable-Keys (mit Legacy-Anon-Fallback). Nur wenn die Vorschau `mvp_only: true` sendet, wird zusätzlich ein aktives, exakt verifiziertes MVP-Listing verlangt. Die unveränderte `main`-Website sendet diesen Schalter nicht und behält deshalb ihre bisherige breitere Analyse-Reichweite. Die Service-Role bleibt ausschließlich serverseitig.
- Live-API-Tests am 23.12.2026: AAPL, VICI, O und MSFT jeweils HTTP 200 mit Unternehmensanalyse; ein Aufruf ohne API-Key wird mit HTTP 401 abgewiesen; NFLX außerhalb des MVP wird mit `mvp_only: true` mit HTTP 404 abgewiesen. Ohne den MVP-Schalter liefern NFLX und ADBE weiterhin HTTP 200 für die unveränderte `main`-Kompatibilität. Die MVP-Suche liefert AAPL/VICI und keine Ergebnisse für ADBE.
- Die Vorjahreswachstumsberechnung berücksichtigt jetzt 52-/53-Wochen-Geschäftsjahre: Vorjahresperioden dürfen höchstens acht Tage von den kalenderjährlich verschobenen Start- und Enddaten abweichen und müssen derselben Periodenart (Quartal/Jahr) entsprechen. Apple-Test: zuletzt verfügbares Quartal Umsatz +11,72 %, Nettogewinn +11,81 %, operativer Cashflow −5,47 %.
- Die Oberfläche erklärt ausdrücklich, wenn SEC-Umsatzdaten (z. B. bei einzelnen Banken) oder belastbare Dividende-je-Aktie-Angaben fehlen. Fehlende Daten werden nicht als Nullwert oder Schätzung dargestellt.
- Zusätzliche Dividenden-Plausibilitätsprüfung: SEC-Per-share-Werte, die als Einzelquartal erscheinen, aber zugleich als kumulierter Jahres-/YTD-Wert im selben Filing auftauchen, werden im Preview nicht als Einzelquartalsdividende ausgegeben. Betroffen waren in der Stichprobe CAT, LLY und PNW. Die Jahres-/YTD-Angaben bleiben unter separaten Berichtsangaben erhalten; annualisierte laufende Quartalsraten werden aus diesen fraglichen Werten nicht abgeleitet.
- SEC-TTM-Zeilen werden im MVP nur verwendet, wenn der zugrunde liegende Filing-/Berichtszeitpunkt höchstens 210 Tage zurückliegt. So werden alte historische TTM-Felder nicht als aktuelle Kennzahl wiederverwendet.
- Die Quartalstabelle zeigt nur positive Einzelquartalsangaben der letzten fünf Jahre. Alte Nullzeilen oder weit zurückliegende Werte werden nicht als aktuelle Dividendenhistorie präsentiert. Berichtszeiträume werden in der Zusatzliste mit Start- und Enddatum ausgeschrieben.
- Live-Regressionstest mit Edge Function v22 am 23.12.2026: AAPL HTTP 200 (TTM 1,05 USD; annualisiert 1,08 USD); CAT HTTP 200 mit Warnhinweis und ohne annualisierte Rate aus dem beanstandeten SEC-Quartalswert; LLY HTTP 200 (TTM 6,69 USD); PNW HTTP 200; MSFT und VICI HTTP 200. Keine Funktion-/Datenbankfehler in diesen Antworten.
- Offizielle Dividendenerklärungen wurden für CAT, LLY und PNW ergänzt (Quellenlinks in `company_dividend_announcements`): CAT 1,63 USD je Quartal, angekündigt 15.12.2026, Zahlung 19.02.2027; LLY 1,99 USD, angekündigt 07.12.2026, Zahlung 10.03.2027; PNW 0,925 USD, angekündigt 09.12.2026, Zahlung 01.03.2027. Die API liefert daraus annualisierte Raten von 6,52 / 7,96 / 3,70 USD je Aktie und die jeweils nächsten Zahlungstermine. 
- Für Caterpillar stellt der aktuelle SEC-Faktenbestand keine passenden jüngeren Net-Income-Fakten im verwendeten Tag-Set bereit. Nettogewinn und Nettogewinnmarge bleiben daher leer, statt aus EPS oder anderen nicht vergleichbaren Daten geschätzt zu werden.

### Datenversorgung und Kapazität
- Verifiziertes MVP: 200 Provider-Mappings; 50.000 Kursdatensätze für 200 Wertpapiere, jeweils 250 Handelstage vom 22.12.2025 bis 21.12.2026.
- Datenabdeckung: 195/200 Fundamentaldaten `current`, 5/200 `partial`; Dividenden 198/200 `current`, 2/200 `partial`. Es sind keine offenen MVP-Importjobs vorhanden.
- Datenbankgröße am 23.12.2026: ca. 292 MB; der Free-Plan-Grenzwert von 500 MB ist noch nicht erreicht.
- Der SEC-Tagesrefresh ist am 23.12.2026 um 04:00 UTC erfolgreich gelaufen. Der IEX-Kursrefresh ist werktags für 18:00 UTC geplant; der erste automatische Lauf stand zum Prüfzeitpunkt noch aus, da der US-Handelstag noch nicht beendet war.

### Noch nicht Teil des ersten 200-Aktien-Tests
- Eine unabhängige visuelle Browser-End-to-End-Prüfung (Maus-/Touch-Bedienung und mobile Darstellung) ist in der aktuellen Agentenumgebung wegen des Vercel-SSO-Schutzes nicht direkt möglich. Suche, Datenbank und Analyse-API wurden stattdessen direkt und mit Live-Regressionstests geprüft; die visuelle Kontrolle bleibt ein ergänzender manueller QA-Schritt, kein Ersatz für die automatisierten Datentests.
- Unternehmenslogos, persönlicher Wandkalender mit Monats- und Jahresübersicht sowie ein allgemeines Ampelsystem für Nicht-REITs sind als nächste Ausbaustufen vorgemerkt und noch nicht programmiert. Sie blockieren den ersten Funktionstest der 200 Aktien nicht; vor dem öffentlichen Produktivstart müssen sie je nach gewünschtem MVP-Umfang noch gebaut werden.

## Noch offen

1. Umsatz-Tags für SJM und VLO gezielt ergänzen, sobald die konkreten CompanyFacts-Tags und Einheiten belastbar verifiziert sind; Bank- und Versicherungswerte getrennt behandeln.
2. Alternative, belastbare Dividenden-pro-Aktie-Quellen für DHR und IR prüfen.
3. Visuellen Browser-End-to-End-Test (Responsive Layout, Tastatur-/Touch-Bedienung) ergänzend zur bereits erfolgreichen Live-API- und Datenbankprüfung durchführen, sobald eine SSO-gestützte Browser-Sitzung verfügbar ist.
4. Europäische Wertpapiere separat über den MiFID-II-Feed mit ISIN + Operating MIC ergänzen.
5. Historie bei Bedarf schrittweise weiter zurückfüllen, ohne Tageslimits zu überschreiten; IEX-Splits-/Dividendenanpassung vor Renditeberechnungen ergänzen.


6. Unternehmenslogos für die 200 MVP-Aktien in Suchtreffern und Analyse-Kopfbereich ergänzen. Logoquelle erst nach Prüfung der Nutzungsrechte auswählen; keine kostenpflichtige Lizenz ohne Zustimmung. Bei fehlendem oder nicht freigegebenem Logo wird ein neutrales Ticker-Kürzel als Fallback angezeigt.

7. Persönlichen Dividendenkalender für das Nutzerportfolio entwickeln: Nutzer können Wertpapier und Stückzahl hinterlegen; der Kalender bündelt erwartete Zahlungstermine und berechnet die voraussichtlichen Bruttozahlungen je Position und insgesamt. **Gestaltung:** klassische Monatsansicht als Wandkalender mit Wochentags-Spalten und einzelnen Tagesfeldern; zusätzlich eine Jahresübersicht mit zwölf Monatskacheln und Navigation zwischen den Monaten. Dividenden erscheinen direkt am tatsächlichen/erwarteten Zahlungstag als kompakte Ticker-/Logo-Marker mit Betrag. Ein Klick öffnet Details zur Position, Stückzahl, Bruttozahlung, Währung sowie Ex-Tag und Record Date. Bestätigte Unternehmensankündigungen werden klar von prognostizierten Terminen unterschieden; Zahlungstage ohne Bestätigung werden nur als Schätzung mit transparenter Kennzeichnung angezeigt.


**Lizenzrahmen:** Die Nutzung erfolgt über Sparcero Free Personal Plan. Die veröffentlichte Definition erlaubt kleine Projekte, die von einer einzelnen Person und nicht von einer Firma betrieben werden und unter 500 USD monatlichen Einnahmen bleiben. Vor Gründung/Übertragung an eine Gesellschaft oder beim Erreichen der Umsatzgrenze muss auf einen passenden Business-Tarif gewechselt werden. Der API-Schlüssel liegt serverseitig als Supabase Secret `SPARCERO_API_KEY`; er wird nicht im Frontend offengelegt.


## Zugriffsschutz der öffentlichen Datenbank-API · 23.12.2026

- Die Browseroberfläche verwendet ausschließlich die Such-RPC und die Edge Function für Aktienanalysen. Es gibt keine direkte Tabellenabfrage aus dem Frontend.
- Migration `20261223141358_lock_down_public_data_api_access` entzieht `anon` und `authenticated` sämtliche Tabellen-, View- und Sequenzrechte im Schema `public`. Damit sind auch `INSERT`, `UPDATE`, `DELETE` und insbesondere `TRUNCATE` gesperrt. Die serverseitige Rolle `service_role` behält ihre Rechte für Edge Functions und Worker.
- Default-Rechte für neue Tabellen, Sequenzen und Funktionen, die durch den Projekt-Migrationsnutzer `postgres` angelegt werden, wurden ebenfalls eingeschränkt.
- Die ältere Such-RPC `search_securities` bleibt für die unveränderte `main`-Oberfläche verfügbar. Sie ist jetzt eine reine, stabile `SECURITY DEFINER`-Leseoperation mit leerem `search_path`, vollständig qualifizierten Tabellen und einer maximalen Ergebniszahl von 50. Suchtexte über 80 Zeichen werden nicht verarbeitet.
- Die MVP-Suche `search_mvp_securities` bleibt ebenfalls als read-only RPC für die Vorschau verfügbar. Die ungenutzte `search_securities_v2`-RPC ist für öffentliche Rollen gesperrt.
- Nachweis durch Rollentests: Beide Such-RPCs liefern als Rolle `anon` VICI, obwohl direkte Tabellenrechte fehlen. Für sämtliche öffentlichen Tabellen und Views sind anonyme Lese-, Schreib-, Lösch- und TRUNCATE-Rechte entfernt; `service_role` behält Lese- und Schreibrechte.
- API-Regression nach der Rechteänderung: AAPL, CAT, LLY, PNW, MSFT und VICI liefern HTTP 200, wenn der exakt gespeicherte Börsenplatz übergeben wird (zum Beispiel `Nasdaq`, nicht `NASDAQ`). Die Website übernimmt diesen Wert direkt aus dem Suchergebnis.
- Die zwei öffentlichen Such-RPCs erschienen zunächst als `SECURITY DEFINER`-Hinweis im Supabase-Advisor. Das ist beabsichtigt: Beide Funktionen sind reine Leseoperationen mit festem Suchpfad und begrenzter Ergebnismenge; die internen Import- und Worker-Funktionen sind nicht für `anon` oder `authenticated` ausführbar.


## Bereinigung des initialen SEC-Gesamtimports · 23.12.2026

- Der initiale SEC-Lauf hatte 7.933 Unternehmen außerhalb des später festgelegten MVP-Scope eingeplant. Der aktive SEC-Worker verarbeitet inzwischen bewusst nur Unternehmen mit aktiver, verifizierter Sparcero-IEX-Zuordnung.
- Deshalb konnten 4.582 nie gestartete Jobs aus dem alten Gesamtimport nicht mehr abgeholt werden; sie hatten keine Queue-Nachricht und waren nicht Teil des 200-Listing-MVP. Diese Jobs wurden als `skipped` mit einem expliziten Zurückstellungsgrund markiert. Es wurden keine vorhandenen CompanyFacts gelöscht oder verändert.
- Die zugehörigen Fundamentaldaten-Statuszeilen wurden auf `unknown` zurückgesetzt (bei vorhandenen Datensätzen bleibt der Zustand stattdessen `stale`), damit ein später in das verifizierte MVP aufgenommenes Unternehmen erneut importiert werden kann.
- Ein einzelner offener EMF-Auftrag wurde ebenfalls zurückgestellt: keine aktive verifizierte IEX-Zuordnung, SEC-CIK lieferte HTTP 404, keine CompanyFacts vorhanden.
- Der alte Gesamtimport-Lauf ist nun `completed`: 2.767 erfolgreiche Jobs, 5.166 übersprungene Jobs (davon 4.582 außerhalb des MVP und 584 ohne unterstützte Standardfakten), 0 fehlgeschlagene, 0 offene Jobs. Die tägliche Cron-Einreihung bleibt auf verifizierte MVP-Listings beschränkt.
- Die 200-MVP-Regression für die Analyse-API ist nach der Datenbankrechte-Änderung weiterhin erfolgreich: AAPL, CAT, LLY, PNW, MSFT und VICI liefern mit dem kanonischen Börsenplatz jeweils HTTP 200.


## Offiziell bestätigter Dividenden-Wandkalender · 23.12.2026

- Neue Edge Function `get-dividend-calendar` (Version 1, aktiv) liefert Kalendertermine für ein ausgewähltes Jahr. Sie akzeptiert ausschließlich den Projekt-Publishable-Key; der Aufruf ohne API-Key wurde mit HTTP 401 getestet.
- Die Funktion liest ausschließlich `company_dividend_announcements` und beschränkt die Ergebnisse zusätzlich auf aktive, verifizierte Sparcero-IEX-Wertpapiere des MVP. Sie liefert Unternehmensname, Ticker, Zahlungsdatum, Record Date, Betrag je Aktie, Frequenz und Quellenlink.
- Es werden keine zukünftigen Daten aus Dividendenrenditen, historischen Monaten, Quartalsbeträgen oder typischen Ausschüttungsmustern errechnet. Jeder Kalendertermin trägt `date_status = confirmed`; der Quellenlink verweist auf die hinterlegte Unternehmensmeldung.
- Regression der Kalender-API: 2027 → 4 bestätigte Termine (O am 15.01.2027, CAT am 19.02.2027, PNW am 01.03.2027, LLY am 10.03.2027); 2026 → 0 bestätigte Termine; fehlender API-Key → HTTP 401.
- Das Frontend enthält einen responsiven 12-Monats-Wandkalender mit Monatsraster, Montag-bis-Sonntag-Wochentagen, markierten Zahlungstagen, Zahlungsbetrag je Aktie und Quellenlink. Desktop: 3 Spalten, Tablet: 2, Mobil: 1.
- JavaScript-Syntaxprüfung der vollständigen Inline-Skripte erfolgreich. Die neue Vercel-Preview wurde mit HTTP 200 abgerufen und enthält Navigation, Kalendersektion, API-Aufruf und responsives Monatsraster.
- Datenabdeckung bleibt derzeit bewusst klein: Es gibt vier offiziell hinterlegte Zahlungstermine für 2027. Die 24 Realty-Income-Monatsdatensätze von 2025–2026 sind historische Monatsangaben ohne exakten zukünftigen Zahlungstag und werden deshalb nicht als Tagesereignisse in den Kalender projiziert. Die allgemeine Tabelle `dividends` ist aktuell leer.

## Persönliches Portfolio: CSV-Import Trade Republic und Scalable Capital · 23.12.2026

- Die Vorschau enthält einen separaten Bereich „Mein Depot“ mit gemeinsamem CSV-Import für Trade Republic und Scalable Capital sowie einem eigenen persönlichen Dividenden-Wandkalender.
- Die CSV-Datei wird per File API ausschließlich im Browser verarbeitet. Weder die Datei noch einzelne Transaktionen, ISINs oder Depotbestände werden an Supabase übertragen. Das Frontend lädt lediglich das öffentliche, auf 200 verifizierte MVP-Wertpapiere begrenzte Verzeichnis über `list_mvp_securities()`.
- Das lokale Depot wird zunächst im Browser-`localStorage` gespeichert. Es werden nur normalisierte Kauf-/Verkaufsbuchungen mit Datum, Stückzahländerung, Brokerkennung, ISIN/Name und Transaktionsreferenz gespeichert; nicht der CSV-Originalinhalt oder Geldbeträge/Bankdaten. Der Nutzer kann die lokalen Daten jederzeit löschen.
- Trade Republic: Parser für den aktuellen CSV-Transaktionsexport mit `date`, `category`, `type`, `name`, `symbol`, `shares` und `transaction_id`. Es werden ausschließlich `TRADING`-Buchungen vom Typ `BUY` und `SELL` in die Stückzahlberechnung übernommen. Dividenden, Zinsen, Überweisungen und sonstige Cashbuchungen werden nicht als Aktienkäufe behandelt.
- Scalable Capital: Parser für den CSV-Transaktionsexport mit `date`, `status`, `reference`, `description`, `assetType`, `type`, `isin` und `shares`. Ausgeführte Wertpapierkäufe, Verkäufe und Sparplanausführungen werden verarbeitet; nicht ausgeführte Buchungen und andere Assetklassen bleiben außen vor. Laut aktueller Scalable-Hilfe ist der manuelle CSV-Export für PRIME+ verfügbar.
- Wiederholte Imports werden anhand der Broker-Transaktionsreferenz dedupliziert. Die Vorschau zeigt erkannte Positionen, Stückzahlen, noch nicht zugeordnete Wertpapiere und übersprungene Buchungen. Nicht eindeutige oder nicht im MVP vorhandene Wertpapiere können manuell einem der 200 MVP-Wertpapiere zugeordnet werden; alternativ bleiben sie sichtbar, aber ohne persönliche Kalenderzahlung.
- Datenlimit bei Zuordnung: Die 200 MVP-Datensätze enthalten derzeit zwar Ticker und Unternehmensnamen, aber nur ein Wertpapier besitzt eine gepflegte ISIN. Der lokale Matcher priorisiert exakte ISIN, danach eindeutigen Ticker (inklusive optionaler Broker-Suffixe `.US`, `.NYSE` oder `.NASDAQ`) und erst danach eindeutige normalisierte Unternehmens-/Wertpapiernamen. Es wird nur bei genau einem Treffer automatisch zugeordnet; mehrdeutige Treffer bleiben offen.
- Eine externe kostenlose Referenzdatenbank wurde geprüft; ihre MIT-Lizenz deckt zwar den Code, nicht automatisch die Weiterverbreitung aller enthaltenen Marktdaten ab. Da ihre eigenen Quellenhinweise mehrere Datenquellen als `review_required` ausweisen, werden daraus keine ISINs in Dividendenpilot kopiert. Die ISIN-Abdeckung wird erst ergänzt, wenn eine belastbare Quelle die kommerzielle Nutzung und Weiterveröffentlichung erlaubt oder eine eigene Verifikation anhand freigegebener Primärquellen erfolgt.
- Kapitalmaßnahmen wie Aktiensplits, Umtausch und Ein-/Ausbuchungen sind in dieser ersten Importversion noch nicht im Stückzahl-Ledger abgebildet. Der Trade-Republic-Parser weist separat darauf hin, wenn `CORPORATE_ACTION`-Zeilen in der CSV vorhanden sind. Unvollständige Historien, Depotüberträge und fehlende Käufe vor dem Export können die berechneten Stückzahlen ebenfalls verfälschen; deshalb zeigt die Vorschau den Bestand vor der Übernahme.
- Der persönliche Kalender filtert die offiziell bestätigten Unternehmenszahlungen des allgemeinen Kalenders nach den importierten Positionen und berechnet den Bruttobetrag aus aktueller Stückzahl × veröffentlichter Dividende je Aktie. Beträge bleiben getrennt nach Währung; es erfolgt keine ungesicherte FX-Umrechnung. Das ist eine Bestandssnapshot-Schätzung und keine Garantie des individuellen Dividendenanspruchs: Ex-Tag, zwischenzeitliche Käufe/Verkäufe, Stichtag, Steuern, Quellensteuer und Wechselkurse müssen separat berücksichtigt werden.
- Es werden nur offiziell hinterlegte Zahlungstermine gezeigt. Für noch nicht angekündigte Dividenden werden in dieser Version keine prognostizierten Zahlungstage erfunden.

### Technische Validierung
- Live-Datenbank-RPC `list_mvp_securities()` wurde unter der Rolle `anon` getestet. Sie liefert genau 200 aktive/verifizierte MVP-Wertpapiere; kein direkter Tabellenzugriff ist erforderlich.
- Parser-Smoke-Tests mit synthetischen Beispielen: Trade Republic erkennt Kauf +0,5 und Verkauf −0,1 Stück, ignoriert eine Dividendencashbuchung; Scalable Capital erkennt Kauf +1,5, Sparplan +0,25 und Verkauf −0,5 Stück und überspringt eine nicht ausgeführte Buchung.
- Vollständige Inline-JavaScript-Syntaxprüfung nach dem Importer-Update erfolgreich. Eine echte Datei aus einem Nutzerdepot sowie ein visueller Klick-/Touch-Test wurden mangels autorisierter Brokerdatei bzw. SSO-Browserzugang noch nicht ausgeführt.
- Der Import ist eine erste Formatversion. Bei Änderungen der Broker-Exportheader oder weiteren CSV-Varianten muss der jeweilige Parser ergänzt werden.


### Ergänzende Security-Advisor-Prüfung nach dem Portfolioverzeichnis · 23.12.2026
- Die neue read-only RPC `list_mvp_securities()` ist als öffentliche, begrenzte Verzeichnisabfrage zusätzlich `SECURITY DEFINER` mit leerem `search_path`. Das ist erforderlich, weil `anon` keine direkten Tabellenrechte auf die internen Stammdaten besitzt.
- Supabase Security Advisor meldet nun erwartungsgemäß drei öffentliche und drei angemeldete ausführbare SECURITY-DEFINER-Funktionen: `list_mvp_securities()`, `search_mvp_securities(...)` und `search_securities(...)`. Die zwei bestehenden Erweiterungshinweise zu `pg_net` und `pg_trgm` bleiben davon unabhängig bestehen. Es wird nicht behauptet, dass der Security Advisor warnungsfrei ist.
- Die neue Verzeichnis-RPC wurde unter `SET ROLE anon` geprüft; sie gibt ausschließlich die 200 aktiven/verifizierten MVP-Wertpapiere mit öffentlichen Identifikationsdaten zurück. Kein Zugriff auf persönliche Portfoliodaten oder Schreiboperationen ist enthalten.


### CSV-Zuordnung per Ticker · 23.12.2026
- Der lokale Portfolio-Matcher wurde um eine eindeutige Ticker-Suche erweitert: ISIN bleibt Priorität 1, Ticker Priorität 2, normalisierter Name Priorität 3. Es wird nur automatisch zugeordnet, wenn der jeweilige Schlüssel genau ein MVP-Wertpapier ergibt.
- Synthetischer Regressionstest mit `AAPL` (Trade Republic ohne ISIN) sowie `VICI` (Scalable mit ISIN und Ticker) erfolgreich: Käufe/Verkäufe wurden zu 1,5 AAPL und 3 VICI zusammengefasst; beide Positionen korrekt erkannt.
- Die vollständigen zwei Inline-Skripte der Website bestehen die JavaScript-Syntaxprüfung. Die Preview wurde mit HTTP 200 ausgeliefert.


### Dividendenkalender: Ex-Tag und zusätzliche bestätigte Termine · 24.12.2026
- `company_dividend_announcements.ex_date` ergänzt. Das Feld bleibt NULL, wenn die offizielle Unternehmensquelle keinen Ex-Tag nennt; ein Ex-Tag wird niemals aus dem Record Date abgeleitet.
- `get-dividend-calendar` v2 liefert den Ex-Tag mit aus. Unternehmenskalender und persönlicher Kalender zeigen Ex-Tag und Record Date getrennt vom tatsächlichen Zahltag.
- Sechs weitere, offiziell deklarierte Zahlungen wurden für das 200-Aktien-MVP ergänzt: OXY (15.01.2027), USB (15.01.2027), PM (20.01.2027), DE (08.02.2027), AXP (10.02.2027) und MSFT (11.03.2027). Quellen sind die Unternehmensmeldungen bzw. SEC-gehostete Originalmitteilungen.
- Zusammen mit O, CAT, PNW und LLY liegen damit 10 bestätigte Zahlungstermine für 2027 vor. Es handelt sich um offizielle Zahltermine und nicht um algorithmisch geschätzte Termine.
- API-Smoke-Test nach Deployment: Kalenderjahr 2027 → HTTP 200 / 10 Events; Ex-Tag bei PM (24.12.2026) und MSFT (18.02.2027) wird übermittelt. Bei den übrigen neuen Datensätzen bleibt das Feld bewusst NULL, sofern die Quelle keinen Ex-Tag nennt.


### Manuelle Portfolioverwaltung · 24.12.2026
- Zusätzlich zum CSV-Import ist eine browserlokale manuelle Depotpflege ergänzt. Nutzer können aus dem geladenen Verzeichnis der 200 MVP-Wertpapiere per Ticker oder Unternehmensname suchen und einen aktuellen Bestand in Stück festlegen.
- Manuelle Bestände werden im `localStorage` unter `manualOverrides` gespeichert. Es werden keine Wertpapierauswahl, Stückzahlen oder Portfolioinhalte an Supabase übertragen.
- Eine manuelle Stückzahl ersetzt für das betroffene Wertpapier die aus CSV-Käufen und -Verkäufen berechnete Menge. So wird dieselbe Position nicht doppelt addiert. Weitere CSV-Positionen bleiben unverändert.
- Eine manuelle Stückzahl von 0 entfernt die Vorgabe und lässt gegebenenfalls wieder die CSV-Historie gelten. Ein Wertpapier kann auch ohne vorherigen CSV-Import manuell als Position angelegt werden.
- Rückwärtskompatibilität: ältere lokale Portfolios ohne `manualOverrides` werden beim Laden mit einem leeren Objekt ergänzt.
- Regressionstests bestanden: CSV-Bestand AAPL 1,5 wird durch manuelle 5 Stück ersetzt; Scalable-Bestand VICI 2,5 bleibt unverändert; eine manuelle VICI-Position mit 3 Stück funktioniert ohne CSV; Override 0 entfernt eine reine manuelle Position. Trade-Republic-/Scalable-Parser-Smoke-Tests und vollständige Inline-JavaScript-Syntaxprüfung ebenfalls bestanden.
- Eine echte visuelle Klick-/Touchprüfung bleibt wegen Vercel-SSO nicht direkt ausführbar. Der Deployment-HTML-Inhalt, Parser und Bestandslogik werden separat geprüft.

- Ergänzender Primärquellenfund vom 24.12.2026: Merck (MRK) hat am 17.11.2026 die Dividende für Q1 2027 in Höhe von 0,88 USD je Aktie angekündigt; Record Date 15.12.2026, Zahlung 08.01.2027. Die offizielle Mitteilung nennt keinen Ex-Tag, daher bleibt `ex_date` NULL.
