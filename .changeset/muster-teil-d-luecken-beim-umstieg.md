---
"@meimberg/ui": minor
---

**Muster, Teil D: fünf Lücken beim Umstieg auf 5.0.** Dieselbe Bedeutung hat dieselbe Form, jedes Muster ist einmal gebaut.

- **Schlagwörter in der `MetaRow`** (`L-V1`): `{kind: 'value'}` mit einem Feld, das `input: 'tags'` hat, zeigt die Werte als `Tag`s in der Farbe ihrer Optionen; neu `{kind: 'tags', tags: {label, tint?}[], max?}` für Daten ohne Feld. Beides steht in einer Zeile in der Höhe der Reihe; was über `max` (Vorgabe `META_TAGS_MAX` = 3) hinausgeht, steht als „+n“ (`Count sign`) mit den Namen als Tooltip. Neue Typen `MetaTags`, Konstante `META_TAGS_MAX`.
- **`PressureChips`** (Molecule, `L-V2`): die Prioritäts-Chips der Filterleiste (Punkt und Zahl, gedrückt `tint-pressure-n`, das Wort als Tooltip und Name) als gesteuerter Baustein ohne Werkzeugleiste und Sammlung: `labels`, `counts`, `pressed`, `onPressedChange`, `extra` (`PressureChipsExtra`: Einträge wie die Zahl der Erledigten), `size="compact"`, `label`, `countLabels`; Typ `PressureChipKey`. Gebaut aus der einen Chip-Form, dieselbe `PressureChip` zeichnet den Schnellfilter der Priorität. Neu: `Chip size="compact"` (24 px, `CHIP_FORM_COMPACT`). `Count` bleibt die Zahl und bekommt keinen Ton- oder Knopfmodus.
- **Eigene Farbtöne einer Anwendung** (`L-V3`): der Vertrag `@utility tint-<name> { --role-c; --role-text; --role-on }` mit Kontrastregel und ohne Rot und Amber steht in `src/tokens/README.md` und im README; die Story „01 Tokens/App tints“ zeigt einen erfundenen Ton mit `state-tinted`, `state-soft` und `state-solid`; `meimberg/no-raw-strength` meldet ein solches Utility nicht (Test ergänzt).
- **`FieldOption.tint` an jeder Auswahl** (`L-V4`): ein Punkt in dieser Farbe steht in Zelle, `MetaRow`-Wert, Filter-Chip, Wertliste des Filter-Menüs, Auslöser und Liste der Eingabe und Gruppenkopf; `tone` wirkt weiter, bei beidem gewinnt `tint`.
- **Erledigt-Schalter und Ansichten mit `baseFilters`** (`L-V5`): setzt die aktive Ansicht ein Ja/Nein-Feld mit `baseFilters`, wird der Schalter (und jeder Ja/Nein-Schnellfilter dieses Felds) nicht angeboten: nicht in der Zeile, nicht in „Weitere Filter“, kein `FilterChips`. Sonst unverändert.
