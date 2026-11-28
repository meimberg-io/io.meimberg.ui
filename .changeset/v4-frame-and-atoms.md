---
"@meimberg/ui": minor
---

Lücken aus den Beispielen: Rahmen, Banner und Formular-Atoms.

**Neu:** `Checkbox` und `Switch` im Root-Barrel (`checked` + `onChange(next)`, `label`, `description`, `invalid`, `indeterminate` bzw. `size`). `InfoBanner` mit `tone`, `icon`, `title`, `actions` und `onDismiss`. `UserMenu` mit `placement="header"` für die Kopfzeile. `KpiTile` mit `children` für eigenen Inhalt, `accentBar` und allen Tönen. `Grid` mit `columns` je Breakpoint. `DatePicker` mit `referenceDate`. `Breadcrumbs` zeigen unter `md` einen Zurück-Link und die aktuelle Seite. `SearchInput size="xs"` behält unter `md` eine Inhaltsbreite von 9rem.

**Geändertes Verhalten:**

- `UserMenu`: Der Auslöser hat kein `aria-label` mehr. Sein Name ist der sichtbare Text, gefolgt vom Label `trigger`, zum Beispiel „Ada Lovelace ada@example.com Benutzermenü". Tests, die den Knopf mit dem genauen Namen „Benutzermenü" suchen, suchen jetzt mit `/Benutzermenü$/`.
- `InfoBanner` hat die Rolle `status` und ist eine Client-Komponente.
- `DatePickerLabels` hat den neuen Schlüssel `dialog`, den Namen des Popovers.
- `Breadcrumbs` rendern ihre Einträge direkt in der Liste, ohne umschließendes `span`.
