---
validity: living
---

# atoms/internal

Teile, die mehrere Atoms teilen und die nicht exportiert werden: Zahleneingabe (`numeric.ts`, `NumericInput.ts`, `useNumericInput.ts`), Fehlerzustand eines Felds (`fieldInvalid.ts`), Auslöser einer Auswahl (`pickerTrigger.ts`, `pickerTriggerName.ts`), Listen von Einträgen (`itemList.ts`) und nachgeladene Einträge (`useAsyncItems.ts`).

Ändern: Was hier liegt, ist keine Komponente und braucht keine Story; Tests stehen daneben. Ein Teil, das auch außerhalb der Atoms gebraucht wird, gehört nach [`../../internal/`](../../internal/README.md).
