---
"@meimberg/ui": minor
---

Fünf Ebenen: `particles` und `templates` kommen zu `atoms`, `molecules` und `organisms` dazu. `Icon`, `IconByName`, `icons`, `PageContainer` und `ScrollableContent` liegen in `particles`, `EditableInlineHeading` und `EditableSection` in `molecules`, `AppShell`, `SubNavLayout`, `Page` und `ListPage` in `templates`. Die Tokens liegen unter `src/particles/tokens`.

Kein Import bricht: Das Root-Barrel exportiert alle Namen wie bisher, `@meimberg/ui/tokens` bleibt. Die Icons haben den neuen Pfad `@meimberg/ui/icons`; `@meimberg/ui/atoms/icons` bleibt als Alias. `meimberg-ui-check-stories` prüft ohne `--layers` jetzt alle fünf Ordner.
