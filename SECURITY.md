# Sicherheit und Datenschutz

- **Nie ins öffentliche Repository:** Hochschulunterlagen, daraus erstellte Inhalte, Inhalte aus dem Finanzwirt-Trainer, Zugangscode, Passwörter, `service_role`-Schlüssel, persönliche Angaben (`CLAUDE.local.md`).
- **Öffentlich erlaubt:** App-Code, amtliche Gesetzestexte (§ 5 UrhG), Richtlinien und Hinweise aus den amtlichen BMF-Handbüchern (unverändert, mit Quelle), eigener Lernplan, selbst geschriebene Fälle und Demo-Inhalte, der `anon`-Schlüssel.
- Geschützte Inhalte liegen in Supabase und sind nur mit Konto oder Zugangscode lesbar (RLS, siehe `supabase/schema.sql`). Schreiben darf nur ein Admin-Konto.
- Eigene Texte im Falltrainer bleiben auf dem Gerät (`paragraf.entwurf.*`) und werden nach der Auswertung gelöscht. Synchronisiert wird nur, welche Punkte geschafft wurden.
- Alles aus Inhalten und Eingaben vor der Ausgabe mit `esc()` oder `rich()` maskieren.
- Lernstand: Felder nur ergänzen, nie umbenennen. `merge()` behält unbekannte Felder. Änderungen mit `node tools/test/faelle.mjs` und `tools/test/ablauf.py` prüfen.
- Die Profil-PIN trennt nur Profile auf einem Gerät. Sie ist kein Schutz gegen Zugriff auf das Gerät.
