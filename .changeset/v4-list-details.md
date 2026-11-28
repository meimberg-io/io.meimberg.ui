---
"@meimberg/ui": minor
---

Die Bausteine der Liste schließen ihre Lücken aus den Beispielen.

**Zahlen an den Tabs:** `useCollection({viewCounts})` zählt im Client-Betrieb die Zeilen jeder Ansicht mit deren eigenen Filtern und deren eigener Suche; im Server-Betrieb übergibt die Anwendung die Zahlen als Objekt. `collection.viewCounts` trägt sie, `ViewTabs` zeigt sie am Tab und im Menü „Mehr"; die Zahl gehört zum zugänglichen Namen.

**Angeheftete Filter als Chips:** Ein Feld mit `filterAs: 'chips'` (Auswahl, Person, Verweis, Ja/Nein, Datum) steht in der Werkzeugleiste als Reihe von Schalt-Chips. Neu sind der Baustein `FilterChips`, `filterChips` am Datumsfeld, `options` am Personen- und Verweisfeld und `useCollection({filterCounts})` für die Zahl der Zeilen je Chip. Ein Chip schreibt eine gewöhnliche Bedingung; Zustand und Adresse bleiben, wie sie sind.

**Tabelle:** `wrap` am Textfeld lässt eine Zelle auf bis zu N Zeilen umbrechen; die virtualisierte Tabelle misst jede Zeile. `<FieldValue wrap />` macht dasselbe in einer eigenen Zelle. Die Auswahlspalte ist 40 statt 48 px breit, die Aktionsspalte 80 statt 104 px, bei grobem Zeiger 44 und 104 px; die ganze Zelle der Auswahlspalte schaltet. Die Kartenliste auf schmalen Bildschirmen hält ab 60 Karten nur die sichtbaren im DOM.

**Gruppenkopf:** `groupDescription` und `groupSummary` an `DataTable`, `CollectionTable`, `RowList`, `CollectionList` und `CollectionTiles`. `renderRow` und `renderTile` bekommen im Kontext die Gruppe des Eintrags (`group`). Im Kartenraster ist die Beschriftung einer Gruppe eine Überschrift.

**Behoben:** Die Beschriftung von Gruppenkopf und Summenzeile der Tabelle bleibt beim seitlichen Scrollen stehen; bisher scrollte sie mit den Spalten weg. Eine Werkzeugleiste, deren Zeile keinen Platz mehr hat, blendet alle angehefteten Filter aus, statt sie übereinander zu zeichnen.

**Dichte:** Ansichtenleiste, Werkzeugleiste, Filterzeile, Auswahlleiste, Fuß, Seitenleiste und die Abstände der `ListPage` folgen der Dichte der Sammlung, nicht nur der Inhalt.

**Werkzeugleiste auf dem Handy:** Der Knopf für Filter und Anzeige zeigt unter `sm` nur Icon und Zähler, die Suche behält ihre Breite. Der zugängliche Name des Knopfes trennt die Zahl der Filter jetzt mit einem Komma ab.

**Werkzeugleiste in zwei Zeilen:** Angeheftete Filter fließen in eine zweite Zeile, bevor einer hinter das Filter-Menü rückt; Anzeige, Suche und Aktionen bleiben in der ersten Zeile.

**Datumsfilter:** Datums-, Monats- und Zeitfelder haben die Operatoren `lte` („bis einschließlich") und `gte` („ab einschließlich"); mit einem Zeitraum-Kürzel meint `lte` das Ende und `gte` den Anfang des Zeitraums. Neu ist das Kürzel `@nextWeek` („Nächste Woche"), auch in `DateRangePicker`. Der Datums-Chip „Überfällig" lässt sich mit einem Zeitraum zusammen drücken, der heute enthält (`today`, `thisWeek`, `thisMonth`, `thisQuarter`, `thisYear`, `last30Days`), und schreibt dann `lte @<Zeitraum>`; „Heute und überfällig" ist damit eine gewöhnliche Bedingung. Mit jedem anderen Zeitraum schließen sich die beiden Chips aus.

**Chips und Ansicht:** Ein Chip, der eingeschaltet wird, nimmt „ist leer" und „ist nicht leer" vom selben Feld weg. Lässt ein Chip sein Feld ohne Wert zurück, fällt das Feld auf die Bedingung der aktiven Ansicht zurück, statt den Filter ganz zu entfernen. Bedingungen, die denen der Ansicht gleichen, schreibt jede Filter-Zone in der Reihenfolge der Ansicht; Zustand und Adresse weichen dann nicht ab.

**Neuladen:** Tabelle, Zeilenliste, Kartenraster und Kartenliste zeigen beim Neuladen mit vorhandenen Zeilen eine dünne laufende Linie.

**Umbruch:** Eine einzeilige Zeile einer Spalte mit `wrap` hat die Zeilenhöhe der Dichte, auch mit einem Titel, der die Zeile öffnet.

**Geändert:** Das Sprachpaket hat weitere neue Texte: `filterOperators.onOrBefore`, `filterOperators.onOrAfter` und `dateRangePicker.nextWeek`. `RowListItemContext` hat das neue Feld `group` und einen Typparameter für die Zeile (Vorgabe `unknown`). Das Sprachpaket hat neue Texte unter `viewTabs` (`rowCount`, `rowCountOne`) und `filterMenu` (`chipCount`, `chipCountOne`, `chipOverdue`, `chipNoDate`); ein eigenes vollständiges Sprachpaket ergänzt sie. Das Anzeige-Menü zählt ein Feld mit `column: false` nicht mehr als sichtbare Spalte, auch wenn eine gespeicherte Ansicht es nennt.
