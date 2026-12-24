# GlobeNewswire-Dividendenmonitor (interner Newswire-Prüfkanal)

**Stand: 24.12.2026**

## Zweck

Der Monitor ergänzt den SEC-Einreichungsmonitor um einen frei zugänglichen RSS-Kanal für veröffentlichte Dividendenmeldungen. Er liest den GlobeNewswire-Feed „Dividend Reports and Estimates“ und sucht darin ausschließlich nach den 200 aktiven, verifizierten MVP-Aktien.

Der Feed ist eine zusätzliche Hinweisquelle, kein vollständiger Ersatz für Investor-Relations-Websites. Es wird nichts automatisch in den öffentlichen Dividendenkalender übernommen.

## Quelle und Abruf

- Quelle: [GlobeNewswire – Dividend Reports and Estimates (RSS)](https://www.globenewswire.com/RssFeed/subjectcode/12-Dividend%20Reports%20and%20Estimates/feedTitle/GlobeNewswire%20-%20Dividend%20Reports%20and%20Estimates).
- Der RSS-Feed liefert die jeweils letzten 20 Meldungen. Im Live-Test waren es 20 Einträge.
- Der Monitor läuft über den Supabase-Cron-Job `dp-dividend-newswire-monitor-every-five-minutes` alle fünf Minuten.
- Berücksichtigt werden Meldungen der letzten 30 Tage. Der Abruf wird zusätzlich im Worker auf mindestens vier Minuten Abstand begrenzt.
- Es wird nur der Feed und dessen veröffentlichte Beschreibung ausgewertet. Für jeden Treffer bleiben Titel, Veröffentlichungszeit und Original-Link erhalten, damit die Meldung geprüft werden kann.

## Matching zum MVP-Universum

- Die Wertpapierliste wird dynamisch aus den 200 aktiven und exakt verifizierten `sparcero_iex`-Zuordnungen geladen.
- Ein Treffer benötigt eine Dividenden-/Ausschüttungsformulierung und eine exakte Zuordnung über einen Börsen-Ticker wie `NYSE:TICKER` oder `NASDAQ:TICKER`, entweder in einem offiziellen RSS-Stock-Kategorie-Tag oder im Meldungstitel/-text.
- Reine Firmennamenähnlichkeit oder unscharfe Textsuche erzeugen keinen Treffer.
- Derzeit sind für die 200 MVP-Unternehmen keine Unternehmens-Websites in `companies.website` hinterlegt. Deshalb wurde bewusst kein breit angelegter Crawler mit erratenen IR-Adressen gestartet.

## Kandidaten und Veröffentlichung

Treffer werden ausschließlich in `public.dividend_newswire_candidates` gespeichert. Jeder Kandidat enthält unter anderem Wertpapier und Unternehmen, Veröffentlichungszeit, Titel, Original-URL, Match-Methode, Ereignisklasse und einen kurzen Meldungsausschnitt.

Die Ereignisklasse kann `declared`, `increased`, `cut`, `suspended`, `reinstated` oder `other` sein. Der Anfangsstatus lautet immer `review_required`.

Ein Prüfer muss den Originalartikel öffnen und insbesondere Betrag je Aktie, Währung, Häufigkeit, Ex-Tag, Record Date und Zahlungstag getrennt bestätigen. Schätzungen, Fonds-/ETF-Ausschüttungen, Kapitalgewinn-Ausschüttungen und Übersetzungsduplikate dürfen nicht ungeprüft als gewöhnliche Aktiendividenden in den Kalender gelangen.

## Sicherheit und Datenschutz

- Die Tabellen `dividend_newswire_monitor_state` und `dividend_newswire_candidates` haben RLS aktiviert.
- `anon` und `authenticated` besitzen keine Tabellenrechte; nur `service_role` hat Zugriff.
- Die Edge Function `dp-dividend-newswire-monitor` verlangt das serverseitige Worker-Geheimnis aus Supabase Vault. Ein Aufruf ohne Geheimnis wurde mit HTTP 401 getestet.
- Es werden keine Depotpositionen, Brokerdaten oder sonstigen privaten Nutzerdaten verarbeitet.
- Es wird kein kostenpflichtiger Anbieter verwendet.

## Live-Verifikation am 24.12.2026

- Feed-Abruf und Worker-Aufruf mit gültiger Authentifizierung: HTTP 200.
- 20 Feed-Einträge gelesen, 20 innerhalb des 30-Tage-Fensters.
- 0 exakte Treffer für die 200 MVP-Aktien, daher 0 Kandidaten. Das ist ein korrektes leeres Ergebnis und kein Importfehler.
- Aufruf ohne Worker-Geheimnis: HTTP 401 „Nicht autorisiert“.
- Die SQL-Rechteprüfung bestätigt: kein SELECT-Zugriff auf Status- oder Kandidatentabelle für `anon`/ `authenticated`; RLS ist aktiviert.
- Cron-Job ist aktiv und läuft alle fünf Minuten.

## Grenzen

- Der Feed enthält nur die jeweils letzten 20 Einträge und ist nicht auf unsere 200 Aktien beschränkt. Ältere Meldungen können vor einem Abruf aus dem Feed verschwinden.
- Der Feed enthält auch Fonds/ETFs, Schätzungen, nicht zahlungswirksame Ausschüttungen und mehrsprachige Duplikate. Diese müssen vor einem Kalenderimport geprüft werden.
- Ein fehlender Treffer beweist nicht, dass keine Dividendenmeldung existiert. Meldungen auf reinen IR-Webseiten, auf anderen Newswire-Diensten oder außerhalb des RSS-Zeitfensters können fehlen.
- Der Feed ist deshalb nur ein zweiter Hinweis-Kanal neben SEC-Einreichungen und späteren gezielten offiziellen IR-Quellen.
