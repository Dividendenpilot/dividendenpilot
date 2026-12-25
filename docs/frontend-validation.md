# Frontend-Prüfungen

## Zweck

Die Aktienanalyse ist eine einzelne HTML-Datei mit Inline-JavaScript. Für grundlegende Regressionstests wird bewusst keine zusätzliche Testbibliothek und kein kostenpflichtiger Dienst benötigt.

## Lokal ausführen

Voraussetzung ist Node.js 22. Im Repository-Stammverzeichnis:

```bash
node --test tests/*.test.mjs
```

Der Workflow kompiliert sämtliche Inline-Scripts aus `index.html` und führt Regressionstests für Trenddiagramme, Broker-CSV-Parser, Depotbestände, versionierte Depot-Backups, die lokale Merkliste sowie responsive Layouts und reduzierte Bewegung aus. Zusätzlich prüft `tests/supabase-config.test.mjs`, dass die JWT-Verifizierung für alle zwölf derzeit deployten Edge Functions explizit in `supabase/config.toml` festgelegt ist und die sechs intern aufrufbaren Worker weiterhin ihr privates `x-worker-secret` serverseitig kontrollieren.

## GitHub Actions

Der Workflow `.github/workflows/frontend-validation.yml` führt denselben Befehl für Pull Requests nach `main`, direkte Pushes auf `main` sowie manuell aus. Er benötigt keine Secrets, greift nicht auf Supabase zu und erstellt kein Vercel-Deployment.

## Datenschutz und Grenzen

Die Depot-Backup-Datei ist eine unverschlüsselte JSON-Datei mit den vollständigen lokalen Depotdaten. Die Wiederherstellung ist auf 10 MB begrenzt und validiert alle Einträge vor dem Ersetzen der vorhandenen Browserdaten.

Die Merkliste enthält ausschließlich öffentliche Unternehmens-/Wertpapier-Metadaten aus dem Suchverzeichnis und wird unter einem eigenen Local-Storage-Schlüssel gespeichert. Sie wird nicht an Supabase übertragen und nicht mit einem Nutzerkonto synchronisiert. Browserdaten können durch das Löschen von Website-Daten verloren gehen; eine kontoübergreifende Synchronisierung ist nicht Bestandteil dieses MVP.

## Bewertungsfilter und Unternehmensvergleich

Der Aktienfinder verwendet `search_mvp_securities_with_valuation_filters_v4`. Die Mindest-Dividendenrendite basiert auf aktuellem Dividendenstatus, frischer SEC-/Unternehmensmeldung, aktuellem Tages-Schlusskurs und identischer Währung. Angezeigt wird die annualisierte zuletzt gemeldete Rate, nicht die TTM-Rendite oder eine Prognose. Die Suche bietet zusätzlich KGV-Minimum/-Maximum, Sortierung nach höchster Rendite bzw. niedrigstem KGV sowie ein Schnellpreset für KGV 8–12.

Sonderdividenden können mangels einheitlicher Kennzeichnung nicht bei allen Unternehmen sicher automatisch herausgerechnet werden. In der Ankündigungstabelle liegen aktuell 34 offizielle Datensätze aus 34 Unternehmen vor; alle sind als quarterly oder monthly klassifiziert. Die Suchoberfläche weist auf diese Einschränkung hin. Der Vergleich lädt maximal drei Unternehmensanalysen parallel und weist Währungen sowie Berichtszeiträume ausdrücklich aus.

## KGV-Berechnung

Die Suche verwendet `search_mvp_securities_with_valuation_filters_v4`. Das KGV wird aus dem letzten veröffentlichten Jahres-EPS (350–380 Tage) und einem frischen Tages-Schlusskurs in derselben Währung berechnet. Verwässertes EPS wird bevorzugt; Basic EPS ist ein Fallback. Nur bei positivem EPS wird ein KGV ausgewiesen; bei null oder negativem EPS bleibt es nicht aussagekräftig. EPS-Berichtszeitraum und Filing müssen höchstens 548 Tage alt sein, der Kurs höchstens 7 Tage. Das KGV ist ausdrücklich kein Prognose- oder automatisch berechneter TTM-Wert. Bei REITs sind FFO/AFFO meist aussagekräftiger. Bei einem nicht positiven EPS im letzten Geschäftsjahr wird bewusst kein KGV berechnet; die Oberfläche unterscheidet diesen Fall von einer fehlenden oder veralteten EPS-Datenbasis. Die Such-RPC v4 wählt zuerst den letzten geeigneten Jahres-EPS-Wert – auch wenn er null oder negativ ist – und verhindert dadurch, dass ein älteres positives Geschäftsjahr ein aktuelles Verlustjahr verdeckt.

Die Suchkarten zeigen den letzten Schlusskurs samt Datum und kennzeichnen die annualisierte Rendite ausdrücklich. Sortierungen nach Rendite und KGV platzieren fehlende Kennzahlen am Ende. Die Regressionstests decken EPS-basierte KGV-Berechnung, Frischefenster, Währungsabgleich, KGV-Minimum/-Maximum, Schnellpreset, Sortierung und Sonderdividenden-Hinweis ab.

## Depotimport und persönlicher Dividendenkalender

Trade-Republic- und Scalable-Capital-CSV-Dateien werden lokal im Browser verarbeitet. Erfasste Käufe und Verkäufe werden zu Stückzahlen zusammengeführt; eindeutig zugeordnete positive Bestände fließen in den persönlichen Kalender ein. Die Kalenderbeträge sind Bruttoschätzungen auf Basis der aktuell importierten Stückzahl, keine Anspruchsprüfung zum Ex-Tag.

Manuelle Stückzahlkorrekturen werden bei einer bereits offenen Importvorschau synchron gehalten, damit die spätere Bestätigung keine zwischenzeitlich gespeicherten Werte zurücksetzt. Enthält eine CSV nur bereits importierte Buchungen, können dennoch neu geänderte manuelle Wertpapierzuordnungen separat bestätigt und lokal gespeichert werden; ohne neue Buchungen und ohne geänderte Zuordnungen bleibt die Übernahme deaktiviert. Die automatische Wertpapierzuordnung ist bewusst konservativ: Eine vorhandene ISIN muss eindeutig passen. Nur wenn keine ISIN vorhanden ist, wird ein eindeutiger Ticker geprüft; nur wenn auch dieser fehlt, wird ein eindeutiger normalisierter Wertpapier-/Firmenname verwendet. Unbekannte oder mehrdeutige stärkere Kennungen werden nicht durch schwächere Angaben überstimmt. Solche Positionen bleiben sichtbar, aber ohne persönliche Kalenderzahlungen, bis sie manuell zugeordnet wurden.

Bei Broker-Exporten ohne eindeutige Transaktionsreferenz werden mehrere identische Buchungen am selben Tag nicht mehr fälschlich zu einer Buchung zusammengelegt. Eine laufende Vorkommensnummer macht die Kennungen innerhalb derselben Datei stabil, sodass ein erneuter Import derselben Datei weiterhin als Duplikat erkannt wird. Die bisherige Ersatzkennung ohne Ticker bleibt für die zuerst auftretende Ticker-Variante unverändert, damit bereits lokal importierte Buchungen bei einem erneuten CSV-Import wiedererkannt werden. Nur weitere Ticker-Varianten mit identischem Alt-Fingerprint erhalten einen Zusatz wie `|ticker:BRK.B`; dadurch werden unterschiedliche Aktiengattungen getrennt, ohne bestehende Einzel- und Duplikat-IDs zu verändern.

Erkannte Scalable-Kapitalmaßnahmen (unter anderem Einbuchungen, Aktiensplits, Umtausch und Abspaltungen) werden gesondert gezählt und in der Importvorschau ausdrücklich als noch nicht verrechnete Stückzahländerungen markiert. Sie verändern den Bestand nicht automatisch. Nach solchen Ereignissen muss der Depotbestand anhand des Brokers kontrolliert und gegebenenfalls manuell korrigiert werden. Manuelle Stückzahlkorrekturen können auch explizit auf 0 gesetzt werden; dieser Wert blendet den Bestand aus der Positionstabelle und dem persönlichen Kalender aus. Eine eigene Aktion „CSV-Bestand verwenden“ entfernt die Korrektur wieder. Auch die Backup-Validierung erhält einen gespeicherten Nullbestand, statt ihn beim Wiederherstellen stillschweigend zu verwerfen. Manuelle Bestände sind wie in der Backup-Validierung auf maximal 1.000.000.000.000 Stück begrenzt; leere, negative, nicht endliche und darüberliegende Werte werden abgelehnt. Dieselbe Obergrenze gilt jetzt auch für einzelne CSV-Transaktionen und beim Einlesen von Backups, damit fehlerhafte Ausreißer-Stückzahlen nicht in die Depot- und Dividendensummen gelangen.

Die Regressionstests prüfen identische Buchungen ohne Referenz, wiederholte Imports, korrekte aggregierte Stückzahlen sowie die Kennzeichnung von Scalable-Kapitalmaßnahmen. Zusätzlich enthalten die Fixtures einen vollständigen 23-Spalten-Trade-Republic-Exportkopf und den semikolongetrennten Scalable-Export mit `assetType`, `reference`, `status`, `type`, `isin` und `shares`. Die Beispiele sind synthetisch und ersetzen keinen Test mit einer echten, persönlich exportierten Brokerdatei.

### Serverseitige Sortierung
- Die Sortierauswahl wird an `search_mvp_securities_with_valuation_filters_v4` übergeben. SQL sortiert vor `LIMIT 50`; Sortierungen nach Rendite, KGV, Unternehmen und Ticker sind damit nicht auf die zufällig zuerst gelieferten 50 Treffer beschränkt.
- Die Auswahl einer anderen Sortierung löst eine neue RPC-Abfrage aus; die bisherige clientseitige Sortierung bleibt als Darstellungssicherung erhalten.


## Responsive Darstellung und Barrierearmut

Die wichtigsten Arbeitsbereiche besitzen eigene Breakpoints: Aktienanalyse und Suchfilter passen sich an schmale Displays an, der Dividendenkalender wechselt auf kleinen Geräten zu einer einspaltigen Monatsansicht, Depotimport und Depotübersicht stapeln ihre Eingaben und Kennzahlen, und breite Tabellen bleiben in ihren jeweiligen Containern horizontal scrollbar. Die globale Tastaturfokus-Markierung bleibt sichtbar.

Bei aktivierter Betriebssystem-Einstellung „Bewegung reduzieren“ werden sanftes Scrollen, Animationen und Übergänge weitgehend deaktiviert. Die Prüfung dafür liegt in `tests/responsive-layout.test.mjs`.
