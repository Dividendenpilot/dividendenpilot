# SEC-Dividendenmonitor (interner Meldungsmonitor)

**Stand: 24.12.2026**

## Zweck

Der Monitor durchsucht regelmäßig neue SEC-Einreichungen der 200 aktiven, verifizierten MVP-Unternehmen nach möglichen Dividendenmeldungen. Er soll neue Erklärungen, Erhöhungen, Kürzungen, Aussetzungen und Wiederaufnahmen früh sichtbar machen.

Der Monitor ist eine **Hinweis- und Prüfstufe**, kein automatischer Datenimport. Ein Treffer wird ausschließlich in `sec_dividend_filing_candidates` gespeichert. Er wird nicht automatisch in `company_dividend_announcements` übernommen und erscheint dadurch auch nicht ungeprüft im öffentlichen Kalender.

## Abdeckung und Ablauf

- Die 200 MVP-Unternehmen besitzen jeweils eine SEC-CIK; es werden nur Unternehmen mit aktiver, verifizierter Sparcero-IEX-Zuordnung eingereiht.
- Überwacht werden SEC-Formulare `8-K`, `8-K/A`, `6-K` und `6-K/A`.
- Die erste Prüfung betrachtet die jüngsten 30 Tage. Folgeprüfungen verwenden einen dreitägigen Überlappungszeitraum, damit Meldungen um den Scan-Zeitpunkt herum nicht verloren gehen.
- Der Worker verarbeitet höchstens zehn Unternehmen pro Aufruf. Der Cron-Job wird minütlich aufgerufen; nach erfolgreichem Scan wird das Unternehmen für 24 Stunden zurückgestellt.
- SEC-Anfragen erfolgen nacheinander mit Wartezeit und einem beschreibenden User-Agent. Dadurch bleibt die Umsetzung deutlich unter dem SEC-Fair-Access-Limit von zehn Anfragen pro Sekunde.
- Je Einreichung wird zuerst das Archivverzeichnis `index.json` gelesen. Geeignete Exhibit-99-Dokumente werden bevorzugt; wenn der Index nicht verfügbar ist, wird das Hauptdokument als Fallback geprüft.

## Ereignisklassifikation

Der aktuelle Heuristikfilter sucht nach klaren Formulierungen für:

- `declared`: erklärte oder angekündigte Dividende.
- `increased`: erhöhte Ausschüttung.
- `cut`: gekürzte Ausschüttung.
- `suspended`: ausgesetzte oder pausierte Ausschüttung.
- `reinstated`: wieder aufgenommene Ausschüttung.
- `other`: möglicher Hinweis ohne ausreichend klare Ereignisformulierung.

Erklärungen und Erhöhungen benötigen zusätzlich einen benachbarten Betrag oder Record-/Zahlungstermin. Kürzungen, Aussetzungen und Wiederaufnahmen können auch ohne neu genannten Betrag als Warnhinweis gespeichert werden. Die Fundstelle speichert Filing-Datum, SEC-Accession, Formular, Dokument-URL, Match-Begriffe und einen begrenzten Textausschnitt.

## Prüfung statt automatischer Veröffentlichung

Alle neu erkannten Kandidaten beginnen mit `review_required`. Ein Prüfer muss Originalmeldung und Kontext öffnen und Betrag, Währung, Ankündigungsdatum, Ex-Tag, Record Date und Zahltermin getrennt verifizieren. Nur nach dieser Prüfung darf ein vollständiger Datensatz in den öffentlichen Dividendenkalender übernommen werden.

Bekannte Testfälle vom 24.12.2026:

- **FMC**: SEC-Anlage vom 22.12.2026 meldete die sofortige Aussetzung der Quartalsdividende. Der Sachverhalt wurde manuell verifiziert und als `confirmed` markiert. Es wird kein neuer Zahlungstermin erfunden.
- **Deere (DE)**: Die SEC-Anlage enthielt die bereits separat verifizierte Erklärung über 1,70 USD je Aktie mit Zahlung am 08.02.2027. Der Kandidat ist als `increased` klassifiziert und als `imported` markiert, weil dieser Termin bereits im offiziellen Kalender steht.
- **HP Inc. (HPQ)**: SEC-Exhibit vom 24.11.2026 bestätigt eine erhöhte Quartalsdividende von 0,31 USD je Aktie, Record Date 09.12.2026 und Zahlung 06.01.2027. Manuell geprüft und importiert; der Ex-Tag ist in der Quelle nicht ausdrücklich genannt.
- **Keurig Dr Pepper (KDP)**: SEC-Exhibit vom 09.12.2026 bestätigt 0,23 USD je Aktie, Record Date 04.01.2027 und Zahlung 15.01.2027. Manuell geprüft und importiert; der Ex-Tag ist nicht ausdrücklich genannt.
- **Broadcom (AVGO)**: SEC-Exhibit vom 09.12.2026 bestätigt die um 11 % erhöhte Quartalsdividende von 0,72 USD je Aktie, Record Date 21.12.2026 und Zahlung 31.12.2026. Manuell geprüft und importiert; der Ex-Tag ist nicht ausdrücklich genannt.
- **Eli Lilly (LLY)**: SEC-8-K vom 07.12.2026 bestätigt eine Erhöhung um 15 % auf 1,99 USD je Aktie, Record Date 12.02.2027 und Zahlung 10.03.2027. Der Datensatz war bereits im Kalender vorhanden; der Kandidat wurde als `imported` abgeglichen.
- **Philip Morris (PM)**: SEC-8-K vom 10.12.2026 bestätigt 1,60 USD je Aktie. Der Zahlungstermin 20.01.2027 und Record Date 24.12.2026 waren bereits im Kalender vorhanden; der Kandidat wurde als `imported` abgeglichen.
- Zwei **GPC**-Investor-Day-Treffer waren allgemeine Strategie-/Kapitalallokationstexte, keine konkrete Erklärung oder Änderung einer laufenden Dividende. Sie sind als Fehlalarme `dismissed` markiert. Ein weiterer GPC-Treffer beschreibt eine erwartete jährliche Dividendenpolitik von etwa 60 Mio. USD, jedoch ohne konkrete Einzelerklärung oder Zahlungstermin; er bleibt als `other` zur Prüfung markiert. **Oracle (ORCL)**: SEC-Exhibit vom 14.12.2026 bestätigt 0,50 USD je Aktie, Record Date 08.01.2027 und Zahlung 25.01.2027. Manuell geprüft und importiert; der Ex-Tag ist nicht ausdrücklich genannt.

Zum letzten Prüfstand umfasst die Kandidatentabelle 11 Treffer: 7 `imported`, 1 `confirmed`, 3 `dismissed` und 0 `review_required`. Die offene Erstprüfung ist damit vollständig abgearbeitet; neue Funde starten weiterhin als `review_required`.

## Sicherheit und Datenschutz

- Die beiden Monitor-Tabellen haben RLS aktiviert und keinerlei Tabellenzugriff für `anon` oder `authenticated`.
- Nur `service_role` kann die Tabellen lesen und schreiben. Die Claim-RPC ist ausschließlich für `service_role` ausführbar.
- Der Edge Worker verlangt das vorhandene serverseitige Worker-Geheimnis aus Supabase Vault (`x-worker-secret`). Ohne Geheimnis wurde HTTP 401 getestet.
- Der Monitor hat keinen Zugriff auf private Depotdaten. Er speichert nur öffentliche SEC-Fundstellen und Prüfinformationen.
- Es wird kein kostenpflichtiger Anbieter verwendet.

## Grenzen

- Der SEC-Monitor erfasst nur entsprechende SEC-Einreichungen. Dividendenmeldungen, die ein Unternehmen ausschließlich auf seiner Investor-Relations-Website veröffentlicht und nicht als 8-K/6-K einreicht, können fehlen. Für vollständige Abdeckung bleibt eine ergänzende Prüfung von Unternehmens-IR-Kanälen notwendig.
- SEC-Meldungstexte und Präsentationen können Dividendenaussagen in Strategie- oder Kontextfolien enthalten. Heuristische Treffer sind daher nicht automatisch wahr; falsche Treffer müssen verworfen werden.
- Ein fehlender Kandidat beweist nicht, dass keine Dividende erklärt wurde. Die Prüfung umfasst die jüngsten SEC-Einreichungen und maximal acht passende 8-K-/6-K-Einreichungen je Lauf.
- Bei teilweise fehlgeschlagenen Dokumentabrufen wird nach einer Stunde erneut geprüft; vollständige Scans laufen im 24-Stunden-Rhythmus.
- Die SEC-Submissions-Datei ist ein Dokumentenindex. Betrag und Datum eines individuellen Dividendenanspruchs müssen immer aus der Primärmeldung geprüft werden.

## Aktueller technischer Stand

- Migration: `20261224090748_add_sec_dividend_filing_monitor`.
- Ereignistypen-Migration: `20261224091306_classify_dividend_filing_candidate_event_types`.
- Edge Function: `dp-sec-dividend-monitor-worker`, Version 4 deployed.
- Cron: `dp-sec-dividend-filing-monitor-every-minute`, aktiv.
- Erster Test der Worker-Authentifizierung: gültiges Geheimnis → HTTP 200; fehlendes Geheimnis → HTTP 401.
- Live-Test FMC: 8-K vom 22.12.2026 gefunden und als Aussetzung abgelegt.
- Preview-/Hauptwebsite: Der Monitor ist derzeit backend-only und nicht Teil der öffentlichen Website-Oberfläche.
