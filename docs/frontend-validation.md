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
