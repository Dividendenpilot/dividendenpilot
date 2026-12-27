# Rechtliche Start-Checkliste – Dividendenpilot

Stand: 27. Dezember 2026

Diese Datei ist eine interne Veröffentlichungssperre. Sie ist kein fertiges Rechtsdokument und darf nicht als Impressum oder Datenschutzerklärung veröffentlicht werden. Fehlende Betreiberangaben werden bewusst nicht erfunden.

## Vor öffentlichem Start zwingend klären

### Betreiber und Impressum
- Vollständiger Name des tatsächlichen Betreibers.
- Ladungsfähige Anschrift.
- Kontaktmöglichkeit, insbesondere eine erreichbare E-Mail-Adresse.
- Rechtsform und Registerangaben, falls zutreffend.
- Falls eine Umsatzsteuer-ID oder andere gesetzlich erforderliche Kennung besteht: korrekte Angabe.
- Verantwortlichkeit für redaktionelle Inhalte, sofern die Voraussetzungen greifen.

### Datenschutzhinweise: tatsächliche Datenflüsse dokumentieren
- Hosting und Deployment: Vercel; konkrete Vertrags-/Regionseinstellungen und Protokolldaten prüfen.
- Datenbank und Edge Functions: Supabase-Projekt in EU-Region eu-west-1; Auftragsverarbeitung, Unterauftragnehmer und Logs dokumentieren.
- Frontend-Bibliothek: supabase-js wird derzeit über jsDelivr-CDN geladen; externer Verbindungsaufbau und Alternativen prüfen.
- Depotimport: vollständige CSV bleibt im Browser; nur ISIN und bereinigter Unternehmensname werden zur Zuordnung an Supabase übermittelt. Stückzahlen und Transaktionsdaten bleiben lokal im Browser.
- Lokale Speicherung: Depotpositionen liegen in localStorage. Nutzer müssen verständlich über lokale Speicherung, Löschmöglichkeit und Gerätebindung informiert werden.
- Marktdaten: konkrete Nutzung von SEC, Sparcero/IEX und ggf. Financial Modeling Prep mit übermittelten Symbolen, Abrufarten und Providerbedingungen dokumentieren.
- Keine Analyse-/Werbe-Tracker gefunden; vor Veröffentlichung nach jeder neuen Einbindung erneut prüfen.
- Cookies, lokale Speicherung und externe Ressourcen in der finalen Implementierung prüfen; keine pauschale Aussage „keine Cookies“ verwenden, solange das nicht technisch bestätigt ist.
- Datenaufbewahrung, Serverlogs, Betroffenenrechte und Kontaktweg mit den tatsächlichen Konfigurationen abgleichen.

### Finanzielle Inhalte und Nutzerhinweise
- Keine individuelle Anlageberatung oder Renditegarantie versprechen.
- Rechenmodell, Annahmen und Grenzen an der Stelle der Berechnung erklären.
- Datenquelle, Währung, Zeitstempel bzw. Aktualitätsstatus bei Kursen und Kennzahlen anzeigen.
- Fehlende oder veraltete Daten nicht als 0 oder als scheinbar exakte Kennzahl darstellen.
- REIT-FFO/AFFO nicht mit allgemeinem Gewinn/EPS gleichsetzen.
- Ex-Dividenden- und Zahlungstermine nur bei offizieller Bestätigung als solche bezeichnen.
- Datenanbieter-Lizenz-/Weitergabebedingungen vor öffentlicher Darstellung und Cache-Nutzung prüfen.

## Technische Feststellungen aus dem aktuellen Audit
- Website sendet für Depotabgleich keine vollständige CSV und keine Stückzahlen an die Datenbank.
- Aktuelle Browser-RPCs: Filteroptionen, Stock-Finder v5 und Zuordnung von ISIN/Namen zu verifizierten Wertpapieren.
- Zehn alte Such-/Listen-RPCs wurden für anon/authenticated gesperrt; ihre Service-Role-Berechtigung bleibt erhalten.
- Direkte SELECT-Rechte auf geprüfte RLS-geschützte interne Tabellen bestehen nicht für anon/authenticated.
- Ein Supabase-Sicherheitsreview ist unter supabase/MVP_RPC_SECURITY_REVIEW.md dokumentiert.

## Vor Freigabe vom Betreiber zu liefern
1. Tatsächlicher Betreibername und ladungsfähige Anschrift.
2. Öffentliche Kontakt-E-Mail-Adresse.
3. Bestätigung der Betreiber-/Rechtsform sowie ggf. einschlägiger Register- und Steuerangaben.
4. Entscheidung, ob der private Start zunächst ohne Nutzerkonten, Tracking und Werbung erfolgt.
5. Echte, unveränderte Broker-CSV-Beispiele für die finale Importabnahme (persönliche IDs/Bankdaten vorher schwärzen, aber nicht die für Parsertests benötigten Spalten/Bezeichnungen).
6. Freigabe der endgültigen rechtlichen Texte und des Veröffentlichungsstands.

Die rechtlichen Dokumente müssen vor öffentlichem Start vervollständigt und geprüft werden. Der Januar-MVP kann technisch vorbereitet werden, aber nicht mit erfundenen Pflichtangaben live gehen.
