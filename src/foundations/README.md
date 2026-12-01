---
validity: living
---

# foundations

Die Stories der Tokens im Storybook unter „01 Tokens“: Farben, Abstände, Typografie, Radius, Dichte, Bewegung, Breakpoints und die Bildsprache (`VisualLanguage.stories.tsx`: Formgrammatik, Druckskala, Bedeutungskanäle, Kontextfarben). Die Rollen von `src/tokens/roles.css` zeigen die Stories von `Count`, `Tag`, `Chip` und `InfoBanner`; „App tints“ (`AppTints.stories.tsx`, Werte in `_app-tint.ts`, Vertrag und Kontrast geprüft in `app-tint.test.ts`) zeigt den eigenen Farbton einer Anwendung neben denen der Bibliothek; „Chip families“ (`ChipFamilies.stories.tsx`) zeigt die vier Familien der Bedienelemente aus der einen Chip-Form, die Karte mit Sekundärbereich steht unter „02 Layout/Card“. `_Swatch.tsx` ist ein Hilfsbaustein dieser Stories und wird nicht exportiert.

Ändern: Ein neuer Token bekommt hier seine Darstellung. Der Story-Check prüft diesen Ordner nicht, weil die Tokens keine Komponenten haben.
