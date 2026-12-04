---
validity: living
---

# tokens

Die Ebene Tokens: nur CSS, keine Bausteine. Als einzige Ebene ist sie je Marke austauschbar. Einstieg ist `index.css`, importiert als `@meimberg/ui/tokens`.

- `brand.css`: Farben in Hell und Dunkel, darunter die Flächen und Linien eines Eingabefelds (`--field`, `--input`, `--input-hover`, `--control-line`, `--field-due*`), die Fläche, Linie und Schrift von Code (`--code`, `--code-line`, `--code-foreground`), die Druckskala `--pressure-1` bis `-5` (mit `-text`, `-soft` und `-on`, der Schrift auf der vollen Farbe) und die Kontextfarben `--context-*` der Bildsprache, `--radius`, die Schatten `--elev-*` und die Schriftfamilie. Nur diese Tokens setzt ein Theme.
- `system.css`: Typo-Skala, benannte Abstände, die festen Maße von Feld, Zeile, Tabellenkopf, Zelle und Sekundärbereich einer Karte, die Brücke zu Tailwind, Varianten, Animationen, Base und Utilities; in jeder Marke gleich.
- `roles.css`: was eine Fläche oder ein Zustand bedeutet (`surface-*` mit Karte, Sekundärbereich und Chip-Grund, `edge-tinted`, `state-*`, `callout`, `line-*`, `ring-*`, `tint-*`, die Flächen von `Count`, die Rundungen `--role-radius-control` 6 px und `--role-radius-card` 10 px). Als einzige Datei setzt sie Stärken (Deckkraft, Mischanteil, Randstärke) und hält sie als Custom Properties `--role-*`; ein Baustein nennt nur die Rolle, `meimberg/no-raw-strength` meldet jede Stärke im Baustein. Ein Theme überschreibt eine Stärke wie jeden Markenwert.
- **Eigener Farbton einer Anwendung:** Eine Anwendung schreibt in ihr CSS `@utility tint-<name> { --role-c: var(--<name>); --role-text: var(--<name>-text); --role-on: var(--<name>-on); }` und setzt die drei Werte in `:root` und `.dark`. `--role-c` ist die Farbe (Rand, Fläche, Punkt), `--role-text` die Schrift auf der weichen Fläche (`state-tinted`, `state-soft`), `--role-on` die Schrift auf der gefüllten Fläche (`state-solid`). Kontrast: `--role-on` auf `--role-c` und `--role-text` auf Karte und Seite mindestens 4,5:1, hell und dunkel. Kein Rot, Orange und Gelb für ein Vokabular, sie bedeuten Druck (`E-12`). Die Rollen nehmen den Ton wie jedes `tint-*` der Bibliothek, die Bibliothek kennt seinen Namen nicht; Klassen wie `state-tinted tint-<name>` setzt `meimberg/no-raw-strength` nicht in Verdacht. Die Story „01 Tokens/App tints“ und `src/foundations/app-tint.test.ts` zeigen den Vertrag und prüfen ihn an einem erfundenen Ton.
- `motion.css`: Dauern, Kurven und die Rollen `motion-feedback`, `motion-overlay`, `motion-panel`, `motion-layout`, `motion-move`, `motion-spring`.
- [`themes/`](themes/README.md): das erfundene Demo-Theme.

Ändern: Ein neuer Token, den eine Marke setzen soll, gehört in `brand.css` und in das Demo-Theme, sonst in `system.css`. Eine neue Bedeutung für eine Fläche oder einen Zustand wird eine Rolle in `roles.css`, nie eine Stärke in einem Baustein; eine neue Kontextfarbe steht in `brand.css` (hell und dunkel), `system.css`, `roles.css` (`tint-context-*`), im Demo-Theme und in `ContextTint`. Ein Farb-Token ist ein vollständiger Farbwert (`E-03`). Die Stories dazu liegen in [`../foundations/`](../foundations/README.md); den Kontrast prüft axe in `make visual`.
