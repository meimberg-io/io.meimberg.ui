---
'@meimberg/ui': major
---

**Eingabefelder als Linie mit einem Hauch Tönung, Priorität auf fünf Stufen, Aktionen neben dem Feld, Ja/Nein als Checkbox.** Major, weil `Pressure` von vier auf fünf Stufen wächst: ein erschöpfendes `Record<Pressure, …>` in einer Anwendung kennt die Stufe 5 nicht und bricht den Typecheck; die Stufen 3 und 4 meinen jetzt Gelb und Blau, Grau liegt auf 5. Dazu kommen ein neuer Pflichtschlüssel im Sprachpaket (`PriorityCheckLabels.medium`, `RecordFieldLabels.tomorrow` und `me`) und andere Plätze für Aktionen und Leeren-Knöpfe.

Neu und geändert:

- **Feldfläche.** Jedes Eingabefeld (`TextField`, Textfläche, `Select`, `Combobox`, `MultiSelect`, `TagInput`, Zahl-, Betrags- und Dauerfelder, die Picker für Datum, Monat und Zeitraum, der Markdown-Editor, die Spur eines `SegmentedControl` im Feld) hat eine Haarlinie in `--input` (jetzt `hsl(38 17% 88%)`) auf dem neuen Token `--field` (kaum dunkler als Weiß, dunkel eine Stufe über der Karte); beim Überfahren dunkelt die Linie zu `--input-hover`. Dazu `--field-due` und `--field-due-border` für den Fälligkeitston (`data-due="true"` an `field-shell`) und `--control-line` für die Checkbox. Ein Theme, das `--field` nicht setzt, bekommt die neutralen Werte; ein dunkles Theme setzt es mit. Knöpfe behalten ihr Weiß.
- **Druckskala mit fünf Stufen.** `Pressure` ist `1 | 2 | 3 | 4 | 5`: 1 Rot, 2 Orange, 3 Gelb, 4 Blau, 5 Grau. Neu `--pressure-5*`, `tint-pressure-5`, `bg-pressure-5`; `PRESSURES`, `PressureChips`, `PriorityCheck`, die Filter-Chips und die Gruppenköpfe kennen die fünfte Stufe. Fällig heute bleibt Stufe 2 (jetzt Orange). `PriorityCheck` nennt Stufe 3 „Mittel“ (`labels.medium`), 4 „Normal“, 5 „Niedrig“. Die Rolle `ring-chosen` ist der 1-px-Ring einer gewählten Zelle.
- **`input: 'scale'`** an einer Auswahl mit `role: 'priority'`: eine Spur aus gleich breiten Zellen mit Punkt (7 px) und Wort je Stufe; die gewählte Zelle ist eine weiße Pille mit Ring und Schrift in der Farbe ihrer Stufe. `SegmentedControl` hat dafür `look="field"` und `option.pressure`.
- **Aktionen neben dem Feld.** `FieldActions` zeichnet Ghost-Knöpfe in der Höhe des Felds neben ihm, nie in dessen Rahmen; das eingebaute Leeren der Auswahlen, Personen, Verweise und Datumsfelder wandert hinaus, sobald `clear` platziert ist. Bis zu drei Aktionen stehen sichtbar (`MAX_FIELD_EDGE_ACTIONS` ist 3, `FieldEdgeActions` ein Tupel bis drei), weitere hinter „…“ in derselben Reihe. Neue Vorgaben `tomorrow` (Datum, Zeitpunkt) und `me` (Personenfeld); `me` setzt die Person aus `UiProviders currentPerson` (neu, auch `UiCurrentPersonProvider` und `useCurrentPerson`) und steht ohne sie nicht da. `FieldAction.pressed(context)` macht eine Aktion zum Umschalter mit `aria-pressed`. `FieldActionsProps.size` hat keinen festen Vorgabewert mehr: ohne ihn hat der Knopf die Höhe eines Felds.
- **Ja/Nein im Feld ist eine `Checkbox`** (16 px, Radius 4,5 px, Linie 1,5 px in warmem Grau, gewählt in der Textfarbe gefüllt, weißes Häkchen), der Hinweis (`placeholder`) steht als klickbare Beschriftung daneben. Die Gestalt der `Checkbox` selbst folgt dem überall.
- Das Beispiel Ticket ist umgestellt: Priorität 1 bis 5 als Skala, Frist mit Heute, Morgen und Leeren, Zuweisung mit „Ich“, „Intern“ als Checkbox, „Abhängig von“ zeigt offene Tickets und mit „Alle zeigen“ alle.

Umstellung in einer Anwendung:

- `Record<Pressure, …>` um die Stufe 5 ergänzen; eine Priorität „Normal“ auf Blau gehört auf Stufe 4, „Niedrig“ auf 5 (bisher 3 und 4). Eigene Themes setzen `--pressure-5*` und `--field`, `--input-hover`, `--control-line*`.
- Eigene Sprachpakete ergänzen `priorityCheck.medium` und `recordField.tomorrow` und `me`.
- Wer das Leeren eines Auswahlfelds im Feld erwartete (`hasOwnClear` entfällt), findet den Knopf jetzt neben dem Feld; eine eigene Eingabe mit `FieldInput` setzt dafür `FieldActions` daneben, wie es `RecordField` tut. `FieldInput` im Feld hat keine eigenen Leeren-Knöpfe mehr.
- Wer `Switch` für ein Ja/Nein-Feld erwartete, erhält eine `Checkbox`; ein `role="switch"`-Selektor in Tests wird `role="checkbox"`.
