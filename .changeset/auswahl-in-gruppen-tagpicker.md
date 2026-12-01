---
'@meimberg/ui': minor
---

**Auswahl in Gruppen, `TagPicker`, Anzeige neben der Gruppierung.**

- **Anzeige-Menü neben der Gruppierung:** `ListPage` stellt das Anzeige-Menü rechts neben die Gruppierung über der Karte. Neu `Toolbar display` (Vorgabe `true`); `ListPage` setzt es auf `false`.
- **Ein Zähler in einem Bedienelement ist sein bündiges Fach am Ende, ohne Pfeil dahinter**, auch auf „Weitere Filter“.
- **Auswahlfelder in Gruppen:** `FieldOption.group` und `SelectFieldProps.groups` gruppieren die Optionen wie bei Datensatzfeldern, im Combobox des Formulars und in der Werteliste des Filters, unter einem Kopf (`ListGroup`). Die Werteliste eines Filters sucht ab neun Werten.
- **Kontext-Töne:** Jeder `tint-context-*` gibt Text im eigenen Ton (`--role-text`), so unterscheiden sich Schlagwörter verschiedener Vokabulare.
- **`TagPicker`** (Molecule, `@meimberg/ui/forms`): die eine Art, Schlagwörter zu wählen, im Formular und im Filter. Suche, dann die Schlagwörter je Gruppe als Wolke in ihren Farben, gewählte mit Haken; ein neues Schlagwort in einer der Gruppen aus `createIn` anlegen. `FieldDefinition.create` bekommt die Gruppe als zweites Argument (`create(label, group)`), neu `createIn`. Typ `TagPickerLabels`, Labels unter `tagPicker`.
- **Hinzufügen-Chip in Chip-Höhe** neben den Chips eines Datensatzkopfs.
