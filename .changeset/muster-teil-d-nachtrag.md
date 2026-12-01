---
"@meimberg/ui": patch
---

**Muster, Nachtrag zu Teil D.** `PressureChips` ohne `onPressedChange` zeichnet ruhige Chips ohne Knopf (`Chip readOnly`: ein `<span>` derselben Form ohne Fokus und Hover, der Name als Text für Screenreader); sie dürfen im Link einer Kachel stehen. Neu `TagList` (mit `TAG_LIST_MAX`): die Schlagwörter eines Datensatzes in einer Zeile mit „+n“ für den Rest, als eigener Baustein für den Körper einer Kachel; die Meta-Reihe zeigt ihre Schlagwörter damit (`data-slot="tag-list"` statt `meta-tags`).
