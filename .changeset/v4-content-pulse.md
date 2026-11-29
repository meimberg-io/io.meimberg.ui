---
"@meimberg/ui": minor
---

Inhalt-Bausteine, Abschnitt und Ladezustand der Listenseite aus der Umstellung einer App auf die Bibliothek (Lücken 93, 100 bis 104 und 106).

**Ladezustand der Listenseite (Lücke 93):** Neues Template `ListPageSkeleton` für die Zeit, bevor es die Sammlung gibt, etwa als `loading.tsx` im App Router: Seitenkopf wie `Page`, darunter Ansichtenleiste (`views`), Werkzeugleiste (`filters`), Inhalt im Ladezustand der Ansichtsart (`viewType`: `table`, `list`, `tiles`, `flow`; `rows`, `columns`, `minTileWidth`) und Fuß (`footer`) als Platzhalter an den Stellen und in den Höhen von `ListPage`, dazu `density` und `layout`. Die Platzhalter sind für Hilfstechnik ausgeblendet, eine Statusmeldung sagt „Liste lädt" (neues Label `listPage.loading`). Ohne Zustand und Hook rendert die Komponente in einer Server-Komponente. Der Next-Starter zeigt sie unter `/requests`.

**Nichts da oder nichts passt (Lücke 100):** `CollectionTable`, `CollectionList` und `CollectionTiles` nehmen `emptyAll` für eine Sammlung ohne jede Zeile; `empty` gilt, wenn Filter oder Suche alle Zeilen ausschließen. Ohne `empty` zeigen sie dann „Keine Treffer" statt „Noch nichts da" (neue Labels `noMatchesTitle` und `noMatchesDescription` in `rowList` und `dataTable`). Im Server-Betrieb liest die Unterscheidung `unfilteredTotal` der Sammlung; ohne diese Zahl gilt eine leere Antwort ohne Filter und Suche als „nichts da".

**Zeile in eine andere Gruppe ziehen (Lücke 101):** `CollectionList` und `CollectionTiles` nehmen `onRowGroupChange({row, field, value, from, to})`. Solange die Sammlung nach einem Feld gruppiert ist, das für die Zeile `editable` ist und dessen Gruppen Werte sind (Auswahl, Ja/Nein, Verweis, Person, Text, Zahl, Datum je Tag), lässt sich ein Eintrag auf eine andere Gruppe ziehen; die Bibliothek hebt die Zielgruppe hervor. Ohne Maus führt „Verschieben nach" im Zeilen- und Kontextmenü zu denselben Gruppen, der Fokus geht mit. Ein Promise markiert den Eintrag als beschäftigt. Neues Label `rowList.moveToGroup`.

**`CollectionSection` mit Auswahlleiste und Inhalt je Ansichtsart (Lücke 102):** `bulkActions(rows)` bietet die Auswahl an und zeigt die Auswahlleiste unter den Zeilen, bei `framed` in der Karte. `content` nimmt wie an `ListPage` einen Inhalt-Baustein je Ansichtsart, `viewTypes` beschriftet sie im Anzeige-Menü; `children` ist damit optional.

**Hervorgehobene Karte (Lücke 103):** `tileEmphasis(row)` an `CollectionTiles` hebt eine Karte als Ganzes hervor: getönte Fläche und Rahmen in der Primärfarbe, unterscheidbar von der Auswahl. `tileTone` aus Lücke 53 bleibt für den Ton als Leiste.

**Fluss als Form des Kartenrasters (Lücke 104):** `CollectionTiles layout="flow"` stellt die Einträge umbrechend wie Wörter, etwa als Wolke von Schlagwörtern; `weight(row)` setzt die Schriftgröße in fünf Stufen vom leichtesten bis zum schwersten Eintrag. Tastatur, Auswahl, Aktionen, Verweise, Gruppen, Laden, Leer und Fehler gelten wie im Raster; hoch und runter führen zum nächsten Eintrag der Zeile darüber oder darunter.

**Gruppen ohne Zeilen (Lücke 106):** `alwaysGroups` (Schlüssel oder `true` für jede Gruppe, die das Feld ohne Zeilen bilden kann) an `DataTable`, `CollectionTable`, `CollectionList` und `CollectionTiles`, im Client- wie im Server-Betrieb; eine fehlende Gruppe steht an ihrem Platz in der Reihenfolge des Felds. `groupEmpty(context)` gibt einer aufgeklappten Gruppe ohne Zeile einen Hinweis unter ihrem Kopf, auch an `RowList` und in der Kartenliste schmaler Bildschirme; die Pfeiltasten gehen an ihm vorbei.

Das Beispiel „Vorhaben" zeigt die Gruppe im Fokus auch ohne Vorhaben mit Hinweis und hebt in jeder anderen Gruppierung die Vorhaben im Fokus hervor.
