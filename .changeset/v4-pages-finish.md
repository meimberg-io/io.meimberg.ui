---
"@meimberg/ui": minor
---

Seiten, Verweise und Datensatz aus dem Abgleich der Beispiele mit ihren Vorlagen fertig (Lücken 58, 60, 80, 84, 85, 87).

**Eine Verweis-Komponente für die App (Lücke 60):** `UiProviders linkComponent` setzt einmal, womit die Bibliothek Verweise rendert, etwa `next/link`. Es lesen sie `AppSidebar`, `SubNavLayout`, `Breadcrumbs`, `UserMenu`, `ActionButton` und `ActionMenu` (und damit die Aktionen mit `href` in Seitenkopf, Abschnitten, Werkzeugleiste, Auswahlleiste und Detail), Zurück und Blättern von `RecordPage`, Abbrechen von `FormPage` und Zeilen mit `rowHref` in `DataTable`, `CollectionTable`, `RowList`, `CollectionList` und `CollectionTiles`. `linkComponent` am einzelnen Baustein bleibt und geht vor. Neu: `UiLinkProvider`, `useLinkComponent` und der Typ `LinkComponent`; `ActionLinkComponent` ist derselbe Typ.

**Zone über dem Seitenkopf (Lücke 58):** `Page` nimmt `aboveHeader`, etwa für einen Umschalter des Kontexts. Die Zone gehört zur Seite und steht über dem Kopf, auch über einem gerahmten. `RecordPage`, `FormPage` und `ListPage` reichen sie weiter.

**Gerahmter Seitenkopf (Lücke 80):** `Page framedHeader` und `PageHeader framed` setzen Titel, Beschreibung, Meta und Aktionen in eine Karte.

**Wert am passiven Platz (Lücke 84):** `RecordValue name="…"` zeigt den Wert eines Felds nur lesend und folgt dem Entwurf, mit `display` und `placeholder`; ohne umgebendes `Form` nimmt er `form`. `FormDialog` mit `form` stellt das Formular auch in `headerEnd` bereit, so folgt der Kopf eines Dialogs einem Feld.

**Darstellung am Platz (Lücke 85):** `FieldPlacement` nimmt `renderOption`, `renderValue` und `suffix`; sie gewinnen am Platz gegen die der Definition. Die Felddefinitionen bleiben so ein Datenmodul, das auch der Server importiert. `extendFields(fields, {id: {renderOption, renderValue, suffix}})` erweitert die Definitionen einmal in einem Client-Modul, `fieldAtPlacement` liefert ein Feld, wie es an einem Platz steht. `resolveFieldEntries` gibt jedem Eintrag dieses Feld mit. Neuer Typ `FieldRendering`.

**Kompakter Verlauf (Lücke 87):** `RecordHistory` nimmt `limit` (die neuesten Einträge), `filter` (`all`, `messages`, `changes`; die volle Form beginnt damit) und `variant: 'compact'`: nur die Einträge, ohne Filter, Tage, Eingabe und Nachladen, etwa die letzte Mitteilung in einem Abschnitt; mit `title` unter einer kleinen eigenen Überschrift. Neuer Typ `RecordHistoryFilter`.

**Umstellung:** Nichts ist Pflicht. Wer `linkComponent` an jeden Baustein gibt, kann es einmal an `UiProviders` setzen und an den Bausteinen streichen. Ein Feld, das seine Darstellung mit JSX an der Definition trägt, kann sie an den Platz oder in `extendFields` ziehen.
