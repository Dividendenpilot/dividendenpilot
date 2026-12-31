# Fair Value bei Dividendenpilot – EPS-Modell

**Status:** Erste integrierte Modellversion im Entwicklungszweig `improve/analysis-performance-and-ux`.

## Zweck und Einordnung

Das erste Fair-Value-Modul ist ein nachvollziehbares, anpassbares Orientierungsmodell für profitable Unternehmen mit einem aktuellen SEC-Jahres-EPS und einem dazu passenden Kursdatensatz. Es ist bewusst **keine DCF-Bewertung** und keine automatische Kauf- oder Verkaufsempfehlung. Das Modell soll eine transparente Ausgangsbasis schaffen, bevor später gegebenenfalls ein vollwertiges Cashflow-Modell ergänzt wird.

## Datenbasis

- Der Kurs und das KGV werden gemeinsam aus dem Such-RPC-Datensatz übernommen.
- Wenn die Analyse-API den exakt passenden SEC-EPS-Rohwert (Fact-Tag, Berichtsende, Jahresdauer und Währung) liefert, nutzt das Modell diesen unverändert. Nur wenn diese Rohfakt-Zuordnung fehlt, wird EPS näherungsweise aus Kurs und KGV zurückgerechnet. Der SQL-Selektor bevorzugt verwässertes EPS, kann bei fehlender verwässerter Angabe aber auf einfaches EPS zurückfallen. Die verwendete SEC-Fact-Kennung wird angezeigt. Damit werden nicht zwei unterschiedliche Kursquellen miteinander vermischt. Da das vorhandene Such-KGV auf zwei Dezimalstellen gerundet wird, ist das zurückgerechnete EPS eine Näherung und kein unveränderter SEC-Rohwert. Die Oberfläche legt Rundung und EPS-Typ offen.
- Der Datenstichtag des Kurses und das Ende des SEC-Geschäftsjahres werden in der Oberfläche angezeigt.
- Die Bewertungswährung stammt aus dem tatsächlich verwendeten Kursdatensatz. Wenn sie fehlt oder von der hinterlegten Wertpapierwährung abweicht, wird kein Fair Value berechnet. Es wird keine USD-Standardwährung unterstellt.
- Ein nicht positives EPS, ein fehlender oder nicht positiver Kurs sowie ein fehlendes bzw. nicht positives KGV führen zu keiner Bewertung. Es werden keine Ersatzwerte geschätzt.

## Rechenweg

Der Nutzer kann vier Annahmen anpassen:

- jährliches EPS-Wachstum (g), voreingestellt auf 5 %;
- Ziel-KGV am Ende des Prognosezeitraums (KGV_Z), voreingestellt auf 15;
- jährliche Renditeforderung bzw. Diskontsatz (r), voreingestellt auf 10 %;
- Sicherheitsmarge (M), voreingestellt auf 20 %.

Der Prognosezeitraum beträgt zunächst fünf Jahre. Ausgehend vom letzten berichteten Jahres-EPS wird das EPS fortgeschrieben:

```text
EPS_5 = EPS_0 * (1 + g)^5
```

Daraus ergibt sich ein rechnerischer Wert am Ende des fünften Jahres:

```text
Kurs_5 = EPS_5 * KGV_Z
```

Dieser Endwert wird auf den heutigen Zeitpunkt abgezinst:

```text
Fair Value = Kurs_5 / (1 + r)^5
```

Der gesonderte Orientierungswert mit Sicherheitsmarge lautet:

```text
Orientierungszone = Fair Value * (1 - M)
```

Die Sicherheitsmarge reduziert also nur den angezeigten Orientierungswert, nicht den Fair Value selbst. Die Oberfläche zeigt außerdem den rechnerischen Endwert nach fünf Jahren und den Abstand zwischen Fair Value und dem verwendeten aktuellen Kurs.

## Bewusste Ausschlüsse

- REITs werden ausgeschlossen, wenn REIT-Kennzahlen vorliegen oder die Branche eindeutig als REIT gekennzeichnet ist. Für sie sind FFO/AFFO, Verschuldung und Immobilienbewertungen zentraler.
- Alle Unternehmen, deren offizielle SEC-Branchenklassifikation eine Bank ausweist, werden ausgeschlossen. Das betrifft insbesondere klassische Geschäftsbanken wie BAC, C, JPM, KEY, PNC, RF, STT, USB, WFC und FITB. Zusätzlich werden die drei Titel mit separat hinterlegten Bankkennzahlen FITB, GS und RF nicht doppelt mit dem allgemeinen EPS-Modell bewertet. Für Banken ohne eigene Detailanalyse wird ausdrücklich auf die fehlende Abdeckung hingewiesen.
- Unternehmen ohne positives Jahres-EPS oder mit unzureichender Kurs-/KGV-Datenbasis erhalten keine EPS-basierte Bewertung.

## Grenzen und nächste Ausbaustufen

Das Modell reagiert stark auf EPS-Wachstum, Ziel-KGV und Diskontsatz. Es modelliert keine Dividendenzahlungen, Aktienrückkäufe, Verwässerung, Kapitalstrukturänderungen, außergewöhnliche Gewinne, Konjunkturzyklen oder künftige Finanzierungskosten. Ein fünfjähriger EPS-Trend ist keine Prognose. Die Standardwerte 5 % / 15 / 10 % / 20 % sind lediglich Startannahmen, keine Empfehlung.

Spätere sinnvolle Erweiterungen sind ein eigenständiges FCF-/DCF-Modell mit belastbaren Investitionsausgaben und Aktienanzahl, sektorbezogene Methoden, Szenario- und Sensitivitätsanalysen sowie eine vollständige Datenqualitätsprüfung. Ein DCF-Modell darf erst für Unternehmen aktiviert werden, bei denen freier Cashflow und relevante Kapitalflusspositionen konsistent und ausreichend aktuell vorliegen.

## Aktuelle SEC-Datenabdeckung für einen späteren DCF-Ausbau

Eine read-only Abfrage der aktiven 200 MVP-Unternehmen ergab für die aktuell gespeicherten CompanyFacts:

| Datenpunkt | Unternehmen mit mindestens einem passenden Fact |
|---|---:|
| Operativer Cashflow (USD) | 199 / 200 |
| Investitionsausgaben (PaymentsToAcquirePropertyPlantAndEquipment, USD) | 149 / 200 |
| Beide Datenarten vorhanden | 148 / 200 |
| Passender expliziter Aktienanzahl-Fact aus den geprüften Standard-Tags | 0 / 200 |

Diese Zählung belegt nur das Vorhandensein mindestens eines passenden Facts, nicht die Vollständigkeit oder Periodenkonsistenz einer mehrjährigen FCF-Reihe. Besonders fehlt aktuell eine verwendbare Aktienanzahl pro Unternehmen. Ein verlässlicher FCF je Aktie und daraus resultierender DCF-Wert lässt sich damit nicht flächendeckend ableiten. Vor einem DCF-Ausbau müssten Aktienanzahl, passende Kapitalflussperioden, Vorzeichenkonventionen der Investitionsausgaben und gegebenenfalls Nettofinanzschulden sauber ergänzt und geprüft werden.


Die Rohdatenabfrage umfasst die SEC-EPS-Tags `EarningsPerShareDiluted`, `EarningsPerShareBasic`, `DilutedEarningsLossPerShare` und `BasicEarningsLossPerShare`. Die UI wählt ausschließlich den vom Such-RPC verwendeten Fact-Tag mit identischem Periodenende, identischem Filing-Datum, gleicher Aktienwährung und einer Jahresdauer von 350–380 Tagen; bei mehreren Filing-Versionen gewinnt das jüngste Filing-Datum. So wird keine Quartalszahl und kein abweichender Fact-Tag in die EPS-Bewertung gemischt.


## Anzeige der tatsächlich verwendeten EPS-Datenbasis

Die Erklärung direkt unter dem Rechenweg unterscheidet die beiden Berechnungswege ausdrücklich:

- Wenn ein SEC-Fact mit passendem Fact-Tag, identischem Periodenende, gleicher Aktienwährung und 350–380 Tagen Berichtszeitraum vorliegt, wird der SEC-Jahres-EPS-Rohwert direkt verwendet. Das KGV dient in diesem Fall nur als Aktualitäts- und Datenqualitätsfilter.
- Nur wenn kein exakt passender SEC-Rohwert verfügbar ist, wird EPS näherungsweise aus dem Kurs und dem auf zwei Dezimalstellen gerundeten KGV zurückgerechnet.

Die Oberfläche darf den exakten SEC-Rohwert nicht gleichzeitig als KGV-Näherung bezeichnen. Beide Texte werden getrennt getestet. Wenn der Such-RPC ein Filing-Datum für das KGV liefert, muss auch der Rohfakt exakt dieses Filing-Datum besitzen; ältere oder später nachgeladene Filing-Versionen werden nicht ersatzweise verwendet.
