---
"@meimberg/ui": major
---

`DataTable` ist auf TanStack Table neu umgesetzt und rendert Zeilen aus Felddefinitionen. Die bisherige Spalten-API (`DataTableColumn` mit `header`, `cell`, `cardLabel`, `hideOnCard`) entfällt.

**Neu:** Sortierung mit mehreren Spalten, Auswahl mit Bereich und je Gruppe, Gruppierung mit Summen, feste Spalten, Spaltenbreite, Virtualisierung, Server-Betrieb, Zustände für Laden, Fehler und Leer, Bedienung mit der Tastatur.

**Umstellung:** Die Spalten werden zu Feldern (`defineFields`), `columns={…}` zu `fields={…}`, `getRowKey` zu `getRowId`. Eine eigene Zelldarstellung wandert aus `cell` in die Prop `cells` unter der Kennung des Feldes.
