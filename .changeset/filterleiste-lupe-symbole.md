---
'@meimberg/ui': minor
---

**Filterleiste ruhiger.**

- **Gruppierung nur als Symbole:** Jedes Segment ist ein Icon nach der Art des Felds, benannt durch „Pro …“, das auch sein Tooltip ist. Die Beschriftung „Gruppieren“ entfällt (Label `groupingCaption` entfernt).
- **Suche als Lupe:** Die Suche steht immer als Lupe am Ende der Zeile. Sie öffnet das Feld an ihrem Platz, mit dem Fokus darin; das Feld bleibt offen, solange es den Fokus oder einen Begriff hat, Escape in einem leeren Feld schließt es. `/` öffnet und fokussiert sie.
- **„Filter“ abschaltbar:** Neu `filterMenu` an `ListPage` und `Toolbar` (Vorgabe `true`). Mit `false` fehlt das allgemeine Filter-Menü, wenn die angehefteten Schnellfilter alles Nötige erreichen; Bedingungen auf anderen Feldern stehen weiter im Sekundärbereich.
