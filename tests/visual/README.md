---
validity: living
---

# tests/visual

Die axe-Prüfung jeder Story und die Messungen im echten Browser, mit Playwright im Container `mcr.microsoft.com/playwright`. Sie laufen nur lokal und nur auf Anforderung (`make visual`), nicht in der CI.

- `a11y.spec.ts`: axe je Story in Hell und Dunkel.
- `behaviour.spec.ts`: Verhalten, das jsdom nicht zeigt (Virtualisierung, Tastatur, Werkzeugleiste), und im Abschnitt „rules of the look“ die Regeln der Gestaltung als Messungen.
- `playwright.config.ts` und `serve.mjs`: Konfiguration und der Server für das gebaute Storybook.
- `a11y-known.json`: die bekannten axe-Befunde; die Liste darf nur kürzer werden. `merge-a11y.mjs` schreibt sie, nie die Hand.
- `report/`, `results/` und `results-a11y/` schreibt Playwright.

Ändern: Eine neue Gestaltungsregel kommt als Messung nach `behaviour.spec.ts`, in denselben Commit wie die Änderung, die sie einführt. `make visual-a11y-update` schreibt die Liste der axe-Befunde.
