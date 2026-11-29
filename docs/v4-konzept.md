---
validity: living
---

# Konzept: `@meimberg/ui` v4

Stand 29.11.2026. Von den zehn Entscheidungen sind neun getroffen, `E-10` ist offen. Ausgangspunkt ist v3.2.0 mit grünem Gate, 419 Tests und 262 Stories.

**Ziel:** v4 setzt den [Pattern-Katalog](patterns/katalog.md) um. Eine Maske wird danach zugeordnet und mit Feldern, Daten und Aktionen gefüllt. Filtern, Gruppieren, Auswählen, Ansichten speichern und Tastaturbedienung liegen in der Bibliothek und nicht mehr in der Anwendung.

**Rahmen:** Es geht um `@meimberg/ui` und um Pulse als ersten Konsumenten. Trägt die Bibliothek Pulse, ohne dass dort Seitenaufbau oder Listenmechanik eigen bleiben, ist das Ziel erreicht. Weitere Anwendungen und Marken-Themes kommen danach.

**Art des Vorhabens:** Ausbau, kein Neuanfang. Die Lücken stehen in der [Lückenanalyse](patterns/2026-11-27_lueckenanalyse.md). Rahmen, Basis-Eingaben, Rückmeldungen und Übersetzungen bleiben, wie sie sind.

**Freigabe:** Die Entscheidungen im nächsten Abschnitt sind getroffen. Die Lieferung läuft Scheibe für Scheibe ohne Rückfrage bis v4.0.0.

**Eine Einschränkung vorab:** Der Auftrag verlangt, dass die Lint-Regeln die Verstöße aus dem Pulse-Abgleich melden würden. Das geht nicht für jeden Befund. Ein Teil lässt sich nur durch die Bauweise ausschließen, ein Teil gar nicht statisch erkennen. Der Abschnitt „Durchsetzung" sagt je Befund, was gilt.

## Entscheidungen

Jede Entscheidung hat eine Kennung. Sie bleibt nach der Antwort mit dem Vermerk „entschieden" in dieser Tabelle stehen.

| Kennung | Frage | Empfehlung | Stand |
| --- | --- | --- | --- |
| `E-01` | Bleibt die alte Listen-API in v4 als Übergang erhalten? | Ja, unter `@meimberg/ui/legacy`, bis v5 | entschieden am 27.11.2026: nein, Option A |
| `E-02` | Was darf im öffentlichen Repository liegen? | Referenzmasken und Marken-Theme mit erfundenen Daten | entschieden am 27.11.2026, am 28.11.2026 gefasst: Masken als neutrale Beispiel-Stories ja, Namen von Anwendungen und Marken-Themes nein |
| `E-03` | Wechseln die Farb-Tokens von HSL-Kanälen auf vollständige Farbwerte? | Ja | entschieden am 27.11.2026: ja, Option B |
| `E-04` | Womit laufen die Screenshot-Vergleiche? | Playwright im eigenen Repository, ohne fremden Dienst | entschieden am 27.11.2026: Playwright, Option A |
| `E-05` | Wie speichert die Referenzmaske für `ST-03`? | Je Feld sofort | entschieden am 27.11.2026: ausdrücklich; die Bibliothek unterstützt beide Arten |
| `E-06` | Wer beurteilt das Aussehen, und wartet v4.0.0 darauf? | Release ohne externes Urteil | entschieden am 28.11.2026: kein Designer ist beteiligt |
| `E-07` | Nach welcher Regel ordnen sich die Bausteine den Ebenen zu? | Tokens und Layout als eigene Gruppen, Particles als Material der Atoms, Zusammensetzung bestimmt die Ebene | entschieden am 29.11.2026 |
| `E-08` | Wer bestimmt die Form der Einträge in Leisten und Reihen? | Der Behälter | entschieden am 29.11.2026 |
| `E-09` | Wann laufen Bildabgleich, Push und CI? | Einmal am Ende vor v4.0.0 | entschieden am 29.11.2026 |
| `E-10` | Bekommt v4.0.0 einen Gestaltungsschliff? | Ja, als eigene Scheibe vor dem Release | offen; erst nach einem technisch sauberen und konzeptionell finalen Stand, als Experiment |

### E-01 Übergang für Pulse

v4 ersetzt die freien Slots von `ListPage` und `FilterBar` und die Spalten-API von `DataTable`. Pulse rendert `ListPage` in 13 Dateien auf sieben Routen.

| Option | Folge |
| --- | --- |
| A: Alte API entfernen | v4 ist ohne Altlast. Pulse bleibt auf v3.2.0, bis alle Listenseiten migriert sind, und bekommt bis dahin nichts aus v4. |
| B: Alte API nach `@meimberg/ui/legacy` verschieben | Pulse hebt mit geänderten Importpfaden auf v4 und migriert Seite für Seite. Eine Lint-Regel meldet jede Nutzung. In v4 gibt es so lange zwei `ListPage`. Die drei alten Dateien haben zusammen rund 230 Zeilen und entfallen in v5. |

**Entschieden: A.** Die alte API entfällt mit v4. Die Umstellung von Pulse ist ein geschlossener Auftrag: Fünf der sieben Listen sind leicht, der Aufwand liegt bei Todo und Inbox. Sie kann auf einem Zweig beginnen, sobald mit `S-03` der erste Vorab-Tag vorliegt.

### E-02 Öffentlichkeit

Dieses Repository und sein Storybook auf GitHub Pages sind öffentlich. Was einmal hier liegt, lässt sich nicht mehr zurückholen.

**Entschieden:**

- **Referenzmasken** liegen als Beispiel-Stories im Storybook dieser Bibliothek. Sie tragen neutrale Namen wie „Ticketliste" und zeigen erfundene Daten. Aufbau, Spalten und Felder folgen der Vorlage; welche Anwendung die Vorlage ist, steht nirgends.
- **Namen und Interna** einer bestimmten Anwendung stehen hier nicht. Belege im Katalog nennen eine Bestandsanwendung ohne Namen.
- **Marken-Themes** liegen bei der jeweiligen Anwendung oder Marke. Die Bibliothek liefert den Theme-Mechanismus, das neutrale Theme und ein erfundenes Demo-Theme.

Die erste Fassung vom 27.11.2026 hielt alle Masken aus dem Repository heraus. Sie ist ersetzt: Die Bibliothek soll sich an echten Masken dort beweisen, wo jeder Entwickler sie sieht.

### E-03 Format der Farb-Tokens

Heute ist ein Farb-Token ein HSL-Kanal-Tripel ohne Funktion, etwa `--primary: 221 83% 53%`, verwendet als `hsl(var(--primary))`. Die Frage betrifft die Verpackung, nicht die Schreibweise: Auch als vollständiger Wert bleibt eine Farbe in HSL geschrieben, etwa `--primary: hsl(221 83% 53%)`. Ein Kanal-Tripel kann keine Transparenz tragen, etwa einen Rahmen in Weiß mit 14 % Deckkraft, und lässt keine andere Schreibweise zu.

| Option | Folge |
| --- | --- |
| A: HSL-Kanäle behalten | Kein Bruch für Pulse. Ein Theme kann keine Transparenz festlegen; das entscheidet dann jede Komponente für sich. Jeder Baustein, der neu aus shadcn übernommen wird, muss auf Kanal-Tripel umgeschrieben werden. |
| B: Vollständige Farbwerte | Ein Token ist eine fertige Farbe, verwendet als `var(--primary)`. Das Theme entscheidet allein über die Farbe, einschließlich Transparenz; die Komponenten kennen das Format nicht. In der Bibliothek ändern sich 115 Stellen, in Pulse 93 Stellen in 21 Dateien. Die meisten sind reines Ersetzen und laufen über ein mitgeliefertes Skript. Je rund ein Dutzend Stellen mit Transparenz werden zu `color-mix`. Die Props `heroTint` und `tint` nehmen danach einen Farbwert. |

**Entschieden: B.** Maßgeblich ist, welcher Weg der sauberere ist; der Aufwand der Umstellung zählt dabei nicht. Die Farben des neutralen Themes bleiben in HSL geschrieben. Die Screenshot-Vergleiche zeigen, ob sich bei der Umstellung ein Bild ändert.

### E-04 Werkzeug für Screenshot-Vergleiche

| Option | Folge |
| --- | --- |
| A: Playwright im Repository | Die Vergleichsbilder liegen im Repository. Vergleiche laufen lokal und in GitHub Actions im selben Container. Keine Kosten, kein fremder Dienst. Die Prüfoberfläche ist der Bericht von Playwright als Artefakt des CI-Laufs. |
| B: Chromatic | Bequeme Prüfoberfläche im Browser mit Freigabe je Bild. Ein fremder Dienst bekommt jede Story und jede Referenzmaske. Oberhalb des Freikontingents kostet er je Bild. |

**Entschieden: A.**

### E-05 Speicherweise einer Referenzmaske

Die Frage war, ob die Referenzmaske für `ST-03` je Feld sofort speichert oder ausdrücklich.

**Entschieden: ausdrücklich.** Die Anwendung hinter der Maske schreibt je Speichern eine Version und einen Historieneintrag und prüft auf dem Server. Sie speichert deshalb nur, wenn der Benutzer „Speichern" drückt.

**Folge für die Bibliothek:** Die Art zu speichern gehört zum Datensatz und nicht zum Seitentyp. `RecordPage` unterstützt beide Arten, siehe „ST-02, ST-03, ST-04". `R-17 Speichern` im Katalog ist entsprechend geändert. Die Referenzmaske prüft das ausdrückliche Speichern, eine eigene Story und die Datensatzseite im Starter das Speichern je Feld.

### E-06 Wer das Aussehen beurteilt

Die erste Fassung dieses Konzepts sah vor, dass ein Designer die Referenzmasken beurteilt, und fragte, ob v4.0.0 darauf wartet.

**Entschieden:** An diesem Vorhaben ist kein Designer beteiligt. Werte für Dichte, Bewegung, Typografie und Zustandsfarben legt die Lieferung selbst fest und begründet sie. Maßstab sind die Beispiele im Storybook, die Vergleichsbilder und die axe-Prüfung. Der Inhaber beurteilt das gelieferte Ganze unter `/next/`.

### E-07 Ebenen

**Entschieden** vom Inhaber am 29.11.2026. Die Ebene folgt aus der Rolle eines Bausteins nach Atomic Design (Brad Frost), nicht aus der Bindung an Daten. Ein Baustein darf aus allem bestehen, was unter seiner Ebene liegt; die Ebene nennt die Rolle, keine Untergrenze. Anlass war ein Menüknopf mit drei Punkten, der als Molecule einsortiert war, obwohl er ein einzelnes Bedienelement ist.

- **Tokens:** eigene Ebene ohne Bausteine, als einzige je Marke austauschbar. `brand.css` hält Farben, Radien, Schriftfamilie und Schatten (nur das überschreibt ein Theme), `system.css` Abstände, Typo-Skala und Ebenen, dazu `density.css` und `motion.css`.
- **Layout:** eigene Gruppe für Anordnung ohne Bedienung: `Stack`, `Grid`, `Surface`, `PageContainer`, `ScrollableContent`, `FormRow`.
- **Particles:** das Material der Atoms, ohne Bedienung und ohne eigenen Textzusammenhang: `Icon`, `IconByName`, `Text`, `Heading`, `Logo`, `BadgeDot`, `Spinner`, `Kbd`, `Sparkline`, `PercentBar`, `FormHelpText`.
- **Atoms:** das kleinste Element mit eigener Funktion, das sich nicht weiter zerlegen lässt, ohne nutzlos zu werden: Knopf, Eingabe, Menüknopf, Badge, Wertanzeige. Aus Particles und Vendor gebaut; ein Atom darf ein anderes spezialisieren (gleiche Gestalt, andere Herkunft der Werte, wie `ActionButton` zu `Button`).
- **Molecules:** eine einfache Gruppe, die zusammen eine Aufgabe erfüllt: ein Formularfeld (Beschriftung, Eingabe, Fehler), eine bearbeitbare Überschrift, eine Mehrfachauswahl mit Chips, Brotkrumen, eine Kennzahl-Kachel. **Organisms:** ein eigenständiger Bereich der Oberfläche aus Atoms, Molecules und anderen Organisms: das ganze Formular, eine Tabelle, die Seitenleiste, die Command-Palette, ein Kachelraster. **Templates:** Seitengerüste und Zustände einer Route.
- **Entfallen mit v4:** `ItemActionsMenu` (dafür `ActionMenu`), `DetailField` (dafür `RecordField` lesend), `detail-dialog-wrapper` (dafür `DetailPanel` und `FormDialog`), nachgetragen nach der Runde der fehlenden Bausteine `DashboardCard` (dafür `Dashlet`). Die Unterpfade `atoms/icons` und `molecules/rich-text-field` brechen ohne Weiterleitung; das Root-Barrel bleibt.

### E-08 Der Behälter bestimmt die Form seiner Einträge

**Entschieden** vom Inhaber am 29.11.2026, nach der ersten Durchsicht von Pulse auf v4: Kacheltitel aus einem Buchstaben, Filter über Operator-Auswahl statt mit einem Klick, ein Kontext-Filter in jeder Liste anders, drei Formen in einer Chip-Reihe, Rich Text ohne Grenze, ein Tag-Feld höher als die Chips daneben. Die Bibliothek bot jeweils mehrere Wege, und die Anwendung kombinierte sie uneinheitlich.

- **Regel:** Werkzeugleiste, Filterleiste, Chip-Reihe eines Datensatzes, Aktionsleisten (Seite, Auswahl, Zeile, Dialogkopf, Fuß), Feldreihen und Kacheln nehmen Beschreibungen (Felder, Aktionen, Optionen) statt freier Elemente und geben jedem Eintrag Größe, Form und Abstand vor. Eine Eingabe der Anwendung in einem Behälter bekommt dessen Form über Kontext und rendert ihren Auslöser darin.
- **Schnellfilter:** Ein angehefteter Filter zeigt nie eine Operator-Auswahl. Ein Feld mit einem Wert öffnet ein Auswahlmenü mit Icon und Haken, eines mit mehreren Werten eine Liste mit Icon und Zahl, Ja/Nein ist ein Schalter. Operatoren stehen im Filter-Menü. Angeheftete Filter haben eine Vorgabe an der Sammlung, die jede Ansicht ohne eigene Liste erbt.
- **Chip-Familie:** bearbeitbarer Chip, nur lesbarer Chip und Auslöser einer Eingabe der Anwendung in einer Höhe, einem Radius und einer Schrift.
- **Kachel:** Kopf mit Titel, Meta und Aktionen, darunter Inhalt und Fuß; das Menü nimmt keine Spalte neben dem Inhalt.
- **Rich Text lesend:** in einer eigenen Fläche mit Rahmen, Überschriften des Inhalts gedämpft.
- **Durchsetzung:** Lint-Regeln gegen freie Elemente in diesen Zonen.

### E-09 Bildabgleich, Push und CI

**Entschieden** vom Inhaber am 29.11.2026: Der Bildabgleich (`make visual`) läuft einmal am Ende vor v4.0.0, nicht je Scheibe. Zwischenstände werden nur lokal committet; Push, CI und Tag gibt es einmal mit dem Release, Zwischen-Tags nur, wenn Pulse einen braucht. Das Gate jeder Scheibe ist damit `make check` und der Starter.

### E-10 Gestaltungsschliff

Die Bibliothek ist mächtiger als v3, sieht aber aus wie vorher: eine saubere Standard-Oberfläche. Der Inhaber wünscht nach der Architektur einen Schliff über das Ganze: alles harmonisieren, Hintergrundgrafiken, etwas Glanz, Mikroanimationen, Gestaltungsprinzipien mit festen Verhältnissen der Schriftgrößen und dem goldenen Schnitt an geeigneten Stellen. **Stand 29.11.2026:** Zuerst kommt ein technisch sauberer und konzeptionell finaler Stand; wie weit der Schliff trägt, ist ein Experiment, über dessen Platz vor oder nach v4.0.0 der Inhaber dann entscheidet. Geplant als Scheibe `S-09`: erst das Gestaltungssystem mit Begründung, dann eine sichtbare Richtung an drei Beispielen zur Abnahme, dann Tokens, Bausteine, Beispiele und Demo-Theme.

## Schon entschieden

Diese Punkte stehen seit dem 27.11.2026 fest und werden hier nicht neu gestellt.

1. `@meimberg/ui` ist die eine Bibliothek für Anwendungen. Eine Marke bekommt ein Theme und keine eigene Bibliothek.
2. Die Bibliothek hat fünf Ebenen: `particles`, `atoms`, `molecules`, `organisms`, `templates`. `E-07` stellt am 29.11.2026 Tokens und Layout als eigene Ebenen davor.
3. Radix bleibt der Unterbau. Dazu kommen TanStack Table für das Grid und react-hook-form mit zod für Formulare.
4. Maßstab für das Aussehen sind vier Referenzmasken aus zwei bestehenden Anwendungen. Nach `E-02` liegen sie als neutral benannte Beispiel-Stories im Storybook und nicht im Starter; nach `E-06` beurteilt sie kein Designer.

## Festlegungen dieses Konzepts

Technische Festlegungen, die aus den Entscheidungen folgen. Sie werden mit dem Konzept freigegeben.

- **Abhängigkeiten.** Neu als Abhängigkeit: `@tanstack/react-table`, `@tanstack/react-virtual`, `cmdk`, `@radix-ui/react-tabs`, `@radix-ui/react-context-menu`.
- **Peers.** `react-hook-form`, `zod` und `@hookform/resolvers` werden Peers. Die Bereiche schließen Pulses heutige Versionen ein: `react-hook-form ^7.61`, `zod ^3.25` oder `^4`, `@hookform/resolvers ^3.10` oder `^5`. `react-hook-form` ist Pflicht, weil Anwendung und Bibliothek dieselbe Instanz brauchen. `zod` und `@hookform/resolvers` sind optional: Die Bibliothek prüft über Standard Schema und importiert keines von beiden, siehe „S-04 Vertrag". `S-04` prüft beide zod-Hauptversionen, in den Tests über `zod` und `zod/v3`.
- **Daten bleiben Sache der Anwendung.** Die Bibliothek hält den Zustand einer Liste und zeigt ihn an. Sie kennt zwei Betriebsarten. Client: Die Anwendung übergibt alle Zeilen, die Bibliothek filtert, sortiert und gruppiert. Server: Die Anwendung liest den Zustand und liefert die passende Seite samt Summen.
- **Der Zustand ist auf dem Server lesbar.** Lesen und Schreiben der Adresse sind reine Funktionen ohne Hook. Eine Felddefinition hat einen Datenteil, den Server und Client importieren, und einen Darstellungsteil für den Client. Pulse filtert heute auf dem Server; das bleibt möglich.
- **Ansichten speichert die Anwendung.** Die Bibliothek definiert die Schnittstelle. Im Client-Betrieb genügt die mitgelieferte Ablage im Browser. Im Server-Betrieb liest der Server die Ablage der Anwendung, etwa eine Tabelle je Benutzer.
- **Routing bleibt außen.** Der Kern importiert weiterhin nichts aus `next/*`. Den Zustand in der Adresse verbindet ein kleiner Adapter unter `@meimberg/ui/next`. Er ist der einzige Ort mit Next-Importen.
- **Bewegung nur mit CSS.** Kein Animations-Framework. Übergänge laufen über Tokens, `tw-animate-css` und die Zustände von Radix.
- **Texte.** Englische Vorgaben, deutsches Paket, wie bisher.
- **Vorab-Versionen.** Am Ende von `S-03`, `S-04` und `S-05` entsteht ein Tag `v4.0.0-next.N`, gezählt ab 0, wie Changesets im Vorab-Modus zählt. Ein neues Frontend und die Umstellung von Pulse können damit beginnen, bevor v4.0.0 erscheint. Erschienen sind `v4.0.0-next.0` bis `v4.0.0-next.3`; seit `E-09` entsteht ein Zwischen-Tag nur, wenn Pulse einen braucht.
- **Korrekturen an v3.** Braucht Pulse vor der Umstellung einen Fix, entsteht dafür ein Zweig `v3` ab dem Tag `v3.2.0`, und der Fix erscheint als v3.2.x. Den Zweig legt der Inhaber an; Agenten legen in diesem Repository keine Zweige an.
- **Maßstab für Entwurfsfragen.** Es entscheidet der sauberere Weg. Der Aufwand einer Umstellung in Bibliothek oder Anwendung ist kein Argument dagegen.

## Ebenen

Stand nach `S-08`, nach der Regel aus `E-07`: Die Ebene folgt aus der Zusammensetzung.

| Ebene | Inhalt | Ordner | Storybook |
| --- | --- | --- | --- |
| Tokens | Nur CSS, keine Bausteine. `brand.css` hält Farben, Radius, Schatten und Schriftfamilie und ist das Einzige, was ein Theme setzt; `system.css` hält Typo-Skala, benannte Abstände, die Brücke zu Tailwind, Varianten, Animationen, Base und Utilities; dazu `density.css`, `motion.css` und `themes/demo.css`. Einstieg ist `index.css` unter `@meimberg/ui/tokens`. | `src/tokens` | „01 Tokens“ (Stories in `src/foundations`) |
| Layout | Anordnung ohne Bedienung | `src/layout` | „02 Layout“ |
| Particles | Material der Atoms, ohne Bedienung und ohne eigenen Textzusammenhang | `src/particles` | „03 Particles“ |
| Atoms | Aus Particles und Vendor gebaut; ein Atom spezialisiert höchstens ein anderes | `src/atoms` | „04 Atoms“ |
| Molecules | Setzen Atoms zusammen; ein Formularfeld ist ein Molecule | `src/molecules` | „05 Molecules“ |
| Organisms | Setzen Molecules zusammen; das ganze Formular ist ein Organism | `src/organisms` | „06 Organisms“ |
| Templates | Rahmen, Seitentypen und die Zustände einer Route | `src/templates` | „07 Templates“ |

`src/ui` bleibt die Ablage der unveränderten Radix- und shadcn-Bausteine und ist keine Ebene, ebenso `src/internal` mit Teilen ohne eigenen Export. Die Beispiele stehen im Storybook unter „08 Beispiele“. Der Story-Check prüft die Ordner von Layout bis Templates; die Tokens haben keine Komponenten.

### Zuordnung alt nach neu

Was hier nicht steht, bleibt in seiner Ebene. „Bisher“ nennt den Ort in v3, für Bausteine, die erst in v4 entstanden, den Ort vor `S-08`.

| Bisher | Künftig | Anmerkung |
| --- | --- | --- |
| `src/tokens/theme.css` | `src/tokens/index.css` mit `brand.css`, `system.css`, `density.css`, `motion.css`, `themes/demo.css` | Der Import `@meimberg/ui/tokens` bleibt. Ein Theme setzt nur noch die Tokens aus `brand.css`; das Demo-Theme setzt keine Typo-Skala mehr. |
| `atoms/Icon`, `atoms/IconByName`, `atoms/icons.ts` | `particles/` | Pfad `@meimberg/ui/icons`. Der alte Pfad `@meimberg/ui/atoms/icons` entfällt ohne Weiterleitung. |
| `atoms/PageContainer`, `atoms/ScrollableContent` | `layout/` | Anordnung ohne Bedienung. |
| neu | `particles/Text`, `Heading`, `Logo`; `layout/Surface`, `Stack`, `Grid` | Ersetzen frei gesetzte Typografie- und Flächenklassen. `Logo` nimmt die Marke der Anwendung auf und bringt keine eigene mit. |
| `BadgeDot` in `atoms/Badge.tsx` | `particles/BadgeDot` | Eigene Datei, derselbe Export. |
| drehendes Icon in `Button`, `IconButton`, `FileField`, Tabellenzelle, Titel eines Datensatzes und Zielauswahl | `particles/Spinner` | `busy` zeigt den Spinner an Stelle des Icons. |
| `atoms/Kbd`, `atoms/Sparkline`, `atoms/PercentBar`, `molecules/FormHelpText` | `particles/` | |
| `molecules/TileGrid` | `organisms/` | Ein Kachelraster ist ein Bereich der Oberfläche. |
| `molecules/FormRow` | `layout/` | |
| `molecules/ActionButton`, `ActionMenu`, `FieldValue`, `RecordValue`, `SelectableTile`, `markdown-renderer` | `atoms/` | Unterpfad `@meimberg/ui/atoms/markdown-renderer`; `molecules/markdown-renderer` entfällt. |
| `atoms/EditableInlineHeading`, `atoms/MultiSelect` | `molecules/` | Überschrift mit Eingabe und Knopf, Auswahl mit Chips: je eine Gruppe mit einer Aufgabe. |
| `atoms/EditableSection` | `molecules/` | Eine Komposition. |
| `atoms/DateTimePicker`, `FileField`, `TagInput`, `InfoBanner` | `molecules/` | `InfoBanner` setzt `ActionButton`, `ActionMenu` und `IconButton` zusammen. |
| `organisms/Breadcrumbs`, `UserMenu`, `ViewTabs`, `FilterMenu`, `FilterChips`, `FilterRow`, `ListFooter`, `TargetPicker` | `molecules/` | `FilterMenu` und `TargetPicker` setzen nur Atoms zusammen; `FilterChips` nutzt `FilterControl` aus `FilterMenu`. |
| `molecules/Form`, `FormSection`, `RecordFields`, `IconPicker`, `RichTextField`, `MetaRow`, `PageHeader` | `organisms/` | Unterpfade `@meimberg/ui/organisms/rich-text-field` (bricht `molecules/rich-text-field`) und `@meimberg/ui/organisms/icon-picker` (bricht `molecules/icon-picker`). `MetaRow` setzt `RecordField` zusammen, `PageHeader` die `MetaRow`. |
| `organisms/route-error-state`, `NotFoundState`, `NoAccessState` | `templates/` | Stehen mit `standalone` als `SingleCardPage`, also als eigene Seite. |
| `molecules/FilterBar` | entfällt | Nachfolger ist der Organism `Toolbar`. |
| `organisms/DataTable` | `organisms/DataTable` auf TanStack Table | Die alte Fassung entfällt. |
| `organisms/Page`, `organisms/ListPage` | `templates/` | `ListPage` bekommt die Zonen aus `ST-01`. Die alte Fassung mit freien Slots entfällt. |
| `organisms/AppShell`, `organisms/SubNavLayout` | `templates/` | Rahmen und Unterrahmen. |
| neu | `templates/ListDetailPage`, `RecordPage`, `FormPage`, `WorkspacePage` | `ST-02`, `ST-03`, `ST-04` und die erklärte Ausnahme `ST-07`. |
| `molecules/ItemActionsMenu` | entfällt | Nachfolger ist `ActionMenu` mit Aktionen als Daten. |
| `molecules/DetailField` | entfällt | Nachfolger ist `RecordField` mit `readOnly`, auch in `RecordFields`. |
| `organisms/detail-dialog-wrapper` (`DetailDialogWrapper`) | entfällt | Nachfolger sind `DetailPanel` und `FormDialog`, der `form` und `titleField` ebenso nimmt. |
| `molecules/DashboardCard` | entfällt | Nachfolger ist der Organism `Dashlet`; eine freie Fläche bleibt `Card` aus `@meimberg/ui/ui/card`. |

**Zuordnung nach Rolle.** Seit der Klärung am 29.11.2026 nennt die Ebene die Rolle nach Atomic Design und keine Untergrenze der Zusammensetzung; Ausnahmen gibt es damit keine. Drei Bausteine standen nach der Rolle falsch und sind umgezogen: `EditableInlineHeading` und `MultiSelect` zu den Molecules, `TileGrid` zu den Organisms.
