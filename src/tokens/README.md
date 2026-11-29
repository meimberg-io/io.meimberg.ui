---
validity: living
---

# tokens

Die Ebene Tokens: nur CSS, keine Bausteine. Als einzige Ebene ist sie je Marke austauschbar. Einstieg ist `index.css`, importiert als `@meimberg/ui/tokens`.

- `brand.css`: Farben in Hell und Dunkel, darunter die Druckskala `--pressure-*` und die Kontextfarben `--context-*` der Bildsprache, `--radius`, die Schatten `--elev-*` und die Schriftfamilie. Nur diese Tokens setzt ein Theme.
- `system.css`: Typo-Skala, benannte Abstände, die Brücke zu Tailwind, Varianten, Animationen, Base und Utilities; in jeder Marke gleich.
- `density.css`: die zwei Stufen der Dichte über `data-density`.
- `motion.css`: Dauern, Kurven und die Rollen `motion-feedback`, `motion-overlay`, `motion-panel`, `motion-layout`, `motion-move`, `motion-spring`.
- [`themes/`](themes/README.md): das erfundene Demo-Theme.

Ändern: Ein neuer Token, den eine Marke setzen soll, gehört in `brand.css` und in das Demo-Theme, sonst in `system.css`. Ein Farb-Token ist ein vollständiger Farbwert (`E-03`). Die Stories dazu liegen in [`../foundations/`](../foundations/README.md); den Kontrast prüft axe im Bildabgleich.
