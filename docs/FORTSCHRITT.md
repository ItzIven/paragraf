# Fortschritt „Paragraf“

## Etappen bis zur Laufbahnprüfung (August 2027)
**Erstes Ziel: fit fürs Hauptstudium (Beginn Februar 2027).** Bis dahin zählt das Grundgerüst, also alle Lernblöcke der Stufe 1. Die Laufbahnprüfung ist das zweite Ziel. Neuer Stoff aus dem Hauptstudium kommt laufend dazu und wird automatisch neu verteilt.

Pro Sitzung genau eine Etappe: die erste, die nicht erledigt ist.

| Nr. | Etappe | Stand |
|---:|---|---|
| 1 | Falltrainer für Klausurtechnik (lesen, Lücken, selbst schreiben, Punkteliste, Wiederholung) mit 2 AO-Fällen; neues Design | erledigt 29.12.2026 (v0.6.0) |
| 2 | Lernplan bis zur Prüfung: Termin, Praxis 5 Std. und Theorie 10 Std. je Woche eintragbar; „Heute“ mit fälligen Karten, neuen Karten und Fällen, Prio A zuerst; alle Karten bis Ende Mai, Juni und Juli Klausuren; Wochenziel statt Tagesserie | erledigt 29.12.2026 (v0.7.0, v0.8.0 mit Zwischenziel Hauptstudium); echte Termine in der App eintragen |
| 3 | Gemischte Runden: verwechselbare Normen und Themen gegeneinander | erledigt 01.01.2027 (v0.11.0): 8 Gruppen unter „Prüfen“, Abgrenzung nach jeder Antwort |
| 4 | FT-Einträge prüfen, je Sitzung ein Fach und höchstens 100, zuerst Lernblöcke der Stufe 1 (vor Februar gebraucht): AO 237/334 (29.12.2026: Grundgerüst AO-01 bis AO-09 vollständig, 56 korrigiert; Rest AO-10 bis AO-15 mit 97 Einträgen ist Stufe 2/3 und kommt nach dem Grundgerüst der anderen Fächer), USt 126/249 (29.12.2026: Grundgerüst U-01 bis U-05 vollständig, 40 korrigiert), ESt 33/491 (30.12.2026: Grundgerüst E-01 und E-02 vollständig, 14 korrigiert), BilR 201/426 (01.01.2027: Grundgerüst B-01 bis B-05 vollständig, 70 korrigiert), BdG 0/372. Liste der geprüften IDs: `import/geprueft.json` im privaten Repository | läuft |
| laufend | Stoff aus dem Hauptstudium ab Februar als Karten, Fragen und Fälle aufnehmen (geschützt, nur über das private Repository) | ab 02/2027 |
| 5 | Test auf iPhone und iPad, Checkliste für den Rest | offen |

## Stand je Bereich

Stand: 30.12.2026, Version 0.10.0. Gesamt: **92 %** (gewichtet).

| Bereich | Gewicht | Stand | Offen |
|---|---:|---:|---|
| Grundfunktionen (Profile, Karten, Schemata, Prüfen, Lernblöcke, Einstellungen, offline) | 20 % | 97 % | Neu: Gesetze zum Nachschlagen (19 Gesetze, offline), jeder Paragraf und jede Richtlinien-Fundstelle antippbar, Suche, Merken/Fehler melden, Gesamtstand, Quellenfilter, neue Karten gemischt über alle Fächer. Offen: Feinschliff nach echtem Gebrauch |
| Klausurfunktionen | 10 % | 100 % | Fertig: Falltrainer mit 2 AO-Fällen, Lernplan mit Tagesliste und Wochenziel, Rechnen, Fälle, Punkte/Notenpunkte, Filter „Nur Fälle/Nur Rechnen“, Rückblick auf Runden mit eigener/richtiger Antwort. Statistik je Block (Verlauf je Runde, schwächste Blöcke der letzten 30 Tage mit Trend) |
| Sync iPhone/iPad und Login (Supabase) | 10 % | 85 % | Projekt in Frankfurt, Schema, Registrierung aus, Admin-Upload aus der App; alle 5 Fächer hochgeladen (zuletzt 29.12.2026, 987 Karten); Zugangscode für Nutzer ohne Konto (28.11.2026, getestet). Offen: Test auf iPhone/iPad, weitere Konten |
| Veröffentlichung (GitHub Pages, Home-Bildschirm) | 5 % | 80 % | Online unter itziven.github.io/paragraf; offen: Test auf iPhone/iPad |
| Inhalte AO | 15 % | 96 % | 228 Karten, 200 Fragen, 46 Schemata (davon FT 148/149/37). Offen: übernommene Einträge einzeln nachprüfen, weitere Fälle |
| Inhalte USt | 12 % | 88 % | 170 Karten, 136 Fragen, 33 Schemata (davon FT 118/104/27). Offen: übernommene Einträge einzeln nachprüfen, weitere Fälle |
| Inhalte ESt | 12 % | 92 % | 217 Karten, 305 Fragen, 53 Schemata (davon FT 170/273/48). Offen: übernommene Einträge einzeln nachprüfen, weitere Fälle |
| Inhalte BilR | 8 % | 90 % | 208 Karten, 229 Fragen, 60 Schemata (davon FT 170/201/55). Offen: übernommene Einträge einzeln nachprüfen, weitere Fälle |
| Inhalte BdG | 8 % | 90 % | 164 Karten, 217 Fragen, 57 Schemata (davon FT 130/190/52). Offen: übernommene Einträge einzeln nachprüfen, weitere Fälle |

Berechnung: Summe aus Gewicht × Stand. Zielgröße je Fach etwa 150 Karten, 80 Fragen und 10–15 Schemata.

FT = aus dem Finanzwirt-Trainer übernommen; stichprobenartig, nicht einzeln geprüft.
