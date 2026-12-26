# Dividendenpilot – Einsteiger-Erlebnis

**Stand:** 25. Dezember 2026  
**Ziel:** Neue Besucher sollen ohne Registrierung, Vorwissen oder direkten Kaufdruck verstehen, wie sie den Rechner, die Unternehmenssuche und den Dividendenkalender nutzen können.

## Leitlinien

- Fachbegriffe werden dort erklärt, wo sie zum ersten Mal für eine Entscheidung relevant werden.
- Rechenannahmen werden ausdrücklich als Annahmen bezeichnet; geschätzte Beträge dürfen nicht wie tatsächlich erhaltene Dividenden aussehen.
- Fehlende oder unvollständige Daten werden nicht als Nullwert oder als bestätigte Eigenschaft des Unternehmens dargestellt.
- Die Grenzen des aktuellen 200-Aktien-Startuniversums und des noch nicht vollständigen Dividendenkalenders werden sichtbar genannt.
- Persönliche Depotdaten bleiben lokal im Browser. Es gibt keine Konten oder Cloud-Synchronisierung.
- Einsteiger erhalten einen klaren ersten Schritt, ohne erfahrene Nutzer durch einen verpflichtenden Assistenten oder zusätzliche Klicks auszubremsen.

## Umgesetzte Einstiegsführung

### 1. Drei Schritte direkt nach dem Hero

1. **Ein Ziel ausprobieren:** Einstieg über den Dividendenrechner und dessen Beispielwerte.
2. **Ein Unternehmen verstehen:** Suche nach Name oder Ticker; nicht nur auf Rendite, sondern auch auf Gewinn, Cashflow und Datenqualität achten.
3. **Termine im Blick behalten:** Bestätigte Zahlungstage prüfen und bei Bedarf den persönlichen Kalender über CSV oder manuelle Eingabe einrichten.

Die drei Karten sind direkt mit den jeweiligen Website-Bereichen verknüpft. Es ist kein Login erforderlich.

### 2. Rechner ohne Fachwissen

- Depotvermögen wird vom Betrag der bisherigen Einzahlungen unterschieden.
- Die angenommene Dividendenrendite enthält ein einfaches Euro-Beispiel und den Hinweis, dass Zahlungen nicht garantiert sind.
- Sparrate und Bruttoziel werden verständlich erläutert.
- Gesamtrendite und Steuerannahme werden ausdrücklich als Modellannahmen bezeichnet.
- Die Ergebnisdarstellung spricht von einer **geschätzten Brutto-Ausschüttung**, nicht von einer tatsächlich erhaltenen Dividende.
- Ein ausklappbarer Erklärbereich trennt Brutto, Netto, Zielkapital und modellierten Weg zum Ziel.
- Die Modellgrenzen nennen ausdrücklich die konstante Dividendenrendite, mögliche Kurs- und Ausschüttungsänderungen, Steuern, Gebühren und nicht berücksichtigte Faktoren.
- Das Beispiel unterscheidet Dividendenrendite von Gesamtrendite: Kurssteigerungen zählen zur Gesamtrendite, erhöhen aber nicht automatisch die Ausschüttungsquote.
- Die Steuerannahme von 26,375 % wird als 25 % Kapitalertragsteuer plus 5,5 % Solidaritätszuschlag auf diese Steuer erklärt, ohne Kirchensteuer. Der Sparer-Pauschbetrag beträgt derzeit 1.000 € bzw. 2.000 € bei Zusammenveranlagung; er wird im Rechner nicht automatisch abgezogen. Freistellungsauftrag, Quellensteuer, Vorabpauschale, Verlustverrechnung und persönliche Faktoren sind ebenfalls nicht enthalten.
- Ein Knopf stellt die ursprünglichen Beispielwerte wieder her: 62.000 € Depotwert, 4,5 % Dividendenrendite, 2.000 € monatliche Sparrate, 2.000 € monatliches Bruttoziel, 6 % angenommene Gesamtrendite und 26,375 % vereinfachte Steuerannahme. Diese Zahlen sind ein veränderbares Beispielszenario und keine Empfehlung oder Prognose.
- Die Modellrechnung weist ausdrücklich darauf hin, dass auch die Dividendenrendite konstant angenommen wird und tatsächliche Kurse und Ausschüttungen steigen oder fallen können.

### 3. Unternehmenssuche als lernbarer Einstieg

- Die Oberfläche benennt das Startuniversum transparent als derzeit 200 überwiegend US-amerikanische Aktien.
- Wenn eine Suche keine Treffer liefert, nennt die Oberfläche konkrete nächste Schritte: Schreibweise prüfen, kürzeren Begriff nutzen oder eine Beispielsuche anklicken.
- Drei Ein-Klick-Beispielsuchen (Microsoft, VICI und Coca-Cola) senken die Einstiegshürde.
- Beispielsuchen setzen alte Filter und die Sortierung zurück, damit ein früherer Suchzustand nicht zu unerwarteten leeren Ergebnissen führt.
- Rendite und KGV werden in Alltagssprache erklärt, einschließlich des Risikos einer optisch hohen Rendite nach einem Kursrückgang.
- Es wird erklärt, warum ein KGV bei negativen Gewinnen oder unpassenden Daten fehlen kann.
- Ein fehlender Wert wird nicht als 0 % ausgegeben.

### 4. Kalenderabdeckung

- Offiziell angekündigte Zahlungstermine werden von geschätzten oder nicht bestätigten Daten getrennt.
- Die Oberfläche erklärt ausdrücklich, dass der Kalender noch nicht alle 200 Unternehmen abdeckt.
- Ein leerer Kalendertag wird nicht als Null-Dividende oder als fehlender Anspruch missverstanden.

### 5. Persönlicher Depotimport

- Der CSV-Ablauf ist als Vorschau- und Bestätigungsprozess erklärt: Broker wählen, CSV lokal analysieren, Zuordnungen prüfen, erst danach Portfolio übernehmen.
- Trade Republic: Profil → Kontoauszüge → Transaktionsexport; Zeitraum seit Kontoeröffnung wählen und CSV erstellen/teilen. Der normale Kontoauszug ist ein PDF und nicht die Importdatei.
- Scalable Capital: manueller CSV-Export ist laut Anbieter für PRIME+ verfügbar. Die Oberfläche verweist auf den Bereich Transaktionen in App/Web, ohne eine dauerhaft feste Menüfolge zu versprechen, da Scalable die Navigation ändern kann.
- Der Text benennt klar, dass die CSV nicht an den Server übertragen wird.
- Eine manuelle Bestandskorrektur wird als Alternative zum CSV-Import erklärt.
- Vor jeder erneuten CSV-Analyse wird eine vorhandene Vorschau ausgeblendet und die Bestätigung deaktiviert.
- Läuft eine CSV-Analyse und ändert sich während des Datei-Lesens die CSV-Datei oder der Broker, wird der alte Analyseauftrag mit einer Request-ID ungültig. Eine verspätete Antwort kann keine Vorschau mehr erzeugen.
- Ändert sich die ausgewählte Backup-Datei während des Lesens, wird der alte Prüfauftrag ebenfalls ungültig. Alte Vorschauen werden vor einer neuen Backup-Prüfung ausgeblendet.
- CSV-Übernahme und Backup-Wiederherstellung entwerten jeweils die noch offene Vorschau des anderen Importwegs – und zwar erst nach erfolgreichem lokalem Speichern. Ein fehlgeschlagener Speichervorgang nimmt dem Nutzer daher nicht seine bisherige Vorschau.
- Beim Löschen des lokalen Portfolios werden laufende CSV- und Backup-Prüfungen ebenfalls ungültig.
- Das Portfolio bleibt auf genau diesem Gerät und in diesem Browser. Gelöschte Browser-/Website-Daten können es entfernen; deshalb erinnert die Oberfläche an regelmäßige Backups.
- Backups bleiben lokal; vor dem Teilen oder Speichern außerhalb des eigenen Geräts wird auf die fehlende Verschlüsselung hingewiesen.

### 6. Begriffe in der Analyse

Die globale Methodiksektion erklärt Dividende, Ex-Tag, Zahltag, TTM, annualisierte laufende Rate, EPS, KGV, FFO, AFFO und die SEC als Quelle veröffentlichter US-Unternehmensberichte. In der Unternehmensanalyse steht zusätzlich ein kontextnaher Erklärbereich für TTM, annualisierte Rate, Berichtsperioden, Datenstatus und branchenspezifische Kennzahlen bereit.

## Regressionstests und Abnahmekriterien

Die automatisierten Tests liegen in:

- `tests/beginner-experience.test.mjs`: 28 Regressionstests für Einstiegsführung, Beispielwerte, Begriffe, Kalendergrenzen, CSV-/Depotinformationen, Beispielsuche, Filter-Reset, Datenqualitätskarten, lokale Speicherung und Tastaturnavigation.
- `tests/portfolio-import.test.mjs`: 41 Tests und zusätzliche Prüfungen, dass veraltete oder laufende CSV-/Backup-Vorschauen vor einer Bestätigung zuverlässig ungültig werden und beide Importwege nach erfolgreichem Speichern einander entwerten.
- `tests/navigation-integrity.test.mjs`: eindeutige HTML-IDs und vorhandene interne Navigationsziele.
- `tests/market-data-attribution.test.mjs`: Quellenhinweise für Kursdaten.

Manuelle Browser-Klick-/Touch-Tests auf einem frei zugänglichen Preview und echte Broker-CSV-Tests bleiben zusätzliche Release-Abnahmeschritte. Die automatisierten Regressionstests ersetzen diese Prüfungen nicht.

## Bewusste Grenzen

Die Erklärungen sind allgemeine Produktinformation, keine persönliche Anlage-, Steuer- oder Rechtsberatung. Eine gut lesbare Oberfläche behebt keine Lücken in der zugrunde liegenden Datenabdeckung und ersetzt keine Anbieter-/Börsenlizenz. Die konkreten Betreiberbedingungen für den US-IEX-Feed sind in `docs/market-data-provider-selection.md` dokumentiert.


## Steuerliche Einordnung der Beispielannahme

Die Erklärung zur voreingestellten Steuerannahme wurde gegen die amtlichen gesetzlichen Grundlagen geprüft:

- § 32d EStG: besonderer Steuersatz von 25 % für einschlägige private Kapitaleinkünfte: https://www.gesetze-im-internet.de/estg/__32d.html
- § 20 Abs. 9 EStG: Sparer-Pauschbetrag von 1.000 € bzw. 2.000 € bei Zusammenveranlagung: https://www.gesetze-im-internet.de/estg/__20.html
- Solidaritätszuschlag: 5,5 % der maßgeblichen Bemessungsgrundlage: https://www.gesetze-im-internet.de/solzg_1995/__4.html

Die voreingestellten 26,375 % sind 25 % plus 5,5 % Solidaritätszuschlag auf diese Steuer (25 % × 1,055), ohne Kirchensteuer. Der Rechner zieht den Sparer-Pauschbetrag nicht automatisch ab und berücksichtigt weder Freistellungsauftrag noch Quellensteuer, Vorabpauschale, Verlustverrechnung oder die persönliche steuerliche Situation. Der Wert bleibt vollständig editierbar und darf daher nicht als persönliche Nettosteuer verstanden werden.


## Broker-Exporthinweise anhand aktueller Anbieterinformationen

- Trade Republic hat am 16.04.2026 den Transaktionsexport vorgestellt. Das offizielle Video ist unter https://www.youtube.com/watch?v=JYUAaoFqKUQ abrufbar. Die konkrete Menüfolge Profil → Kontoauszüge → Transaktionsexport wird auch in der 2026 aktualisierten Importanleitung beschrieben. Der normale Kontoauszug wird dagegen als PDF bereitgestellt; dieser PDF-Beleg ist nicht die CSV-Importdatei. Offizielle Hilfeseiten zum Kontoauszug und zu Wertpapierbelegen: https://support.traderepublic.com/de-de/267 und https://support.traderepublic.com/de-de/845-Wo-kann-ich-meinen-Depotauszug-finden.
- Scalable Capital bestätigt in seiner offiziellen Hilfe, dass PRIME+-Kunden Transaktionsdaten manuell als CSV exportieren können. Scalable stellt keine FinTS- oder allgemeine Drittanbieter-API bereit. Die Hilfeseite für den CSV-Export ist https://help.scalable.capital/kontoverwaltung-f3197dc7/kann-ich-informationen-zu-meinen-transaktionen-exportier-4c3e0a38?DTStep=01J1W68WPNKWRMPKX9GCD4R40E&currentGemId=4c3e0a38-475c-4d6f-a36c-e2f7172d3d27&searchEngine=true&slug=kann-ich-informationen-zu-meinen-transaktionen-exportier-4c3e0a38&slug=kontoverwaltung-f3197dc7.
- Die offizielle Scalable-Seite bestätigt die PRIME+-Voraussetzung, aber der aktuelle Seiteninhalt legt den exakten Navigationspfad nicht maschinenlesbar offen. Deshalb behauptet die Dividendenpilot-Oberfläche keine garantierte Reihenfolge von Menüschritten, sondern verweist allgemein auf den Bereich „Transaktionen“ und weist auf mögliche Änderungen der Menüführung hin.

Diese Hinweise beschreiben den aktuellen Stand der Anbieterinformationen; vor Veröffentlichung mit echten Nutzerdateien prüfen. Der unterstützte Import basiert auf dem CSV-Format, nicht auf PDF-Abrechnungen.

- Zusätzliche Accessibility-Prüfung: `prefers-reduced-motion` wird respektiert; Animationen und smooth scrolling werden für Nutzer mit reduzierter Bewegungsvorgabe deaktiviert.
- Der Rechner erläutert außerdem, dass die Sparrate in der Projektion jeweils am Monatsende eingerechnet wird und die angenommene Jahres-Gesamtrendite monatlich umgerechnet wird.
- Der leere persönliche Depotbereich erklärt nun den ersten Schritt: CSV analysieren oder ein Wertpapier manuell hinzufügen.
- Die lokale Browser-Speicherung wird ausdrücklich als nicht zusätzlich verschlüsselt gekennzeichnet.