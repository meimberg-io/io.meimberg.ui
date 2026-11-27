---
validity: record
---

# Lückenanalyse: `@meimberg/ui` v3.2.0 gegen den Pattern-Katalog

Stand 27.11.2026, gelesen am Quelltext von v3.2.0. Storybook lief dabei nicht; Darstellungsfehler sind nicht untersucht.

**Ergebnis:** Rahmen, Basis-Eingaben, Rückmeldungen und Tokens sind vorhanden. Es fehlt die Ebene der Seitentypen und fast alles, was datenlastige Masken brauchen.

## Abgleich

| Bereich | Stand | Befund |
| --- | --- | --- |
| Rahmen mit Navigation, Kopfzeile, Brotkrumen, Benutzermenü | da | `AppShell`, `AppSidebar`, `Breadcrumbs`, `UserMenu`, `SubNavLayout` |
| Seitengerüst für Liste und Seite | da | `Page`, `ListPage`, per ESLint-Regel abgesichert; liegen in `src/organisms` statt in einer Ebene für Seitentypen |
| `AA-01 Tabelle` | teilweise | `DataTable` rendert Spalten und Zeilen, schmal als Karten. Sortierung, Auswahl, Blättern, Virtualisierung, Spaltenwahl, feste Spalten, Gruppierung, Summen und Bearbeiten in der Zelle fehlen |
| Werkzeugleiste | teilweise | `FilterBar` hat feste Slots. Ein Filtermodell aus Feld, Operator und Wert, Mehrfachwerte, Überlauf nach `R-03` und der erweiterte Filter nach `R-28` fehlen |
| Ansichtenleiste und gespeicherte Ansichten | fehlt | |
| Anzeige-Menü für Ansichtsart, Gruppierung, Sortierung, Spalten, Dichte | fehlt | Nur der Slot `view` für einen Umschalter |
| Auswahlleiste mit Sammelaktionen | fehlt | `SelectedItemsBar` zeigt gewählte Werte als Chips, keine Aktionen |
| Fuß mit Anzahl, Summen, Blättern | fehlt | |
| Detailbereich neben der Liste | fehlt | `ui/sheet` und `DetailDialogWrapper` als Bausteine vorhanden |
| `ST-03 Datensatzseite` | fehlt | `DetailField`, `EditableSection`, `EditableInlineHeading` als Bausteine vorhanden; Tabs, Eigenschaftenspalte, Verlauf, Blättern fehlen |
| `ST-04 Formular` als Dialog | da | `FormDialog`, `FormSection`, `FormRow`, `FormField`, `FormActions` |
| `ST-04 Formular` als Seite | fehlt | Auch die Abfrage ungespeicherter Änderungen |
| Formularzustand und Prüfung | fehlt | `FormField` zeigt einen Fehlertext an |
| Basis-Eingaben | da | `TextField`, `Select`, `Combobox`, `DatePicker`, Checkbox, Radio, Schalter, Slider, Textarea, Markdown-Editor |
| Mehrfachauswahl, Auswahl mit Suche gegen den Server | fehlt | `Combobox` nimmt einen Wert und lokale Einträge |
| Zahl, Währung, Prozent, Dauer, Uhrzeit, Monat, Zeitraum | fehlt | `DatePicker` kennt ein einzelnes Datum |
| Datei-Upload | fehlt | Nur der Zuschnitt eines Icons |
| `AA-04 Board`, `AA-05 Kalender`, `AA-06 Zeitachse` | fehlt | `DragHandle` als Baustein vorhanden |
| `ST-05 Assistent` | fehlt | |
| `ST-06 Übersicht` | da | `KpiTile`, `DashboardCard`, `Donut`, `Sparkline` |
| Command-Palette und Tastaturkürzel | fehlt | |
| Rückmeldungen | da | Toast über `sonner`, `AlertDialog`, `EmptyState`, `InfoBanner`, `Skeleton`, `RouteErrorState`; nicht an Zonen gebunden |
| Tokens, Hell und Dunkel, Schriftrollen, Größenskala, Übersetzungen | da | Tailwind v4, Skala 26, 32, 36, 40 px, `labels` mit deutschem Paket |
| Bewegung | teilweise | Wenige Animationen als Token, sonst `duration-*` je Komponente; `prefers-reduced-motion` ist berücksichtigt |
| Dichte | fehlt | Kein Token |
| Prüfung | teilweise | Stories, Tests, a11y-Addon, CI; Screenshot-Vergleiche fehlen |

## Reihenfolge

1. **Seitentypen und Regeln.** Ebene für Seitentypen; `ST-01` mit allen Zonen; Tabelle mit Sortierung, Auswahl, Gruppierung, Summen und festen Spalten; Filtermodell mit Ansichten; `ST-03`; Formularzustand, Auswahl mit Suche, Zahlenfelder.
2. **Bedienung und Feinschliff.** Command-Palette und Kürzel; Tokens für Bewegung und Dichte; Detailbereich; Screenshot-Vergleiche.
3. **Nach Bedarf einer Anwendung.** Bearbeitbare Kind-Zeilen, Datei-Upload, Board, Kalender, Zeitachse, Assistent.
