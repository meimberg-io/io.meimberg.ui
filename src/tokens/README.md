---
validity: living
---

# tokens

Die Ebene Tokens: nur CSS, keine Bausteine. Als einzige Ebene ist sie je Marke austauschbar. Einstieg ist `index.css`, importiert als `@meimberg/ui/tokens`.

- `brand.css`: Farben in Hell und Dunkel, darunter die Druckskala `--pressure-*` und die Kontextfarben `--context-*` der Bildsprache, `--radius`, die Schatten `--elev-*` und die Schriftfamilie. Nur diese Tokens setzt ein Theme.
- `system.css`: Typo-Skala, benannte Abstände, die Brücke zu Tailwind, Varianten, Animationen, Base und Utilities; in jeder Marke gleich.
- `roles.css`: was eine Fläche oder ein Zustand bedeutet (`surface-*`, `state-*`, `callout`, `line-*`, `ring-*`, `tint-*`, die Flächen von `Count`). Als einzige Datei setzt sie Stärken (Deckkraft, Mischanteil, Randstärke) und hält sie als Custom Properties `--role-*`; ein Baustein nennt nur die Rolle, `meimberg/no-raw-strength` meldet jede Stärke im Baustein. Ein Theme überschreibt eine Stärke wie jeden Markenwert.
- `density.css`: die zwei Stufen der Dichte über `data-density`.
- `motion.css`: Dauern, Kurven und die Rollen `motion-feedback`, `motion-overlay`, `motion-panel`, `motion-layout`, `motion-move`, `motion-spring`.
- [`themes/`](themes/README.md): das erfundene Demo-Theme.

Ändern: Ein neuer Token, den eine Marke setzen soll, gehört in `brand.css` und in das Demo-Theme, sonst in `system.css`. Eine neue Bedeutung für eine Fläche oder einen Zustand wird eine Rolle in `roles.css`, nie eine Stärke in einem Baustein; eine neue Kontextfarbe steht in `brand.css` (hell und dunkel), `system.css`, `roles.css` (`tint-context-*`), im Demo-Theme und in `ContextTint`. Ein Farb-Token ist ein vollständiger Farbwert (`E-03`). Die Stories dazu liegen in [`../foundations/`](../foundations/README.md); den Kontrast prüft axe im Bildabgleich.
