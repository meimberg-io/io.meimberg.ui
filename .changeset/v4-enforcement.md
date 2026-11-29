---
"@meimberg/ui": minor
---

**Neue Lint-Regel `meimberg/no-raw-tone-text`:** Sie meldet die Füllfarbe eines Tons als Textfarbe (`text-primary`, `text-success`, `text-warning`, `text-info`, `text-destructive`, auch mit Varianten, Deckkraft und `!`) und stellt mit `eslint --fix` auf `text-<ton>-text` um. `recommended` setzt sie auf `warn`, der neue Block `colorRules(files, {ignores?})` auf `error`.

**`meimberg/no-own-buttons-in-zones` prüft mehr passive Teile:** `title` an `Page`, `PageHeader`, `ListPage`, `ListDetailPage`, `RecordPage`, `FormPage`, `FormDialog` und `DetailPanel`, `identifier` an `RecordPage`, `title` und `description` an `CollectionSection`. Bei `FormPage` verweist die Meldung auf `footerActions`, weil die Seite keine `actions` hat.

**`Select` als Pill ohne Wert** trägt den Platzhalter als zugänglichen Namen, wenn es kein `clearLabel` gibt. Ein Combobox-Knopf bekommt keinen Namen aus seinem Inhalt; bisher war eine leere Pill für Screenreader namenlos.

**`RadioGroupItem`** färbt seinen Punkt über `fill-primary` und `stroke-primary` statt über die Textfarbe; das Aussehen ist gleich.
