---
validity: living
---

# layout

Die Ebene Layout: Anordnung ohne Bedienung. `Stack`, `Grid`, `Surface`, `PageContainer`, `ScrollableContent`, `FormRow`, dazu `Reflow` mit `ReflowItem` (Einträge, die weich kommen, gehen und nachrücken) `AutoHeight` (ein Block, dessen Höhe seinem Inhalt weich folgt) und `Collapse` (ein Block, der weich auf- und zuklappt). `Surface` ist die freie Flächenhülle (Stufe, Rand, Radius, Schatten ohne Rolle); die Fläche eines Abschnitts ist die Rolle `surface-card` (`Card`, `internal/section-card.ts`), nicht `Surface`. Im Storybook unter „02 Layout“.

Jede Komponente `X.tsx` hat daneben `X.stories.tsx` (Titel „02 Layout/X“), der Story-Check (`pnpm run check:stories`) verlangt das; Tests stehen als `X.test.tsx` daneben.
Eine neue Komponente wird im Barrel ihres Bereichs unter [`../exports/`](../exports/README.md) exportiert, ihre Texte stehen unter [`../i18n/`](../i18n/README.md).
Welche Ebene ein Baustein hat, entscheidet seine Rolle nach `E-07` im [Konzept](../../docs/v4-konzept.md#e-07-ebenen), nicht seine Zusammensetzung.
