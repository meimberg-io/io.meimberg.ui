---
"@meimberg/ui": minor
---

Neue Particles `Text`, `Heading`, `Surface`, `Stack`, `Grid` und `Logo`: Grundelemente ohne Bedienung, die frei gesetzte Typografie-, Flächen- und Layoutklassen ersetzen. `Logo` nimmt die Marke der Anwendung auf und bringt keine eigene mit.

`@meimberg/ui/themes/demo` ist ein erfundenes zweites Theme unter `.theme-demo` und dient als Vorlage für ein eigenes Theme.

Die bestehenden Komponenten nutzen die Bewegungsrollen statt roher Zeiten. Die neue Lint-Regel `meimberg/no-raw-motion` meldet `duration-*`, `ease-*` und `transition-all`; `recommended` schaltet sie als Warnung.
