---
"@meimberg/ui": minor
---

Felddefinition, Formate und Aktionen als gemeinsame Verträge: `defineFields` mit den Feldtypen Text, Zahl, Währung, Prozent, Dauer, Datum, Uhrzeit, Monat, Zeitraum, Auswahl, Mehrfachauswahl, Verweis, Person und Ja/Nein; `formatNumber`, `formatCurrency`, `formatPercent`, `formatDuration`, `parseNumber`, `parseDuration`; `Action` und `RowActions` mit `ActionButton` und `ActionMenu`.

Neue Felder: `NumberField`, `CurrencyField`, `PercentField`, `DurationField`, `TimeField`, `MonthPicker`, `DateRangePicker` mit Voreinstellungen und `MultiSelect`. `Combobox` sucht mit `loadItems` gegen den Server, mit Zuständen für Laden, Leer und Fehler.
