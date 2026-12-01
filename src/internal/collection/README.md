---
validity: living
---

# internal/collection

Die Teile der Listenzonen, die `Toolbar`, `FilterMenu`, `FilterChips`, `FilterRow` und `DisplayMenu` teilen: Filter-Editor und Filter-Panel, Anzeige-Panel, Schnellfilter, sichtbare und verdeckte Filter (`shown-filters.tsx` sagt auch, dass eine Werkzeugleiste die gesetzten Bedingungen selbst zeigt, damit eine `FilterRow` daneben nichts doppelt zeigt), Überlauf der Leiste, Zeichen von Optionen und Gruppen, `GroupingControl.tsx` (die Gruppierung als Segmentgruppe über der Liste), `ViewActions.tsx` (Verwerfen und Speichern einer geänderten Ansicht am Ende der Werkzeugleiste), `ViewNameForm.tsx` (der Name einer Ansicht beim Speichern als neue und beim Umbenennen) und der eine Ort für die Summen zwischen Inhalt und Fuß. `test-harness.tsx` stellt eine Sammlung für Tests bereit.

Übersicht und Regeln für alle Teile ohne Export: [`../README.md`](../README.md).
