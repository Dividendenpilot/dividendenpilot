# Dividendenpilot – MVP-Fahrplan Januar 2027

Stand: 27. Dezember 2026  
Ziel: Veröffentlichung einer stabilen ersten öffentlichen Version im Januar 2027, nach ausdrücklicher Freigabe.

## MVP-Umfang

Die erste Version bleibt bewusst ohne Benutzerkonto und ohne direkte Brokerverbindung. Sie soll mit möglichst wenig laufenden Kosten zuverlässig nutzbar sein.

| Baustein | Stand | Abnahmekriterium |
|---|---|---|
| Dividendenrechner | Vorhanden | Eingaben, Zielkapital, Zeitachse und Szenarien auf Desktop und Mobilgeräten korrekt |
| Aktienfinder | Filteroberfläche integriert | Name/Ticker, Sektor, Branche, Mindestdividendenrendite, KGV-Spanne, Sortierung und Datenwarnungen |
| Unternehmensanalyse | Backend vorhanden | Quellen, Datenalter, Währungen und fehlende Werte eindeutig anzeigen |
| Dividendenkalender | Frontend integriert | Monatsraster, bestätigte Zahlungstermine, Quellenlink und Depotfilter |
| CSV-Depotimport | Parser und sichere Namens-/ISIN-Auflösung integriert | Trade Republic; Scalable Capital nur mit PRIME+ CSV-Export; eindeutige Zuordnung; mehrdeutige Titel bleiben offen; Stückbestand lokal speichern |
| Eigener Dividendenkalender | Erste Version integriert | Nur bestätigte Termine für zugeordnete Depotpositionen und rechnerischer Bruttobetrag je Zahlung |
| REIT-Analyse | Datenbasis ausgebaut | AFFO-Ampel nur mit vollständigen und vergleichbaren AFFO-Daten; FFO-Varianten separat |

## Bereits erledigt

- Der Aktienfinder greift auf die verifizierte Wertpapier-Suche in Supabase zu; Sektor-, Branchen-, Rendite- und KGV-Filter sind integriert. Standardmäßig startet er mit mindestens 3 % Dividendenrendite und sortiert nach höchster Rendite; REITs erhalten einen Hinweis auf FFO/AFFO statt KGV.
- Die Unternehmensanalyse wird über eine öffentliche, nur lesende Edge Function bereitgestellt und bei der Suche auf bestätigte MVP-Wertpapierzuordnungen begrenzt.
- Für den Kalender sind 200 Wertpapierzuordnungen mit Status „verified“ vorhanden.
- Zum Stand dieses Dokuments sind 32 offiziell hinterlegte Zahlungstermine für 2027 aus 32 Unternehmen gespeichert. Bei 4 Terminen ist zusätzlich ein Ex-Tag offiziell hinterlegt; bei 28 fehlt diese Angabe noch und wird bewusst nicht aus dem Record Date abgeleitet.
- Der Kalender fragt ausschließlich offiziell hinterlegte Zahlungstermine ab; er leitet keine Zahlungstage aus Rendite oder historischen Quartalswerten ab.
- Die CSV-Datei wird im Browser verarbeitet. Zur Wertpapier-Zuordnung werden ISIN und der normalisierte Unternehmensname an eine eng begrenzte RPC übermittelt, die ausschließlich die 200 verifizierten MVP-Wertpapiere durchsucht. Stückzahlen und CSV-Inhalte werden nicht hochgeladen.
- Da im aktuellen Bestand nur eine der 200 verifizierten Zuordnungen eine ISIN hinterlegt hat, wird die ISIN zuerst versucht und bei fehlender Stammdaten-ISIN nur ein exakter, normalisierter Namensabgleich zugelassen. Mehrdeutige oder unbekannte Positionen werden nicht automatisch verknüpft.
- Das lokale Depot bleibt auf dem verwendeten Browser gespeichert. Eine Anmeldung oder Cloud-Synchronisierung gehört nicht zum MVP.
- Die REIT-Datenbasis umfasst 25 Unternehmen und 264 Kennzahlzeilen; 16 Unternehmen haben AFFO-Reihen.

## Noch vor Veröffentlichung erforderlich

### 1. CSV-Import mit echten Exportdateien abnehmen
- Je eine unveränderte Beispiel-CSV von Trade Republic und Scalable Capital testen. Der Scalable-CSV-Export ist laut Anbieter auf PRIME+ beschränkt; ohne Export ist eine manuelle ISIN-/Stückliste der vorgesehene Weg.
- Käufe, Verkäufe, Sparpläne (bei Scalable als `Savings plan`), Bruchstücke, Teilverkäufe, mehrere ISINs und Fremdwährungen prüfen. Sparpläne werden als Käufe in den Nettobestand eingerechnet.
- Kapitalmaßnahmen, Depotüberträge und Stornos müssen entweder korrekt verarbeitet oder sichtbar als manuell zu prüfende Fälle ausgewiesen werden.
- Ein Import darf keine bestehenden Bestände unbemerkt verdoppeln. Negative Nettostückzahlen aus unvollständigen Exportzeiträumen werden ausgeschlossen und mit einer klaren Meldung angezeigt.

### 2. Aktienfinder vervollständigen
- Filter für Dividendenrendite und Ausschüttungsqualität.
- KGV und Fair Value nur dann ausgeben, wenn eine belastbare Datenquelle und ein nachvollziehbarer Berechnungsweg vorhanden sind.
- Fehlende oder veraltete Kennzahlen nicht als Nullwert oder als gute Bewertung darstellen.
- Für Einsteiger die Bedeutung von Rendite, KGV, Ausschüttungsquote und Fair Value kurz erklären.

### 3. Kalender und Depot testen
- Zahlungstag, Ex-Tag, Record Date, Währung und Ausschüttung pro Aktie sauber unterscheiden. Fehlt ein offiziell angekündigter Ex-Tag, wird dies im Ereignis-Hinweis ausdrücklich gekennzeichnet und kein Datum abgeleitet.
- Depotfilter gegen echte ISIN- und eindeutige Namenszuordnungen testen. Mehrere Wertpapierlinien desselben Unternehmens bleiben sichtbar, aber ohne ungeprüfte Zusammenrechnung; der Nutzer erhält einen Zuordnungshinweis statt eines geschätzten Betrags.
- Bei nicht zugeordneten Wertpapieren deutlich sagen, dass keine persönliche Zahlungsschätzung möglich ist.
- Bei mehreren Wertpapierlinien desselben Unternehmens keine Stückzahl ungeprüft zusammenfassen. Mehrdeutige Termine bleiben im persönlichen Kalender sichtbar und zeigen „Zuordnung prüfen“, aber keinen Geldbetrag.

### 4. Qualität und Rechtliches
- Desktop-, Tablet- und Mobilansicht prüfen.
- Lade-, Fehler- und Leerdatenzustände testen.
- Impressum, Datenschutz, Risikohinweise, Quellenhinweise und Datenanbieter-Bedingungen vor dem Livegang prüfen.
- Keine automatische Anlageempfehlung aus Ampeln oder Fair-Value-Werten ableiten.

## Januar-Zielplan

| Zeitraum | Schwerpunkt | Ergebnis |
|---|---|---|
| 1.–7. Januar | CSV-Echtdaten, Kalender und Suchfluss | Kernfunktionen belastbar abgenommen |
| 8.–14. Januar | Aktienfinder-Filter und Kennzahlen | MVP-Such- und Analyseumfang abgeschlossen |
| 15.–21. Januar | Mobilansicht, Fehlerbehandlung, Rechtliches | Release-Kandidat |
| 22.–28. Januar | Gesamttests und Korrekturen | Freigabefähiger Stand |
| 29.–31. Januar | Letzte Abnahme und Veröffentlichung | Veröffentlichung nur nach Freigabe |

## Bewusst nicht Teil des ersten MVP

- Benutzerkonten und geräteübergreifende Cloud-Synchronisierung.
- Direkte Broker-APIs oder automatische Zugangsdatenverbindungen.
- Unbegrenzte Aktienabdeckung ohne verifizierte Kennzahlen.
- Kostenpflichtige Datenanbieter oder neue laufende Dienste ohne vorherige Zustimmung.

## Release-Regel

Ein Januar-Launch ist das Ziel, kein Grund, unsichere Finanzdaten oder ungeprüfte Importe freizugeben. Wenn ein Baustein nicht korrekt genug ist, wird er im MVP klar als eingeschränkt gekennzeichnet oder vorübergehend deaktiviert. Merge nach `main`, Produktionsveröffentlichung und kostenpflichtige Dienste benötigen weiterhin die ausdrückliche Freigabe.

 
## Aktienfinder-Datenprüfung
Ungewöhnliche SEC-Dividendenwerte werden im Aktienfinder mit `review_scale` oder `review_change` gekennzeichnet und nicht für die Renditeberechnung verwendet. Diese konservative Sperre verhindert falsche Extremwerte; sie ersetzt keine Prüfung des Originalberichts. Vor Veröffentlichung sind weitere bekannte Dividenden-Ausreißer stichprobenartig zu prüfen.


## Aktienfinder-Prüfung – 27. Dezember 2026
- 200 verifizierte Mapping-Zeilen entsprechen 200 eindeutigen Wertpapieren.
- Die Mindestdividendenrendite von 3 % liefert ausschließlich aktuelle, plausibel berechnete Renditen; nicht plausible SEC-Werte sind nicht als Treffer enthalten.
- Kombinierter Test mit mindestens 3 % Rendite und KGV 8–12 liefert passende Treffer (u. a. T, VICI, RF, PRU, USB und KEY).
- Der Standardfilter startet mit 3 % und sortiert absteigend nach Rendite; der Nutzer kann die Mindestgrenze weiterhin aufheben.

## CSV-Parser-Prüfung – 27. Dezember 2026
- Trade-Republic-Beispielformat mit Kauf, Teilverkauf und Dividendenzeile: Bestand korrekt berechnet; Barbuchung bleibt außerhalb des Stückbestands.
- Scalable-Beispielformat mit Kauf, Sparplan, Verkauf und Ausschüttung: Sparplan-Käufe werden als Zugang gerechnet; Ausschüttung ohne Stückzahl wird nicht als Position übernommen.
- Unvollständige Historie mit Verkauf ohne vorherigen Kauf: keine negative Position wird erzeugt; der Import fordert den vollständigen Zeitraum bzw. die fehlenden Überträge an.
- Diese Tests sind synthetische Formatprüfungen. Vor Freigabe müssen unveränderte echte Exportdateien der beiden Broker mit Zustimmung des Nutzers geprüft werden.

 
## Zusätzliche Dividenden-Datenprüfung in der Unternehmensanalyse
Die Unternehmensanalyse verwendet dieselbe konservative SEC-Dividendenprüfung wie der Aktienfinder. Auffällige Größenordnungen und ungewöhnliche Sprünge werden in der Dividendenhistorie und den daraus abgeleiteten TTM-/REIT-Berechnungen ausgeblendet und mit einem Hinweis versehen. Originalwerte in den SEC-Rohdaten bleiben unverändert.

 
## CSV-Zuordnung: nur verifizierte Wertpapiere
Die Funktion `resolve_mvp_portfolio_positions` sucht zuerst nach einer exakten ISIN, anschließend nach einem normalisierten exakten Namen des Wertpapiers oder Emittenten. Die Suche ist auf aktive, verifizierte Sparcero-IEX-Zuordnungen begrenzt. Es werden nur Positionen mit genau einem Emittenten-Treffer automatisch zugeordnet. Mehrdeutige und unbekannte Namen bleiben ohne `company_id` und tauchen nicht im persönlichen Dividendenkalender auf. Die Stückzahl wird niemals an diese Funktion übermittelt.


## Kalender-Zuordnungstest – 27. Dezember 2026
- Eindeutiger ISIN-/Ticker-Treffer: Zahlung wird nur dem eindeutig passenden Bestand zugeordnet.
- Mehrere passende Wertpapierlinien (auch mit unterschiedlichen ISINs): Zahlung bleibt sichtbar, aber ohne ungeprüfte Addition; Anzeige fordert manuelle Zuordnungsprüfung an.
- Kein Ticker-Treffer und mehrere Wertpapierlinien desselben Unternehmens: Ereignis wird nicht still ausgeblendet, sondern als mehrdeutig angezeigt.
- Keine passende Depotposition: Ereignis erscheint nicht im persönlichen Kalender.


## Supabase-Sicherheitsprüfung – 27. Dezember 2026
- Direkte Tabellenrechte geprüft: die RLS-geschützten internen Tabellen gewähren anon und authenticated kein SELECT; Edge Functions arbeiten mit Service Role.
- Öffentliche RPC-Oberfläche auf die drei vom Browser tatsächlich verwendeten Funktionen begrenzt: Filteroptionen, Stock-Finder v5 und Depotpositionen-Auflösung.
- Zehn nicht mehr verwendete alte Such-/Listen-RPCs für anon und authenticated gesperrt. service_role behält den internen Zugriff.
- Zwölf aktive Edge Functions und die aktuellen Frontend-RPC-Aufrufe auf Alt-Endpoint-Abhängigkeiten geprüft; keine gefunden.
- Anonymer SQL-Smoke-Test für die Depotzuordnung erfolgreich (Apple → AAPL).
- pg_trgm und pg_net liegen weiterhin im Schema public; kein riskanter Schemawechsel vor dem Launch ohne Abhängigkeitsprüfung.
- Die entsprechende SQL-Migration und Sicherheitsnotiz liegen unter supabase/MVP_LEGACY_RPC_HARDENING.sql und supabase/MVP_RPC_SECURITY_REVIEW.md.
- Die Migration muss vor dem Live-Start auch in Produktion angewendet werden; bis zur Freigabe wurde nichts deployed.


## Kalender-Payout-Zuordnung – zusätzlicher Genauigkeitsschutz
- Persönliche Auszahlungsschätzungen werden nur noch bei einem exakten Treffer auf den bestätigten Ticker bzw. einen vom Kalender gelieferten Alias berechnet.
- Ein bloßer Unternehmens-Treffer reicht nicht mehr aus: Stammaktien, Vorzugsaktien und ADRs können je Aktie unterschiedliche Ausschüttungen haben. Solche Termine bleiben im persönlichen Kalender sichtbar, erhalten aber keinen Geldbetrag und verlangen manuelle Prüfung.


## Mobile und Tastaturbedienung – 27. Dezember 2026
- Die Hauptnavigation bleibt auf kleinen Bildschirmen sichtbar und ist horizontal scrollbar statt vollständig ausgeblendet.
- Tastaturfokus ist für Links, Schaltflächen und Eingabefelder sichtbar hervorgehoben.
- Ein „Zum Inhalt springen“-Link ermöglicht Tastaturnutzern das Überspringen der Navigation.
- Das Hauptinhalts-Landmark ist benannt; das Datei-Auswahlfeld besitzt eine zugängliche Beschriftung.
