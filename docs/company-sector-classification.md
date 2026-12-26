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
- `companies.industry` und `company_sic_classifications.sic_description` bewahren die originale englische SEC-Feldbeschreibung `sicDescription` unverändert.
- `industry_de` enthält eine redaktionelle deutsche Anzeigeübersetzung für alle 103 unterschiedlichen SEC-SIC-Beschreibungen. Sie wird sowohl in `company_sic_classifications` als auch in `companies` gespeichert.
- `companies.sector` und `securities.sector` enthalten die daraus abgeleitete grobe Dividendenpilot-Sektorgruppe.
- Die Analyse-API liefert `company.sector`, `company.industry` und `company.industry_de`. Die read-only RPC `search_mvp_securities_with_sector_v2` ergänzt die deutsche Anzeigeübersetzung für verifizierte MVP-Suchtreffer. Die Oberfläche zeigt die deutsche Branche und hält die englische SEC-Originalbezeichnung in der Detailanalyse als Quelleninformation sichtbar.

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

Die Sektorzuordnung erfolgt regelbasiert aus SIC-Code und SIC-Beschreibung. Für breit gefasste oder nicht trennscharfe SEC-Kategorien gibt es gezielte Unternehmenszuordnungen, beispielsweise für Zahlungsnetzwerke, Gesundheitsgeräte, Daten-/Softwareanbieter, Telekommunikation und Energie-Pipelines. Die Branchenbezeichnung bleibt inhaltlich an die SEC-SIC-Beschreibung gebunden. Die deutsche Fassung ist eine verständliche Übersetzung, keine zusätzliche oder präzisere Branchenanalyse.

## Öffentliche Suche und Filter

Die Suchtreffer nutzen `public.search_mvp_securities_with_filters(search_text, sector_filter, industry_filter, result_limit)`. Freitext, Dividendenpilot-Sektor und deutsche SEC-SIC-Branche können einzeln oder kombiniert gefiltert werden. Die Funktion ist `SECURITY DEFINER` mit leerem `search_path`, liest ausschließlich aktive und exakt verifizierte MVP-Zuordnungen und begrenzt `result_limit` serverseitig auf maximal 50.

Die Filteroptionen liefert `public.get_mvp_search_filter_options()`. Sie gibt nur die tatsächlich im verifizierten MVP vorhandenen Kombinationen aus Sektor und deutscher Branchenbezeichnung zurück (derzeit 11 Sektoren und 108 Sektor-Branchen-Kombinationen aus 103 unterschiedlichen Branchen). Beide Funktionen sind read-only und auf öffentliche Unternehmensmetadaten beschränkt. Die Original-SEC-SIC-Tabelle bleibt für anon/authenticated vollständig gesperrt; ihre Daten werden nicht über eine generische Tabellenabfrage exponiert.

Die ältere `search_mvp_securities_with_sector` und `search_mvp_securities_with_sector_v2` bleiben aus Kompatibilitätsgründen erhalten.

## Grenzen und Interpretation

- Die SEC-SIC-Angabe ist eine Klassifikation des registrierten Unternehmens und beschreibt dessen zugeordneten Geschäftstätigkeitsbereich. Bei diversifizierten Konzernen kann sie nicht alle Geschäftssegmente vollständig abbilden.
- Die SIC-Beschreibung ist teilweise bewusst weit gefasst (z. B. „Business Services, NEC“ oder „Miscellaneous Manufacturing Industries“). Die deutsche Übersetzung übernimmt diese Breite transparent und verengt sie nicht künstlich.
- Die Dividendenpilot-Sektorgruppe ist eine lesbare Oberkategorie zur Orientierung, keine Aussage über Umsatzanteile, Bewertung, Qualität oder Anlageeignung.
- Die Daten wurden aus der SEC-Primärquelle übernommen und die Tickerzuordnung automatisiert exakt geprüft. Die eigene Sektorsystematik ist regelbasiert mit Unternehmensausnahmen; sie ist keine unabhängige manuelle Unternehmensanalyse.
- Der Import-Worker `dp-sec-classification-import` ist intern durch den vorhandenen Supabase-Worker-Schlüssel geschützt, arbeitet in Paketen von höchstens zehn Unternehmen und besitzt keinen öffentlichen Tabellenzugriff. Es wurde kein zusätzlicher Zeitplan eingerichtet; SIC-Stammdaten sind keine täglich zu aktualisierenden Kurs- oder Dividendenwerte.

## Reproduzierbarkeit

Die Quelldaten können anhand von `source_url` pro Unternehmen direkt bei der SEC nachgeprüft werden. `mapping_method` dokumentiert die angewandte Dividendenpilot-Systematik. Die Roh-SIC-Daten bleiben getrennt von den abgeleiteten Sektor-/Branchenfeldern, sodass spätere Änderungen an der Zuordnung nachvollziehbar möglich sind.
