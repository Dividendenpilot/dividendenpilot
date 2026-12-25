# Wiederherstellung historischer Migrationen

**Stand: 25. Dezember 2026**  
**Quelle:** Read-only aus `supabase_migrations.schema_migrations.statements` des Supabase-Projekts `wohbjgxoxxgwxffnjraa`.  
**Branch:** `improve/analysis-performance-and-ux`  

## Ergebnis

Zwölf Migrationen, die in der Remote-Historie registriert waren, für die aber keine gleichnamige Datei im Entwicklungsbranch lag, konnten aus den in der Datenbank gespeicherten SQL-Statements rekonstruiert werden. Jede dieser zwölf Remote-Versionen enthält genau ein gespeichertes SQL-Statement. Die Dateien werden mit der exakten Remote-Versionsnummer und dem Remote-Namen angelegt.

Die wiederhergestellten Dateien sind Rekonstruktionen aus dem gespeicherten Migrationsprotokoll, keine byteidentischen Originaldateien aus Git. Das Protokoll speichert die ausgeführten SQL-Statements, nicht zwingend die ursprüngliche Kommentierung oder Formatierung einer lokalen Quelldatei.

| Remote-Version | Migrationsname | Gespeicherte Statements |
|---|---|---:|
| `20261222141955` | `add_sec_facts_job_orchestration` | 1 |
| `20261222142034` | `secure_import_worker_and_function_search_path` | 1 |
| `20261222142118` | `install_pg_net_and_pg_cron` | 1 |
| `20261222142336` | `support_ifrs_fundamental_analysis_views` | 1 |
| `20261222142445` | `include_annual_ifrs_periods_in_fundamentals` | 1 |
| `20261222142600` | `avoid_reimporting_recently_current_companies` | 1 |
| `20261222142700` | `increase_import_worker_http_timeout` | 1 |
| `20261222142743` | `increase_worker_batch_to_ten` | 1 |
| `20261222142814` | `restore_security_invoker_on_fundamental_views` | 1 |
| `20261222142851` | `add_weekly_sec_freshness_and_status_tracking` | 1 |
| `20261222142920` | `label_annual_vs_quarterly_fundamentals` | 1 |
| `20261222143006` | `add_period_type_to_fundamental_analysis` | 1 |

## Sicherheitsgrenzen

- Es wurden ausschließlich die Migrationsmetadaten und gespeicherten SQL-Statements gelesen.
- Keine SQL-Statements aus diesen Dateien wurden ausgeführt.
- Keine Einträge in `supabase_migrations` wurden verändert oder repariert.
- Kein `db push`, keine Migration-Reparatur, kein DDL und kein Edge-Function-Deployment.
- `main` und Production bleiben unverändert.

## Noch offene Reconciliation

Die übrigen lokalen Dateien mit gleichem Namen, aber abweichendem Zeitpräfix müssen inhaltlich gegen ihre Remote-Statements geprüft werden. Der doppelte Remote-Eintrag `add_sec_eps_based_pe_filters` (Versionen `20261224130737` und `20261224130909`) enthält zwei unterschiedliche SQL-Statements und ist separat zu klären. Die lokale ISIN-Verzeichnis-Migration ohne Remote-Historieneintrag sowie die zwei vorbereiteten, noch nicht angewendeten Release-Migrationen bleiben ebenfalls getrennte Fälle.
