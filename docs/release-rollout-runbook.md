# Dividendenpilot – kontrollierter Release-Rollout

**Stand:** 31. Dezember 2026  
**Status:** Vorbereitung, keine Live-Freigabe.

**Ausdrückliche Freigabe:** Jede mutierende Live-Aktion benötigt vor ihrer Ausführung eine separate, ausdrückliche Freigabe des Nutzers. Die Dokumentation oder ein grüner Testlauf gilt nicht als Freigabe.

Dieses Runbook dokumentiert die spätere kontrollierte Veröffentlichung der Datenbank- und Edge-Function-Änderungen. Es wurde kein hier beschriebener mutierender Befehl ausgeführt.

## 1. Ausgangslage

- Supabase-Projekt: `wohbjgxoxxgwxffnjraa`, Region `eu-west-1`.
- Remote-Migrationshistorie: 67 Einträge; alle 67 Remote-Versionen besitzen wieder eine passende lokale SQL-Quelldatei. Insgesamt liegen 91 SQL-Dateien im Branch: 67 bereits angewendet und 24 noch ausstehend.
- **Wiederhergestellte Remote-Migrationen:** Die vier zuvor fehlenden Dateien (20261227192244, 20261227193602, 20261227200203 und 20261227200905) wurden aus dem gespeicherten SQL-Statement-Array der Supabase-Tabelle supabase_migrations.schema_migrations wiederhergestellt. Der vollständige Dateitext jeder Datei stimmt zeichengetreu mit dem gespeicherten SQL-Statement überein.
- **Verbleibender Migrations-Preflight:** Der Remote-Ledger und lokale Quelldateien sind anhand der Versionsnummern jetzt vollständig abgeglichen (67/67); 24 lokale Migrationen bleiben ausstehend. Vor einem späteren Hosted-Push müssen supabase migration list --remote und supabase db push --dry-run --remote mit genau diesen 24 Dateien geprüft werden. Keine migration repair und kein --include-all.
- **Vollständiger lokaler Replay:** Der erste Replayversuch scheitert noch an der fehlenden ursprünglichen Schema-Baseline: Die erste Migration vom 22.12.2026 verändert `public.data_import_jobs`, das in einer leeren lokalen Datenbank noch nicht existiert. Details und Release-Gate: `docs/database-migration-baseline.md`. Der neue CI-Job prüft deshalb vorerst die PostgreSQL-17-Syntax aller 91 Dateien; das ist ausdrücklich kein semantischer Replay.
- Vierundzwanzig noch nicht angewendete SQL-Dateien:
  1. `20261225120000_bank_metric_quarter_dedup.sql`
  2. `20261225130000_scope_public_security_search_to_verified_mvp.sql`
  3. `20261226094500_add_nike_january_2027_dividend_announcement.sql`
  4. `20261226100000_add_confirmed_january_2027_dividend_announcements.sql`
  5. `20261226103000_add_aflac_march_2027_dividend_announcement.sql`
  6. `20261226110000_add_confirmed_january_2027_mo_bxp_dividend_announcements.sql`
  7. `20261226111500_correct_caterpillar_february_2027_ex_date.sql`
  8. `20261226120000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql`
  9. `20261226130000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql`
  10. `20261227100000_add_confirmed_january_march_2027_pfe_psa_dividends.sql`
  11. `20261227110000_add_confirmed_january_2027_chubb_dividend.sql`
  12. `20261227120000_add_confirmed_february_2027_nucor_dividend.sql`
  13. `20261227130000_add_confirmed_january_2027_amphenol_dividend.sql`
  14. `20261227140000_add_confirmed_march_2027_mosaic_dividend.sql`
  15. `20261227150000_guard_implausible_recurring_dividend_yields.sql`
  16. `20261227160000_add_confirmed_february_2027_air_products_dividend.sql`
  17. `20261227170000_add_confirmed_january_2027_franklin_templeton_dividend.sql`
  18. `20261227180000_add_dividend_status_event_guard.sql`
  19. `20261227190000_add_confirmed_january_2027_regency_centers_dividend.sql`
  20. `20261227200000_quarantine_untrusted_sec_per_share_dividend_facts.sql`
  21. `20261227210000_add_confirmed_january_february_2027_comcast_campbells_dividends.sql`
  22. `20261227220000_add_confirmed_january_2027_gpc_mkc_frt_dividends.sql`
  23. `20261227230000_add_confirmed_february_2027_american_tower_dividend.sql`
  24. `20261228000000_make_reit_pe_not_applicable.sql`
- Die 24. Migration korrigiert sowohl die ältere v4- als auch die tatsächlich vom Aktienfinder verwendete v5-Bewertungssuche. REITs erhalten `pe_ratio = NULL` und `pe_data_status = not_applicable_reit`; ohne KGV-Filter bleiben sie sichtbar, KGV-Grenzfilter schließen sie aus. Zusätzlich unterdrückt v5 Dividendenraten, deren letztes Filing älter als 548 Tage ist, und kennzeichnet sie als `stale`. Aktuelle offizielle wiederkehrende Unternehmensankündigungen werden in v5 gegenüber der SEC-Historie bevorzugt; wenn eine solche Erklärung wegen `review_scale` oder `review_change` unterdrückt wird, darf keine ältere SEC-Rendite ersatzweise angezeigt werden. Die v5-Suche hält die Obergrenzen von 100 % Rendite und annualisierter Rate bis zum Aktienkurs ein. Die FFO-/AFFO-Kennzahlen bleiben separat. Die v5-RPC behält ihre vorgesehenen `anon`-/`authenticated`-EXECUTE-Rechte. Die Migration ersetzt außerdem `resolve_mvp_portfolio_positions`: Sie erzeugt serverseitig maximal 50 Eingabepositionen mit `generate_series`, begrenzt ISINs auf 32 und Namen auf 256 Zeichen und lässt den aktiven/verifizierten MVP-Mapping-Guard bestehen. So kann ein direkter REST-Aufruf die bisher nur im Browser eingehaltene 50er-Batchgrenze nicht umgehen.
- Die siebzehn Seed-Migrationen enthalten jetzt 35 quellenbestätigte Zahlungseinträge: 34 Zahlungstermine im Kalenderjahr 2027 und eine CCI-Zahlung am 31.12.2026; American Tower (AMT) ist weiterhin der jüngste einzelne Seed; die Caterpillar-Migration korrigiert nur den Ex-Tag eines bereits vorhandenen Datensatzes.
- Die zwanzigste Migration begrenzt SEC-Dividenden-Rohfakten in den abgeleiteten Ansichten `company_dividend_quarters` und `company_dividend_declarations` auf plausible Werte von mehr als 0 bis maximal 100 Währungseinheiten je Aktie. Offensichtlich fehlerhafte Per-Share-Werte wie `220000 USD/shares` werden damit aus der Darstellung ausgeschlossen, bleiben aber in `company_facts` unverändert für Audit und spätere manuelle Prüfung erhalten. Die bestehende fünfzehnte Migration schützt zusätzlich den Aktienfinder vor annualisierten Renditen über 100 % bzw. über dem Aktienkurs.
- Die fünfzehnte Migration ergänzt einen Plausibilitätsguard für die annualisierte laufende Dividendenrendite: frische, reguläre Unternehmensankündigungen werden bevorzugt; ein SEC-basierter oder aus einer Unternehmensankündigung annualisierter wiederkehrender Jahresbetrag über dem aktuellen Aktienkurs wird als `outlier` markiert und weder angezeigt noch als Mindest-Renditefilter akzeptiert. Diese Migration ändert keine SEC-Rohfakten.
- Die achtzehnte Migration ergänzt `company_dividend_status_events` mit den quellenbestätigten Ereignistypen `suspended` und `reinstated`. Der erste Eintrag dokumentiert die von FMC am 21.12.2026 mit sofortiger Wirkung erklärte Aussetzung der regulären Quartalsdividende (*FMC Corporation Suspends Quarterly Dividend to Reinforce Liquidity*): https://investors.fmc.com/news/news-details/2026/FMC-Corporation-Suspends-Quarterly-Dividend-to-Reinforce-Liquidity-Reaffirms-Fourth-Quarter-2026-Adjusted-EBITDA-Outlook. Der Aktienfinder unterdrückt daraufhin sowohl SEC-basierte als auch ältere deklarierte wiederkehrende Renditen und kennzeichnet den Datenstatus `suspended`. Eine spätere offizielle Wiederaufnahme wird als neues `reinstated`-Ereignis ergänzt; SEC-Rohdaten und bisherige Ankündigungen werden nicht verändert. Die Ereignistabelle ist für direkte Lese-/Schreibzugriffe von `anon` und `authenticated` gesperrt; der Zugriff erfolgt über die Analyse-RPC bzw. `service_role`.
- Die sechste Seed-Datei ergänzt GIS, CLX, HRL, EIX, CAG, KMB und CCI. Alle sieben besitzen aktive, verifizierte `sparcero_iex`-Zuordnungen; KMB ist korrekt an der Nasdaq gelistet. Nur bei CCI wird der offiziell ausdrücklich bestätigte Ex-Tag 15.12.2026 eingetragen; die übrigen sechs Ex-Tage bleiben NULL.
- Die siebte Seed-Datei ergänzt PSA (3,00 USD am 08.01.2027; angekündigt 03.11.2026, Record Date 15.12.2026) und PFE (0,43 USD am 05.03.2027; angekündigt 10.12.2026, Ex- und Record Date 22.01.2027). Beide besitzen ein aktives, verifiziertes NYSE-Mapping mit Konfidenz 0,99; beide Datensätze fehlen live. Bei PSA veröffentlichen die geprüften Quellen keinen Ex-Tag, daher bleibt er NULL. Die offizielle Pfizer Dividend History bestätigt ausdrücklich den Ex-Tag 22.01.2027: https://investors.pfizer.com/Investors/stock-dividend/dividend-split-history/default.aspx.
- Die achte Seed-Datei ergänzt Chubb (CB: 1,02 USD am 05.01.2027; angekündigt 19.11.2026, Record Date 11.12.2026). Das Wertpapier besitzt ein aktives, verifiziertes NYSE-Mapping mit Konfidenz 0,99; der passende Datensatz fehlt live. Die geprüfte Unternehmensmitteilung und die Dividendenhistorie nennen keinen Ex-Tag; dieser bleibt NULL.
- Die neunte Seed-Datei ergänzt Nucor (NUE: 0,58 USD am 11.02.2027; angekündigt 15.12.2026, Record Date 31.12.2026). Das Wertpapier besitzt ein aktives, verifiziertes NYSE-Mapping mit Konfidenz 0,99; der passende Datensatz fehlt live. Die offizielle Mitteilung nennt keinen Ex-Tag; dieser bleibt NULL.
- Die zehnte Seed-Datei ergänzt Amphenol (APH: 0,15 USD am 13.01.2027; veröffentlicht 28.10.2026, Board-Beschluss 27.10.2026, Record Date 22.12.2026). Das Wertpapier gehört zum aktiven MVP-Universum und besitzt ein aktives, verifiziertes NYSE-Mapping mit Konfidenz 0,99; live existiert noch keine Ankündigung. Die offizielle Mitteilung nennt keinen Ex-Tag; dieser bleibt NULL.
- Die fünfzehnte Seed-Datei ergänzt Comcast (CMCSA: 0,33 USD am 27.01.2027; veröffentlicht 22.10.2026, Record Date 06.01.2027) und The Campbell's Company (CPB: 0,25 USD am 08.02.2027; angekündigt 17.11.2026, Record Date 14.01.2027). Beide Wertpapiere sind aktive Nasdaq-Stammaktien mit aktiver, verifizierter `sparcero_iex`-Zuordnung (Konfidenz jeweils 0,99); live existiert für beide noch keine zukünftige Ankündigung. Die geprüften Primärquellen nennen keinen Ex-Tag; dieser bleibt bei beiden NULL.
- Die sechzehnte Seed-Datei ergänzt Genuine Parts (GPC: 1,0625 USD am 05.01.2027; angekündigt 09.11.2026, Record Date 04.12.2026), McCormick (MKC: 0,51 USD am 11.01.2027; angekündigt 17.11.2026, Record Date 28.12.2026) und Federal Realty (FRT: 1,16 USD am 15.01.2027; angekündigt 30.10.2026, Ex- und Record Date 04.01.2027). Alle drei Wertpapiere besitzen eine aktive, verifizierte NYSE-Stammaktien-Zuordnung mit Konfidenz 0,99; live existiert noch keine zukünftige Ankündigung. Die offiziellen Quellen nennen für GPC und MKC keinen Ex-Tag; dieser bleibt NULL. Federal Realty nennt den Ex-Tag ausdrücklich.
- Die elfte Seed-Datei ergänzt Mosaic (MOS: 0,22 USD am 18.03.2027; angekündigt 18.12.2026, Record Date 08.03.2027). Das Wertpapier besitzt ein aktives, verifiziertes NYSE-Mapping mit Konfidenz 0,99; live existiert noch keine Ankündigung. Die offizielle Mitteilung nennt keinen Ex-Tag; dieser bleibt NULL.
- Die zwölfte Seed-Datei ergänzt Air Products (APD: 1,81 USD am 08.02.2027; angekündigt 22.10.2026, Ex- und Record Date jeweils 04.01.2027). Das Wertpapier gehört zum aktiven MVP-Universum und besitzt ein aktives, verifiziertes NYSE-Mapping mit Konfidenz 0,99; live existiert noch keine Ankündigung. Ex-Tag und Record Date stehen ausdrücklich in der offiziellen Dividendenhistorie.
- Die dreizehnte Seed-Datei ergänzt Franklin Templeton (BEN: 0,34 USD am 08.01.2027; angekündigt 18.12.2026, Record Date 30.12.2026). Das Wertpapier besitzt ein aktives, verifiziertes NYSE-Mapping mit Konfidenz 0,99; live existiert noch keine Ankündigung. Die offizielle Mitteilung nennt keinen Ex-Tag; dieser bleibt NULL. Primärquelle: *Franklin Templeton Inc. Announces Quarterly Dividend* (18.12.2026): https://investors.franklintempleton.com/news-center/press-releases/press-release-details/2026/Franklin-Templeton-Inc--Announces-Quarterly-Dividend-7441857ed/default.aspx. Offizielle Quelle: Franklin Templeton Inc. Announces Quarterly Dividend, veröffentlicht am 18.12.2026.
- Die vierzehnte Seed-Datei ergänzt Regency Centers (REG: 0,80 USD am 05.01.2027; angekündigt 05.11.2026, Board-Beschluss 03.11.2026, Ex- und Record Date jeweils 14.12.2026). Das Wertpapier ist eine aktive Nasdaq-Stammaktie im 200er-MVP mit aktivem, verifiziertem `sparcero_iex`-Mapping (Konfidenz 0,99); live existiert noch keine Ankündigung. Die offizielle Dividendenhistorie führt Deklarations-, Ex-, Record- und Zahlungstag auf: https://investors.regencycenters.com/stock-information/dividends-splits. Die Unternehmensmitteilung *Regency Centers Reports Third Quarter 2026 Results and Increases Common Stock Dividend* vom 05.11.2026 bestätigt die Erhöhung auf 0,80 USD: https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-reports-third-quarter-2026-results-and-increases.
- Die zweite Seed-Datei ergänzt VICI Properties (VICI: 0,46 USD am 07.01.2027; deklariert am 03.12.2026, Ex- und Record Date beide 16.12.2026), Regions Financial (RF: 0,30 USD am 04.01.2027; angekündigt 14.10.2026, Record Date 01.12.2026) und Fifth Third (FITB: 0,42 USD am 15.01.2027; angekündigt 08.12.2026, Record Date 31.12.2026). VICI, RF und FITB sind aktive NYSE-Stammaktien mit aktivem, verifiziertem `sparcero_iex`-Mapping; VICI hat Konfidenz 1,00, RF und FITB jeweils 0,99. Live existiert für keinen der drei ein zukünftiger Ankündigungsdatensatz. Die offizielle VICI-Mitteilung *VICI Properties Inc. Declares Regular Quarterly Dividend* und die Dividend History bestätigen Betrag, Ex-, Record- und Zahlungstag: https://investors.viciproperties.com/news-releases/news-release-details/vici-properties-inc-declares-regular-quarterly-dividend-25 und https://investors.viciproperties.com/stock-information/dividend-tax-info. RF und FITB nennen in ihren geprüften Veröffentlichungen keinen Ex-Tag; dieser bleibt bei beiden NULL.
- Nach Anwendung aller siebzehn Dividendenseeds würde der öffentliche Kalender von 34 Unternehmen / 33 zukünftigen Zahlungszeilen auf 67 Unternehmen / 66 zukünftigen Zahlungszeilen steigen.
- Live `get-company-analysis` ist Version 28. Der Branch erzwingt die verifizierte 200er-MVP-Zuordnung serverseitig und liefert zusätzlich `valuation_facts` aus SEC CompanyFacts.

### SEC-Jahres-EPS getrennt von allgemeinen Bewertungsrohwerten

Die Branch-Version trennt die EPS-Rohfakten bewusst von Cashflow-, CapEx-, Schulden- und Aktienanzahl-Fakten:
- Allgemeine Bewertungsrohwerte bleiben auf höchstens 200 Zeilen begrenzt; die EPS-Tags sind dort nicht mehr enthalten.
- Eine zweite Abfrage lädt nur `EarningsPerShareDiluted`, `DilutedEarningsLossPerShare`, `EarningsPerShareBasic` und `BasicEarningsLossPerShare`.
- Die EPS-Abfrage verlangt die Währung des Wertpapiers (`security.currency + '/shares'`), ein vorhandenes `period_start` und `fact_value` sowie `filed` und `period_end` innerhalb des rollierenden 548-Tage-Fensters. Sortierung erfolgt nach Berichtsende und Filing-Datum; das Limit beträgt 50.
- Read-only Vollabgleich über den Live-MVP: 200 Unternehmen, 4.990 passende EPS-Fakten im Abfragefenster, maximal 36 EPS-Fakten je Unternehmen. Die bestehende KGV-RPC und die mit denselben Regeln ausgewählte Jahres-EPS-Menge stimmen für alle 195 Unternehmen mit frischem Jahres-EPS exakt überein (**0 Abweichungen**); 183 dieser KGV-Basen sind positiv.
- Live-Beispiele für den späteren Postcheck: AAPL verwässertes SEC-EPS 8,98 USD, Geschäftsjahr bis 26.09.2026, 10-K vom 03.11.2026; MSFT verwässertes SEC-EPS 17,95 USD, Geschäftsjahr bis 30.06.2026, 10-K vom 29.07.2026.

**Noch nicht live:** Die gehostete Funktion ist weiterhin Version 28. Die getrennte EPS-Abfrage liegt nur im Feature-Branch und muss bei späterer Freigabe mit der gezielten Funktion `get-company-analysis` ausgerollt werden. Der neue Abfragepfad wurde nicht in Supabase deployed.



### Legacy-Such-RPC – bestätigter Live-ACL-Stand und Rollout-Schutz

- Der aktuelle Aktienfinder verwendet `search_mvp_securities_with_valuation_filters_v5`; der Depot-Import verwendet `resolve_mvp_portfolio_positions`. Die alte RPC `public.search_securities(search_text, result_limit)` wird von der Browser-Oberfläche nicht mehr verwendet.
- Read-only-Liveprüfung vom 28.12.2026: `anon_execute = false`, `authenticated_execute = false` und `service_role_execute = true`. Die ACL enthält keinen `PUBLIC`-EXECUTE-Eintrag. Der aktuell live gespeicherte Funktionskörper ist noch die ältere, ungescopte Variante; wegen der serverseitigen ACL ist sie jedoch nicht über die öffentliche Data API aufrufbar.
- Die noch ausstehende Migration `20261225130000_scope_public_security_search_to_verified_mvp.sql` begrenzt den Funktionskörper auf aktive Wertpapiere mit aktivem, verifiziertem `sparcero_iex`-Mapping. Sie wurde angepasst: Sie widerruft `EXECUTE` ausdrücklich von `PUBLIC`, `anon` und `authenticated` und gewährt es ausschließlich `service_role`. Damit kann das spätere Einspielen dieser älteren Versionsnummer die bereits live umgesetzte Sperre aus `20261227200905_harden_legacy_public_mvp_search_rpcs` nicht wieder aufheben.
- Die Migration bleibt Teil der 24 vorbereiteten Dateien, ist aber kein Grund, die alte RPC wieder öffentlich freizugeben. Die drei vom Browser benötigten RPCs bleiben separat und ausdrücklich freigegeben.

Der maßgebliche Grants-Block der vorbereiteten Migration lautet:

```sql
revoke all on function public.search_securities(text, integer) from public, anon, authenticated;
grant execute on function public.search_securities(text, integer) to service_role;
```

**ACL-Postcheck nach einer separat freigegebenen Anwendung:** Erwartet werden `anon_execute = false`, `authenticated_execute = false`, `service_role_execute = true` und `public_execute = false`:

```sql
select
  has_function_privilege('anon', 'public.search_securities(text, integer)', 'EXECUTE') as anon_execute,
  has_function_privilege('authenticated', 'public.search_securities(text, integer)', 'EXECUTE') as authenticated_execute,
  has_function_privilege('service_role', 'public.search_securities(text, integer)', 'EXECUTE') as service_role_execute,
  exists (
    select 1
    from pg_proc p
    cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) acl
    where p.oid = 'public.search_securities(text, integer)'::regprocedure
      and acl.grantee = 0
      and acl.privilege_type = 'EXECUTE'
  ) as public_execute;
```

**MVP-Scope-Postcheck (nur als Datenbank-Owner bzw. mit `service_role` ausführen):** Für die Suchbegriffe `a`, `Apple` und `bank` muss `outside_mvp_count = 0` gelten. Die Prüfung kontrolliert die Filterlogik unabhängig von der öffentlichen Aufrufbarkeit:

```sql
with terms(term) as (values ('a'::text), ('Apple'::text), ('bank'::text)),
results as (
  select t.term, s.security_id
  from terms t
  cross join lateral public.search_securities(t.term, 50) s
)
select
  term,
  count(*) as result_count,
  count(*) filter (where not exists (
    select 1
    from public.provider_symbols ps
    where ps.security_id = results.security_id
      and ps.provider = 'sparcero_iex'
      and ps.active is true
      and ps.mapping_status = 'verified'
  )) as outside_mvp_count
from results
group by term
order by term;
```

## 1a. Synchronisierung mit `main` – doppelte SQL-Migrationen verhindern

Der aktuelle Feature-Branch liegt drei Commits hinter `main`. Die drei zusätzlichen SQL-Dateien auf `main` sind bytegenau identisch mit älteren Migrationen, die im Feature-Branch liegen und deren Versionen bereits in der Live-Historie geführt werden:

| Auf `main` | Bereits angewendete Branch-/Remote-Version | identischer Blob-SHA |
|---|---|---|
| `20261224103000_add_verified_revenue_tag_approvals.sql` | `20261224100446_add_verified_revenue_tag_approvals.sql` | `76dbc120a4f97d4d06a6966394b10f84609110b2` |
| `20261224110000_add_bank_metric_history.sql` | `20261224101951_add_bank_metric_history.sql` | `a62daa4d7020fe6c5db9ab32a80f0e479a879324` |
| `20261224111500_bank_metric_history_quarter_only.sql` | `20261224102325_bank_metric_history_quarter_only.sql` | `56ad6e6a6a182fe14f85a994f772c8988b0817e7` |

Die drei älteren Versionen sind in der Live-Remote-Historie vorhanden; die drei späteren Versionen sind dort nicht vorhanden. Auch die resultierenden Tabellen und Views existieren bereits live. Für die beiden Approval-Migrationen würde die erneute Ausführung insbesondere `approved_at = now()` setzen und damit historische Freigabezeitpunkte auffrischen; die dritte Datei ersetzt die bereits gleiche Quartals-View erneut.

**Wichtig für den PR-Merge:** PR #1 zeigt weiterhin direkt auf den Feature-Branch. Dessen Drei-Punkt-Diff enthält die drei späteren, ausschließlich auf `main` liegenden Dateivarianten nicht als Löschungen. Ein Merge dieses ursprünglichen PR-Heads ohne Reconciliation würde die drei Duplikate zusätzlich zu den kanonischen älteren, bereits live angewendeten Versionen übernehmen und den Migrationsordner auf 89 SQL-Dateien erweitern. Der separate Integrationszweig `integration/reconcile-migration-duplicates` hat diese Reconciliation inzwischen durchgeführt und wurde nach der letzten Dokumentations-/Testaktualisierung erneut synchronisiert: Er enthält `main` als Parent, behält den aktuellen 162-Dateien-Tree und schließt die drei doppelten Varianten aus. Für eine spätere Zusammenführung ist ausschließlich dieser reconciliierte Integrationszweig zu verwenden, nicht der ursprüngliche PR-Head.

**Synchronisierungs-/Release-Blocker – Reconciliation auf separatem Integrationszweig · 27.12.2026**

- Separater Zweig: `integration/reconcile-migration-duplicates`.
- Der Integrationszweig enthält `main` in seiner Zwei-Eltern-Parent-Historie und verwendet denselben Datei-Tree wie der aktuelle Feature-Branch. Es gibt keine zusätzlichen Dateiänderungen im Integrations-Merge-Commit.
- Der integrierte Dateibaum enthält aktuell **91 SQL-Dateien mit 91 eindeutigen Versionsnummern**: 67 stimmen mit der Remote-Historie überein, 24 sind vorbereitet und noch nicht angewendet. Die vier zunächst fehlenden Remote-Migrationen wurden unverändert aus dem Remote-Ledger wiederhergestellt. Der lokale und remote registrierte Versionsbestand ist damit vollständig abgebildet.
- Die drei neueren, ausschließlich von `main` kommenden Dateivarianten bleiben ausgeschlossen: `20261224103000_add_verified_revenue_tag_approvals.sql`, `20261224110000_add_bank_metric_history.sql` und `20261224111500_bank_metric_history_quarter_only.sql`. Die bereits angewendeten kanonischen Dateien `20261224100446_add_verified_revenue_tag_approvals.sql`, `20261224101951_add_bank_metric_history.sql` und `20261224102325_bank_metric_history_quarter_only.sql` bleiben erhalten. Die drei Paare wurden zuvor über identische Blob-SHAs als bytegleich geprüft.
- Der GitHub-Vergleich erkennt die drei Paare als Umbenennungen auf die kanonischen älteren Versionen. Der Integrationszweig enthält `main` in seiner Parent-Historie (behind 0); es verbleibt keine doppelte ausführbare SQL-Version im resultierenden Dateibaum.
- **Aktueller CI-Nachweis:** GitHub Actions Run [52141082350](https://github.com/Dividendenpilot/dividendenpilot/actions/runs/52141082350) prüfte den Feature-Head `c7b11157a837e9971e9ea5580e1fdf45ffcaf5df`: **335/335 Tests bestanden, 0 Fehler**. Die Deno-2.9.9-Typechecks für `get-company-analysis` und `get-dividend-calendar` waren erfolgreich. Die Prüfung umfasst aktuelle repräsentative CSV-Formate für Trade Republic und Scalable Capital einschließlich positiver Depotüberträge (`FREE_RECEIPT`), deren Erhalt in Position und Backup-Wiederherstellung, unknown DELIVERY-Typen mit separater Warnung und Scalable-Sparpläne. Der separate Integrationszweig wurde anschließend auf exakt denselben geprüften Datei-Tree synchronisiert.
- PR #1 zeigt weiterhin auf den ursprünglichen Feature-Branch `improve/analysis-performance-and-ux`, nicht auf den separaten Integrationszweig. Für eine spätere Zusammenführung ist ausschließlich der reconciliierte Integrationszweig zu verwenden oder ein separater PR aus diesem Zweig zu erstellen.

Keine `migration repair`-Aktion, keine manuelle Änderung der Remote-Migrationshistorie und kein Hosted-Push wurden ausgeführt.

**Verbleibende Freigabegrenze:** Es wurde weder ein Merge nach `main` noch eine Live-Migration, eine Migrations-Historien-Reparatur oder ein Hosted-Push ausgeführt. Die Freigabe für eine spätere PR-Zusammenführung und für jegliche Hosted-Aktion bleibt separat erforderlich.

## 2. Vorprüfung – ausschließlich lesend

Vom freigegebenen Release-Commit ausführen:

```bash
git status --short --branch
git rev-parse HEAD
deno check supabase/functions/get-company-analysis/index.ts
node --test tests/*.test.mjs
supabase migration list --remote
supabase db push --dry-run --remote
```

Freigabekriterien:
- Das Zielprojekt muss exakt `wohbjgxoxxgwxffnjraa` sein.
- Der aktuelle Remote-Stand enthält 67 Einträge; alle 67 Versionsnummern haben jetzt eine lokale SQL-Datei. Der lokale Bestand umfasst 91 Dateien, darunter exakt 24 noch nicht angewendete Migrationen. Dieser Versionsabgleich wurde zusätzlich gegen die vollständige Remote-Liste und den Repository-Dateibaum geprüft.
- Der Dry Run muss exakt die vierundzwanzig oben genannten, noch nicht angewendeten Dateien in Zeitstempelreihenfolge aufführen – keine weiteren. Bei abweichenden Versionen, zusätzlichem SQL oder fehlenden Migrationen: **abbrechen**. Keine Migration-Historie reparieren.
- Bei abweichenden Versionen, zusätzlichem SQL oder fehlenden Migrationen: **abbrechen**. Keine Migration-Historie reparieren.

Vor jeder mutierenden Aktion einen aktuellen Datenbank-Snapshot/Backup und den bisherigen Quellstand der Edge Function sichern. Die bereits ausgeführten read-only Prüfungen erneut durchführen:
- Bank-View: 1.208 Live-Zeilen, simuliert 1.174 eindeutige Unternehmen-/Kennzahl-/Quartalsende-Kombinationen; alle ausgewählten Werte existieren bereits.
- Suche nach erfolgreichem Push: `search_securities('Apple', 20)` wird durch die neue Migration auf aktive, verifizierte MVP-Zuordnungen begrenzt. Vor dem Push gilt der oben dokumentierte Legacy-RPC-Befund (48/50 außerhalb des MVP bei Suchtext `a`).
- Seed-Mappings: alle 35 Unternehmen besitzen eine aktive `sparcero_iex`-Zuordnung mit `mapping_status = 'verified'`; die fünfundzwanzig jüngsten Zielankündigungen (AMT, GIS, CLX, HRL, EIX, CAG, KMB, CCI, PSA, PFE, CB, NUE, APH, MOS, APD, BEN, REG, CMCSA, CPB, GPC, MKC, FRT, VICI, GD, ABT) sind noch nicht vorhanden. KMB wird an der Nasdaq statt NYSE zugeordnet; PSA, PFE, CB, NUE, APH, MOS, APD und BEN sind an der NYSE gelistet; REG, CMCSA und CPB sind korrekt an der Nasdaq gelistet; GPC, MKC, FRT und VICI sind an der NYSE gelistet.
- CAT: Der bestehende Datensatz mit Ankündigung 15.12.2026, 1,63 USD, Record Date 22.01.2027 und Zahlung 19.02.2027 besitzt noch `ex_date IS NULL`.
- Erwarteter Caterpillar-Postcheck nach separat freigegebenem Rollout: derselbe Datensatz (1,63 USD; Zahlung 19.02.2027) bleibt genau eine Zeile und führt `ex_date = DATE '2027-01-22'`, `record_date = DATE '2027-01-22'` sowie die offizielle Dividend-History-Quelle. Vor dem Rollout bleibt der Live-Ex-Tag NULL.

## 3. Freigabegrenze

Die folgenden Schritte ändern die Live-Datenbank oder die gehostete Edge Function. Sie dürfen nur nach ausdrücklicher Freigabe ausgeführt werden.

Die Supabase CLI v3 arbeitet standardmäßig lokal. Jede Hosted-Aktion muss deshalb `--remote` ausdrücklich angeben. `--yes` überspringt Bestätigungsdialoge und ist nur nach Freigabe zu verwenden.

Nicht verwenden:
- `supabase migration repair`
- `supabase db push --include-all`
- `supabase functions deploy --prune`
- ungezielte Deployments aller Edge Functions
- Production-Promotion oder Tarif-/Lizenz-Upgrades.

## 4. Datenbankmigrationen

Erst nach erfolgreicher Vorprüfung und ausdrücklicher Freigabe:

```bash
supabase db push --yes --remote
```

Der Push muss genau die vierundzwanzig vorgeprüften Migrationen ausführen. Bei einem Fehler sofort stoppen; keine nachfolgenden Deployments ausführen und keine Migrationshistorie manuell reparieren.

Nach Erfolg:

```bash
supabase migration list --remote
```

Erwartung nach Anwendung aller 24 ausstehenden Migrationen: **91 Einträge insgesamt** – 67 bereits remote registrierte Versionen plus vierundzwanzig neue Migrationen.

## 5. Gezielt die Analyse-Edge-Function deployen

Erst nach erfolgreicher Datenbankmigration und bestandenen Datenbank-Postchecks:

```bash
supabase functions deploy get-company-analysis --yes --remote=wohbjgxoxxgwxffnjraa
```

Nur diese eine Funktion deployen. Kein `--prune`. Die vorhandene Konfiguration in `supabase/config.toml` muss `verify_jwt = false` für `get-company-analysis` beibehalten; der öffentliche `apikey`-Header wird in der Funktion weiterhin gegen die erlaubten Client-Keys geprüft. Kein zusätzlicher Wechsel des JWT-Modus.
## 5a. Separate Härtung der drei aktiven Legacy-Endpoints

Live sind außerdem `get-stock-data` v3, `import-sec-companies` v5 und `import-sec-facts` v9 aktiv. Ihre bestehende Gateway-Konfiguration verlangt bereits `verify_jwt = true`; der Branch ergänzt zusätzlich eine interne Rollenprüfung auf `service_role`. `index.html` verwendet diese drei Endpoints nicht. Vor einem späteren Deployment ist dennoch nach externen oder älteren Clients zu suchen. Erst nach dieser Abhängigkeitsprüfung und einer separaten ausdrücklichen Freigabe dürfen die drei Funktionen gezielt aktualisiert werden:

```bash
supabase functions deploy get-stock-data --yes --remote=wohbjgxoxxgwxffnjraa
supabase functions deploy import-sec-companies --yes --remote=wohbjgxoxxgwxffnjraa
supabase functions deploy import-sec-facts --yes --remote=wohbjgxoxxgwxffnjraa
```

`verify_jwt = true` muss für diese Endpoints erhalten bleiben. Kein `--prune`, kein pauschales Deployment aller Funktionen. Die Branch-Änderung ist noch nicht live; ein Deployment dieser drei Funktionen ist nicht Teil des zuvor beschriebenen einzelnen `get-company-analysis`-Deployments.

## 6. Postchecks

1. **Migrationen:** 91/91 lokale SQL-Dateien und Remote-Einträge vorhanden; keine Remote-only-/Local-only-Versionen, unbekannten oder doppelten Einträge.
2. **Bankkennzahlen:** `company_bank_metric_quarters` liefert 1.174 eindeutige Unternehmens-/Kennzahl-/Quartalsende-Kombinationen. Direkte Leseversuche mit `anon` und `authenticated` werden verweigert; Zugriff für `service_role` bleibt möglich.
3. **Öffentliche Suche:** `search_securities('a', 50)` liefert nur aktive, verifizierte MVP-Zuordnungen; ein SQL-Prüflauf muss 0 von 50 Ergebnissen außerhalb des MVP nachweisen. Zusätzlich liefert `search_securities('Apple', 20)` nur `AAPL`.
4. **Analysefunktion:** Ein verifiziertes MVP-Wertpapier (z. B. AAPL) liefert HTTP 200 und `valuation_facts`. Das EPS-Array enthält für AAPL `EarningsPerShareDiluted`, `USD/shares`, Zeitraum `2025-09-28` bis `2026-09-26`, Wert 8,98 und Filing 03.11.2026; für MSFT den verwässerten Jahreswert 17,95 USD bis 30.06.2026, Filing 29.07.2026. `valuation_facts` muss diese passenden Jahresfakten unabhängig von der allgemeinen 200-Zeilen-Abfrage enthalten. Das Fair-Value-Modul zeigt den SEC-Rohwert mit Filing-Datum und verwendet nur bei fehlendem Match ausdrücklich den gerundeten Kurs/KGV-Fallback. Ein vorhandenes, aktives, aber nicht verifiziertes Wertpapier muss auch mit `mvp_only: false` im Request-Body mit 404 abgewiesen werden.
5. **Dividendendaten:** Die siebzehn Seeds ergänzen 33 Unternehmen mit 33 bestätigten Zahlungen. Erwarteter Gesamtstand: 67 Unternehmen / 66 zukünftige Zahlungszeilen. Neu hinzugekommen sind Nucor (NUE: 0,58 USD je Aktie, Zahlung 11.02.2027, Record Date 31.12.2026; angekündigt am 15.12.2026) und Amphenol (APH: 0,15 USD je Aktie, Zahlung 13.01.2027, Record Date 22.12.2026; veröffentlicht am 28.10.2026). Beide Quellen nennen keinen Ex-Tag; dieser bleibt jeweils NULL. Zusätzlich ist Mosaic (MOS: 0,22 USD je Aktie, Zahlung 18.03.2027, Record Date 08.03.2027; angekündigt am 18.12.2026) enthalten; auch dort bleibt der nicht genannte Ex-Tag NULL. Chubb, PSA und PFE sowie die vorherigen 18 Seed-Zahlungen bleiben unverändert. Nur bei CCI ist der Ex-Tag 15.12.2026 ausdrücklich bestätigt; CAT erhält weiterhin ausschließlich die gezielte Ex-Tag-Korrektur auf 22.01.2027. Air Products (APD: 1,81 USD je Aktie, Zahlung 08.02.2027, Ex- und Record Date 04.01.2027; angekündigt am 22.10.2026) kommt hinzu. Ex- und Record Date sind beide ausdrücklich in der offiziellen Dividendenhistorie aufgeführt. Franklin Templeton (BEN: 0,34 USD je Aktie, Zahlung 08.01.2027, Record Date 30.12.2026; angekündigt 18.12.2026) kommt als dreizehnte Seed-Datei hinzu; die Quelle nennt keinen Ex-Tag, daher bleibt er NULL. Zusätzlich muss der neue FMC-Dividendenstatus als `suspended` aus dem Ereignis vom 21.12.2026 hervorgehen. Für FMC dürfen weder SEC-basierte noch ältere deklarierte wiederkehrende Raten als laufende Rendite oder Mindest-Renditefilter erscheinen. Die Quellenangabe bleibt sichtbar; SEC-Rohdaten in `company_facts` und historische Dividendenerklärungen bleiben erhalten. Die fünfzehnte Migration begrenzt nur die Aktienfinder-Rendite; die zwanzigste filtert unplausible SEC-Per-Share-Fakten aus den abgeleiteten Ansichten. Eine spätere offizielle FMC-Wiederaufnahme wird durch ein neues `reinstated`-Ereignis abgebildet. Zusätzlich ergänzt Regency Centers (REG) 0,80 USD je Aktie zum 05.01.2027; Deklaration 05.11.2026, Ex- und Record Date 14.12.2026. Diese Daten sind in der offiziellen Dividendenhistorie ausdrücklich veröffentlicht. Genuine Parts (GPC: 1,0625 USD je Aktie, Zahlung 05.01.2027, Record Date 04.12.2026; angekündigt 09.11.2026) und McCormick (MKC: 0,51 USD je Aktie, Zahlung 11.01.2027, Record Date 28.12.2026; angekündigt 17.11.2026) haben keine ausdrücklich veröffentlichten Ex-Tage; diese bleiben NULL. Federal Realty (FRT: 1,16 USD je Aktie, Zahlung 15.01.2027, Ex- und Record Date 04.01.2027; angekündigt 30.10.2026) nennt den Ex-Tag ausdrücklich. VICI Properties (VICI: 0,46 USD je Aktie, Zahlung 07.01.2027, Ex- und Record Date 16.12.2026; angekündigt 03.12.2026) ergänzt den Januar-Kalender. American Tower (AMT: 1,79 USD je Aktie, Zahlung 01.02.2027, Record Date 29.12.2026; beschlossen 03.12.2026) ergänzt den Februar-Kalender; der SEC-Primärbeleg nennt keinen Ex-Tag, daher bleibt dieser NULL. General Dynamics (GD: 1,59 USD je Aktie, Zahlung 05.02.2027, Record Date 15.01.2027; angekündigt 02.12.2026) und Abbott (ABT: 0,67 USD je Aktie, Zahlung 16.02.2027, Record Date 15.01.2027; angekündigt 11.12.2026) ergänzen die zuletzt fehlenden Februar-Termine. Beide offiziellen Erklärungen nennen keinen Ex-Tag; dieser bleibt NULL. Primärquellen: https://www.gd.com/news/press-release/general-dynamics-board-declares-dividend/ und https://abbott.mediaroom.com/2026-12-11-Abbott-increases-quarterly-dividend-for-55th-consecutive-year.
6. **SEC-Dividendenqualität:** `company_dividend_quarters` und `company_dividend_declarations` enthalten nach der zwanzigsten Migration keine Per-Share-Fakten mit `fact_value <= 0` oder `fact_value > 100`. Die ursprünglichen SEC-Zeilen bleiben in `company_facts` unverändert erhalten. Bei MOS darf kein Wert von 220000 oder 440000 USD/shares mehr in den abgeleiteten Ansichten erscheinen; die offizielle Unternehmensankündigung über 0,22 USD je Aktie und der annualisierte laufende Satz von 0,88 USD müssen erhalten bleiben. `company_dividend_analysis` ist eine abgeleitete Ansicht und wird entsprechend aus den gefilterten Quartalsfakten neu berechnet.
7. **REIT-KGV:** Ohne KGV-Filter muss VICI (oder ein anderes verifiziertes REIT-MVP-Wertpapier) sichtbar bleiben und `pe_ratio IS NULL` sowie `pe_data_status = 'not_applicable_reit'` liefern. Mit gesetztem KGV-Mindest- oder Höchstwert darf es nicht als EPS-KGV-Treffer erscheinen. Die reine SELECT-Prüfung:
   ```sql
   select ticker, pe_ratio, pe_data_status
   from public.search_mvp_securities_with_valuation_filters_v4(
     search_text => 'VICI',
     min_pe_ratio => null,
     max_pe_ratio => null,
     result_limit => 10
   );

   select count(*) as reit_hits_with_pe_filter
   from public.search_mvp_securities_with_valuation_filters_v4(
     search_text => 'VICI',
     min_pe_ratio => 1,
     result_limit => 10
   );
   ```
   Erwartet: erster Aufruf eine REIT-Zeile mit NULL-KGV und `not_applicable_reit`; zweiter Aufruf 0 Treffer.
8. **Frontend:** Kalender, persönlicher Depotkalender und Datenqualitätsstatus funktionieren. Bei fehlenden Analyse-Rohdaten bleibt der Kurs/KGV-Fallback ausdrücklich als Näherung gekennzeichnet.

## 7. Rückfall- und Stoppregeln

- Für diese vierundzwanzig SQL-Dateien gibt es derzeit keinen getesteten automatischen Gesamt-Rollback. Bei Abweichungen sofort stoppen; keine Zeilen eigenständig löschen und keine Migration-Historie reparieren.
- Die Seeds verwenden `ON CONFLICT DO NOTHING`; das verhindert Duplikate, macht die Migration aber nicht automatisch reversibel.
- Die Caterpillar-Korrektur ist auf genau den bestehenden Datensatz begrenzt. Eine Rücksetzung müsste Ex-Tag und Quellenfelder nach separater Prüfung wiederherstellen.
- Bei Problemen mit der Bank-View muss gezielt die vorherige View-Definition restauriert werden; keine improvisierten Tabellen- oder Rechteänderungen.
- Vor dem Edge-Function-Deployment Version 28 als Rückfallquelle sichern. Bei Fehlern ausschließlich diese Funktion auf den dokumentierten Vorstand zurücksetzen.
- Bei fehlgeschlagenen Postchecks keine weiteren Freigaben, keine Production-Promotion und keinen Merge nach `main`.

## 8. Aktueller Freigabestatus

**Nicht ausgeführt.** Alle vierundzwanzig Migrationen sind vorbereitet; Live-Supabase ist unverändert. `get-company-analysis` bleibt live auf Version 28. Merge nach `main`, Live-Deployment und kostenpflichtige Änderungen bleiben gesondert freigabepflichtig.

## Offizielle Supabase-CLI-Referenzen

- Migrationen vergleichen: https://supabase.com/docs/reference/cli/supabase-migration-list
- Remote-Migrationen und Dry Run: https://supabase.com/docs/reference/cli/supabase-db-push
- Edge Functions gezielt deployen: https://supabase.com/docs/guides/functions/deploy
- CLI v3 – explizite Remote-Ziele und Bestätigungen bei Hosted-Änderungen: https://supabase.com/changelog/supabase-cli-v3


## Preview-Build-Limit (27.12.2026)

- **Letzter erfolgreicher Preview-Build:** `dpl_3j8wVbzD6wAJsPHhU7ZaemHX8kqU`, URL https://dividendenpilot-aywkwl2gg-dividendenpilot1.vercel.app, gebaut aus `9a17165eeb4fe16139ed2a98110898c4ac3cea29`.
- **Letzter Frontend-Code-Commit:** `a09e7ac9201f426f757a14d393183537c159bb3b`. Seit dem letzten READY-Build kam eine Frontend-Änderung hinzu: unbekannte Trade-Republic-`DELIVERY/...`-Buchungen wie `MIGRATION` werden über `otherDeliveryEntries` getrennt von Kapitalmaßnahmen gezählt und erhalten einen eigenen Hinweis zur manuellen Bestandsprüfung. Sie werden nicht importiert und ihr Vorzeichen wird nicht geraten. Der aktuelle Branch-Head enthält danach nur noch Dokumentations- und Teständerungen.
- **Deployment-Versuch:** Vercel lehnte `POST /v13/deployments` am 27.12.2026 mit `402 payment_required` / `api-deployments-free-per-day` ab. Die Meldung nennt mehr als 100 Deployments am Tag und `retryAfter=86400` Sekunden.
- **CLI-Fallback:** In der Arbeitsumgebung ist kein `vercel`-CLI installiert und kein bestehender Vercel-Sandbox-Session-Kontext verfügbar. Ein neuer Sandbox-Rechner wäre eine Team-Ressource und wird ohne ausdrückliche Kostenfreigabe nicht angelegt.
- **Freigabestatus:** Kein Tarifwechsel, keine Abrechnungseinstellung, kein kostenpflichtiger Sandbox-Rechner und keine Production-Promotion wurden ausgelöst. Die Production bleibt unverändert. Bis ein Preview-Build nach dem Quota-Reset bzw. einer vom Projektinhaber autorisierten Lösung verfügbar ist, darf die letzte Preview nicht als Nachweis der jüngsten `DELIVERY/...`-Warnlogik ausgegeben werden.


---

## Nachtrag · Migrations-Preflight und Baseline-Grenze · 31.12.2026

Der am 31.12. read-only abgerufene Remote-Ledger enthält 67 registrierte Migrationen. Im Feature-Branch liegen 91 SQL-Dateien mit eindeutigen Versionsnummern; alle 67 Remote-Versionen besitzen eine lokale Datei und exakt 24 lokale Migrationen sind ausstehend. Die Migrationsnamen stimmen für alle 67 Remote-Versionen überein.

Für die Wiederholbarkeit liegt der Ledger-Snapshot unter `supabase/fixtures/migration-ledger-2026-12-31.json`. CI führt jetzt zusätzlich aus:

```bash
python scripts/validate_migration_ledger.py
python -m unittest discover -s scripts -p 'test_*.py'
```

Der Validator prüft lokal Versionsnummern, Namen, fehlende Remote-Dateien und die exakt erwartete 24er-Pending-Liste. Er liest weder Zugangsdaten noch eine Datenbank und schreibt nichts. Es ist nur ein datierter Offline-Check.

**Nicht gelöst:** Das ursprüngliche Ausgangsschema vor `20261222141955` ist weiterhin nicht in Repository, Supabase-Migrationsledger oder den verfügbaren Projektdateien vorhanden. Ein heutiger Live-Schema-Dump ist kein Ersatz, weil er bereits die 67 angewendeten Migrationen enthält. Ohne die historische Baseline darf kein vollständiger Clean-Replay behauptet werden.

**Verbindlicher Live-Preflight vor einer separat freigegebenen Anwendung:**

1. Neu `supabase migration list --remote` ausführen und genau 67 angewendete / 24 ausstehende Versionen bestätigen.
2. Neu `supabase db push --dry-run --remote` ausführen und exakt dieselben 24 Dateien bestätigen.
3. Bei jeder Abweichung abbrechen. Keine `migration repair`, kein `--include-all` und kein Hosted-Push als Workaround.
4. Erst nach gefundener/validierter Ausgangs-Baseline und erfolgreichem vollständigem Replay die 24 Änderungen einzeln fachlich abnehmen. Live-Migration bleibt separat freigabepflichtig.


---

## Nachtrag · Merge-Tree-Blocker und sichere Integrationsspur · 31.12.2026

Der neue Offline-Preflight wurde im PR-Merge-Kontext ausgeführt:

- Frontend-CI: 371/371 Tests bestanden, Deno-Checks erfolgreich.
- Migrations-Preflight-Unit-Tests: 7/7 bestanden.
- PostgreSQL-17-Parser: erfolgreich.
- Offline-Ledger-Gate: stoppt den PR-Merge-Tree, weil drei byteidentische SQL-Dateien aus main zusätzlich auftauchen (Versionspräfixe 20261224103000, 20261224110000, 20261224111500). Die Inhalte entsprechen den bereits remote registrierten Versionen 20261224100446, 20261224101951 und 20261224102325. Diese Dateien dürfen nicht als neue Pending-Migrationen übernommen werden.

Der Feature-Branch und integration/reconcile-migration-duplicates besitzen nach der Synchronisierung denselben Dateibaum: 182 Dateien und 91 SQL-Migrationen. Der Integrationszweig enthält main als Vorfahren und hält die drei Duplikate aus dem ausführbaren Migrationsordner heraus.

**Operative Regel:** PR #1 nicht unverändert nach main mergen. Die reconciliierte Integrationsspur ist für eine spätere separate Zusammenführung vorbereitet; es wurde dafür kein neuer PR erstellt und keine PR- oder Main-Änderung durchgeführt. Der Live-Supabase-Stand bleibt unverändert. Auch mit sauberem Offline-Preflight ist vor einer Live-Migration weiterhin der echte aktuelle CLI-Dry-Run notwendig; die historische Ausgangs-Baseline ist ein separates Release-Gate.


---

## Nachtrag · Direkt validierte Integrationsspur · 31.12.2026

Direkte Push-CI auf integration/reconcile-migration-duplicates ist vollständig grün:

- 373/373 Frontend-Regressionstests, Deno-Typechecks und Auth-Guard-Tests erfolgreich.
- PostgreSQL-17-Parser: 91 Dateien, 91 eindeutige Versionen, 377 Top-Level-Anweisungen.
- Python-Migrations-Ledger-Preflight: 7/7 Unit-Tests bestanden.
- Datierter Offline-Ledger-Abgleich: 67 remote angewendet, 91 lokal, 24 pending.

Der Feature- und Integrationszweig besitzen identische Datei-Bäume (182 Dateien); der Integrationszweig ist die bereinigte, direkt validierte Integrationsspur. PR #1s Merge-Tree bleibt separat blockiert, weil GitHub darin drei byteidentische Dateien aus main zusätzlich einbindet. Keine Zusammenführung nach main und keine Live-Supabase-Aktion wurde ausgeführt.
