---
"@meimberg/ui": minor
---

Ein Filter-Chip schaltet genau sich selbst um. Bisher kehrte ein Feld, dessen letzter Chip ausgeschaltet wurde, zur Bedingung der aktiven Ansicht zurück: In einer Ansicht mit „fällig bis heute“ ließen sich „Überfällig“ und „Heute“ nie beide abwählen, ein Klick auf „Heute“ drückte wieder „Überfällig“ und „Heute“. Jetzt ist, was gedrückt ist, der Filter des Feldes; der letzte Chip lässt das Feld ohne Bedingung. Eine Ansicht, die nicht weiter werden darf, hält ihre Bedingung in `baseFilters`.

Neu: `filterChipLabels` an einem Datumsfeld benennt einzelne Chips, etwa `{thisWeek: 'Woche'}`. Das Beispiel Aufgabenliste bietet Überfällig, Heute und Woche.
