# SEC Share-Count-Fakten – Importvorbereitung

**Status:** Whitelist-Erweiterung im Feature-Branch vorbereitet. Die Edge Function wurde nicht deployed; es wurden keine Backfill-Jobs oder Datenbankänderungen gestartet.

## Warum diese Erweiterung nötig ist

Der bestehende SEC CompanyFacts-Importer speichert bereits Gewinn-, EPS-, Cashflow- und Investitionsausgaben-Fakten. Er hat die standardisierten Share-Count-Konzepte bisher aber nicht in seiner Whitelist. Deshalb waren in der aktuellen `company_facts`-Tabelle keine passenden Aktienanzahl-Datensätze der 200 MVP-Unternehmen zu finden.

## Ergänzte Konzepte

| Taxonomie | SEC-Fact-Tag | Aussage | Zeitraumtyp |
|---|---|---|---|
| `dei` | `EntityCommonStockSharesOutstanding` | Ausgewiesene Stammaktien im Cover-Page-Kontext | Instant |
| `us-gaap` | `CommonStockSharesOutstanding` | Ausgewiesene Stammaktien laut Bilanz | Instant |
| `us-gaap` | `SharesOutstanding` | Ergänzender/älterer Standard-Tag für ausstehende Aktien | Instant, sofern so im Filing erfasst |
| `us-gaap` | `WeightedAverageNumberOfSharesOutstandingBasic` | Gewichteter durchschnittlicher Aktienbestand, unverwässert | Duration |
| `us-gaap` | `WeightedAverageNumberOfDilutedSharesOutstanding` | Gewichteter durchschnittlicher Aktienbestand, verwässert | Duration |

Der Importpfad speichert Taxonomie, Fact-Tag, Einheit, Start-/Enddatum, Formular, Filing-Datum und Accession Number. Instant-Fakten behalten `period_start = NULL`; Duration-Fakten behalten ihr Perioden-Startdatum.

## Durchleitung in die Unternehmensanalyse vorbereitet

Die Analyse-Edge-Function fragt künftig (nach Deployment) zusätzlich die relevanten Rohfakten für Cashflow, CAPEX, Aktienanzahl, liquide Mittel und ausgewählte Schulden-Tags aus `company_facts` ab. Die Antwort stellt diese unter `valuation_facts` mit Taxonomie, Fact-Tag, Einheit, Start-/Enddatum, Wert, Formular, Filing-Datum und Accession Number bereit.

Diese Durchleitung ist bewusst **keine DCF-Berechnung**. Die Frontend-Logik muss zunächst aktuelle und passende Perioden, gleiche Währung, plausiblen FCF-Verlauf, Aktienklassen und eine geeignete Aktienanzahl auswählen. Nicht zusammenpassende Facts dürfen nicht zu einem Wert je Aktie kombiniert werden.

## Daten- und Modellgrenzen

- Die SEC CompanyFacts API aggregiert Standard-Taxonomie-Fakten, die für das gesamte berichtende Unternehmen gelten. Segment-/klassenbezogene Dimensionen und unternehmensspezifische Erweiterungen sind nicht als vollständiger Kontext im CompanyFacts-Endpunkt enthalten. Die API selbst beschreibt diese Grenze ausdrücklich. Quelle: [SEC – EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces).
- Die SEC beschreibt `dei:EntityCommonStockSharesOutstanding` und `us-gaap:CommonStockSharesOutstanding` als unterschiedliche, aber miteinander zu vergleichende Fakten für Cover Page und Bilanz. Die SEC warnt zugleich vor falscher Skalierung und falscher Tag-Zuordnung. Quelle: [SEC – Share-Count-Tagging-Hinweis](https://www.sec.gov/newsroom/whats-new/osd-announcement-2210-dqreminder-entitycommonstocksharesoutstanding).
- Die SEC XBRL-Anleitung dokumentiert den Cover-Page-Fact und erläutert, dass bei mehreren Aktienklassen dimensionierte Kontexte erforderlich sein können. Quelle: [SEC – EDGAR XBRL Guide, November 2026](https://www.sec.gov/files/edgar/filer-information/specifications/xbrl-guide-2026-11-20.pdf).
- Instant-Aktienzahlen sind nicht dasselbe wie gewichtete durchschnittliche Aktien während eines Geschäftsjahres. Für eine Bewertung je Aktie muss die Modelllogik die fachlich passende Kennzahl, Währung, Periode, Filing-Aktualität und den konkreten Wertpapier-/Aktienklassenbezug prüfen.
- Der Import allein macht keinen DCF-Wert korrekt. Vor Nutzung müssen Faktenabdeckung, Einheiten (insbesondere `shares`), Ausreißer, Aktiensplits, Aktienklassen und Berichtsperioden für jeden Titel geprüft werden.
- Die aktuelle `company_facts`-Tabelle speichert keine eigenen XBRL-Dimensionsspalten. Der SEC CompanyFacts-Endpunkt liefert nur für das ganze berichtende Unternehmen geltende Fakten; dimensionierte Segment- oder Klassen-Fakten werden nicht als Entity-wide Fact bereitgestellt. Ein späterer Import von vollständigen Filing-Instanzen mit Dimensionskontext würde einen gesonderten Datenmodell- und Migrationsentwurf benötigen.

## Geplanter sicherer Rollout

1. Whitelist-Erweiterung in GitHub reviewen und durch Regressionstests absichern.
2. Separat die in den 200 MVP-Unternehmen tatsächlich gelieferten Tags und Einheiten nach einem genehmigten Backfill zählen.
3. Für eine Stichprobe (z. B. AAPL, MSFT, CAT, JPM und Unternehmen mit mehreren Aktienklassen) Werte und Stichtage gegen die Original-Filings prüfen.
4. Erst danach eine definierte Auswahl an Instant-/Duration-Fakten in einer Bewertungslogik nutzen.
5. Live-Deployment der Edge Function und Backfill aller 200 Unternehmen nur nach gesonderter Freigabe. Kein `db push`, keine Schemaänderung und keine Migration ist für die vorbereitete Whitelist-Erweiterung erforderlich.

## Technische Auswirkung

Die Erweiterung ändert ausschließlich die Whitelist des bestehenden Importers. Die vorhandene generische Speicherung und Upsert-Struktur bleibt unverändert. Damit werden neue Facts bei einem zukünftigen, genehmigten SEC-Reimport zusätzlich eingelesen. Bereits importierte historische Fakten werden nicht automatisch nachgeladen, nur weil die Funktion im Repository geändert wird.
