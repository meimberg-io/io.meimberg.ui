---
validity: living
---

# exports

Die Barrels je Bereich, die das Root-Barrel `../index.ts` zusammenführt: `core.ts`, `badges.ts`, `forms.ts`, `layout.ts`, `record-data.ts`, `selects.ts`. Die Bereiche entsprechen denen der Texte unter [`../i18n/areas/`](../i18n/README.md).

Ändern: Eine neue Komponente trägt sich im Barrel ihres Bereichs ein, nicht in `../index.ts`. Schwere Bausteine mit eigenem Unterpfad stehen in keinem Barrel. `../index.test.ts` prüft die Exporte des Root-Barrels.
