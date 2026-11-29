---
validity: living
---

# internal/keyboard

Die Ablage hinter Kürzeln und Command-Palette: ein `keydown`-Listener am Fenster und die Bereiche, die Seiten, Panels, Dialoge und Formulare anmelden (`registry.ts`), dazu `LinkNavigator.tsx`, über den ein Kürzel oder ein Eintrag der Palette mit `href` wie ein Klick auf einen Verweis navigiert, mit dem Router der Anwendung und ihren Abfragen beim Verlassen. Anwendungen erreichen sie über `useShortcuts` und `useActionShortcuts`.

Übersicht und Regeln für alle Teile ohne Export: [`../README.md`](../README.md).
