---
validity: living
---

# particles

Die Ebene Particles: das Material der Atoms, ohne Bedienung und ohne eigenen Textzusammenhang. `Icon`, `IconByName`, `icons.ts` (`@meimberg/ui/icons`), `Text`, `Heading`, `Logo`, `BadgeDot`, `Spinner`, `Kbd`, `Sparkline`, `PercentBar`, `FormHelpText`, `Count` (der eine Zähler), `ContextTile` und `EventMarker` der Bildsprache. Im Storybook unter „03 Particles“.

Jede Komponente `X.tsx` hat daneben `X.stories.tsx` (Titel „03 Particles/X“), der Story-Check (`pnpm run check:stories`) verlangt das; Tests stehen als `X.test.tsx` daneben.
Eine neue Komponente wird im Barrel ihres Bereichs unter [`../exports/`](../exports/README.md) exportiert, ihre Texte stehen unter [`../i18n/`](../i18n/README.md).
Welche Ebene ein Baustein hat, entscheidet seine Rolle nach `E-07` im [Konzept](../../docs/v4-konzept.md#e-07-ebenen), nicht seine Zusammensetzung.
