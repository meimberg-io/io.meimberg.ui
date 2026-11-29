---
"@meimberg/ui": minor
---

Feinschliff an Datensatzseite, Kind-Zeilen und Kennzahlen, aus der Beispielseite „Auftrag".

**`KpiTile`:** Mit `field` (und `row` oder `value`) kommen Beschriftung, Format (Dauer, Währung, Prozent, Zahl und jeder andere Typ, wie `formatFieldText` ihn schreibt) und Ton (`getFieldTone`) aus der Felddefinition; eine App braucht keinen eigenen Schalter mehr. `label` und `tone` überschreiben die Definition. Ein Ton färbt jetzt auch den Wert in der lesbaren Textfarbe (`text-<tone>-text`), nicht nur Chip und Leiste. Ein `sublabel`, das nicht neben den Wert passt, bricht unter ihn um, statt abgeschnitten zu werden.

**`Grid`:** `fill` (`auto-fill`, Vorgabe, oder `auto-fit`) neben `minItemWidth`; mit `auto-fit` füllen wenige Elemente die Zeile, etwa fünf Kennzahlen.

**`RecordRows`:** `numbered` setzt eine erste Spalte „Pos." mit der Stelle jeder Zeile. `reorderable` verschiebt Zeilen über „Nach oben" und „Nach unten" im Zeilenmenü und mit Alt+Pfeil hoch/runter; je Feld speichert eine Verschiebung als neue Änderung `{action: 'move', name, from, index, row}` an `saveRow` (`RecordRowChange`). Eine nummerierte oder verschiebbare Tabelle sortiert nicht über ihre Spaltenköpfe. Die Anzahl im Summenfuß schreiben die neuen Labels `rowCount` und `rowCountOne`, etwa „4 Positionen".

**`RecordPage`:** Ein Abschnitt mit `placement: 'below'` steht unter Hauptbereich und Eigenschaftenspalte über die ganze Breite der Seite, damit eine breite Kind-Tabelle nicht neben der Eigenschaftenspalte gestaucht wird.

**`FormDialog`:** `headerEnd` nimmt passiven Inhalt am Ende der Titelzeile vor dem Schließen-Knopf auf, etwa den Kontext mit Icon; im schmalen Dialog steht er unter dem Titel.

**Umstellung:** Wer `RecordRowChange` vollständig unterscheidet, behandelt zusätzlich `move`. Eigene deutsche Label-Pakete für `recordRows` ergänzen `position`, `moveUp`, `moveDown`, `rowCount` und `rowCountOne`. Kacheln mit `tone` zeigen ihren Wert jetzt farbig.
