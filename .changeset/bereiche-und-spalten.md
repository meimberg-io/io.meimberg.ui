---
"@meimberg/ui": major
---

Bereiche, Spalten und Kennzahlen als Daten auf der `RecordPage`.

Neu:

- `areas`: Die Seite gliedert sich in Bereiche (`{id, title, description?, columns?, tab?}`), jeder Abschnitt nennt seinen Bereich mit `area`. Ein Bereich ist eine Überschrift ohne Karte. Mit Bereichen zählt die Tab-Schwelle die Bereiche, das Label `tab` steht am Bereich.
- `columns` am Bereich (Zahl oder `('fill' | 'side')[]`) und `column` am Abschnitt: Die letzte Karte einer Spalte wächst, schmal stapelt alles in der Reihenfolge der Abschnitte.
- Inline-Felder haben eine gemeinsame Beschriftungsspalte je Karte, rechtsbündig, höchstens 40 %, unter 28rem gestapelt.
- `SEPARATOR` als Eintrag in `fields` zeichnet eine Haarlinie.
- Aufeinanderfolgende leere `collapsed`-Felder stehen als eine Zeile mit allen Beschriftungen und dem Hinweis „leer"; ein Klick öffnet alle, ein Feld mit Wert bleibt offen.
- `footer: FieldEntry[]` an einem Abschnitt, auf `surface-secondary`; Tag-Felder wandern automatisch in den Fuß.
- `kpis: RecordKpi[]` (`{label, value, of?, progress?, tone?}`): als Streifen im gerahmten Kopf, sonst als `KpiTile`-Kacheln. `Page` bekommt dafür `headerStrip`, `PageHeader` `strip`.
- `RecordHistory` hat `headingLevel`; neue Beschriftungen `kpiOf` (`recordPage`) und `revealGroupEmpty` (`recordField`).

Umstellung:

- Die Seiten-Prop `history` entfällt. Die Historie ist ein Abschnitt: `{id: 'history', area: 'log', title: 'Historie', history: {…}}`.
- `kpis` als JSX entfällt. Stattdessen `kpis={[{label, value, of?, progress?, tone?}]}`; `OrderFigures` im Beispiel Auftrag ist durch `orderKpis` ersetzt.
- `RecordPageBaseProps<Row>` und `RecordPageViewProps<Row>` sind nicht mehr generisch: `RecordPageBaseProps`.
- `RecordFieldsProps.fields` nimmt `RecordSectionEntry[]` (Felder und `SEPARATOR`); `FormPageSection` ist enger getypt.
- Das Beispiel Ticket ist auf das Modell umgestellt (Story-ID `08-beispiele-ticket--ticket` bleibt).
