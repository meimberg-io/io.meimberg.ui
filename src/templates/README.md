---
validity: living
---

# templates

Die Ebene Templates: Rahmen (`AppShell`, `SubNavLayout`), Seitentypen (`Page`, `ListPage`, `ListDetailPage`, `RecordPage`, `FormPage`, `SingleCardPage`) und die Zustände einer Route (`ListPageSkeleton`, `NotFoundState`, `NoAccessState`, `RouteErrorState`). Im Storybook unter „07 Templates“.

Ein Seitentyp hat feste Zonen nach dem [Pattern-Katalog](../../docs/patterns/katalog.md); was eine Zone nimmt, sind Daten und keine freien Elemente (`E-08`). Eine Seite ohne passenden Seitentyp ist eine `Page` mit eigenen Bereichen.

Jede Komponente `X.tsx` hat daneben `X.stories.tsx` (Titel „07 Templates/X“), der Story-Check (`pnpm run check:stories`) verlangt das; Tests stehen als `X.test.tsx` daneben.
Eine neue Komponente wird im Barrel ihres Bereichs unter [`../exports/`](../exports/README.md) exportiert, ihre Texte stehen unter [`../i18n/`](../i18n/README.md).
Welche Ebene ein Baustein hat, entscheidet seine Rolle nach `E-07` im [Konzept](../../docs/v4-konzept.md#e-07-ebenen), nicht seine Zusammensetzung.
