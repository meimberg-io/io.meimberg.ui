---
"@meimberg/ui": minor
---

Die Sammlung: der eine Zustand einer Liste, den jede Zone liest und schreibt.

**Zustand und Ansichten:** `CollectionState` hält Filter, Suche, Sortierung, Gruppierung, sichtbare Spalten, Spaltenbreiten, Dichte, Ansichtsart und Anzeigeoptionen. `CollectionView` ist ein gespeicherter Zustand, mitgelieferte Ansichten sind `readonly`. `useCollection` hält den Zustand und liefert die Zeilen, die zu Filter und Suche passen (`collection.rows`); sortiert und gruppiert werden sie im Inhalt-Baustein. Mit `pageSize` ist `collection.rows` die aktuelle Seite, geschnitten aus den sortierten und gruppierten Zeilen. Im Server-Betrieb bleiben die Zeilen, wie die Anwendung sie übergibt. Eine Seite hinter der letzten wird zur letzten, im Snapshot und in der Adresse. `fields`, `rows`, `views`, `userViews`, `viewTypes` und `selection` sind `readonly`-Listen; `DEFAULT_COLLECTION_STATE` ist eingefroren. Eine gespeicherte Ansicht wird ohne Bedingungen auf Felder aufgelöst, die es nicht mehr gibt. `CollectionProvider` und `useCollectionContext` reichen die Sammlung an die Zonen, `useLocalStorageViews` speichert eigene Ansichten im Browser.

**Filter:** `FilterCondition` aus Feld, Operator und Werten; die Operatoren je Feldart stehen in `FILTER_OPERATORS`. Ein Datumswert darf ein Zeitraum-Kürzel sein (`@thisWeek`), ein Personen- oder Verweiswert `@me` für den angemeldeten Benutzer. Beide werden beim Anwenden aufgelöst, eine gespeicherte Ansicht bleibt also am nächsten Tag und für jeden Benutzer richtig. Ein Datums-Kürzel gilt nur, wenn es eine der Voreinstellungen ist (`DATE_RANGE_PRESET_IDS`). Der Wert eines Personen- oder Verweisfelds ist genau ein Datensatz; Filter, Suche, Sortierung und Gruppierung lesen ihn gleich. Ein Datum mit Zeitanteil zählt überall zu seinem Tag. `applyFilters`, `applySearch`, `sortRows`, `groupRows` und `pageRows` rechnen ohne React.

**Adresse:** `serializeCollection` und `parseCollection` schreiben und lesen den Zustand als Parameter (`view`, `q`, `f.<feld>`, `sort`, `group`, `cols`, `w.<feld>`, `density`, `as`, `d.<option>`, `page`). Von einer mitgelieferten Ansicht (`readonly: true`) steht nur die Abweichung in der Adresse. Eine Ansicht eines Benutzers steht mit ihrer Kennung und dem ganzen Zustand darin, damit ein Link auch bei jemandem dieselbe Liste öffnet, der die Ansicht nicht hat. `parseCollection` nimmt `viewTypes` und liest dann nur angebotene Ansichtsarten; `sort` und `group` nehmen nur sortierbare und gruppierbare Felder. `serializeCollection` nimmt `fields` und lässt dann eine Spaltenliste mit allen Feldern weg, wie die Sammlung sie nicht als Abweichung zählt. Die Präfixe `f`, `d` und `w` werden mit einem Fehler abgelehnt.

**Neue Einstiege:**

- `@meimberg/ui/collection`: Felder, Zustand, Adresse, Filter und Formate ohne React und ohne Client-Module. Eine Server-Komponente liest die Adresse mit demselben Code wie der Client.
- `@meimberg/ui/next`: `useUrlCollection` hält den Zustand einer Sammlung in der Adresse einer Next.js-App. Der einzige Einstieg, der `next/*` importiert.

**Suche:** `applySearch` und die Suche der Sammlung finden Zahlen und Daten auch so, wie die Tabelle sie in der Sprache zeigt (`06.05.2026`, `1.234,50`). Ein Feld sagt mit `searchable`, ob die Suche hineinschaut; die Vorgabe folgt `filterable`.

**Woche und Tag:** Die Sammlung liest den Wochenanfang aus der Datums-Locale, die reinen Funktionen beginnen ohne Angabe am Montag. `weekStartOf(dateLocale)` liefert den Wert für einen Server. Eine Anwendung, die auf dem Server rendert, übergibt `today`.

**Next.js:** `useUrlCollection` nimmt `userViews` als eigene Option. Beide Hooks lesen eine gemeinsame Konfiguration: `const config = {fields, views, userViews, defaults, defaultView, viewTypes}`, dann `useUrlCollection(config)` und `useCollection({...config, id, rows, getRowId, ...address})`. Zwei Sammlungen in einer Adresse bauen ihre Änderungen aufeinander auf, auch wenn eine Navigation noch unterwegs ist.

**Gesteuerter Zustand:** Übernimmt der Besitzer eines gesteuerten Snapshots eine Änderung nicht, baut die nächste Änderung auf seinem Snapshot auf und nicht auf der abgelehnten.

**Öffentliche Namen:** `@meimberg/ui` und `@meimberg/ui/collection` exportieren aus dem Zustand der Sammlung eine feste Liste von Namen. Für den Datensatz eines Verweises gibt es `getFieldReference(value)`.
