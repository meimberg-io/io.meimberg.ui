---
validity: living
---

# ui

Die unveränderten Vendor-Bausteine aus shadcn und Radix, etwa `dialog`, `popover`, `sheet`, `sidebar`, `card`. Dieser Ordner ist keine Ebene. Jede Datei ist über `@meimberg/ui/ui/<name>` erreichbar.

Ändern: Ein weiterer Baustein wird aus Upstream hierher kopiert und an die Tokens angepasst. Jede Abweichung von Upstream steht im README unter „Vendor-Änderungen“. Eigenbauten liegen nie hier, sondern in ihrer Ebene.

## Vendor-Änderungen

- `card.tsx`: `Card` ist seit `E-12` die Rolle `surface-card` (Kartenfläche, Rand 12 %, Radius 10, Kartenschatten); `interactive` ergänzt den Hover-Akzent. `CardSecondary` ist neu: der Sekundärbereich am Fuß einer Karte, zu ohne Inhalt, auf- und zufahrend über Zeilen von `0fr` auf `1fr`. Der Abschnitt einer Datensatzseite (`internal/section-card.ts`) nutzt ihn ohne `Card`.
