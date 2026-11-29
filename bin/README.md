---
validity: living
---

# bin

Die Kommandos des Pakets, eingetragen unter `bin` in `package.json`; reines Node ohne Abhängigkeiten.

- `check-stories.mjs` (`meimberg-ui-check-stories`): verlangt zu jeder Komponente in den Ebenen eine Story daneben und meldet Stories ohne Komponente. Hier läuft es als `pnpm run check:stories`, Anwendungen nutzen es für ihre eigenen Ordner.
- `codemod-color-tokens.mjs` (`meimberg-ui-codemod-colors`): stellt eine Anwendung auf Farb-Tokens als vollständige Farbwerte um (`E-03`); Tests in `codemod-color-tokens.test.mjs`.

Ändern: Optionen und Verhalten stehen im Kopf jeder Datei und im README; eine Änderung, die Anwendungen trifft, bekommt ein Changeset.
