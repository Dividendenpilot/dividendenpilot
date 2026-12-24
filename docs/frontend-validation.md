# Frontend-Prüfungen

## Zweck

Die Aktienanalyse ist eine einzelne HTML-Datei mit Inline-JavaScript. Für grundlegende Regressionstests wird bewusst keine zusätzliche Testbibliothek und kein kostenpflichtiger Dienst benötigt.

## Lokal ausführen

Voraussetzung ist Node.js 22. Im Repository-Stammverzeichnis:

```bash
node --test tests/*.test.mjs
```

Der Workflow kompiliert sämtliche Inline-Scripts aus `index.html` und führt Regressionstests für Trenddiagramme, Broker-CSV-Parser, Depotbestände, versionierte Depot-Backups und die lokale Merkliste aus.

## GitHub Actions

Der Workflow `.github/workflows/frontend-validation.yml` führt denselben Befehl für Pull Requests nach `main`, direkte Pushes auf `main` sowie manuell aus. Er benötigt keine Secrets, greift nicht auf Supabase zu und erstellt kein Vercel-Deployment.

## Datenschutz und Grenzen

Die Depot-Backup-Datei ist eine unverschlüsselte JSON-Datei mit den vollständigen lokalen Depotdaten. Die Wiederherstellung ist auf 10 MB begrenzt und validiert alle Einträge vor dem Ersetzen der vorhandenen Browserdaten.

Die Merkliste enthält ausschließlich öffentliche Unternehmens-/Wertpapier-Metadaten aus dem Suchverzeichnis und wird unter einem eigenen Local-Storage-Schlüssel gespeichert. Sie wird nicht an Supabase übertragen und nicht mit einem Nutzerkonto synchronisiert. Browserdaten können durch das Löschen von Website-Daten verloren gehen; eine kontoübergreifende Synchronisierung ist nicht Bestandteil dieses MVP.

## Bewertungsfilter und Unternehmensvergleich

Der Aktienfinder verwendet `search_mvp_securities_with_valuation_filters_v2`. Die Mindest-Dividendenrendite basiert auf aktuellem Dividendenstatus, frischer SEC-/Unternehmensmeldung, aktuellem Tages-Schlusskurs und identischer Währung. Angezeigt wird die annualisierte zuletzt gemeldete Rate, nicht die TTM-Rendite oder eine Prognose. Die Suche bietet zusätzlich KGV-Minimum/-Maximum, Sortierung nach höchster Rendite bzw. niedrigstem KGV sowie ein Schnellpreset für KGV 8–12.

Sonderdividenden können mangels einheitlicher Kennzeichnung nicht bei allen Unternehmen sicher automatisch herausgerechnet werden. In der Ankündigungstabelle liegen aktuell 34 offizielle Datensätze aus 34 Unternehmen vor; alle sind als quarterly oder monthly klassifiziert. Die Suchoberfläche weist auf diese Einschränkung hin. Der Vergleich lädt maximal drei Unternehmensanalysen parallel und weist Währungen sowie Berichtszeiträume ausdrücklich aus.

## KGV-Berechnung

Die Suche verwendet `search_mvp_securities_with_valuation_filters_v2`. Das KGV wird aus dem letzten veröffentlichten positiven Jahres-EPS (350–380 Tage) und einem frischen Tages-Schlusskurs in derselben Währung berechnet. Verwässertes EPS wird bevorzugt; Basic EPS ist ein Fallback. EPS-Berichtszeitraum und Filing müssen höchstens 548 Tage alt sein, der Kurs höchstens 7 Tage. Das KGV ist ausdrücklich kein Prognose- oder automatisch berechneter TTM-Wert. Bei REITs sind FFO/AFFO meist aussagekräftiger.

Die Suchkarten zeigen den letzten Schlusskurs samt Datum und kennzeichnen die annualisierte Rendite ausdrücklich. Sortierungen nach Rendite und KGV platzieren fehlende Kennzahlen am Ende. Die Regressionstests decken EPS-basierte KGV-Berechnung, Frischefenster, Währungsabgleich, KGV-Minimum/-Maximum, Schnellpreset, Sortierung und Sonderdividenden-Hinweis ab.

### Serverseitige Sortierung
- Die Sortierauswahl wird an `search_mvp_securities_with_valuation_filters_v3` übergeben. SQL sortiert vor `LIMIT 50`; Sortierungen nach Rendite, KGV, Unternehmen und Ticker sind damit nicht auf die zufällig zuerst gelieferten 50 Treffer beschränkt.
- Die Auswahl einer anderen Sortierung löst eine neue RPC-Abfrage aus; die bisherige clientseitige Sortierung bleibt als Darstellungssicherung erhalten.
