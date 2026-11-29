---
validity: living
---

# organisms

Die Ebene Organisms: ein eigenständiger Bereich der Oberfläche aus Atoms, Molecules und anderen Organisms, etwa das ganze Formular, eine Tabelle, die Seitenleiste, die Command-Palette, ein Kachelraster. Im Storybook unter „06 Organisms“.

Schwere Bausteine stehen nur unter eigenem Unterpfad und nicht im Root-Barrel: `markdown-editor.tsx`, `RichTextField.tsx`, `IconPicker.tsx`.

Jede Komponente `X.tsx` hat daneben `X.stories.tsx` (Titel „06 Organisms/X“), der Story-Check (`pnpm run check:stories`) verlangt das; Tests stehen als `X.test.tsx` daneben.
Eine neue Komponente wird im Barrel ihres Bereichs unter [`../exports/`](../exports/README.md) exportiert, ihre Texte stehen unter [`../i18n/`](../i18n/README.md).
Welche Ebene ein Baustein hat, entscheidet seine Rolle nach `E-07` im [Konzept](../../docs/v4-konzept.md#e-07-ebenen), nicht seine Zusammensetzung.
