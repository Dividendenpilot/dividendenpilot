# Supabase Security Advisor – Einordnung und sichere nächste Schritte

**Interne technische Prüfung – 27.12.2026, 16:22 UTC**  
**Nur Read-only geprüft. Keine Live-Änderung ausgeführt.**

## Ergebnis in Kürze

Die Supabase-Advisors melden Warnungen zu öffentlich ausführbaren SECURITY DEFINER-Funktionen, RLS-Tabellen ohne Policies und zwei Erweiterungen im public-Schema. Die Einzelfallprüfung zeigt: Die Basistabellen sind für anon und authenticated nicht direkt lesbar; die 11 gemeldeten Funktionen besitzen alle ein leeres search_path. Drei davon werden vom aktuellen Website-Frontend tatsächlich aufgerufen. Die übrigen sieben älteren Suchvarianten sind im Frontend ungenutzt und sollten nach Prüfung möglicher externer Abhängigkeiten aus der öffentlichen API entfernt werden.

Ein separater, bereits vorbereiteter Release-Blocker bleibt die alte Funktion public.search_securities(text, integer): Sie ist öffentlich ausführbar und filtert nicht auf verifizierte MVP-Provider-Zuordnungen. Die vorbereitete Migration 20261225130000_scope_public_security_search_to_verified_mvp.sql begrenzt sie; sie wurde nicht angewendet.

## 1. Advisor-Ergebnis

| Kategorie | Ergebnis | Einordnung |
|---|---:|---|
| Security – RLS ohne Policies | 25 Tabellen, Level INFO | Für diese Tabellen sind direkte SELECT- und INSERT-Rechte für anon und authenticated jeweils false. Kein offener Direktzugriff über die Data API festgestellt. |
| Security – SECURITY DEFINER | 11 Funktionen, jeweils Warnung für anon/authenticated | Alle 11 sind Eigentum von postgres, setzen search_path TO '' und sind für anon sowie authenticated ausführbar. Funktionskörper und tatsächliche Verwendung siehe unten. |
| Security – Extensions in public | pg_trgm, pg_net | Schema-Warnung. Vor einer Verlagerung müssen abhängige Indizes, Funktionen und Cron-/HTTP-Aufrufe geprüft werden. Keine Änderung ohne Migration und Regressionstest. |
| Performance – unused_index | 7 Indizes, Level INFO | Kandidaten für spätere Überprüfung; keine Indexlöschung ohne reale Query-/Workload-Messung. |
| Health | 0 Findings | Zum Prüfzeitpunkt keine Health-Advisory-Einträge. |

### RLS-Tabellen ohne Policies

Die Advisors listen 25 RLS-aktivierte Tabellen ohne Policy. Eine separate Rechteabfrage bestätigte für jede dieser Tabellen:

- anon SELECT = false
- authenticated SELECT = false
- anon INSERT = false
- authenticated INSERT = false

Die Advisor-Meldung ist hier deshalb kein Hinweis auf einen offenen Lesezugriff. Die Tabellen sind interne Daten-, Import-, Review- und Provider-Tabellen. Die öffentliche Oberfläche liest ausgewählte Daten über explizit geprüfte RPCs bzw. Edge Functions.

## 2. Öffentlich ausführbare SECURITY DEFINER-RPCs

Alle elf Advisor-Treffer gehören dem Datenbankeigentümer postgres, sind SECURITY DEFINER, setzen search_path TO '' und sind für anon sowie authenticated ausführbar.

### Vom aktuellen Frontend verwendete Endpunkte

1. get_mvp_search_filter_options() – liefert Sektor-/Branchenoptionen ausschließlich aus aktiven Wertpapieren mit aktivem, verifiziertem sparcero_iex-Mapping.
2. list_mvp_securities() – liefert aktive, verifiziert zugeordnete Wertpapiere (Limit 250).
3. search_mvp_securities_with_valuation_filters_v4(...) – aktuelle Aktienfinder-Suche; verlangt ebenfalls aktives, verifiziertes sparcero_iex-Mapping.

Die Funktionen sind öffentlich, damit der anonyme Website-Besucher die absichtlich öffentlichen Markt-/Unternehmensdaten lesen kann, obwohl die zugrunde liegenden Tabellen nicht direkt per Data API freigegeben sind. Das leere search_path und die vollständig qualifizierten Tabellenbezüge reduzieren das Risiko einer Search-Path-Manipulation. Diese Eigenschaften machen eine Funktionsfreigabe nicht automatisch sicher: Der Funktionskörper muss weiterhin auf öffentliche, freigegebene Datensätze begrenzt bleiben.

### Öffentlich, aber im aktuellen Frontend ungenutzt

- search_mvp_securities(text, integer)
- search_mvp_securities_with_filters(text, text, text, integer)
- search_mvp_securities_with_sector(text, integer)
- search_mvp_securities_with_sector_v2(text, integer)
- search_mvp_securities_with_valuation_filters(text, text, text, numeric, integer)
- search_mvp_securities_with_valuation_filters_v2(...)
- search_mvp_securities_with_valuation_filters_v3(...)

Diese sieben älteren Versionen begrenzen ihre Ergebnisse ebenfalls auf aktive, verifiziert zugeordnete sparcero_iex-Wertpapiere. Das aktuelle HTML ruft nur die drei oben genannten Funktionen auf. Vor einem späteren Hardening-Schritt sollte zusätzlich geprüft werden, ob externe Integrationen oder ältere veröffentlichte Clients diese alten RPC-Namen noch verwenden.

**Vorbereitete Maßnahme:** Für bestätigte Alt-RPCs EXECUTE von PUBLIC, anon und authenticated entziehen; die drei benötigten Frontend-RPCs gezielt freigeben. Die dafür nötige Migration wird erst nach der Abhängigkeitsprüfung erstellt und nicht automatisch angewendet.

### Separater Legacy-Blocker

search_securities(text, integer) ist ebenfalls öffentlich ausführbar und hat kein Join-/Filter-Gate auf aktive, verifizierte sparcero_iex-Zuordnungen. Read-only geprüft lagen bei drei Stichproben 48/50 Treffer (a), 4/5 Treffer (Apple) und 49/50 Treffer (bank) außerhalb des verifizierten MVP.

Die bestehende vorbereitete Scope-Migration begrenzt diese Legacy-Funktion. Vor dem öffentlichen Release muss die Migration geprüft, freigegeben und nach ihrer Anwendung mit denselben Testabfragen erneut validiert werden. Ein Wechsel zu SECURITY INVOKER wäre hier keine sichere Abkürzung, weil die zugrunde liegenden Tabellen für anonyme Rollen bewusst keine direkten Leserechte haben.

## 3. Erweiterungen und ungenutzte Indizes

- pg_trgm liegt im Schema public und wird von drei vorhandenen GIN-Trigramm-Indizes auf companies.name, securities.name und securities.ticker verwendet (idx_companies_name_trgm, idx_securities_name_trgm, idx_securities_ticker_trgm). Eine Verlagerung erfordert eine geplante Extension-/Index-Migration und anschließende Such-Regressionstests.
- pg_net liegt im Schema public und wird von vier aktiven pg_cron-Jobs verwendet: Job 3 (SEC-Facts-Worker, minütlich), Job 6 (Market-Data-Worker, minütlich), Job 7 (SEC-Dividendenmonitor, minütlich) und Job 8 (Dividend-Newswire-Monitor, alle fünf Minuten). Jeder dieser Jobs ruft net.http_post auf, um interne Edge Functions zu starten. pg_net darf daher nicht entfernt oder unkoordiniert verschoben werden.
- Sieben Indizes werden vom Advisor als bisher ungenutzt gemeldet. Das kann bei noch geringer Nutzung erwartbar sein. Erst nach ausreichender Laufzeit und Abfrageanalyse über Beibehaltung oder Entfernung entscheiden.

## 4. Vorgehen für einen späteren Security-Hardening-Release

1. Externe Verbraucher der sieben ungenutzten RPC-Versionen ausschließen.
2. Eine neue, zeitlich korrekt eingeordnete Migration erstellen, die nur bestätigte Alt-RPCs sperrt und die drei erforderlichen Website-RPCs erhält.
3. Die vorbereitete Legacy-Scope-Migration getrennt prüfen; keine stillschweigende Änderung der bestehenden Migration-Historie.
4. Vorher-/Nachher-Abfragen für Rollenrechte, search_path, Anzahl und Inhalt der RPC-Ergebnisse dokumentieren.
5. Supabase Security Advisors erneut ausführen und verbleibende öffentliche Funktionen explizit als beabsichtigte Public API dokumentieren.

**Status:** Keine Migration wurde erstellt oder angewendet; keine Live-Rechte, Tabellen, Funktionen oder Erweiterungen wurden verändert. Die aktuelle öffentliche Website-Oberfläche bleibt unverändert.
