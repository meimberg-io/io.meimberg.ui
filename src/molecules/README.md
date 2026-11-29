---
validity: living
---

# molecules

Die Ebene Molecules: eine einfache Gruppe, die zusammen eine Aufgabe erfüllt, etwa ein Formularfeld aus Beschriftung, Eingabe und Fehler, eine bearbeitbare Überschrift, eine Mehrfachauswahl mit Chips, Brotkrumen, eine Kennzahl-Kachel. Im Storybook unter „05 Molecules“.

Jede Komponente `X.tsx` hat daneben `X.stories.tsx` (Titel „05 Molecules/X“), der Story-Check (`pnpm run check:stories`) verlangt das; Tests stehen als `X.test.tsx` daneben.
Eine neue Komponente wird im Barrel ihres Bereichs unter [`../exports/`](../exports/README.md) exportiert, ihre Texte stehen unter [`../i18n/`](../i18n/README.md).
Welche Ebene ein Baustein hat, entscheidet seine Rolle nach `E-07` im [Konzept](../../docs/v4-konzept.md#e-07-ebenen), nicht seine Zusammensetzung.
