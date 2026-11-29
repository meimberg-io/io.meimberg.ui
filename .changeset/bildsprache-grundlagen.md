---
"@meimberg/ui": minor
---

**Bildsprache, Grundlagen:** Die Bibliothek legt fest, welche Bedeutung welches Mittel trägt; die Übersicht steht im Storybook unter „01 Tokens/Bildsprache“.

- **Tokens:** Druckskala `--pressure-1` bis `--pressure-4` mit `-text` und `-soft`, geteilt von Priorität und Fälligkeit, und acht Kontextfarben `--context-teal` bis `--context-olive` ohne Rot und Amber, in Hell und Dunkel, als Tailwind-Klassen (`bg-pressure-1`, `text-pressure-1-text`, `bg-pressure-1-soft`, `bg-context-teal`) und im Demo-Theme. Neue Bewegungsrolle `motion-spring`.
- **Rollen an Feldern:** `role: 'priority'` (`select`, Optionen mit `pressure`), `role: 'due'` (`date`, `datetime`), `role: 'context'` (`select` mit `tint` und `initials` an den Optionen, `reference` mit `tint` und `initials` am Datensatz) und `role: 'done'` (`boolean`). Eine Rolle passt nur zu ihren Feldtypen; dafür sind `SelectFieldDefinition`, `DateFieldDefinition` und `ReferenceFieldDefinition` jetzt Typ-Aliase statt Interfaces. Zelle, `FieldValue`, `RecordValue` und die Chips eines Datensatzes zeigen eine Priorität als Punkt und Wort in der Farbe ihrer Stufe, ein Fälligkeitsdatum als `DueLabel` (ohne Datum nichts statt „–“) und einen Kontext als Kachel mit Namen. Felder ohne Rolle sehen aus wie bisher.
- **Neue Bausteine:** `ContextTile` und `EventMarker` (Particles), `PriorityCheck` und `DueLabel` (Atoms), Texte auf Deutsch und Englisch.
- **Typen und Funktionen:** `Pressure`, `ContextTint`, `FieldRole`, `fieldRoleOf`, `dueStatusOf`, `dueDaysOf`, `PRESSURES`, `CONTEXT_TINTS` und `CollectionDefaults.quickFilterGroups` für Schnellfilter unter Überschriften.
