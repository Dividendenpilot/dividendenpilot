# Frontend-Prüfungen

## Zweck

Die Aktienanalyse ist eine einzelne HTML-Datei mit Inline-JavaScript. Für grundlegende Regressionstests wird deshalb bewusst keine zusätzliche Testbibliothek und kein kostenpflichtiger Dienst benötigt.

## Lokal ausführen

Voraussetzung ist Node.js 22. Im Repository-Stammverzeichnis:

```bash
node --test tests/*.test.mjs
```

Der Test kompiliert zuerst sämtliche Inline-Scripts aus `index.html`, ohne sie auszuführen. Anschließend prüft er die Trend-Hilfsfunktionen mit einer kleinen DOM-Testumgebung: Periodentrennung, chronologische Sortierung, Begrenzung auf zwölf Zeitpunkte, Währungsnormalisierung, Quartals-/Jahreslabels, Mindestanzahl von Datenpunkten, SVG-Beschriftungen/Tooltips sowie positive, negative und konstante Werte.

## GitHub Actions

Der Workflow `.github/workflows/frontend-validation.yml` führt denselben Befehl für Pull Requests nach `main`, direkte Pushes auf `main` sowie manuell aus. Er benötigt keine Secrets, greift nicht auf Supabase zu und erstellt kein Vercel-Deployment.


Die Backup-Datei ist eine unverschlüsselte JSON-Datei mit den vollständigen lokalen Depotdaten. Die Wiederherstellung ist auf 10 MB begrenzt und validiert alle Einträge vor dem Ersetzen der vorhandenen Browserdaten.
