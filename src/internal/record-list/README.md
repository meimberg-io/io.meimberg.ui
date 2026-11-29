---
validity: living
---

# internal/record-list

Der gemeinsame Kern von `RowList`, `CollectionList` und `CollectionTiles`: Zeilen und Kacheln aus ihren Teilen (`RowParts`, `TileParts` in `types.ts`), Gruppen, Zeilenaktionen, Ziehen und das Formular je Zeile (`use-row-form.ts`, `RowFormScope.tsx`). `role-parts.tsx` leitet aus den Rollen der Felder ab, was eine Zeile oder Kachel einer Sammlung zusätzlich zeigt: Abhakkreis, Fälligkeit, Kontext-Kachel und die Form einer erledigten Zeile. `story-parts.tsx` und `test-harness.tsx` dienen Stories und Tests.

Übersicht und Regeln für alle Teile ohne Export: [`../README.md`](../README.md).
