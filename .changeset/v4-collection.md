---
"@meimberg/ui": minor
---

Die Sammlung: der eine Zustand einer Liste, den jede Zone liest und schreibt.

**Zustand und Ansichten:** `CollectionState` hält Filter, Suche, Sortierung, Gruppierung, sichtbare Spalten, Spaltenbreiten, Dichte, Ansichtsart und Anzeigeoptionen. `CollectionView` ist ein gespeicherter Zustand, mitgelieferte Ansichten sind `readonly`. `useCollection` hält den Zustand und liefert gefilterte, sortierte und gruppierte Zeilen, wahlweise im Speicher oder im Servermodus. `CollectionProvider` und `useCollectionContext` reichen die Sammlung an die Zonen, `useLocalStorageViews` speichert eigene Ansichten im Browser.

**Filter:** `FilterCondition` aus Feld, Operator und Werten; die Operatoren je Feldart stehen in `FILTER_OPERATORS`. Ein Datumswert darf ein Zeitraum-Kürzel sein (`@thisWeek`), ein Personen- oder Verweiswert `@me` für den angemeldeten Benutzer. Beide werden beim Anwenden aufgelöst, eine gespeicherte Ansicht bleibt also am nächsten Tag und für jeden Benutzer richtig. `applyFilters`, `applySearch`, `sortRows`, `groupRows` und `pageRows` rechnen ohne React.

**Adresse:** `serializeCollection` und `parseCollection` schreiben und lesen den Zustand als Parameter (`view`, `q`, `f.<feld>`, `sort`, `group`, `cols`, `w.<feld>`, `density`, `as`, `d.<option>`, `page`). Nur die Abweichung von der aktiven Ansicht steht in der Adresse.

**Neue Einstiege:**

- `@meimberg/ui/collection`: Felder, Zustand, Adresse, Filter und Formate ohne React und ohne Client-Module. Eine Server-Komponente liest die Adresse mit demselben Code wie der Client.
- `@meimberg/ui/next`: `useUrlCollection` hält den Zustand einer Sammlung in der Adresse einer Next.js-App. Der einzige Einstieg, der `next/*` importiert.
