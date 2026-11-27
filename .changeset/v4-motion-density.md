---
"@meimberg/ui": minor
---

Tokens für Bewegung und Dichte.

**Bewegung:** vier Dauern (`--motion-duration-instant`, `-fast`, `-base`, `-slow`) und drei Kurven (`--motion-ease-out`, `-in`, `-in-out`), dazu die Rollen `motion-feedback`, `motion-overlay`, `motion-panel`, `motion-layout` und `motion-move` als Utilities. Die einfachen `transition-*`-Klassen folgen der Rolle für Rückmeldung.

**Dichte:** zwei Stufen, bequem und dicht, gesetzt mit `data-density="compact"` an einem beliebigen Element. Feldhöhe, Zeilenhöhe, Kopfhöhe und Zellabstand folgen der Stufe; `field-shell` und die Tabellenzellen lesen sie. Bequem entspricht den bisherigen Maßen.
