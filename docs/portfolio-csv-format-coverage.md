# Broker-CSV-Formate: geprüfte Importabdeckung

**Interne Entwicklungsnotiz – 27.12.2026**  
Die Tests verwenden repräsentative Export-Header und Beispielbuchungen. Sie ersetzen keinen Importtest mit einer echten, vom Nutzer anonymisierten Exportdatei.

## Trade Republic

Der aktuelle Transaktionsexport verwendet eine englische 23-Spalten-Kopfzeile, unter anderem:

- `date`, `category`, `type`
- `name`, `symbol` (bei Aktien/Wertpapieren die ISIN)
- `shares`, `price`, `amount`, `fee`, `tax`, `currency`
- `transaction_id`

Für Aktienkäufe steht `category=TRADING` und `type=BUY`; Verkäufe verwenden `type=SELL` und können bereits eine negative Stückzahl in `shares` enthalten. Sonstige Bewegungen kommen unter anderem als `CASH` / `DIVIDEND` oder `CORPORATE_ACTION`.

Der Importer:
- leitet Kauf/Verkauf aus `category` und `type` ab;
- verwendet die ISIN in `symbol` für die Wertpapierzuordnung;
- setzt das Vorzeichen anhand des Buchungstyps, sodass ein negativer Verkaufswert nicht doppelt negiert wird;
- ignoriert Cash-Dividenden für die Stückzahlberechnung; sie sind keine Kauf-/Verkaufsbuchungen.
- importiert `DELIVERY/FREE_RECEIPT` als positiven Bestandszugang. Das ursprüngliche Kaufdatum und der Anschaffungswert des übertragenen Bestands sind in dieser Buchung nicht enthalten; der Import weist deshalb ausdrücklich auf diese fehlenden historischen Angaben hin.
- andere `DELIVERY`-Typen werden getrennt gezählt und mit einem eigenen Hinweis zur manuellen Bestandsprüfung angezeigt. Die recherchierten Exportbeispiele belegen `FREE_RECEIPT`, aber keinen ausreichend verlässlichen separaten Ausbuchungstyp `FREE_DELIVERY`; deshalb wird für unbekannte Typen kein Vorzeichen geraten.
- lässt andere Kapitalmaßnahmen wie `CORPORATE_ACTION/SPLIT`, `SPIN_OFF` oder Umtausch unverrechnet und zeigt eine Bestandswarnung. Die Stückzahl kann deshalb ohne manuelle Korrektur abweichen.

Quellenhinweis: Trade Republic beschreibt den CSV-Spaltenaufbau nicht öffentlich als technisches Schema. Die getestete 23-Spalten-Struktur basiert daher auf jüngeren unabhängigen Dokumentationen und dort wiedergegebenen Exportbeispielen; die Importfunktion sollte mit einem echten, anonymisierten Nutzerexport gegengeprüft werden:
- [SmartKontoauszug: Trade-Republic-CSV-Export, 6. Dezember 2026](https://smartkontoauszug.de/blog/trade-republic-csv-export)
- [Trade Checker: CSV-Export-Schema und Beispiel, Stand November 2026](https://trade-checker.de/de/ratgeber/trade-republic-csv-export)

## Scalable Capital

Der derzeit dokumentierte manuelle CSV-Export für Broker-Transaktionen ist im offiziellen Hilfe-Center für PRIME+ beschrieben:
- [Scalable Capital: Transaktionen als CSV exportieren](https://help.scalable.capital/kontoverwaltung-f3197dc7/kann-ich-informationen-zu-meinen-transaktionen-exportier-4c3e0a38)

Ein verbreitetes Exportformat verwendet die Spalten `date`, `time`, `status`, `reference`, `description`, `assetType`, `type`, `isin`, `shares`, `price`, `amount`, `fee`, `tax`, `currency`. Das aktuelle Parser-Design erkennt die case-insensitive Header, Semikolon-Trennung, deutsche Dezimalkommas, die Statuswerte `Executed` / `Ausgeführt`, den Asset-Typ `Security` / `Wertpapier` und die Buchungstypen Buy / Sell.

Der Test nutzt ein repräsentatives Beispiel aus dem [Portfolio-Performance-Forum, 24. Oktober 2024](https://forum.portfolio-performance.info/t/csv-import-von-scalable-capital/30113) und prüft zusätzlich die dort bekannte Buchungsart `Savings plan`. Der Parser behandelt Sparplanausführungen wie Käufe. Wegen des älteren Datums ist der tatsächliche aktuelle Scalable-Export noch mit einer anonymisierten Originaldatei zu bestätigen.

## Noch offener Realdatei-Test

Vor einem breiten Launch sollte je eine echte, vollständig exportierte und anonymisierte CSV von Trade Republic und Scalable Capital getestet werden. Dabei Kontonummern, Namen, IBANs, Referenztexte und IDs entfernen, aber Header, Delimiter, Zahlendarstellung, Typwerte und die ISINs unverändert lassen. Die Tests dürfen keine echten Depotdaten in Supabase oder in GitHub-Fixtures ablegen.
