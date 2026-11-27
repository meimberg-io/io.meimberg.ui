---
"@meimberg/ui": major
---

Farb-Tokens sind vollständige Farbwerte. Bisher war ein Token ein HSL-Kanal-Tripel ohne Funktion (`--primary: 221 83% 53%`, verwendet als `hsl(var(--primary))`); jetzt ist es ein CSS-Farbwert in beliebiger Schreibweise (`--primary: hsl(221 83% 53%)`, verwendet als `var(--primary)`). Ein Theme kann damit auch Transparenz und andere Schreibweisen als HSL festlegen.

**Umstellung einer Anwendung:** `pnpm exec meimberg-ui-codemod-colors src` schreibt Token-Deklarationen und Verwendungen um; Transparenz wird zu `color-mix(in srgb, var(--token) 40%, transparent)`. Stellen, an denen `hsl()` aus einem Laufzeitwert zusammengesetzt wird, meldet das Skript.

**Geänderte Prop:** `FormDialog.heroTint` erwartet einen vollständigen Farbwert statt eines Kanal-Tripels.
