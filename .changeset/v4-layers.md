---
"@meimberg/ui": major
---

Ebenen nach der Zusammensetzung (`E-07`): Tokens und Layout sind eigene Ebenen, dazu Particles, Atoms, Molecules, Organisms und Templates.

- **Tokens** liegen unter `src/tokens`: `brand.css` mit Farben, Radius, Schatten und Schriftfamilie (nur das setzt ein Theme), `system.css` mit Typo-Skala, benannten Abständen, Tailwind-Brücke und Utilities, dazu `density.css`, `motion.css` und `themes/demo.css`. `@meimberg/ui/tokens` zeigt auf `src/tokens/index.css`.
- **Layout** (`src/layout`): `Stack`, `Grid`, `Surface`, `PageContainer`, `ScrollableContent`, `TileGrid`, `FormRow`.
- **Particles** neu: `BadgeDot` (eigene Datei), `Spinner`, dazu `Kbd`, `Sparkline`, `PercentBar` und `FormHelpText`. `Button` und `IconButton` zeigen bei `busy` den `Spinner` an Stelle des Icons.
- **Atoms** neu: `ActionButton`, `ActionMenu`, `EditableInlineHeading`, `FieldValue`, `RecordValue`, `SelectableTile`, `MarkdownRenderer`.
- **Molecules** neu: `DateTimePicker`, `FileField`, `TagInput`, `InfoBanner`, `Breadcrumbs`, `UserMenu`, `ViewTabs`, `FilterMenu`, `FilterChips`, `FilterRow`, `ListFooter`, `TargetPicker`.
- **Organisms** neu: `Form`, `FormSection`, `RecordFields`, `RichTextField`, `IconPicker`, `MetaRow`, `PageHeader`.
- **Templates** neu: `NotFoundState`, `NoAccessState`, `RouteErrorState`.
- Storybook: „01 Tokens“, „02 Layout“, „03 Particles“, „04 Atoms“, „05 Molecules“, „06 Organisms“, „07 Templates“, „08 Beispiele“. `meimberg-ui-check-stories` prüft ohne `--layers` auch `layout/`.

**Brüche:**

- `@meimberg/ui/atoms/icons` entfällt ohne Weiterleitung, dafür `@meimberg/ui/icons`.
- `@meimberg/ui/molecules/rich-text-field` entfällt ohne Weiterleitung, dafür `@meimberg/ui/organisms/rich-text-field`.
- Entfallen: `ItemActionsMenu` (dafür `ActionMenu`, mit den Labels `itemActionsMenu`), `DetailField` (dafür `RecordField` mit `readOnly`), `DetailDialogWrapper` (dafür `DetailPanel` und `FormDialog`), `DashboardCard` (dafür `Dashlet` oder `Card` aus `@meimberg/ui/ui/card`).
- Ein Theme setzt keine Typo-Skala mehr; das Demo-Theme setzt nur noch Farben und Radius.
- `no-own-buttons-in-zones` prüft `meta` an den Seitenköpfen und `status` an `DetailPanel` nicht mehr; beide nehmen Einträge einer `MetaRow`.

Neue Unterpfade: `@meimberg/ui/atoms/markdown-renderer` und `@meimberg/ui/organisms/icon-picker`; `molecules/markdown-renderer` und `molecules/icon-picker` entfallen ohne Weiterleitung. Die Tabelle alt nach neu steht in `docs/migration-v4.md`.
