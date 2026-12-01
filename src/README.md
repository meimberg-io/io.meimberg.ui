---
validity: living
---

# src

Die Quelle des Pakets `@meimberg/ui`. Anwendungen bauen sie über `transpilePackages` mit; es gibt keinen eigenen Build-Schritt.

| Ordner | Inhalt |
| --- | --- |
| [`tokens/`](tokens/README.md) | Nur CSS: Farben, Radius, Schatten, Schrift, Typo-Skala, Abstände, feste Maße, Bewegung, Demo-Theme |
| [`foundations/`](foundations/README.md) | Stories der Tokens im Storybook |
| [`layout/`](layout/README.md) | Anordnung ohne Bedienung |
| [`particles/`](particles/README.md) | Material der Atoms: Icons, Text, Punkte, Spinner, Tastenkappen |
| [`atoms/`](atoms/README.md) | Kleinste Elemente mit eigener Funktion |
| [`molecules/`](molecules/README.md) | Einfache Gruppen mit einer Aufgabe |
| [`organisms/`](organisms/README.md) | Eigenständige Bereiche der Oberfläche |
| [`templates/`](templates/README.md) | Rahmen, Seitentypen und Zustände einer Route |
| [`ui/`](ui/README.md) | Unveränderte Vendor-Bausteine aus shadcn und Radix |
| [`internal/`](internal/README.md) | Gemeinsame Teile ohne eigenen Export |
| [`hooks/`](hooks/README.md) | Hooks und Kontexte |
| [`lib/`](lib/README.md) | Reine Funktionen, Daten und Typen |
| [`exports/`](exports/README.md) | Barrels je Bereich für das Root-Barrel |
| [`i18n/`](i18n/README.md) | Typen der Texte und das deutsche Sprachpaket |
| [`next/`](next/README.md) | Adapter für Next.js |
| [`testing/`](testing/README.md) | Test-Helfer für Anwendungen |
| [`examples/`](examples/README.md) | Referenzmasken als Beispiel-Stories |

Die Einstiege liegen hier direkt: `index.ts` (Root-Barrel), `collection.ts` (`@meimberg/ui/collection`), `providers.tsx` (`@meimberg/ui/providers`) und `styles.css` (Stylesheet des Storybooks). Welche Pfade ein Import nutzen darf, legt `exports` in `package.json` fest; der Ordner eines Bausteins ist kein Importpfad.

Ändern: Jede Änderung läuft durch `make check` (Typecheck, Lint, Story-Check, Tests).
