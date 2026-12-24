# Sektor- und Branchenklassifikation auf SEC-SIC-Basis

**Stand: 24.12.2026**

## Umfang und Primärquelle

- Umfang: alle 200 aktiven, exakt verifizierten MVP-Wertpapiere von Sparcero IEX.
- Primärquelle: SEC EDGAR Submissions API, je Unternehmen unter `https://data.sec.gov/submissions/CIK##########.json`.
- Verwendete SEC-Felder: `cik`, `name`, `entityType`, `sic`, `sicDescription`, `tickers` und `exchanges`.
- Die SIC-Zuordnung wurde gegen die im SEC-Datensatz zurückgegebenen Ticker geprüft. Ergebnis: 200/200 Ticker bestätigt, 200/200 SIC-Codes und Beschreibungen vorhanden, 0 Ticker-Abweichungen, 0 Importfehler.
- Insgesamt sind 103 unterschiedliche SIC-Codes in den 200 MVP-Unternehmen vertreten.

Offizielle SEC-Dokumentation: [EDGAR Application Programming Interfaces](https://www.sec.gov/search-filings/edgar-application-programming-interfaces). Die SEC beschreibt dort die Submissions-API und den Abruf je CIK. Der konkrete Datensatz wird im Projekt mit seiner direkten SEC-Quelle gespeichert.

## Speicherung und Verwendung

- Die Originalwerte werden in `public.company_sic_classifications` gespeichert: SEC-CIK, interner MVP-Ticker, SEC-Rechtsname, SIC-Code, originale SIC-Beschreibung, SEC-Ticker-/Börsenlisten, Quell-URL und Abrufzeitpunkt.
- Die Tabelle hat RLS aktiviert. Anon- und Authenticated-Rollen besitzen keine Tabellenrechte; der Zugriff ist auf `service_role` beschränkt.
- `companies.industry` enthält die originale SEC-Feldbeschreibung `sicDescription`.
- `companies.sector` und `securities.sector` enthalten die daraus abgeleitete grobe Dividendenpilot-Sektorgruppe.
- Die Analyse-API liefert `company.sector` und `company.industry` bereits aus `companies`. Die read-only RPC `search_mvp_securities_with_sector` gibt beide Felder zusätzlich für verifizierte MVP-Suchtreffer zurück; Suchtreffer und Detailanalyse zeigen Sektor/Branche mit Hinweis auf SEC-SIC und die eigene Taxonomie.

## Dividendenpilot-Sektorsystematik

Die elf Gruppen sind eine eigene, vereinfachte Produktklassifikation. Sie sind **keine GICS-Klassifikation** und werden nicht als offizielle Branchenbewertung dargestellt.

| Dividendenpilot-Sektor | Unternehmen |
|---|---:|
| Basiskonsumgüter | 23 |
| Energie | 10 |
| Finanzen | 36 |
| Gesundheitswesen | 19 |
| Immobilien | 14 |
| Industrie | 29 |
| Kommunikationsdienste | 4 |
| Rohstoffe | 14 |
| Technologie | 17 |
| Versorger | 20 |
| Zyklischer Konsum | 14 |
| **Gesamt** | **200** |

Die Sektorzuordnung erfolgt regelbasiert aus SIC-Code und SIC-Beschreibung. Für breit gefasste oder nicht trennscharfe SEC-Kategorien gibt es gezielte Unternehmenszuordnungen, beispielsweise für Zahlungsnetzwerke, Gesundheitsgeräte, Daten-/Softwareanbieter, Telekommunikation und Energie-Pipelines. Die Branchenbezeichnung bleibt dabei unverändert die SEC-SIC-Beschreibung; sie wird nicht durch einen selbst erfundenen detaillierten Branchenbegriff ersetzt.

## Öffentliche Suchanzeige

Die Suchtreffer nutzen `public.search_mvp_securities_with_sector(search_text, result_limit)`. Die Funktion ist `SECURITY DEFINER` mit leerem `search_path`, liest ausschließlich aktive und exakt verifizierte MVP-Zuordnungen und begrenzt `result_limit` serverseitig auf maximal 50. Die zurückgegebenen Sektor-/Branchenfelder sind öffentliche Unternehmensmetadaten. Die Original-SEC-SIC-Tabelle bleibt für anon/authenticated vollständig gesperrt; ihre Daten werden nicht über eine generische Tabellenabfrage exponiert.

## Grenzen und Interpretation

- Die SEC-SIC-Angabe ist eine Klassifikation des registrierten Unternehmens und beschreibt dessen zugeordneten Geschäftstätigkeitsbereich. Bei diversifizierten Konzernen kann sie nicht alle Geschäftssegmente vollständig abbilden.
- Die SIC-Beschreibung ist teilweise bewusst weit gefasst (z. B. „Business Services, NEC“ oder „Miscellaneous Manufacturing Industries“). Die Anzeige übernimmt diese Breite transparent.
- Die Dividendenpilot-Sektorgruppe ist eine lesbare Oberkategorie zur Orientierung, keine Aussage über Umsatzanteile, Bewertung, Qualität oder Anlageeignung.
- Die Daten wurden aus der SEC-Primärquelle übernommen und die Tickerzuordnung automatisiert exakt geprüft. Die eigene Sektorsystematik ist regelbasiert mit Unternehmensausnahmen; sie ist keine unabhängige manuelle Unternehmensanalyse.
- Der Import-Worker `dp-sec-classification-import` ist intern durch den vorhandenen Supabase-Worker-Schlüssel geschützt, arbeitet in Paketen von höchstens zehn Unternehmen und besitzt keinen öffentlichen Tabellenzugriff. Es wurde kein zusätzlicher Zeitplan eingerichtet; SIC-Stammdaten sind keine täglich zu aktualisierenden Kurs- oder Dividendenwerte.

## Reproduzierbarkeit

Die Quelldaten können anhand von `source_url` pro Unternehmen direkt bei der SEC nachgeprüft werden. `mapping_method` dokumentiert die angewandte Dividendenpilot-Systematik. Die Roh-SIC-Daten bleiben getrennt von den abgeleiteten Sektor-/Branchenfeldern, sodass spätere Änderungen an der Zuordnung nachvollziehbar möglich sind.
