---
validity: living
---

# Migration von v3 auf v4

## Was die Lint-Regeln in Pulse melden

Stand 28.11.2026, gelaufen gegen Pulse im Commit `69719b45` mit `@meimberg/ui` 3.2.0. Die Regeln liefen lesend über alle 644 `.ts`- und `.tsx`-Dateien unter `io.meimberg.pulse/app/src`, mit einer ESLint-Konfiguration außerhalb beider Repositories. Pfade in den Tabellen sind relativ zu `app/src/app/(app)/`, sofern sie nicht mit `components/` beginnen; dann sind sie relativ zu `app/src/`. Die Zahl in Klammern ist die Zahl der Befunde in der Datei.

| Regel | Befunde | Dateien |
| --- | --- | --- |
| `meimberg/no-free-list-slots` | 17 in 8 Dateien | `garden/clusters/[id]/components/MembersToolbar.tsx` (5), `tags/tags-view.tsx` (4), `inbox/inbox-view.tsx` (2), `buckets/[id]/_components/BucketInboxView.tsx` (2), `todo/components/FilterBar.tsx` (1), `garden/components/GardenFilterBar.tsx` (1), `missions/components/MissionsFiltersBar.tsx` (1), `signals/components/FilterBar.tsx` (1) |
| `meimberg/intro-is-passive` | 9 in 4 Dateien | `todo/todo-view.tsx` (5), `inbox/inbox-view.tsx` (2), `buckets/[id]/_components/BucketTaskView.tsx` (1), `buckets/[id]/_components/BucketInboxView.tsx` (1) |
| `meimberg/collection-needs-list` | 1 in 1 Datei | `settings/routing-jobs/routing-jobs-view.tsx` (1) |
| `meimberg/toolbar-only-in-list` | 0 | keine |
| `meimberg/no-raw-number-format` | 2 in 1 Datei | `components/molecules/AttachmentsSection.tsx` (2) |
| `meimberg/no-raw-motion` | 10 in 7 Dateien | `garden/components/UnifiedItemCard.tsx` (2), `todo/components/ShortcutTabs.tsx` (2), `components/atoms/PrioCheck.tsx` (2), `inbox/components/InboxStatsBar.tsx` (1), `missions/components/MissionCard.tsx` (1), `todo/components/ContextCardsStrip.tsx` (1), `components/atoms/TagSelector.tsx` (1) |

`toolbar-only-in-list` hat keinen Befund: Die sechs Zonen des Listen-Templates (`Toolbar`, `FilterMenu`, `FilterControl`, `DisplayMenu`, `ViewTabs`, `FilterRow`) gibt es in v3 noch nicht. `Select variant="pill"` meldet die Regel nicht, weil die Pill auch ein Feld ist, das in Dialogen und im Kopf eines Datensatzes einen Wert bearbeitet.

Der Befund von `collection-needs-list` steht nicht im Abgleich: Die Routing-Jobs zeigen eine `DataTable` in einer `Page`. Von den fünf Bausteinen, die die Regel kennt, gibt es in v3 nur `DataTable`.

Die beiden Befunde von `no-raw-number-format` formatieren eine Dateigröße in KB und MB.

Die folgende Tabelle geht die Abweichungen aus dem [Abgleich](patterns/2026-11-27_abgleich-pulse-linear-twenty-attio.md) durch. Der Befund zu `R-02` nennt drei Seiten und steht deshalb in drei Zeilen.

| Befund aus dem Abgleich | Gemeldet durch | Anmerkung |
| --- | --- | --- |
| `R-06`: Die Kontext-Kacheln über der Todo-Liste setzen denselben Filter wie das Dropdown in der Leiste (`todo/todo-view.tsx`, `ContextCardsStrip`). | `intro-is-passive` | `todo/todo-view.tsx`, Zeile 362: `ContextCardsStrip` mit `onChange` im `intro`. Dieselbe Regel meldet dort zwei `Chip` mit `onRemove` (Zeilen 336 und 347), die den Filter nach Mission und Objective im Einstieg zeigen. |
| `R-06`: Die Kacheln der Inbox filtern nach Medientyp (`inbox/components/InboxStatsBar.tsx`). | `intro-is-passive` | Gemeldet an der Verwendung, `inbox/inbox-view.tsx`, Zeile 225: `InboxStatsBar` mit `onSelect`. In der Datei des Bausteins meldet nur `no-raw-motion`; das betrifft den Befund nicht. |
| `R-06`: Die Kennzahlen über der Missions-Liste filtern mit eigenem Zustand (am Screenshot gesehen). | Nicht gemeldet | Im Quelltext gibt es nichts zu melden: Die vier `KpiTile` im `intro` von `missions/missions-view.tsx` haben keine Prop mit `on` und keinen Klick. Die Kachel „Aktiv" ist über `variant` hervorgehoben, nicht gewählt. |
| `R-04`: Der Status-Filter erscheint erst, wenn eine Stage gewählt ist (`garden/components/GardenFilterBar.tsx`). | `no-free-list-slots` | Zeile 49: Rückgabetyp des Helfers, ein `Pick` über `ListPageProps` mit den Slots `filters` und `search`. Gemeldet ist die Bauweise, nicht die Bedingung vor dem zweiten Filter. |
| `R-08`: Die Tabs „Aktuell, Heute, Warten, Alle" sind eine eigene Komponente (`todo/components/ShortcutTabs.tsx`). | `intro-is-passive` | Gemeldet an der Verwendung, `todo/todo-view.tsx`, Zeile 370: `ShortcutTabs` mit `onChange`. In der Datei des Bausteins meldet nur `no-raw-motion`. |
| `R-09`: Der Gruppierungs-Umschalter ist zweimal von Hand entwickelt und steht im Einstieg (`todo/components/GroupingToolbar.tsx`, `inbox/components/InboxGroupingToolbar.tsx`). | `intro-is-passive` | Gemeldet an der Verwendung: `todo/todo-view.tsx`, Zeile 376, und `inbox/inbox-view.tsx`, Zeile 233. Dazu zwei Stellen, die der Abgleich nicht nennt: `buckets/[id]/_components/BucketTaskView.tsx`, Zeile 129, und `BucketInboxView.tsx`, Zeile 137. Dass es zwei Bausteine für dieselbe Aufgabe sind, sieht keine Regel. |
| `R-09`: Die Sortierung steht im Filter-Slot (`garden/clusters/[id]/components/MembersToolbar.tsx`, `tags/tags-view.tsx`). | `no-free-list-slots` | `MembersToolbar.tsx`: Import von `FilterBar` (Zeile 7) und die Slots `filters`, `view`, `search`, `actions` (Zeilen 48, 65, 77, 80). `tags-view.tsx`: die Slots `filters`, `view`, `search`, `filterActions` (Zeilen 92 bis 95). Gemeldet ist der Slot, nicht dass sein Inhalt eine Sortierung ist. |
| `R-03`: Die Todo-Leiste hat drei Gruppen mit Trennlinien; Beschriftungen fallen weg, Chips schrumpfen zu Icons (`todo/components/FilterBar.tsx`). | `no-free-list-slots` | Zeile 95: Rückgabetyp des Helfers, ein `Pick` über `ListPageProps` mit den Slots `filters`, `search`, `filterTint`, `filterBelow`. Gemeldet ist die Datei, nicht der Überlauf. |
| `R-02`: Eigene Filterzeile ohne `ListPage` bei den Mails (`inbox/mails/mails-view.tsx`). | Nicht gemeldet | Siehe unten. |
| `R-02`: Eigene Filterzeile ohne `ListPage` in den Bucket-Einstellungen (`settings/buckets/buckets-view.tsx`). | Nicht gemeldet | Siehe unten. |
| `R-02`: Eigene Filterzeile ohne `ListPage` in den Evolution-Einstellungen (`settings/evolution/evolution-view.tsx`). | Nicht gemeldet | Siehe unten. |
| `R-30`: Ein eigener Filter-Chip mit Zähler steht neben dem `Chip` der Bibliothek (`todo/components/PrioFilterChip.tsx`). | Nicht gemeldet | Siehe unten. Die Datei, die ihn verwendet, ist über `no-free-list-slots` gemeldet. |

## Was keine Regel erkennt

- **Filterzeile der Mails** (`inbox/mails/mails-view.tsx`, `R-02`): Die Zeile besteht aus einem `div` und der eigenen Hülle `FilterSelect` um ein `Select` in der Feld-Variante. Die Zeilen darunter sind ein eigener Baustein der Anwendung. Es kommt weder ein Filter-Bauteil der Bibliothek noch ein Sammlungs-Baustein vor, an dem eine Regel ansetzen könnte.
- **Filterzeile der Bucket-Einstellungen** (`settings/buckets/buckets-view.tsx`, `R-02`): Ein `TextField` als Suche, das eigene `ContextDropdown` und ein `Select variant="pill"` für den Bucket-Typ in einem `div`. Die Pill ist ein erlaubter Baustein, die übrigen Teile sind Formularfelder oder eigene Bausteine. Die Zeilen darunter sind eigene Bausteine der Anwendung.
- **Filterzeile der Evolution-Einstellungen** (`settings/evolution/evolution-view.tsx`, `R-02`): Zwei `Select` in der Feld-Variante und ein `Input` aus `@meimberg/ui/ui/input` in einem `div`. Der Inhalt darunter ist kein Sammlungs-Baustein der Bibliothek.
- **Von Hand gebaute Filterzeilen allgemein:** Eine Filterzeile aus `Select` in der Feld-Variante oder als Pill ist für den Linter unsichtbar; sie wird bei der Migration im Review gefunden.
- **`PrioFilterChip`** (`todo/components/PrioFilterChip.tsx`, `R-30`): Ein `button` mit eigener CSS-Klasse, ohne Baustein der Bibliothek. Die Regeln kennen nur Bausteine, die aus `@meimberg/ui` importiert sind.
- **Missions-Kennzahlen** (`R-06`): Die Kacheln haben im Quelltext keinen Klick. Der Befund aus dem Screenshot ist im Code nicht bestätigt, es gibt nichts zu erkennen.
- **Verwendung der Slot-Helfer:** Fünf Seiten reichen die Slots als Spread eines importierten Helfers an `ListPage`: `todo/todo-view.tsx` (Zeile 398), `buckets/[id]/_components/BucketTaskView.tsx` (140), `missions/missions-view.tsx` (185), `garden/garden-view.tsx` (230), `signals/signals-view.tsx` (324). Die Regel liest eine Datei und sieht die Schlüssel des Helfers dort nicht. Gemeldet ist jeweils der Rückgabetyp in der Datei des Helfers. `missions-view.tsx`, `garden-view.tsx` und `signals-view.tsx` haben deshalb selbst keinen Befund.
- **Dateien der Bausteine:** `intro-is-passive` meldet die Stelle, an der ein Baustein mit Handler im `intro` steht. In `ContextCardsStrip.tsx`, `InboxStatsBar.tsx`, `ShortcutTabs.tsx`, `GroupingToolbar.tsx` und `InboxGroupingToolbar.tsx` selbst meldet sie nichts.
- **Inhalt eines Befunds:** Die abhängige Sichtbarkeit (`R-04`), der Überlauf der Leiste (`R-03`) und die Sortierung im Filter-Slot (`R-09`) sind nur als Bauweise gemeldet. Was im Slot steht, wertet keine Regel aus.
- **Zahlen über `toLocaleString`:** `no-raw-number-format` meldet `toLocaleString` nie, weil sich eine Zahl ohne Typinformation nicht von einem Datum unterscheiden lässt. In Pulse entgeht ihr dadurch nichts: Die drei Aufrufe in `.tsx`-Dateien formatieren ein Datum.
