# Design

**Leitidee: der Prüfungspfad.** Jeder Punkt einer Lösung ist ein Knoten. Er ist das einzige auffällige Element, alles andere bleibt ruhig.

| Knoten | Bedeutung | Token |
|---|---|---|
| Kreis | geprüft | `--accent` (Cyan) |
| Raute | negativ abgegrenzt | `--alt` (Violett) |
| Quadrat | Ergebnis | `--due` (Bernstein) |

Gefüllt = geschrieben, leer = fehlt. Form und Farbe tragen die Bedeutung gemeinsam, nie die Farbe allein.

## Regeln
- Farben nur über Tokens in `css/app.css` (`[data-theme]`), immer hell und dunkel pflegen. Dunkel (Mitternachtsblau) ist Standard.
- `--serif` ist „Saira“ (selbst gehostet, OFL) für Überschriften, Normen und Zahlen. Fließtext und Gesetz in der Systemschrift.
- Leuchten nur an gefüllten Knoten, aktivem Tab und Hauptknopf.
- Tippflächen mindestens 44 px, Eingaben mindestens 16 px Schrift (sonst zoomt iOS).
- Je Bildschirm ein Hauptknopf. Knöpfe sagen, was passiert.
- Bewegung nur als Antwort auf eine Aktion, `prefers-reduced-motion` beachten.
- Beim Schreiben verschwindet am Handy die Navigationsleiste (`body.fokus`).
- Prüfen bei 390, 820 und 1180 px. Nichts darf seitlich überstehen.
