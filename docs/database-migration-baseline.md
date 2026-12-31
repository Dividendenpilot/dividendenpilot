# Datenbank-Baseline und vollständiger Migrations-Replay

**Prüfstand:** 28. Dezember 2026  
**Supabase-Projekt:** `wohbjgxoxxgwxffnjraa`  
**Status:** vollständiger Replay blockiert – kein Schema-Reset ausgeführt

## Befund

Das Repository enthält 91 SQL-Migrationen mit eindeutigen Zeitstempeln. Davon sind 67 Versionen im Remote-Migrationsledger registriert; 24 lokale Migrationen sind noch ausstehend. Die vier fehlenden SQL-Quellen historischer Remote-Versionen wurden aus `supabase_migrations.schema_migrations.statements[1]` wiederhergestellt und stimmen jeweils zeichengetreu mit dem gespeicherten Statement überein.

Die Migrationshistorie beginnt jedoch **nicht** mit der ursprünglichen Datenbankanlage. Die erste lokale Migration lautet:

`20261222141955_add_sec_facts_job_orchestration.sql`

Sie führt unmittelbar `ALTER TABLE public.data_import_jobs ADD COLUMN IF NOT EXISTS next_attempt_at ...` aus und erstellt Funktionen, die unter anderem `public.data_import_runs`, `public.securities` und `public.company_sec_ciks` voraussetzen. In einer leeren lokalen Supabase-Datenbank existiert `public.data_import_jobs` noch nicht. Der lokale Replay-Job bestätigt dies mit PostgreSQL-Fehler `42P01: relation "public.data_import_jobs" does not exist`, bevor die erste Migration abgeschlossen ist.

Das beweist eine fehlende Schema-Baseline im Repository. Es ist kein Fehler der vier wiederhergestellten Migrationen und darf nicht durch Überspringen der ersten Migration oder manuelles Anlegen einzelner Tabellen kaschiert werden.

## Warum kein aktueller Live-Dump als Baseline verwendet wird

Ein Schema-Dump der heutigen Live-Datenbank enthält bereits die Resultate der 67 angewendeten historischen Migrationen. Würde dieser Zustand als Anfangsschema verwendet und danach alle 91 lokalen Migrationen erneut abgespielt, würden historische Änderungen doppelt ausgeführt oder mit bereits vorhandenen Objekten kollidieren.

Für einen belastbaren vollständigen Replay wird deshalb das **exakte Ausgangsschema unmittelbar vor der ersten Migration am 22.12.2026** benötigt. Es muss aus dem ursprünglichen Schema-Skript, einer passenden Sicherung oder einer anderen zeitlich passenden Quelle kommen. Jede Rekonstruktion aus dem heutigen Live-Schema wäre als solche zu kennzeichnen und müsste die damalige Objektstruktur nachweislich wiedergeben.

## Aktueller CI-Schutz

Der Workflow `.github/workflows/supabase-migration-validation.yml` führt daher einen statischen PostgreSQL-17-Syntaxcheck durch:

- Dateinamen und 14-stellige Versionspräfixe werden validiert.
- Doppelte Versionsnummern und leere Dateien werden abgewiesen.
- Jede der 91 SQL-Dateien wird mit `pglast 7.25` und der PostgreSQL-17-Grammatik geparst.
- Der Job hat nur `contents: read`, verwendet keine Supabase-Zugangsdaten und führt weder `supabase db reset` noch irgendeine Hosted-Operation aus.

**Grenze des Syntaxchecks:** Der Parser validiert die oberste SQL-Anweisungsgrammatik. Er prüft keine Tabellen-/Spaltenabhängigkeiten und kompiliert keine PL/pgSQL- oder Edge-Function-Logik innerhalb von dollar-quoted Funktionskörpern. Ein erfolgreicher Parserlauf ist deshalb kein vollständiger Datenbank-Replay und kein Freigabesignal für einen Live-Push.

## Nächster belastbarer Schritt

1. Ursprüngliches Ausgangsschema aus einer Sicherung bzw. dem damaligen Initial-SQL wiederfinden.
2. Die Quelle in einen separaten, ausdrücklich als Test-Baseline gekennzeichneten Fixture-Bereich aufnehmen – nicht als neue ausstehende Live-Migration.
3. In CI eine temporäre lokale PostgreSQL-/Supabase-Datenbank mit genau dieser Baseline initialisieren und anschließend die 91 Migrationen in Zeitstempelreihenfolge ausführen.
4. Fehler beheben und einen vollständigen Replay belegen. Erst danach den Remote-CLI-Preflight für die 24 ausstehenden Migrationen separat prüfen.

**Unverändert:** Live-Supabase wurde nicht verändert. Keine Migration wurde angewendet, kein Edge-Function-Deployment durchgeführt und kein Branch nach `main` gemergt.


---

## Nachtrag · Suchlauf nach dem ursprünglichen Ausgangsschema · 31.12.2026

Der benötigte historische Schema-Stand wurde erneut gesucht, bevor eine Rekonstruktion begonnen wird:

- Der aktuelle Feature-Tree enthält 182 Dateien und 91 versionierte SQL-Migrationen, aber kein separates Initialschema, keinen historischen Schema-Dump und keine vor der ersten Migration liegende Baseline-Datei.
- Der reconciliierte Integrationszweig enthält denselben 91-Dateien-Migrationsbestand; auch dort liegt kein separates Ausgangsschema vor.
- Die Repository-Historie beginnt am 21.12.2026 mit einem Website-Upload. Die erste registrierte Supabase-Migration folgt am 22.12.2026 um 14:19:55 UTC und setzt bereits vorhandene Tabellen voraus.
- Die verfügbare Supabase-Remote-Migrationshistorie enthält 67 Migrationen und deren SQL-Statements. Sie enthält nicht das davor manuell angelegte Ausgangsschema.
- Eine Suche in den verfügbaren Projektdateien der ChatGPT-Bibliothek nach `CREATE TABLE public.data_import_jobs`, `company_sec_ciks` und dem initialen Unternehmens-/Wertpapierschema fand die Import-Worker-Quellen, jedoch kein entsprechendes Initial-SQL oder Schema-Backup.
- Das Supabase-Projekt meldet aktuell keine Entwicklungsbranches. Es ist daher kein vorhandener, älterer Schema-Branch verfügbar, aus dem sich ein Vor-Migrations-Stand übernehmen ließe.

**Ergebnis:** Die Baseline ist in den aktuell verfügbaren Repository-, Remote-Migrations- und Projektdateiquellen weiterhin nicht vorhanden. Sie wird nicht aus dem aktuellen Live-Schema rückwärts erfunden. Der vollständige 91-Migrations-Replay bleibt gesperrt, bis das ursprüngliche SQL-Editor-Skript oder ein zeitlich passender Datenbank-/Schema-Backup vor der Migration `20261222141955` gefunden wird.

### Neuer Offline-Preflight für den Migrations-Ledger

- Der read-only Remote-Ledger vom 31.12.2026 ist als datierter Fixture unter `supabase/fixtures/migration-ledger-2026-12-31.json` abgelegt.
- `scripts/validate_migration_ledger.py` vergleicht Versionsnummern und Namen der lokalen Dateien mit genau diesem Snapshot und verlangt exakt die dort dokumentierte Liste der 24 ausstehenden Migrationen.
- Sieben Python-Unit-Tests decken gültige Sets, fehlende Remote-Quellen, Namensabweichungen, doppelte lokale/remote Versionen und abweichende Pending-Listen ab.
- Die Migration-CI führt jetzt zusätzlich zum PostgreSQL-17-Syntaxparser diesen Offline-Abgleich und die Unit-Tests aus. Der Snapshot ist datiert und ersetzt keine neue Live-Prüfung.
- Vor einem echten Deployment bleiben `supabase migration list --remote` und `supabase db push --dry-run --remote` zwingend. Für beide Befehle ist der aktuelle Remote-Zustand zu prüfen; der Snapshot vom 31.12. darf nicht als Live-Bestätigung behandelt werden.

**Unverändert:** Kein Live-Schema, kein Migrationsledger, keine Supabase-Entwicklungsbranch und keine Edge Function wurde verändert. Es gab weder `db push` noch `migration repair` oder einen Datenbank-Reset.
