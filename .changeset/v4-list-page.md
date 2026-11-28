---
"@meimberg/ui": major
---

`ListPage` ist der Seitentyp `ST-01` mit festen Zonen und liest eine Sammlung. Die freien Slots `filters`, `view`, `search`, `filterActions`, `filterTint`, `filterBelow` und `children` entfallen, ebenso `FilterBar` mit `FilterBarProps`.

**Neu an `ListPage`:** `collection` (aus `useCollection`), `content` mit einem Inhalt-Baustein je Ansichtsart, `intro`, `toolbarActions`, `viewTypes`, `displayOptions`, `rowActions`, `onRowOpen`, `bulkActions`, `aside`, `asideTitle`, `pageSize`, `totals`, `searchPlaceholder`. Die Seite zeigt Ansichtenleiste, Werkzeugleiste, Filterzeile, Inhalt, Auswahlleiste, Fuß und Seitenleiste in fester Reihenfolge; eine Zone ohne Inhalt blendet sich aus.

**Neue Inhalt-Bausteine an der Sammlung:** `CollectionTable` (`DataTable`), `CollectionList` (Zeilenliste mit `renderRow`), `CollectionTiles` (Kartenraster mit `renderTile`). Sortierung, Gruppierung mit Summen, Auswahl, Zeilenaktionen, Dichte und die Zustände Laden, Leer und Fehler verhalten sich in allen drei gleich. `RowList` ist die Zeilenliste ohne Sammlung. `CollectionSection` ist eine Sammlung innerhalb einer anderen Seite, mit Werkzeugleiste nur auf Wunsch.

**Neu an `Page`:** `actions` nimmt neben `ReactNode` auch `Action[]` (erste Aktion als Hauptknopf, bis zu zwei weitere als Knöpfe, der Rest im Menü), dazu `linkComponent` für Aktionen mit `href` und der Slot `banner` unter dem Seitenkopf. Die bisherige Nutzung von `Page` bleibt gültig.

**Umstellung:** Die Felder der Liste einmal mit `defineFields` beschreiben, den Zustand mit `useCollection` halten und an `ListPage` geben. Filter, Sortierung, Suche und Ansichtsumschalter aus den alten Slots entfallen ersatzlos, sie entstehen aus Feldern und Sammlung. Die bisherigen `children` werden zu `content`: eine Tabelle zu `CollectionTable`, eigene Zeilen zu `CollectionList` mit `renderRow`, eigene Karten zu `CollectionTiles` mit `renderTile`. Eine `FilterBar` über einer Liste innerhalb einer Seite wird eine `CollectionSection` mit `toolbar`.
