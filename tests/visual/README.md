---
validity: living
---

# tests/visual

Der Bildabgleich jeder Story mit ihrem Vergleichsbild und die axe-Prüfung, mit Playwright im Container `mcr.microsoft.com/playwright`. Er läuft nur lokal und nur auf Anforderung, nicht in der CI.

- `stories.spec.ts`: Bild und axe je Story; `behaviour.spec.ts`: Verhalten im Browser, etwa die Werkzeugleiste.
- `playwright.config.ts` und `serve.mjs`: Konfiguration und der Server für das gebaute Storybook.
- `a11y-known.json`: die bekannten axe-Befunde; die Liste darf nur kürzer werden. `merge-a11y.mjs` schreibt sie, nie die Hand.
- `__screenshots__/`: die Vergleichsbilder. `report/`, `results/` und `results-a11y/` schreibt Playwright.

Ändern: `make visual` vergleicht, `make visual-update` schreibt die Vergleichsbilder nach einer gewollten Änderung neu, `make visual-a11y-update` die Liste der axe-Befunde. Neue Bilder kommen mit der Änderung, die sie verursacht, in denselben Commit.
