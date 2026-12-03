---
'@meimberg/ui': minor
---

Kennzahlen der `RecordPage` zeigen auch einen Verlauf: `RecordKpi` hat `hint` (eine Zeile, was die Zahl zählt), `trend` (Sparkline), `delta` (Veränderung wie an `KpiTile`) und `comparison` (Vergleichszeitraum, Vorgabe `kpiTile.comparison`). Kacheln und Kopfstreifen zeigen sie gleich; die Veränderung ist dafür aus `KpiTile` in ein gemeinsames Teil gezogen, ohne sichtbare Änderung an `KpiTile`.
