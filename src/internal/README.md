---
validity: living
---

# internal

Teile, die mehrere Bausteine verschiedener Ebenen teilen und die nicht Teil der öffentlichen API sind. Dieser Ordner ist keine Ebene; der Story-Check prüft ihn nicht.

| Ordner | Inhalt |
| --- | --- |
| `action-confirm/` | Der eine Dialog, der vor einer Aktion mit `confirm` fragt (`ActionConfirmHostProvider`) |
| `collection/` | Filter-Menü, Filter-Editor, Anzeige-Menü, Schnellfilter, Überlauf und Gruppenzeichen der Listenzonen |
| `data-table/` | Modell, Zellen, Bearbeiten in der Zelle, Auswahl, Sortierung, Summen und die schmale Form von `DataTable` |
| `keyboard/` | Die Ablage der Tastenbereiche hinter Kürzeln und Command-Palette, die Navigation per Tastatur |
| `list-page/` | Tastatur und Ladestatus der Listenseite |
| `record-list/` | Gemeinsamer Kern von `RowList`, `CollectionList` und `CollectionTiles`: Zeilen, Kacheln, `RowParts`, `TileParts`, Formular je Zeile |

Die Dateien direkt in diesem Ordner sind einzelne Teile, etwa `row-link.tsx`, `chip-form.ts` (die eine Chip-Form mit Familien: Filter-Chip, Auswahl-Knopf, Wert-Chip; sonst schreibt niemand ihre Geometrie), `ListGroup.tsx` (eine Gruppe einer Auswahlliste unter ihrem Kopf, die Combobox, Filterliste und `TagPicker` teilen), `chip-surface.ts` (ob die Chips ringsum ruhig stehen, wie in der Zeile der Werkzeugleiste: aus ohne Fläche und Rand), `field-chip.tsx`, `pressure-chip.tsx` (der Chip einer Stufe der Druckskala, den der Schnellfilter der Priorität und `PressureChips` teilen), `segment-form.ts` (Bahn und Segment der Segmentgruppe in 26 px, die `SegmentedControl` und die Ansichten von `ViewTabs` teilen), `record-tags.tsx` (die Schlagwörter eines Datensatzes im Sekundärbereich der Karte), `tags-area.ts` (ob ein Feld in diesem Bereich steht, wo das Hinzufügen die Form eines Schlagworts hat), `section-card.ts`, `role-value.tsx` (wie ein Wert eines Felds mit Rolle aussieht, in Zelle, Chip und Menü), `page-header-actions.tsx`, `motion.tsx` (die Brücke zu Motion für das, was CSS nicht animiert: Elemente, die gehen, eine Breite, die wächst, Nachbarn, die nachrücken; mit Zeiten aus den Bewegungs-Tokens), `route-state.tsx` und `use-scrolls.ts` (misst, ob ein Rahmen scrollt, damit er nur dann per Tastatur erreichbar ist).

Ändern: Ein Teil kommt hierher, sobald ihn zwei Bausteine brauchen. Was eine Anwendung importieren soll, gehört nicht hierher, sondern in eine Ebene. Typen, die eine Anwendung braucht, exportiert der Baustein, der sie nutzt.
