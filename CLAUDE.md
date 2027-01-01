# Paragraf: Lern-App Diplom-Finanzwirt (Projektleitfaden für Claude Code)

Ziel: Vorbereitung auf das Hauptstudium und die Laufbahnprüfung in AO, ESt, USt, BdG und Bilanzsteuerrecht. Persönliche Angaben und lokale Pfade stehen in `CLAUDE.local.md` (nicht im Repository).

## Festgelegte Anforderungen
- Web-App (PWA), auf **iPhone und iPad** gleich gut bedienbar und offline nutzbar. Läuft auf GitHub Pages.
- **Dark Mode als Standard**, Hell wählbar. Einstellungen: Schriftgröße, Tagesziel, neue Karten pro Tag, Fächerauswahl.
- **Profile**: 2–3 Personen pro Gerät, je Profil eine 4-stellige PIN.
- **Sync** des Lernstands zwischen Geräten über Supabase (ein Konto je Person). Ohne Sync läuft alles lokal.
- **Drei Lernbereiche**:
  1. Karteikarten mit Wiederholungsplanung (SM-2, vier Bewertungen)
  2. Prüfungsschemata (Lesen oder Schritt für Schritt aus dem Kopf)
  3. Prüfen im **Training** (sofortige Lösung) oder **Klausurmodus** (1 Minute je Punkt, Notenpunkte nach Schlüssel HS 2024, Ergebnis je Lernblock); Fälle mit mehreren Schritten
- **Anspruchsvolle Fragen**: falsche Antwortoptionen sind typische Klausurfehler (falsche Norm, knapp falsche Frist, übersehene Ausnahme). Jede falsche Option erklärt mit `warum`, warum sie falsch ist.
- **Inhalte geschützt**: Inhalte aus Hochschulunterlagen nie ins Repository. Sie liegen in der Supabase-Tabelle `content` und sind nur nach Login lesbar. Im Repo stehen nur `content/blocks.json` (eigener Lernplan) und selbst geschriebene Demo-Inhalte.

## Aufbau (bewusst ohne Build-Schritt und ohne Abhängigkeiten)
```
index.html            App-Hülle, Navigation (Handy: Leiste unten, ab 760 px: Schiene links)
css/app.css           gesamtes Design (Tokens oben in :root / [data-theme])
js/config.js          Supabase-URL + anon key, Fächerliste, gebündelte Inhalte
js/app.js             Start, Hash-Router (#/heute, #/bloecke, #/karten, #/schemata, #/pruefen, #/einstellungen)
js/store.js           Geräte- und Profildaten, Lernstand, Merge + Sync (jüngerer Zeitstempel gewinnt)
js/srs.js             Wiederholungsplanung
js/content.js         lädt blocks.json, Demo-Inhalte und Online-Inhalte (Cache für offline)
js/supabase.js        Auth + REST über fetch
js/views/*.js         je Bildschirm ein Modul mit render(view, params)
content/blocks.json   75 Lernblöcke aus dem Prüfungslehrplan (AO-01 … B-14), Stufe 1–3
content/demo/*.json   öffentliche Demo-Inhalte
supabase/schema.sql   Tabellen progress + content mit RLS
tools/validate-content.mjs  Prüft Inhaltsdateien (vor jedem Upload ausführen)
tools/upload-content.mjs    Lädt Inhalte mit service_role-Schlüssel nach Supabase
docs/INHALTE.md       Format für Karten, Fragen, Schemata
```

## Arbeitsregeln (Tokens sparen)
- Eine Aufgabe pro Sitzung; danach `/clear`. Diese Datei enthält alles Nötige.
- Für neue Inhalte nur die jeweilige Inhaltsdatei anfassen, nicht den App-Code lesen.
- Große PDFs aus dem Obsidian-Vault nie ganz lesen: die Textfassungen unter `_Text/…` gezielt nach Thema/Seite durchsuchen.
- Nach jeder Änderung an Dateien der App-Hülle `VERSION` in `sw.js` erhöhen, sonst bekommen die Geräte das Update nicht.

## Qualitätsregeln für Inhalte (fachlich)
- Jede Karte/Frage hat eine **vollständige Normangabe** (Paragraf, Absatz, Satz, Nummer) und einen Lernblock.
- Rechtsstand prüfen (Fristen, Beträge, Grenzen). Bei Änderungen seit den Skripten den aktuellen Stand verwenden und kenntlich machen.
- Gesetz, Verwaltungsauffassung (AEAO, R/H, BMF) und Rechtsprechung trennen; Urteile nur mit gesichertem Aktenzeichen.
- Fundstelle im Vault angeben (`source` bei Karten, `quelle` bei Schemata), damit man nachlesen kann.
- Unsicherheiten nicht in Inhalte aufnehmen, sondern den Nutzer fragen.

## Quellen
Obsidian-Vault „Studium“ (Pfad in `CLAUDE.local.md`):
- `_Übersichten/ILIAS-Material.md`, `_Übersichten/Lernblöcke Prüfungslehrplan.md`, Fachübersichten
- `<Fach>/ILIAS/…` Skripte, Schemata, Klausuren mit Lösungen; `_Text/…` durchsuchbare Fassungen

## Nächste Schritte
1. ~~Supabase-Projekt anlegen, `schema.sql` ausführen, `js/config.js` füllen~~ erledigt 27.11.2026: Projekt `paragraf` (Frankfurt, Free), Registrierung aus. Inhalte lädt ein Admin-Konto (Tabelle `admins`) in den Einstellungen hoch; kein service_role-Schlüssel nötig. Zugang ohne Konto: Zugangscode (bcrypt-Hash in `private.zugang`, Prüfung in `public.inhalte_mit_code`), einmal je Gerät in den Einstellungen; Code ändern sperrt alte Geräte aus. Upload durch Claude: Inhalte ins private Repo `ItzIven/paragraf-inhalte` pushen, im Browser je Datei github.com/…/raw/main/<fach>.json öffnen, per `location.assign('https://supabase.com/robots.txt#<fach>='+encodeURIComponent(text))` übergeben, dort in localStorage legen und im SQL Editor per `insert … on conflict (fach) do update` schreiben; danach localStorage und Editor leeren.
2. ~~GitHub-Repository anlegen, Pages aktivieren~~ erledigt: github.com/ItzIven/paragraf, https://itziven.github.io/paragraf/ (Branch `main`, `/`).
3. Inhalte Fach für Fach erstellen (Start: AO Stufe 1 und Hauptstudiums-Blöcke AO-11 bis AO-15), validieren, hochladen.
4. Ausbau: Falltrainer (mehrstufige Fälle), Fristenrechner-Training, Lernplan mit Prüfungsterminen.

## Stand (27.11.2026, v0.2.0)
- Fragetyp `rechnen` (Zahleneingabe) und Import von Inhaltsdateien in den Einstellungen ergänzt.
- `inhalte/ao.json`: 52 Karten, 24 Fragen (davon 3 Rechenaufgaben), 8 Schemata; Grundlage HS-Klausur AO 2024 (Analyse im Vault: `_Übersichten/Klausuranalyse HS 2024.md`).
- Fortschritt: `docs/FORTSCHRITT.md` bei jeder Etappe aktualisieren.

## Stand (27.11.2026, v0.3.0)
- Fragetyp Fall (`fall`, `schritt`, `fallSachverhalt`), `punkte`, Notenpunkte nach Schlüssel HS 2024 (docs/INHALTE.md).
- `inhalte/ust.json`: 36 Karten, 14 Fragen, 5 Schemata.
- Rechtsstand prüfen: Die amtlichen Handbücher liegen NICHT im Vault (nur Skripte/Übungen). Normen gegen gesetze-im-internet.de prüfen, Skripte über `_Text/` im Vault. Keine Corona-Sonderregeln aufnehmen (Entscheidung 27.11.2026).
- Geänderte Rechtslage beachten: § 19 UStG ab 2025 (25.000/100.000 €, steuerfrei, Gründungsjahr 25.000 €), § 44 Abs. 3 UStDV 6.000 €, § 152 Abs. 5 S. 2 AO (25 € bei Jahreserklärungen), § 122 Abs. 2 Nr. 1 AO Vier-Tages-Fiktion ab 2025.

- `inhalte/est.json`: 28 Karten, 13 Fragen, 4 Schemata (VZ 2026: Grundfreibetrag 12.348 €, Entfernungspauschale 0,38 € ab km 1, § 33a 12.348 €, Besteuerungsanteil 2026 84 %, § 23 Freigrenze < 1.000 €, § 9 Nr. 1 S. 1 GewStG ab EZ 2025: Kürzung um die als Betriebsausgabe erfasste Grundsteuer (NICHT 0,11 % des Grundsteuerwerts – Entwurfsfassung)).
- Deployment: Repo-Klon unter /home/claude/paragraf; Inhalte (`inhalte/`) nie committen.
- `inhalte/bilr.json` (26/12/4) und `inhalte/bdg.json` (22/12/4): geprüft degressive AfA 30 % (max. 3-fach) für Anschaffungen 07/2025–12/2027, § 7g IAB 50 %/Sonder-AfA 40 %/Gewinngrenze 200.000 €, GWG 800 €/Sammelposten 250–1.000 €, KSt 15 % bis 2027.

## Stand (22.12.2026, v0.4.0)
- Inhalte liegen jetzt in IndexedDB (`js/idb.js`), nicht mehr in localStorage. Beim Start werden nur Versionen verglichen (`inhalte_versionen`, sonst Rückfall auf alles laden).
- Neu: `js/marken.js`, `views/suche.js`, `views/marken.js`, Quellenfilter `settings.quelle` (alle/eigen/FT). `db` = gefilterte, `raw` = alle Inhalte.
- Inhalte gesamt 976 Karten, 1.086 Fragen, 249 Schemata; `von:'FT'` siehe docs/INHALTE.md. Pflege im privaten Repo `ItzIven/paragraf-inhalte`.
- Bei neuen JS-Dateien `SHELL` in `sw.js` ergänzen.

## Stand (22.12.2026, v0.5.0)
- Gesetzesleser: `js/normen.js` (Zitate erkennen), `js/gesetz.js` (Leser, eigener Cache `paragraf-gesetze`), `views/gesetze.js`. 19 Gesetze in `content/gesetze/` (gemeinfrei, § 5 UrhG).
- Vor der Antwort nur Normen verlinken, die im Kartentext oder in der Frage selbst stehen (`nlFrage`); Antwortoptionen und Lösung erst danach. Im Klausurmodus ohne Volltextsuche.
- Gesetze aktualisieren: `tools/gesetze/umwandeln.js` und `ablegen.py`. Neue Inhalte immer mit `node tools/pruefe-normen.mjs <dateien>` gegen das Gesetz prüfen.

## Stand (29.12.2026, v0.6.0)
- Regeln stehen in `PRODUCT.md`, `DESIGN.md`, `SECURITY.md`. Etappenplan in `docs/FORTSCHRITT.md`.
- Falltrainer: `js/faelle.js` (Logik ohne DOM), `js/views/faelle.js`, Fälle in `content/faelle/`. Lernstand: `progress.faelle`, `progress.punkte`.
- Tests: `node tools/test/faelle.mjs`, `python3 tools/test/ablauf.py` (Playwright, Server auf Port 8765).

## Stand (29.12.2026, v0.7.0)
- Lernplan: `js/plan.js` (Logik ohne DOM), `js/views/plan.js`. Lernstand: `progress.plan` (jüngerer Stand gewinnt), `progress.zeit` (Sekunden je Tag und Gerät). `settings.dailyGoal` wird nicht mehr benutzt.
- Neue Karten je Tag: `neuLimit()` in `js/srs.js`, Prio A zuerst.
- Tests: zusätzlich `node tools/test/plan.mjs`, `python3 tools/test/lernplan.py`.
- Supabase Free: höchstens zwei aktive Projekte. Ist `paragraf` pausiert, gibt es weder Sync noch Upload.

## Stand (29.12.2026, v0.8.0)
- Zwischenziel Hauptstudium: `plan.hauptstudium` (Standard 2027-02-01). Bis dahin Abschnitt `fit`: Grundgerüst (Stufe 1) zuerst, täglich 10 Grundlagenfragen (`#/pruefen/grundlagen`). `tagesmenge()` in `js/plan.js`, Obergrenze `hoechstens()`.
- Ohne Eintrag gilt vor dem Hauptstudium Praxis, danach Theorie.

## Stand (29.12.2026, v0.8.1)
- Rechtsstand: Jahressteuergesetz 2026 (BGBl. 2026 I Nr. 408, in Kraft ab 23.12.2026) eingearbeitet, Gesetzestexte vom 29.12.2026. Wichtig: § 238 Abs. 1a AO ab 2027 0,3 % je Monat, § 367 Abs. 2 S. 1 AO „ist berechtigt“, § 122 Abs. 7, § 152 Abs. 4, § 352 AO, § 6f, § 23 Abs. 1 Nr. 1 S. 4 EStG. `ft-ust-*` mit § 3f UStG sind bis zur nächsten Gesetzesaktualisierung nach dem 01.01.2027 auffällig, das ist richtig so.
- v0.8.2: `sw.js` nimmt bei Serverfehlern (5xx) die letzte gute Fassung und speichert Fehlerantworten nie. Test: `python3 tools/test/stoerung.py`.
- Inhalte Version 2026-12-29: 987 Karten, 1.087 Fragen, 249 Schemata (Finanzwirt-Trainer, Stand 29.12.2026: 150 geänderte, 12 neue Einträge). Am 29.12.2026 hochgeladen: Dateien im eingebauten Browser je Fach von github.com/…/raw per Hash an `paragraf/README.md` geben, dort in IndexedDB `paragraf.content.local` legen, Iven meldet sich über die Karte an, dann „Auf Supabase hochladen“.

## Stand (29.12.2026, Etappe 4)
- Prüfung der FT-Einträge: Korrekturen nur in `import/korrekturen.json`, danach `python3 tools/import_ft.py <version>`; geprüfte IDs in `import/geprueft.json` (privates Repository).
- Zweites Kassengesetz (BGBl. 2026 I Nr. 412, verkündet 22.12.2026): Kassenpflicht § 146b AO neu, Kassen-Nachschau künftig § 146d AO. Die Gesetzestexte in der App enthalten das noch nicht; nach der Konsolidierung aktualisieren.
- AO-Grundgerüst geprüft, Inhaltsversion `2026-12-29d` (am 29.12.2026 online). USt-Grundgerüst (U-01 bis U-05) geprüft, Inhaltsversion `2026-12-29e` (online, Commit `eb856b4` im privaten Repository). ESt-Grundgerüst (E-01, E-02) geprüft, Inhaltsversion `2026-12-30` (Commit `f89b414`). BilR B-01 und B-02 geprüft, Inhaltsversion `2027-01-01` (online, Commit `da0642b`). BilR B-03 und B-05 geprüft (25 korrigiert), Inhaltsversion `2027-01-01b` (online, Commit `d2505b5`). BilR B-04 geprüft (22 korrigiert), Inhaltsversion `2027-01-01c` (online, Commit `e6b748b`). Damit ist Stufe 1 in allen Fächern geprüft (BdG hat keine Stufe-1-Blöcke). Nächste Prüfsitzung: Stufe 2. R 7.4 Abs. 11 EStR gilt nur für Gebäude (AfaA); Wiederbeschaffungs-/Einzelveräußerungspreis als Grenzen stehen in H 6.7 „Schätzung“, nicht in R 6.7. Fehlerbild § 7 Abs. 1 Satz 5 EStG: fortgeführte AK sind die Untergrenze, nicht die Obergrenze der AfA-Bemessungsgrundlage. R 4.2 Abs. 8 EStR nennt noch die alten Grenzen des § 8 EStDV (jetzt 30 m² oder 40.000 €). Gesetzestexte nach dem 01.01.2027 neu holen (§ 3f UStG, Kassengesetz). In ESt-Blöcken ab E-03 noch offen: „§ 19 Abs. 1 Nr.“ und „§ 15 Abs. 1 Nr.“ ohne Satz 1. Typische FT-Fehler: Übergangsfristen für 2024 (Art. 97 § 36 EGAO: 16 statt 14 Monate), § 177 Abs. 1/2 verwechselt, Sätze aus anderen Aufgabenteilen, „Schriftform“ statt schriftlich oder elektronisch.
- **Upload ohne Anmeldung (Standard für Textkorrekturen):** im privaten Repository `python3 tools/supabase_patch.py <fach> <Commit des Online-Stands>` ausführen und das SQL über den Supabase-Connector laufen lassen. Es bricht ab, wenn der Online-Stand oder das Ergebnis nicht zur Prüfsumme passt. Neue oder entfallene Einträge kann es nicht: dafür der Weg über den Browser.
- Typische FT-Fehler USt: alte Satzzählung (Gutschrift jetzt § 14 Abs. 2 Satz 5, Berichtigungszeitraum § 17 Abs. 1 Satz 8 UStG), § 14c Abs. 1 UStG bei Endverbrauchern (Abschn. 14c.1 Abs. 1a UStAE: keine Steuer). UStAE-Abschnitte sind unter `datenbank.nwb.de/Dokument/378652_<Abschnitt>___<Nr>/` lesbar.

## Stand (30.12.2026, v0.9.0)
- Paragrafen-Links überall: `nl(html, norm)` für Lösungstexte, `nlNorm(norm)` für Normzeilen, `nlFrage(html)` vor der Antwort, `gesetzButton(norm)` nach der Antwort direkt zum Paragrafen. Neue Ansichten immer mit einer dieser Funktionen und `bindGesetz`.
- Kurzverweise ohne Gesetz löst `wahl(norm)` in `js/normen.js` nur bei Eindeutigkeit auf. ZPO, StGB, StPO, InsO (`EXTERN`) öffnen die amtliche Seite im Internet.
- Tests: `node tools/test/normlinks.mjs ../paragraf-inhalte/*.json` (mindestens 99 %), `python3 tools/test/normlinks.py ../paragraf-inhalte/{ao,ust,est,bilr,bdg}.json`.

## Stand (30.12.2026, v0.10.0)
- Richtlinien und Hinweise: `js/richtlinien.js` (Fundstellen erkennen), Texte in `content/richtlinien/` (EStR/H 2025, LStR/H 2026, KStR/H 2026, GewStR/H 2024, UStAE 2024, AEAO 2026), gelesen über denselben Leser (`js/gesetz.js`, `rziel`). Enthalten sind nur Abschnitte, die in den Inhalten zitiert sind.
- Neue Inhalte: `node tools/test/richtlinien.mjs ../paragraf-inhalte/{ao,ust,est,bilr,bdg}.json` meldet „(Abschnitt fehlt)“. Dann den Paragrafen aus dem amtlichen Handbuch im eingebauten Browser holen (esth./lsth./ksth./gewsth./usth./ao.bundesfinanzministerium.de; je Abschnitt ein `.toc-container` mit `.richtext-margin-label`) und mit `tools/gesetze/richtlinien.py` ablegen. Text nie ändern, Quelle nennen (§ 5 Abs. 2, § 63 UrhG).
- Neue Handbuch-Ausgaben (EStH 2026, UStH 2025) nach Erscheinen übernehmen. Bis dahin ist das Jahressteuergesetz 2026 dort nicht eingearbeitet.
- Test: `python3 tools/test/richtlinien.py`.

## Stand (01.01.2027, v0.11.0)
- Gemischte Runden: `js/mischen.js` (Gruppen, Abgrenzungstexte, Ziehung), Route `#/pruefen/mix/<gruppe>`. Zuordnung über die erste Normangabe der Frage, Fälle bleiben außen vor.
- Tests: `node tools/test/mischen.mjs ../paragraf-inhalte/{ao,ust,est,bilr,bdg}.json`, `python3 tools/test/mischen.py <dieselben Dateien>`.

## Stand (01.01.2027, Etappe 4, AO fertig)
- AO vollständig geprüft (334/334), Inhaltsversion `2027-01-01d` (online, Commit `07249e9` im privaten Repository). Offen: USt, ESt, BilR Stufe 2/3 und BdG.
- Typische FT-Fehler AO: verlängerte Karenzzeit beim Zinslauf 2020–2024 vergessen (Art. 97 § 36 Abs. 3 EGAO), neuer § 171 Abs. 4 auf Steuern vor 2025 angewandt (Art. 97 § 37 Abs. 2 EGAO), § 347 Abs. 1 Satz 1 Nr. 2 statt Nr. 1 bei Vollstreckung von Steuern, Rechtsprechung als Gesetzestext dargestellt.

## Stand (01.01.2027, Etappe 4, USt U-06 bis U-11)
- USt 221/249 geprüft, Inhaltsversion `2027-01-01e` (online, Commit `1b45de2` im privaten Repository). Offen: USt U-12/U-14 (28), ESt, BilR Stufe 2/3, BdG.
- Typische FT-Fehler USt Stufe 2: § 18a Abs. 1 (Grundfall Monat, nicht Quartal), Ausnahmen in § 3c Abs. 5, § 25b Abs. 2 Nr. 2 (USt-IdNr. eines anderen Staats als Beginn und Ende), USt 1 TG als Voraussetzung statt als Nachweis dargestellt (§ 13b Abs. 5), „B2C“ bei Restaurationsleistungen (§ 3a Abs. 3 Nr. 3a Buchst. a UStG: gilt für alle Empfänger).

## Stand (01.01.2027, Etappe 4, USt fertig)
- USt vollständig geprüft (249/249), Inhaltsversion `2027-01-01f` (online, Commit `2392e8c` im privaten Repository). Offen: ESt ab E-03, BilR Stufe 2/3, BdG.
- Typische FT-Fehler in U-12/U-14: § 25a Abs. 7 Nr. 1 Buchst. b betrifft die ig. Lieferung (nicht den Erwerb) neuer Fahrzeuge; zerlegte Teile sind differenzbesteuerungsfähig (Abschn. 25a.1 Abs. 4a UStAE); Forderungsabtretung unter Nennwert (Abschn. 17.1 Abs. 6); beim Gesamtumsatz auch § 4 Nr. 8–10 beachten.
- Die UStAE-Handausgabe 2024 nennt in Abschn. 25a.1 noch 500 €; § 25a Abs. 4 UStG gilt seit 2025 mit 750 €.
