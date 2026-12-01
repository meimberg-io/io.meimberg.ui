---
"@meimberg/ui": major
---

Die Dichte ist entfernt. Es gibt eine Stufe und keine Umschaltung zwischen bequem und dicht mehr: Feld und Zeile sind 40 px hoch, der Tabellenkopf 48 px, Zellen haben 16 px Rand. Der Rahmen einer Liste ist fest: Ansichtenleiste, Werkzeugleiste, Fuß, Auswahlleiste, Seitenleiste und die Abstände der `ListPage` sehen in jeder Liste gleich aus. Die Werkzeugleiste ist 48 px hoch, ihre Bedienelemente stehen an jedem Rand 10 px vom Kartenrand entfernt, auch in den Zellen am Ende und im Sekundärbereich.

Was eine Anwendung ändert:

- `density` aus `defaults`, aus dem `state` einer Ansicht und aus `initialState` streichen. `CollectionDensity`, `CollectionState.density` und `setDensity` gibt es nicht mehr.
- Das Anzeige-Menü hat keinen Abschnitt „Dichte“ mehr; die Labels `density`, `comfortable` und `compact` von `displayMenu` entfallen.
- `ListPageSkeleton` nimmt kein `density` mehr.
- `data-density` an einem Element wirkt nicht mehr. Die Tokens `--density-*` heißen jetzt `--field-height`, `--row-height`, `--row-control`, `--row-head-height`, `--cell-padding-x`, `--cell-padding-y` und `--card-inset`; die Klassen `h-field`, `h-row`, `size-row-control`, `h-row-head`, `px-cell-x`, `py-cell-y`, `px-card-x` und `py-card-y` bleiben. `gap-density` und `gap-section` entfallen, ebenso die Abstände `density` und `section` von `Stack` und `Grid`; an ihre Stelle treten `lg` (16 px) und `xl` (24 px).
- Eine Adresse mit `density=` aus einer älteren Version wird ohne Fehler gelesen; der Parameter wird übergangen.
