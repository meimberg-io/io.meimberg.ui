---
validity: living
---

# eslint

Die ESLint-Regeln für Anwendungen unter `@meimberg/ui/eslint`, ohne Build-Schritt. `index.mjs` exportiert die Listen für `no-restricted-imports` und `no-restricted-syntax`, das Plugin `plugin` mit den eigenen Regeln (`meimberg/<regel>`), die Konfigurationsblöcke `recommended`, `pageComposition`, `serverComponentRules`, `motionRules`, `colorRules`, `scaleRules`, `listRules` und `zoneRules`. Je Regel liegt ein Test `<regel>.test.mjs` daneben, `config-blocks.test.mjs` prüft die Blöcke.

Rollen: `no-raw-strength` meldet Stärken im Baustein (Deckkraft auf einer Farbklasse, eigene Farbwerte); sie steht im Block `colorRules` neben `no-raw-tone-text`. Die Rollen selbst liegen in `src/tokens/roles.css`.

Skalen: `no-off-scale` meldet Abstände, Schriftgrößen und Radien außerhalb der Skalen von `docs/gestaltung.md`; sie steht im Block `scaleRules`.

Ändern: Eine Regel kommt mit ihrem Test, mit ihrer Zeile im README unter „ESLint-Regeln für Apps“ und mit ihrer Zeile im Konzept unter „Durchsetzung“. Das Repository wendet sie in `eslint.config.mjs` an: Bewegung, Ton, Stärke, Skalen und Zahlformat auf `src/`, die Listen- und Zonenregeln auf `src/examples/`.
