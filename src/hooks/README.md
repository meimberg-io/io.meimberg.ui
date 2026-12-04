---
validity: living
---

# hooks

Hooks und Kontexte der Bibliothek: Sammlung (`use-collection.ts`, `collection-context.tsx`), Formular (`use-record-form.ts`, `form-context.tsx`, `form-field-context.ts`), Abfrage beim Verlassen, Tastatur (`use-shortcuts.ts`), Verweise (`link-context.tsx`), die angemeldete Person für die Feldaktion `me` (`current-person-context.tsx`), Aktionen mit Eingabe und Rückfrage, Liste mit Detail, gespeicherte Ansichten und die Breite des Bildschirms (`use-mobile.ts`, auch als `@meimberg/ui/hooks/use-mobile`).

Ändern: Ein Hook, den Anwendungen nutzen, wird im Barrel seines Bereichs unter [`../exports/`](../exports/README.md) exportiert. Ein Hook importiert nichts aus `next/*`; was Next braucht, steht in [`../next/`](../next/README.md).
