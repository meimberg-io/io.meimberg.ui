---
"@meimberg/ui": minor
---

Listenseite und ihre Zonen: Lücken aus den Beispielen geschlossen.

**Höhe:** `ListPage` hat `layout` (`'fill'` als Vorgabe, `'flow'`). Mit `fill` nimmt die Seite die Höhe ihres Containers, der Inhalt nimmt den Rest und scrollt in sich; Tabelle und Zeilenliste virtualisieren gegen diese Höhe. `CollectionTable`, `CollectionList` und `RowList` nehmen dafür `maxHeight="fill"`. Der Rahmen von `AppShell` hat die Höhe des Viewports, es scrollt der Hauptbereich und nicht mehr das Dokument. Unter `md` fließt die Seite.

**Summen:** In der Tabelle stehen die Summen unter ihren Spalten in der Summenzeile, der Fuß der Seite zeigt dann nur Anzahl und Blättern. Bei Zeilenliste und Kartenraster zeigt der Fuß die Summen. `CollectionSection` zeigt unter einer Tabelle keinen eigenen Fuß mehr.

**Blättern:** Der Fuß blättert nach `pageSize` der Sammlung, die im Client-Betrieb auch die Zeilen schneidet. `pageSize` an `ListPage` und `ListFooter` gilt nur noch im Server-Betrieb für eine Sammlung ohne eigene Seitengröße.

**Aktionen:** `Action` hat `children` für Unteraktionen (Untermenü im Menü und Kontextmenü, Menü am Knopf) und `primary` für die eine Aktion, die im Gruppenkopf als Knopf steht.

**Gruppenkopf:** `RowList`, `CollectionList` und `CollectionTiles` nehmen `groupLabel` und `groupActions`.

**Filter und Anzeige:** Der Filter-Knopf zählt angeheftete Filter, die keinen Platz haben. Der Editor eines Personenfelds bietet „Ich" und schreibt `@me`, sobald die Sammlung den Benutzer kennt. Chips und angeheftete Filter fragen `collection.referenceLabel`. Das Anzeige-Menü zeigt „Spalten" nur bei Ansichtsarten mit Spalten (`columns` an `DisplayViewType`) und bietet „Zeitformat" von selbst, sobald ein sichtbares Feld eine Dauer ist.

**Ansichten und Auswertung:** Das Löschen einer Ansicht fragt nach. `CollectionBreakdown` zählt ohne den Filter auf dem eigenen Feld und nimmt im Server-Betrieb `counts`; ein Filterwert `@me` markiert die Zeile des angemeldeten Benutzers, ein Datums-Kürzel für einen Tag diesen Tag. Der Text-Filter schreibt auch, wenn das Feld den Fokus verliert oder der Editor schließt. `CollectionTable` schreibt Spaltenbreiten in den Zustand der Sammlung.
