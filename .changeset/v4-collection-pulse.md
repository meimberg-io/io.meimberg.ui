---
"@meimberg/ui": minor
---

Sammlung, Filter und Ansichten aus der Umstellung einer App auf die Bibliothek (Lücken 94 bis 99 und 105).

**Filter eines Felds einschränken (Lücke 94):** Eine Felddefinition nimmt `operators` (die Operatoren ihres Filters als Teilmenge der Operatoren ihres Typs, der erste ist die Vorgabe), `filterValues` (die Werte, die eine Bedingung nennen darf, an Auswahl-, Mehrfachauswahl-, Verweis-, Personen- und Ja/Nein-Feldern; `['true']` macht ein Ja/Nein-Feld, das nur „Ja" filtert) und `maxValues` (höchstens so viele Werte je Bedingung). Filter-Menü und Chips bieten nur das an; mit `maxValues: 1` ersetzt eine Wahl die vorige, mit mehr sind die übrigen Werte an der Grenze gesperrt. `isFilterValid`, `applyFilters` und `parseCollection` halten sich daran, eine Adresse kann also keine Bedingung einschleusen, die der Server ablehnt.

**Grundbedingungen einer Ansicht (Lücke 95):** `CollectionView.baseFilters` gelten, solange die Ansicht aktiv ist, stehen in keinem Chip, zählen nicht als Abweichung und bleiben bei „Alle entfernen". Das Filter-Menü listet sie unter den Feldern als Teil der Ansicht. Die Sammlung wendet sie im Client-Betrieb an (Zeilen, Zähler der Tabs und Chips, `rowsIgnoringFilter`), `collection.baseFilters` trägt sie; ein Server nimmt `appliedFilters(snapshot, views)`. „Speichern als…" übernimmt sie, eine eigene Ansicht trägt sie in der Adresse unter ihren Filtern.

**Standardansicht je Benutzer (Lücke 96):** `useCollection` nimmt `userDefaultView` und `onUserDefaultViewChange`; die Ansicht des Benutzers gewinnt gegen `defaultView`. `ViewTabs` bietet dann am aktiven Tab jeder Ansicht „Als Standard". `useUrlCollection`, `parseCollection` und `serializeCollection` nehmen `userDefaultView`: Eine Adresse ohne Parameter der Sammlung öffnet sie, die Standardansicht der Anwendung steht dann mit ihrer Kennung in der Adresse, damit ein Link bei jedem dieselbe Ansicht öffnet. Neu an der Sammlung: `defaultView`, `userDefaultView`, `setUserDefaultView`.

**Blättern mit Cursor (Lücke 97):** Im Server-Betrieb ohne Gesamtzahl nimmt `useCollection` `nextCursor`. Der Fuß bietet „Weitere laden" und „Von vorn zeigen", der Cursor steht als `snapshot.after` im Zustand und als `after=` in der Adresse. Die Sammlung behält die schon geladenen Zeilen und fügt die des nächsten Cursors an; Filter, Suche, Sortierung, Gruppierung und Ansicht beginnen wieder von vorn. Neu an der Sammlung: `nextCursor`, `startsAfter`, `loadMore`, `loadFromStart`.

**Gruppierung nach Alter (Lücke 98):** `groupBy: 'age'` an einem Datums- oder Zeitpunktfeld bildet die Gruppen Älter, Diese Woche, Gestern, Heute und Ohne Datum (`AGE_GROUP_KEYS`), gegen `today` der Sammlung und den Wochenanfang der Datums-Locale. Die Beschriftungen stehen unter `dataTable` (`ageToday`, `ageYesterday`, `ageThisWeek`, `ageOlder`).

**Filter nur bei passenden Zeilen (Lücke 99):** `filterWhen` am Feld entscheidet, ob sein angehefteter Filter in der Werkzeugleiste steht: `'matches'` nur, solange einer seiner Werte eine Zeile behält (im Server-Betrieb aus `filterCounts`), oder eine Funktion `({rows, filters}) => boolean`. Ein Chip ohne Treffer entfällt dann, statt „0" zu zeigen; ein Feld mit Bedingung zeigt seinen Filter immer.

**Enthält alle (Lücke 105):** Neuer Operator `all` („enthält alle von") für Mehrfachauswahlen, im Filter des Clients, in der Adresse (`f.tags=all:a,b`) und im Filter-Menü. `FilterOperatorLabels` hat dafür `all`.

**Dazu:** `collection.unfilteredTotal` ist die Zahl der Zeilen der Ansicht ohne Filter und Suche (im Server-Betrieb die Option `unfilteredTotal`), damit ein Inhalt „nichts da" von „nichts passt" unterscheidet.

**Umstellung:** Nichts ist Pflicht. Wer `FilterOperatorLabels`, `ViewTabsLabels`, `FilterMenuLabels`, `ListFooterLabels`, `DataTableLabels` oder `GroupRowsLabels` vollständig setzt, ergänzt die neuen Schlüssel. Eine Mehrfachauswahl bietet im Filter-Menü jetzt „enthält alle von"; wer das nicht beantworten kann, setzt `operators` am Feld.
