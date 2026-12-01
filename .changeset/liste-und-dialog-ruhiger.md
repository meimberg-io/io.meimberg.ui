---
"@meimberg/ui": minor
---

Ruhigere Liste und breiterer Dialog:

- Der Titel eines Eintrags steht in 13 px und normaler Schrift statt größer und halbfett; zwischen den Gruppen einer Liste stehen 16 px Abstand; der Kreis vor einem Eintrag ist 16 statt 20 px groß (`PriorityCheck` kennt dafür die Größe `16`).
- Der Dialog der mittleren Größe (`FormDialog`, Vorgabe `md`) ist 680 statt 620 px breit, sodass die Werkzeugleiste eines Rich-Text-Felds in eine Zeile passt.
- Ein Feld zeigt sein Symbol überall gleich: Die Gruppierung über der Liste und die Pill seines Filters nutzen dasselbe (der Kontext das Raster, eine Auswahl die Ebenen). Eine Auswahl, deren Optionen Symbole tragen, zeigt es in ihrer Pill auch, solange nichts gewählt ist. In der ruhigen Filterleiste steht das Symbol ohne grauen Grund.
