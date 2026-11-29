---
"@meimberg/ui": minor
---

Neue Eingaben und Anzeigen an der Felddefinition.

**Schieberegler:** `input: 'slider'` an einem `number`- oder `percent`-Feld gibt einen Schieberegler zwischen `min` und `max` in Schritten von `step`, Vorgabe 0 bis 100 in Schritten von 1; ein Prozentfeld zählt dabei in Prozent, wie sie dastehen. Der Wert steht daneben und wird als `aria-valuetext` angesagt. Pfeiltasten, Bild auf und ab, Pos1 und Ende bewegen den Griff. Übernommen wird, wenn der Zeiger loslässt, nach Tasten mit Eingabe oder beim Verlassen; im Chip steht der Regler im Popover, in der Tabellenzelle ist er der Editor. Neuer Baustein `SliderField`. Das Zahlenfeld hält einen getippten Wert in gesetzten `min` und `max`.

**Punkte-Wertung:** `input: 'rating'` an einem `number`-Feld gibt Punkte von 1 bis `max` (Vorgabe 5). `WeightDots` ist dafür eine echte Optionsgruppe: ein Tab-Halt, Pfeiltasten wählen, Pos1 und Ende die Enden, ein Klick wählt und übernimmt. `onChange(value, via)` sagt, ob Zeiger oder Tastatur gewählt haben, und `value` darf `null` sein. Lesend ist `WeightDots` ein Bild mit dem Namen „3 von 5" statt einer Gruppe deaktivierter Optionen; das neue Label `weightDots.value` schreibt ihn. Ein Feld mit Wertung liest sich in Feld und Zelle als seine Punkte und steht auch in der ruhigen Darstellung offen.

**Eigene Option und eigener Wert:** `renderOption` und `renderValue` an einem `reference`- oder `person`-Feld setzen, wie eine Option in der Liste und der gewählte Datensatz in der Eingabe aussehen, etwa mit dem Statuspunkt. Sie bekommen den Datensatz mit allen Eigenschaften der Anwendung und gelten im Feld, im Chip und im Editor der Zelle. Der Editor der Zelle bietet dazu jetzt die `options` des Felds an und zeigt bei Personen den Avatar.

**Mehrzeiliger Text:** `multiline` an einem `text`-Feld gibt eine Textfläche, `true` mit drei Zeilen, eine Zahl mit so vielen. Eingabe bricht die Zeile um, Cmd+Eingabe oder Strg+Eingabe und das Verlassen übernehmen, im Feld, im Chip und in der Zelle. Der Wert behält seine Zeilenumbrüche, lesend am Datensatz und in einer Zelle mit `wrap`.

**Begleitwert:** `suffix: (value, row) => ReactNode` am Feld steht passiv hinter Wert und Eingabe eines `RecordField`, etwa der Anteil einer Dauer an der Summe, und folgt dem Entwurf.

**Darstellung je Feld:** `presentation` steht jetzt auch am Platz eines Felds (`FieldPlacement`, neuer Typ `FieldPresentation`) und geht der von `RecordFields` vor. So liest ein langer Text in einem ausdrücklichen Formular ruhig mit Stift.

**Prozent als Balken:** `display: 'bar'` an einem `percent`-Feld zeigt den Wert als Balken mit dem Wert daneben, im Ton des Werts, in Feld, Zelle und `KpiTile` mit `field`. Neuer Baustein `PercentBar`.

**Hilfsfunktionen:** `numericInputOf`, `numericBoundsOf`, `multilineRowsOf` und `percentDisplayOf` lesen die neuen Angaben ohne React.

**Barrierefreiheit:** Der Schieberegler aus `ui/slider` trägt Name, Beschreibung, `id` und `aria-invalid` am Griff mit der Rolle `slider` statt an der Wurzel; `getValueText` setzt `aria-valuetext`.
