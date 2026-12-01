---
validity: living
---

# atoms

Die Ebene Atoms: das kleinste Element mit eigener Funktion, das sich nicht weiter zerlegen lässt, ohne nutzlos zu werden, etwa Knopf, Eingabe, Menüknopf, Badge, Schlagwort (`Tag`), Wertanzeige. Aus Particles und Vendor-Bausteinen gebaut; ein Atom darf ein anderes spezialisieren, wie `ActionButton` den `Button`. Im Storybook unter „04 Atoms“.

[`internal/`](internal/README.md) hält Teile, die mehrere Atoms teilen.

Jede Komponente `X.tsx` hat daneben `X.stories.tsx` (Titel „04 Atoms/X“), der Story-Check (`pnpm run check:stories`) verlangt das; Tests stehen als `X.test.tsx` daneben.
Eine neue Komponente wird im Barrel ihres Bereichs unter [`../exports/`](../exports/README.md) exportiert, ihre Texte stehen unter [`../i18n/`](../i18n/README.md).
Welche Ebene ein Baustein hat, entscheidet seine Rolle nach `E-07` im [Konzept](../../docs/v4-konzept.md#e-07-ebenen), nicht seine Zusammensetzung.
