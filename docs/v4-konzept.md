---
validity: living
---

# Konzept: `@meimberg/ui` v4

Stand 01.12.2026. Alle zwölf Entscheidungen sind getroffen. Ausgangspunkt ist v3.2.0 mit grünem Gate, 419 Tests und 262 Stories.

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
| `E-09` | Wann laufen Bildabgleich, Push und CI? | Push, CI und Tag einmal mit dem Release; Bildabgleich auf Anforderung | entschieden am 29.11.2026 |
| `E-10` | Bekommt v4.0.0 einen Gestaltungsschliff? | Ja, als eigene Scheibe vor dem Release | Nach v4.0.0, direkt im Standard-Theme, als eigene Scheibe |
| `E-11` | Welche Bildsprache tragen die Bausteine? | Die Richtung der Gestaltungstafel: Formgrammatik, eine Druckskala für Priorität und Fälligkeit, Kontext als Kachel | entschieden am 29.11.2026: wie auf der Tafel, Kontexte ohne Rot und Amber, Priorität in Worten |
| `E-12` | Wie wird aus der Bildsprache ein System statt einzelner Bausteine? | Muster mit Rolle und Verhalten, je einmal gebaut; Stärken nur in der Rollen-Schicht | entschieden am 01.12.2026: wie auf den Seitenentwürfen, alles wie empfohlen |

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

- **Tokens:** eigene Ebene ohne Bausteine, als einzige je Marke austauschbar. `brand.css` hält Farben, Radien, Schriftfamilie und Schatten (nur das überschreibt ein Theme), `system.css` Abstände, feste Maße, Typo-Skala und Ebenen, dazu `motion.css`.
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
- **Durchsetzung:** Was die Typen nicht ausschließen, melden `meimberg/no-own-buttons-in-zones` und `meimberg/no-badge-beside-chip-fields`; Regeln, Konfiguration und der Lauf über Pulse stehen unter „Durchsetzung“.

### E-09 Bildabgleich, Push und CI

**Entschieden** vom Inhaber am 29.11.2026: Der Bildabgleich (`make visual`) läuft nur lokal und auf Anforderung, nicht je Scheibe und nicht als Schritt vor einem Release; der nächste kommt mit dem Schliff nach `E-10`. Zwischenstände werden nur lokal committet; Push, CI und Tag gibt es einmal mit dem Release, Zwischen-Tags nur, wenn Pulse einen braucht. Das Gate jeder Scheibe ist damit `make check` und der Starter.

### E-10 Gestaltungsschliff

Die Bibliothek ist mächtiger als v3, sieht aber aus wie vorher: eine saubere Standard-Oberfläche. Der Inhaber wünscht nach der Architektur einen Schliff über das Ganze: alles harmonisieren, Hintergrundgrafiken, etwas Glanz, Mikroanimationen, Gestaltungsprinzipien mit festen Verhältnissen der Schriftgrößen und dem goldenen Schnitt an geeigneten Stellen. **Entschieden am 29.11.2026:** v4.0.0 erscheint ohne Schliff, damit Pulse auf einen festen Stand umziehen kann. Der Schliff folgt danach direkt im Standard-Theme, nicht als zweites Theme daneben; es geht um das Aussehen, das jede Anwendung ohne eigenes Theme bekommt. Geplant als Scheibe `S-09`: erst das Gestaltungssystem mit Begründung, dann eine sichtbare Richtung an drei Beispielen zur Abnahme, dann Tokens, Bausteine, Beispiele und Demo-Theme.

### E-11 Bildsprache

**Entschieden** vom Inhaber am 29.11.2026 nach der Gestaltungstafel. Seit v4 entschied jeder Baustein selbst, wie er aussieht; Seiten wirkten gleich laut, man fand sich nicht zurecht. Die Bildsprache legt fest, welche Bedeutung welches Mittel trägt. Eine Anwendung sagt nur, was ein Feld bedeutet, das Aussehen leitet die Bibliothek überall gleich daraus ab. Die Übersicht steht im README unter „Bildsprache“ und im Storybook unter „01 Tokens/Bildsprache“.

- **Vier Regeln.** Formgrammatik: ein Kreis ist eine Person oder etwas zum Abhaken, ein Quadrat ein Ort, zu dem etwas gehört, ein Zeichen auf leiser Fläche Art oder Herkunft, die Uhr die Zeit; eine Form trägt nie zwei Bedeutungen. Ein Kanal je Dimension: Priorität und Fälligkeit teilen die Druckskala aus fünf Stufen, ein Kontext hat seine Kachel in einer von acht Farben. Lautstärke: der Normalfall ist leise, heute Fälliges ein Hinweis, Überfälliges die Ausnahme. Flächen: Abschnitte sind Karten auf getöntem Grund, in einer Karte gliedern nur Abstand und Haarlinien, einen Rahmen hat nur, was man gerade bearbeitet, gelesene Werte sind Text.
- **Rollen an Feldern.** `priority` an einer Auswahl mit `pressure` je Option, `due` an einem Datum, `context` an einer Auswahl oder einem Verweis mit `tint`, `done` an Ja/Nein. Zeile, Zelle, Chip, Eigenschaft, Filter, Gruppenkopf und Kopf eines Datensatzes zeigen eine Rolle überall gleich.
- **Neue Bausteine.** `ContextTile` und `EventMarker` (Particles), `PriorityCheck` und `DueLabel` (Atoms); Tokens der Druckskala und der Kontextfarben in Hell und Dunkel; die Eigenschaftenzeilen (`layout: 'property'`) für die Eigenschaftenspalte der Datensatzseite und das Detail neben der Liste.
- **Zahlen.** Im einzelnen Feld linksbündig wie jede Eingabe, in Spalten rechtsbündig. Eine Dauer liest sich am Datensatz mit Einheiten („1 Std. 30 Min.“).
- **Kontexte ohne Rot, Orange und Gelb.** Rot, Orange und Gelb bedeuten nur Handlungsdruck; der Typ `ContextTint` lässt keine andere Farbe zu.
- **Priorität in Worten.** Dringend, Hoch, Normal, Niedrig statt P1 bis P4.

Geliefert mit `S-09`.

### E-12 Muster

**Entschieden** vom Inhaber am 01.12.2026 nach den Seitenentwürfen in Claude Design. Bis v4.1.0 zeichnete jeder Baustein Zähler, Chips, Schlagwörter und Karten selbst: einen Zähler auf rund 20 Arten, einen gedrückten Chip mit drei verschiedenen Randstärken, ein Schlagwort einmal rund und einmal eckig. Eine Anwendung konnte nichts falsch machen und sah trotzdem uneinheitlich aus. Seit `E-12` gibt es jede Bedeutung als ein Muster mit Form und Verhalten; jeder Baustein setzt es zusammen.

- **Rollen statt Stärken.** Flächen und Zustände haben eine Rolle (`surface-*`, `state-*`, `callout`) und, wo sie Farbe tragen, eine Bedeutung (`tint-*`). Deckkraft, Mischanteil und Randstärke stehen nur in `tokens/roles.css`. Eine Stärke im Baustein (`bg-primary/10`, `border-x/30`, `bg-[color-mix(…)]`) meldet `meimberg/no-raw-strength`, die einzige neue Lint-Regel.
- **Karte mit Sekundärbereich.** Eine Karte kann unten einen Sekundärbereich haben. Er trägt, was die Karte ergänzt: gewählte Werte, eine aufklappbare Eingabe, die Schlagwörter eines Datensatzes. Fläche eine Stufe unter der Karte, Haarlinie oben, der Kartenrand umschließt ihn. Ohne Inhalt ist er zu, mit Inhalt fährt er auf. Werte links, eine Eingabe rechts an der Kante. Kartenrand 12 %, innere Linien bleiben fein.
- **Zähler.** Eine Form: die Zahl auf einer Fläche aus ihrer eigenen Textfarbe, frei als kleine Fläche, in einem Bedienelement mit Rand als bündiges Fach rechts. Er hebt sich auf jedem Grund gleich ab und nimmt die Farbe seines Elements an.
- **Schlagwort.** Werte eines Feldes mit `input: 'tags'` sind Schlagwörter: das einzige ganz runde Element, kleiner als die Bedienelemente, ohne Rahmen, in der Farbe seines Vokabulars, entfernbar mit X, ein leerer Platz gestrichelt. Überall gleich: Zelle, Zeile, Datensatz, Filter.
- **Vier Familien von Bedienelementen.** Segmentgruppe (eins aus mehreren), Auswahl-Knopf (öffnet ein Menü, links ein quadratisches Feld mit Kachel oder Symbol), Filter-Chip (Schalter; an ist getönt in der Farbe seiner Bedeutung), Knopf (löst aus; eine Hauptaktion fast schwarz). Alle mit 6 px Rundung; Karten und Leisten 10 px.
- **Filterleiste.** Steht in einer Karte. Darüber links die Ansichten, rechts die Gruppierung, beide als Segmentgruppe. Gruppen nach Nähe, 5 px innerhalb, 16 px und eine Haarlinie zwischen Gruppen, ohne sichtbare Beschriftung. Reihenfolge: Auswahl, Priorität, Fälligkeit, Umfang, am Ende Anzeige, das Suchfeld und bei geänderter Ansicht Verwerfen und Speichern. Immer eine Zeile; was nicht passt, rückt nach `R-03` in „Weitere Filter“. Gewählte Schlagwörter stehen neben ihrer Pill, die übrigen gesetzten Bedingungen im Sekundärbereich der Karte.
- **Neunte Kontextfarbe.** `sand`, ein warmes Beige, deutlich kein Amber, als neunte Farbe der Palette. Kontexte und Schlagwörter teilen diese eine Palette; Rot, Orange und Gelb bleiben ausgeschlossen.
- **Priorität als Filter.** Vier Chips mit Punkt und Zahl, ein Klick je Stufe, das Wort im Hinweis. Zeitfilter ohne Zahl.
- **Schliff.** Der Hauptknopf ist fast schwarz (`state-ink`), Blau bleibt für „an“, Verweise und Status; Beschriftungen stehen nie in Versalien mit Sperrung (`eyebrow` und die Gruppenüberschriften der Seitenleiste sind Satzschrift, 12 px, Gewicht 500, gedämpft); die Schrift ist höchstens 600 stark; Symbole im Kopf einer Karte stehen ohne Kasten. Das gilt über Tokens, Rollen und Typorollen, nicht je Baustein.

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
- **Vorab-Versionen.** Am Ende von `S-03`, `S-04` und `S-05` entsteht ein Tag `v4.0.0-next.N`, gezählt ab 0, wie Changesets im Vorab-Modus zählt. Ein neues Frontend und die Umstellung von Pulse können damit beginnen, bevor v4.0.0 erscheint. Erschienen sind `v4.0.0-next.0` bis `v4.0.0-next.4`; seit `E-09` entsteht ein Zwischen-Tag nur, wenn Pulse einen braucht.
- **Korrekturen an v3.** Braucht Pulse vor der Umstellung einen Fix, entsteht dafür ein Zweig `v3` ab dem Tag `v3.2.0`, und der Fix erscheint als v3.2.x. Den Zweig legt der Inhaber an; Agenten legen in diesem Repository keine Zweige an.
- **Maßstab für Entwurfsfragen.** Es entscheidet der sauberere Weg. Der Aufwand einer Umstellung in Bibliothek oder Anwendung ist kein Argument dagegen.

## Ebenen

Stand nach `S-08`, nach der Regel aus `E-07`: Die Ebene nennt die Rolle eines Bausteins nach Atomic Design.

| Ebene | Inhalt | Ordner | Storybook |
| --- | --- | --- | --- |
| Tokens | Nur CSS, keine Bausteine. `brand.css` hält Farben, Radius, Schatten und Schriftfamilie und ist das Einzige, was ein Theme setzt; `system.css` hält Typo-Skala, benannte Abstände, die Brücke zu Tailwind, Varianten, Animationen, Base und Utilities; dazu `motion.css` und `themes/demo.css`. Einstieg ist `index.css` unter `@meimberg/ui/tokens`. | `src/tokens` | „01 Tokens“ (Stories in `src/foundations`) |
| Layout | Anordnung ohne Bedienung | `src/layout` | „02 Layout“ |
| Particles | Material der Atoms, ohne Bedienung und ohne eigenen Textzusammenhang | `src/particles` | „03 Particles“ |
| Atoms | Das kleinste Element mit eigener Funktion, aus Particles und Vendor gebaut; ein Atom darf ein anderes spezialisieren | `src/atoms` | „04 Atoms“ |
| Molecules | Eine einfache Gruppe mit einer Aufgabe; ein Formularfeld ist ein Molecule | `src/molecules` | „05 Molecules“ |
| Organisms | Ein eigenständiger Bereich der Oberfläche; das ganze Formular ist ein Organism | `src/organisms` | „06 Organisms“ |
| Templates | Rahmen, Seitentypen und die Zustände einer Route | `src/templates` | „07 Templates“ |

`src/ui` bleibt die Ablage der unveränderten Radix- und shadcn-Bausteine und ist keine Ebene, ebenso `src/internal` mit Teilen ohne eigenen Export. Die Beispiele stehen im Storybook unter „08 Beispiele“. Der Story-Check prüft die Ordner von Layout bis Templates; die Tokens haben keine Komponenten.

### Zuordnung alt nach neu

Was hier nicht steht, bleibt in seiner Ebene. „Bisher“ nennt den Ort in v3, für Bausteine, die erst in v4 entstanden, den Ort vor `S-08`.

| Bisher | Künftig | Anmerkung |
| --- | --- | --- |
| `src/tokens/theme.css` | `src/tokens/index.css` mit `brand.css`, `system.css`, `motion.css`, `themes/demo.css` | Der Import `@meimberg/ui/tokens` bleibt. Ein Theme setzt nur noch die Tokens aus `brand.css`; das Demo-Theme setzt keine Typo-Skala mehr. |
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
| neu | `templates/ListDetailPage`, `RecordPage`, `FormPage` | `ST-02`, `ST-03`, `ST-04`. Eine freie Arbeitsfläche (`ST-07`) nutzt `Page`. |
| `molecules/ItemActionsMenu` | entfällt | Nachfolger ist `ActionMenu` mit Aktionen als Daten. |
| `molecules/DetailField` | entfällt | Nachfolger ist `RecordField` mit `readOnly`, auch in `RecordFields`. |
| `organisms/detail-dialog-wrapper` (`DetailDialogWrapper`) | entfällt | Nachfolger sind `DetailPanel` und `FormDialog`, der `form` und `titleField` ebenso nimmt. |
| `molecules/DashboardCard` | entfällt | Nachfolger ist der Organism `Dashlet`; eine freie Fläche bleibt `Card` aus `@meimberg/ui/ui/card`. |

**Zuordnung nach Rolle.** Seit der Klärung am 29.11.2026 nennt die Ebene die Rolle nach Atomic Design und keine Untergrenze der Zusammensetzung; Ausnahmen gibt es damit keine. Drei Bausteine standen nach der Rolle falsch und sind umgezogen: `EditableInlineHeading` und `MultiSelect` zu den Molecules, `TileGrid` zu den Organisms.

**Was bricht.** Das Root-Barrel bleibt, ebenso `@meimberg/ui/ui/*`. Es entfallen die Unterpfade `@meimberg/ui/atoms/icons` (dafür `@meimberg/ui/icons`), `@meimberg/ui/molecules/rich-text-field` (dafür `@meimberg/ui/organisms/rich-text-field`), `@meimberg/ui/molecules/markdown-renderer` (dafür `@meimberg/ui/atoms/markdown-renderer`) und `@meimberg/ui/molecules/icon-picker` (dafür `@meimberg/ui/organisms/icon-picker`), die vier Bausteine oben und die Typo-Skala in einem Theme. Einzelheiten und Ersatz stehen in [migration-v4.md](migration-v4.md).

**Slots und freier Inhalt.** `ListPage`, `ListDetailPage`, `RecordPage` und `FormPage` haben nur Slots. `Page` behält freien Inhalt, weil `ST-06 Übersicht`, `ST-07 Arbeitsfläche` und `ST-08 Inhaltsseite` ihn brauchen. Eine freie Arbeitsfläche ist eine `Page` mit eigenen Bereichen; eigene Tasten meldet sie mit `useShortcuts` an. Eine Sammlung auf einer `Page` ist damit weiter möglich und wird vom Linter gemeldet, siehe „Durchsetzung".

## Tragende Bausteine

Drei Bausteine tragen alle Seitentypen. Sie sind der Grund, warum eine Maske ohne eigene Mechanik auskommt.

**Felddefinition.** Eine Sammlung beschreibt ihre Felder einmal: Kennung, Beschriftung, Typ, Werte, Format. Aus derselben Definition entstehen der Filter mit seinen Operatoren, die Tabellenspalte mit Ausrichtung und Editor, das Feld in der Eigenschaftenspalte und das Formularfeld. Feldtypen sind Text, formatierter Text, Zahl, Währung, Prozent, Dauer, Datum, Uhrzeit, Monat, Zeitraum, Auswahl, Mehrfachauswahl, Verweis, Person, Ja/Nein, Dateien. Jede Stelle darf die Darstellung überschreiben; das ist Fachinhalt nach `R-30`.

**Sammlung.** Ein Hook hält den Zustand einer Liste: aktive Ansicht, Filter, Suche, Sortierung, Gruppierung, sichtbare Spalten, Ansichtsart, Auswahl. Alle Zonen lesen und schreiben nur diesen Zustand. So kann es keinen zweiten Filterort geben.

**Aktion.** Eine Aktion ist ein Datensatz aus Kennung, Beschriftung, Icon, Kürzel, Ton und Funktion. Seitenkopf, Zeilenmenü, Kontextmenü, Auswahlleiste und Command-Palette zeigen dieselben Aktionen aus derselben Quelle.

So sieht eine Liste in der Anwendung aus:

```tsx
const [userViews, setUserViews] = useLocalStorageViews('tickets')
const config = {fields: ticketFields, views: ticketViews, userViews}
const tickets = useCollection({
  ...config,
  id: 'tickets',
  rows,
  getRowId: ticket => ticket.id,
  onUserViewsChange: setUserViews,
  ...useUrlCollection(config),
})

<ListPage
  title="Tickets"
  actions={[newTicket]}
  collection={tickets}
  intro={<TicketKpis />}
  rowActions={ticket => ({primary: open(ticket), menu: [assign(ticket), close(ticket)]})}
  bulkActions={tickets => [assignAll(tickets), closeAll(tickets)]}
  content={{table: <CollectionTable pinned={['number', 'title']} />}}
/>
```

Beide Hooks lesen dieselbe Konfiguration. Die mitgelieferten Ansichten in `ticketViews` tragen `readonly: true`: Von ihnen steht nur die Abweichung in der Adresse, von einer eigenen Ansicht der ganze Zustand, damit ein geteilter Link überall dieselbe Liste öffnet.

## Umfang

### ST-01 Liste

| Zone | Baustein | Regeln |
| --- | --- | --- |
| Seitenkopf | `Page` mit Aktionen als Daten | `R-24` |
| Banner | Slot `banner` unter dem Seitenkopf für einen Zustand der Seite; Ergebnisse von Aktionen bleiben Toasts | `R-23` |
| Ansichtenleiste | `ViewTabs`: mitgelieferte und eigene Ansichten als Tabs in zwei Segmentgruppen, Markierung bei Abweichung, Umbenennen, Löschen, Speichern als; Verwerfen und Speichern am Ende der `Toolbar` | `R-07`, `R-08`, `R-21` |
| Einstieg | Slot `intro`; `KpiTile` filtert über eine Bindung an die Sammlung | `R-06` |
| Werkzeugleiste | `Toolbar` mit vier festen Gruppen: `FilterMenu`, `DisplayMenu`, Suche, Aktionen; schmal als Blatt | `R-01`, `R-02`, `R-03`, `R-09`, `R-26` |
| Filterzeile | `FilterRow`: Chips je Bedingung, die kein sichtbarer angehefteter Filter zeigt; Chip für eine Sortierung, die von der Ansicht abweicht; „Alle entfernen" | `R-05`, `R-21` |
| Inhalt | `DataTable`, `RowList`, `TileGrid` | `R-10` bis `R-14`, `R-25`, `R-26` |
| Auswahlleiste | `BulkActionBar`: Anzahl, Sammelaktionen, „Auswahl aufheben" | `R-11` |
| Fuß | `ListFooter`: Anzahl, Summen, Blättern oder Nachladen | `R-10` |
| Seitenleiste | `ListAside`: Auswertung nach einem Merkmal, eingeklappt im Ruhezustand; ihr Schalter steht in der Werkzeugleiste | `R-21` |

Den Slot `banner` haben auch `ListDetailPage`, `RecordPage` und `FormPage`.

Das `DisplayMenu` stellt Ansichtsart, Gruppierung, Sortierung und Spalten ein. Eine Anwendung kann eigene Anzeige-Optionen ergänzen, etwa ein Zeitformat für Dauern; sie werden mit der Ansicht gespeichert.

Die Ansichtsarten `AA-02 Zeilenliste` und `AA-03 Kartenraster` lesen dieselbe Sammlung wie die Tabelle. Gruppierung, Auswahl und Zeilenaktionen verhalten sich in allen drei gleich.

### AA-01 Tabelle

`DataTable` wird auf TanStack Table neu umgesetzt und mit TanStack Virtual virtualisiert.

| Fähigkeit | Umsetzung |
| --- | --- |
| Sortierung | Klick auf den Spaltenkopf und Anzeige-Menü, mehrere Spalten mit Umschalt-Klick |
| Auswahl | Kästchen je Zeile und im Kopf, Bereich mit Umschalt-Klick, Auswahl je Gruppe |
| Gruppierung mit Summen | Eine Ebene. Gruppenkopf mit Anzahl und Summen der Zahlenspalten, einklappbar. Der Spaltenkopf steht einmal und bleibt stehen. |
| Feste Spalten | Angeheftete Spalten links, der Rest scrollt in der Tabelle |
| Spaltenwahl | Ein- und Ausblenden im Anzeige-Menü, Breite durch Ziehen am Spaltenrand |
| Virtualisierung | Nur sichtbare Zeilen im DOM, auch mit Gruppen. Prüfgröße: 10.000 Zeilen. |
| Bearbeiten in der Zelle | Nur bei Datensätzen, die je Feld speichern. Editor nach Feldtyp. Eingabe oder F2 öffnet, Escape verwirft, Tab springt weiter. Speichert je Feld, zeigt den Fehler an der Zelle. Felder mit Abhängigkeiten öffnen das Detail. |
| Zahlen und Einheiten | Feste Formate für Zahl, Währung, Prozent, Dauer; in Spalten rechtsbündig, im einzelnen Feld außerhalb einer Spalte linksbündig (`E-11`); Färbung nach Schwellen über die Töne |
| Zeilenaktionen | Eine direkte Aktion, weitere im Menü; dasselbe Menü als Kontextmenü |
| Schmale Bildschirme | Karte je Zeile wie heute |
| Leer, Laden, Fehler | Einheitlich in der Zone, auch beim Nachladen einer Seite vom Server |

Die Reihenfolge der Spalten legt die Ansicht fest. Umsortieren durch Ziehen kommt mit `AA-04 Board`, weil erst dort eine Bibliothek für Ziehen und Ablegen dazukommt.

### Filter, Ansichten, Adresse

- **Modell.** Ein Filter ist eine Bedingung aus Feld, Operator und Werten. Die Operatoren folgen dem Feldtyp: „ist eines von" und „ist keines von" bei Auswahl, „enthält" bei Text, Vergleiche bei Zahl und Datum, „ist leer" überall. Jede Auswahl nimmt mehrere Werte.
- **Überlauf nach `R-03`.** Sichtbar sind die angehefteten Filter der Ansicht in einer Zeile, als Schnellfilter ohne Operator (`E-08`); was nicht passt, rückt von hinten in das Menü „Weitere Filter“ am Ende der Zeile, mit der Zahl seiner aktiven Bedingungen. Angeheftete Filter haben eine Vorgabe an der Sammlung, die jede Ansicht ohne eigene Liste erbt. Weitere kommen über „Filter hinzufügen" und stehen in der Filterzeile.
- **Abhängige Filter nach `R-04`.** Ein Filter nennt das Feld, von dem er abhängt, und ist gesperrt, bis es gesetzt ist.
- **Ansichten nach `R-07` und `R-08`.** Eine Ansicht speichert Filter, Anzeige und Ansichtsart. Mitgelieferte Ansichten sind schreibgeschützt.
- **Adresse nach `R-29`.** Die Adresse trägt die Ansicht und jede Abweichung davon in lesbarer Form, etwa `?view=offen&f.status=in:neu,arbeit&q=drucker&sort=-deadline`.
- **Erweiterter Filter nach `R-28`.** Die Filter einer Sammlung sind eine flache Liste, deren Bedingungen alle gelten müssen; mehrere Werte einer Bedingung gelten als „eines von". Gruppen mit UND und ODER gehören nicht zu v4. Kommen sie, dann als eigener Teil des Zustands neben dieser Liste, damit Adresse und gespeicherte Ansichten von v4 gültig bleiben.

### ST-02, ST-03, ST-04

| Seitentyp | Baustein | Inhalt |
| --- | --- | --- |
| `ST-02 Liste mit Detail` | Template `ListDetailPage` | Alle Zonen aus `ST-01`, dazu `DetailPanel` neben der Liste, schmal als Blatt. „Vollständig öffnen", Hinweis bei Mehrfachauswahl, Variante Abarbeiten mit Sprung zum nächsten Eintrag. |
| `ST-03 Datensatzseite` | Template `RecordPage` | Datensatzkopf mit Kennung, Titel, Status, Aktionen und Blättern nach `R-15`. Hauptbereich in Abschnitten, ab dem achten in Tabs nach `R-16`. Eigenschaftenspalte, schmal unter dem Hauptbereich. Verlauf mit Notizen und Änderungen. Aktion mit Eingabe nach `R-18`. |
| `ST-04 Formular` | Template `FormPage`, Organism `FormDialog` | Abschnitte, Fuß mit Speichern und Abbrechen, Abfrage bei ungespeicherten Änderungen, Fehlerübersicht mit Sprung zum Feld. |

**Speichern nach `R-17`.** `RecordPage` und `DetailPanel` kennen zwei Arten; die Anwendung legt je Datensatz eine fest.

| Art | Verhalten |
| --- | --- |
| Je Feld | Jedes Feld speichert beim Verlassen oder Bestätigen und zeigt Erfolg oder Fehler an sich selbst. Es gibt keinen Speichern-Knopf. |
| Ausdrücklich | Die Seite sammelt Änderungen. Eine Speicherleiste zeigt, dass etwas geändert ist, und bietet Speichern und Verwerfen. Fehler aus der Prüfung auf dem Server erscheinen am Feld und in einer Übersicht. Beim Verlassen mit Änderungen wird gefragt. |

Die ausdrückliche Art nutzt denselben Formularzustand wie `FormPage`. Vorgänge nach `R-18` speichern in beiden Arten für sich. Ein Feld hat Platz für höchstens drei Schnellaktionen nach `R-19`, rechts neben dem Feld und nie in dessen Rahmen. Abhängige Felder folgen `R-27`.

**Kind-Sammlung nach `R-20`.** Der Organism `CollectionSection` ist die verkleinerte `ST-01` als Abschnitt: eigene Sammlung, ohne Ansichtenleiste und Einstieg, mit Werkzeugleiste nur, wenn sie gesetzt wird. Gehören die Zeilen zum Datensatz selbst, etwa Positionen, sind sie in der Tabelle bearbeitbar: Zeile anlegen, ändern, löschen, mit Summen im Fuß. Sie speichern wie ihr Datensatz, je Zeile sofort oder mit der Speicherleiste. Er ist der erlaubte Ort für eine Werkzeugleiste außerhalb einer Listenseite; Pulses Mitgliederliste am Cluster ist dieser Fall.

### Formularzustand und Felder

- **Zustand und Prüfung.** `Form` verbindet react-hook-form mit einem zod-Schema. `FormField` bindet sich über den Feldnamen und zeigt Fehler aus dem Schema. Die bisherige gesteuerte Nutzung bleibt möglich.
- **Neue Felder.** `MultiSelect`, `Combobox` mit Suche gegen den Server und Nachladen, `NumberField`, `CurrencyField`, `PercentField`, `DurationField` für Stunden und Minuten, `TimeField`, `MonthPicker`, `DateRangePicker` mit Voreinstellungen.
- **Formate.** Eingabe und Anzeige nutzen dieselben Funktionen wie die Tabelle und folgen der Sprache aus `UiProviders`.

Die neuen Felder entstehen mit der Tabelle in `S-02`, weil Zellbearbeitung und Filter sie brauchen. `S-04` bringt den Formularzustand und die Bindung.

### S-04 Vertrag

Der Vertrag für Datensatz und Formular steht als Code fest, bevor die Bausteine entstehen. Die Arbeitspakete setzen ihn um und ändern ihn nicht nebenbei; braucht ein Paket eine Änderung, wird sie als eigene Änderung am Vertrag gemacht.

| Datei | Inhalt |
| --- | --- |
| `src/lib/form.ts` | Reine Funktionen und Daten des Formulars: Standard Schema, Prüfung, Fehler, Antwort eines Speicherns, Werte aus dem Datensatz, abhängige Felder, Aktionen am Feld, Platz eines Felds, Aktion mit Eingabe |
| `src/lib/record.ts` | Reine Funktionen und Daten der Datensatzseite: Abschnitte und Tabs, Blättern, nächster Eintrag beim Abarbeiten, Verlauf |
| `src/lib/leave-guard.ts` | Ablage der Abfragen beim Verlassen und die Regel, welcher Klick eine Seite verlässt |
| `src/lib/record-components.ts` | Nur Typen: Signaturen der Hooks und Props aller geplanten Bausteine. Jede Komponente exportiert ihre Props von dort weiter. |
| `src/lib/fields.ts`, `src/lib/actions.ts` | Neue Feldtypen und Optionen, `Action.input` |
| `src/i18n/areas/records.ts`, `src/i18n/de/` | Alle Label-Schlüssel der Scheibe mit deutschen Texten, damit kein Paket die Bereichsdateien anfasst |

Stubs der Komponenten gibt es nicht: Der Story-Check verlangt zu jeder `.tsx` in den Ebenen eine Story, und eine Story, die beim Rendern wirft, bräche Storybook und den Vergleichslauf. Die Barrels bleiben bis Paket `J` unverändert.

#### Öffentliche Namen

| Name | Art | Zweck |
| --- | --- | --- |
| `useRecordForm` | Hook | Bindet react-hook-form an Felddefinitionen, Schema und eine Speicherweise; liefert `RecordForm`. |
| `RecordForm` | Typ | Formular samt `fields`, `record`, `saveMode`, `dirty`, `saving`, `errors`, `submit`, `discard`, `commitField`, `setFieldValue`, `focusField`, `isLocked`, `clearedBy`, `methods`. |
| `RecordSave` | Typ | `{mode: 'field', saveField, saveRow?}` oder `{mode: 'explicit', submit}`. |
| `FormSaveResult` | Typ | Antwort eines Speicherns als Daten: `void`, `{ok: true, record?}` oder `{ok: false, message?, formErrors?, fieldErrors?}`. |
| `Form` | Molecule | `<form>` mit Kontext, Abfrage beim Verlassen und Cmd+S. |
| `FormField` mit `name` | Molecule, erweitert | Zeigt den Fehler des Felds aus Schema und Server; eine Funktion als Kind bekommt die Bindung. |
| `FormErrorSummary` | Molecule | Fehlerübersicht; jede Meldung zu einem Feld springt dorthin, auch in einen anderen Tab. |
| `SaveBar` | Molecule | Speicherleiste des ausdrücklichen Speicherns: geändert, Fehlerzahl, Verwerfen, Speichern. |
| `useLeaveGuard` | Hook | Fragt bei `beforeunload` und bei Klicks auf Verweise der eigenen Anwendung. |
| `FieldInput` | Molecule | Eingabe eines Felds nach Typ, gesteuert, ohne Beschriftung; Form `field` oder `chip`. |
| `RichTextField` | Organism (seit `S-08`), Unterpfad `@meimberg/ui/organisms/rich-text-field` | Formatierter Text mit Lese- und Bearbeitungszustand (Lücke 37). |
| `FileField` | Atom | Dateien mit Liste, Entfernen, Hinzufügen und Ablegen; Hochladen über die Anwendung (Lücke 38). |
| `TagInput` | Atom | Schlagwörter mit Vorschlägen und neuen Werten (Lücke 39). |
| `RecordField` | Molecule | Ein Feld aus seiner Definition mit Beschriftung, Wert oder Eingabe, Fehler, Speicherzustand und Aktionen am Rand. |
| `RecordFields` | Molecule | Mehrere Felder in einer Anordnung: untereinander, Beschriftung daneben, als Zeilen einer Eigenschaftenspalte (`E-11`) oder als Eigenschaftenzeile aus Chips (Lücke 41). |
| `RecordRows` | Organism | Bearbeitbare Kind-Zeilen an einem Feld des Formulars, mit Summen im Fuß. |
| `actionInput` | Funktion | Macht aus Feldern, Schema und `submit` die Eingabe einer Aktion (`R-18`). |
| `ActionInputDialog`, `ActionInputForm` | Organisms | Die Eingabe einer Aktion als Dialog und angeheftet als Abschnitt. |
| `RecordHistory` | Organism | Verlauf nach Tagen, Filter Alles, Notizen, Änderungen, optional mit Eingabe einer Notiz. |
| `RecordPage` | Template | `ST-03` mit allen Zonen und beiden Speicherweisen. |
| `FormPage` | Template | `ST-04` als Seite. |
| `FormDialog` mit `form` | Organism, erweitert | `ST-04` als Dialog mit Formularzustand. |
| `ListDetailPage` | Template | `ST-02`: alle Zonen der Liste und das Detail daneben, schmal als Blatt. |
| `DetailPanel` | Organism | Ein Datensatz im Detailbereich, bearbeitbar über ein `RecordForm` oder nur lesend. |
| `useGuardedRouter`, `useUrlDetail` | Hooks in `@meimberg/ui/next` | Router, der vor dem Verlassen fragt; geöffneter Eintrag der Liste mit Detail in der Adresse. |

Die reinen Funktionen tragen ihren Zweck im Namen: `validateSchema`, `formErrorsFromIssues`, `formErrorsFor`, `nestFieldErrors`, `normalizeSaveResult`, `orderFormErrors`, `formValuesOf`, `emptyFieldValue`, `resolveDependentChange`, `isFieldLocked`, `fieldOptionsFor`, `fieldActionPresetValue`, `resolveFieldEntries`, `recordSectionLayout`, `sectionOfField`, `recordPaging`, `idAfter`, `historyDays`, `requestLeave`.

#### Entscheidungen

| Entscheidung | Grund |
| --- | --- |
| Geprüft wird über Standard Schema, nicht über `zodResolver`. `schema` nimmt jedes Schema dieser Schnittstelle; `resolver` bleibt als Ausweg. `zod` und `@hookform/resolvers` sind deshalb optionale Peers. | zod 3.25 und zod 4 erfüllen dieselbe Schnittstelle, `zodResolver` in 3.10 dagegen nur zod 3. So gilt jede Kombination der beschlossenen Bereiche, und Eingabe- und Ausgabetyp leiten sich aus dem Schema ab; ein Typtest prüft beide Versionen. |
| Ein Hook für beide Speicherweisen; `save.mode` wählt. `FormPage` und `FormDialog` nutzen denselben Hook mit `explicit`. | `R-17`: Die Art gehört zum Datensatz, und die ausdrückliche Art nutzt denselben Zustand wie das Formular. |
| Speichern antwortet mit Daten (`FormSaveResult`) in der Form von zods `flatten`; Werfen gilt als Fehler des ganzen Formulars. | Eine Server-Aktion von Next verliert die Meldung eines Fehlers im Produktivbetrieb. Daten kommen vollständig an. |
| Je Feld: Prüfung mit dem ganzen Schema, gemeldet wird nur, was das Feld betrifft; gespeichert wird nur ein geänderter gültiger Wert. Nach einem Fehler bleibt der versuchte Wert stehen. | Dasselbe Verhalten wie beim Bearbeiten in der Zelle; der Benutzer verliert keine Eingabe. |
| Je Feld liest sich ein Feld als Text und wird auf Klick, Eingabe oder F2 zur Eingabe; ausdrücklich steht die Eingabe offen. `presentation` überschreibt. | Je Feld gibt es keinen Speichern-Knopf; offene Eingaben würden Änderungen versprechen, die erst beim Verlassen gelten. |
| Datensatzseite und Detail bearbeiten, was die Definition `editable` nennt; ein Formular bearbeitet jedes Feld, das es platziert. `readOnly` am Platz überschreibt beides. | `editable` gilt schon für die Zelle; ein Formular zum Anlegen zeigt nur Felder, die einzugeben sind. |
| Lücke 37: neuer Feldtyp `richText`, Wert Markdown. | Anderer Wert, andere Anzeige, anderer Editor und anderer Filter als Text. Als Option von `text` müsste jede Stelle, die nach Typ unterscheidet, zusätzlich die Option prüfen. |
| Lücke 38: neuer Feldtyp `files`, Wert `FieldFile[]`, Hochladen über `upload` an der Definition. | Eine Liste von Dateien ist kein Wert eines anderen Typs. `upload` steht an der Definition wie `loadOptions`, weil es zum Feld und nicht zum Platz gehört. |
| Lücke 39: kein neuer Typ, sondern `multiSelect` mit `create` und `input: 'tags'`. | Schlagwörter sind Werte einer Mehrfachauswahl; Filter, Gruppierung und Anzeige gelten unverändert. Nur die Eingabe ist anders. |
| Lücke 40: Aktionen am Platz des Felds (`FieldPlacement.actions`), nicht an der Definition. Der Typ erlaubt höchstens drei, weitere stehen in `menuActions` hinter einem „…“-Knopf in derselben Reihe; sie stehen neben dem Feld, auch das eigene Leeren der Auswahlen. Mitgeliefert sind `clear`, `now`, `tomorrow` und `me` (die angemeldete Person aus `UiProviders currentPerson`); eine Aktion mit `pressed` ist ein Umschalter. | Welche Aktion ein Feld anbietet, hängt vom Ort ab. Der Typ setzt `R-19` durch, wie `RowActions` `R-12`. |
| Lücke 41: kein Typ, sondern die Form `chip` eines Felds und die Anordnung `chips` mehrerer Felder. | Ein Chip zeigt dasselbe Feld mit derselben Auswahl, nur kompakt. |
| Eine Aktion mit Eingabe ist eine `Action` mit `input`, gebaut mit `actionInput`. `Page` stellt den Ort bereit, der den Dialog öffnet; `ActionButton` und `ActionMenu` lesen ihn. | Jede Stelle, die Aktionen zeigt, zeigt auch diese, ohne eigenen Typ: Seitenkopf, Zeilenmenü, Auswahlleiste, Detail. `actionInput` legt die Werttypen fest, damit Aktionen verschiedener Eingaben in einer Liste stehen. |
| Abschnitte sind Daten mit genau einem Inhalt: Felder, eigener Inhalt oder eine angeheftete Aktion. Tabs ab acht Abschnitten; Abschnitte mit gleichem `tab` teilen einen Tab. Eine `CollectionSection` steht mit `framed: false`. | `R-16` als Funktion prüfbar; die Fehlerübersicht findet über `sectionOfField` den Tab eines Felds. Eine Kind-Sammlung bringt ihren Kopf selbst mit. |
| Kind-Zeilen sind ein Feld des Formulars (`RecordRows name`). Ausdrücklich speichern sie mit dem Datensatz, je Feld jede Änderung sofort über `saveRow`. | `R-20`: Sie speichern wie ihr Datensatz; Prüfung und Fehler einer Zeile laufen über dasselbe Schema (`positions.2.amount`). |
| Abhängige Felder: `optionsFor` gibt die Werte zum Wert des anderen Felds, `isValidFor` prüft einen Wert; ohne beides wird eine Auswahl auf ihre Werte geprüft und jedes andere Feld bei einer Änderung geleert. Das Leeren setzt sich fort und zeigt einen Hinweis am Feld. | `R-27`. Ein Verweis, dessen Kandidaten vom Server kommen, lässt sich nicht ohne Abfrage prüfen; leeren ist dann die sichere Vorgabe. |
| Der geöffnete Eintrag der Liste mit Detail gehört nicht zum Zustand der Sammlung, sondern ist ein eigener Parameter (`?open=`). | Eine Ansicht speichert Filter und Anzeige, nicht den gerade offenen Datensatz. |
| Beim Verlassen fragen `beforeunload`, Klicks auf Verweise derselben Herkunft und `useGuardedRouter`. Die Zurück-Taste des Browsers innerhalb der Anwendung fragt nicht. | Der App Router von Next kennt kein Ereignis vor einem Wechsel; die Zurück-Taste ließe sich nur über manipulierte Einträge im Verlauf abfangen. |

#### Arbeitspakete

Pakete derselben Welle laufen parallel und berühren keine gemeinsame Datei. Jedes Paket bringt Tests, Stories und die englischen Vorgabe-Labels seiner Bausteine mit; die deutschen Labels stehen schon. Ein Paket nutzt die Bausteine früherer Wellen über ihre Dateien, nicht über die Barrels.

| Paket | Welle | Braucht | Dateien | Prüfung |
| --- | --- | --- | --- | --- |
| `A` Formularkern | 1 | – | `src/hooks/use-record-form.ts`, `src/hooks/form-context.tsx`, `src/hooks/use-leave-guard.tsx`, `src/molecules/Form.tsx`, `FormField.tsx`, `FormErrorSummary.tsx`, `SaveBar.tsx`, `src/next/index.ts` | Je Feld mit Erfolg und Fehler, ausdrücklich mit Fehlern vom Server und Übersicht, Verwerfen, Abfrage beim Verlassen, Cmd+S, abhängige Felder mit Hinweis, zod 3 und zod 4; `useGuardedRouter` und `useUrlDetail` gegen einen nachgestellten Router |
| `B` Eingaben | 1 | – | `src/molecules/FieldInput.tsx`, `RichTextField.tsx`, `src/atoms/FileField.tsx`, `TagInput.tsx`, Unterpfad in `package.json` | Jeder Feldtyp findet seine Eingabe; `onCommit` an den richtigen Stellen; Form `chip`; `optionsFor`; zu große Datei; neues Schlagwort; Tastatur |
| `C` Neue Feldtypen in der Liste | 1 | – | `src/lib/field-format.ts`, `collection-filter.ts`, `collection-describe.ts`, `collection-rows.ts`, `collection-state.ts`, `src/internal/data-table/cells.tsx`, `cell-format.ts`, `src/internal/collection/FilterEditor.tsx` | `richText` als Klartext in Zelle, Suche und Filter; `files` als Anzahl und Name, Filter leer und nicht leer; `optionsFor` im abhängigen Filter (`R-04`) |
| `D` Felder am Datensatz und Vorgänge | 2 | A, B | `src/molecules/RecordField.tsx`, `RecordFields.tsx`, `src/organisms/RecordRows.tsx`, `ActionInputDialog.tsx`, `ActionInputForm.tsx`, `src/hooks/action-input-context.tsx`, `src/molecules/ActionButton.tsx`, `ActionMenu.tsx`, `src/templates/Page.tsx` | Ruhige und offene Form, Aktionen am Rand, gesperrtes und geleertes Feld, Kind-Zeilen anlegen, ändern, löschen mit Summen in beiden Speicherweisen, Aktion mit Eingabe aus Kopf und Menü |
| `H` Verlauf | 2 | B | `src/organisms/RecordHistory.tsx` | Tage in einer Zeitzone, Filter, Änderung mit formatierten Werten, Notiz senden mit Fehler, Nachladen |
| `F` Datensatzseite | 3 | D, H | `src/templates/RecordPage.tsx` | Alle Zonen, schmal; Tabs ab dem achten Abschnitt; Sprung aus der Übersicht in einen Tab; Blättern; beide Speicherweisen; Story mit Tabs |
| `G` Formularseite und Dialog | 3 | D | `src/templates/FormPage.tsx`, `src/organisms/FormDialog.tsx` | Fehlerübersicht, Abbrechen mit Abfrage, Escape und Klick daneben mit Abfrage, Fuß bleibt sichtbar |
| `I` Liste mit Detail | 3 | D | `src/templates/ListDetailPage.tsx`, `ListPage.tsx`, `src/organisms/DetailPanel.tsx`, `src/hooks/list-detail-context.tsx` | Öffnen, Schließen, Blatt schmal, Hinweis bei Mehrfachauswahl, vollständig öffnen, Abarbeiten mit Sprung |
| `J` Freigabe | 4 | alle | `src/exports/*.ts`, `src/index.ts`, `src/collection.ts`, `README.md` | Barrel-Test; `@meimberg/ui/collection` exportiert `form.ts` und `record.ts` für Server-Aktionen |
| `K1` Ticket und Vorschau | 5 | J | `src/examples/ticket/`, `src/examples/ticketliste/` | Sieben Abschnitte, Eigenschaftenspalte, Verlauf, Blättern, Speicherleiste mit Fehlern vom Server, zwei Vorgänge mit Eingabe, Arbeitszeiten als Kind-Sammlung; Ticketliste als `ListDetailPage` |
| `K2` Auftrag | 5 | J | `src/examples/auftrag/` | Positionen als Kind-Zeilen mit Summen, ausdrücklich |
| `K3` Ticket anlegen | 5 | J | `src/examples/ticket-anlegen/` | `FormPage` mit allen neuen Feldern und Abfrage beim Verlassen |
| `K4` Aufgabe bearbeiten | 5 | J | `src/examples/aufgabenliste/` | `TaskDialog` auf Formularzustand: zwei Felder formatierter Text, abhängige Auswahlen, Eigenschaftenzeile, Nebenaktion |
| `K5` Vorhaben, Detail | 5 | J | `src/examples/vorhaben/` | `RecordPage` je Feld mit Kennzahlen und zwei Kind-Sammlungen |
| `L` Starter | 5 | J | `examples/next-starter/` | Datensatzseite je Feld und Formularseite; Build |
| `M` Abschluss | 6 | alle | `docs/patterns/katalog.md`, `docs/migration-v4.md`, `.changeset/`, dieses Konzept, Vergleichsbilder | Stand in Katalog und Lücken 37 bis 41, `make visual` mit neuen Bildern, Changeset, Tag `v4.0.0-next.2` |

#### Datensatzseite im Starter, je Feld

Der Server lädt den Datensatz und seine Lage in der Liste; der Client bindet das Formular an eine Server-Aktion je Feld.

```tsx
// actions.ts
'use server'
export async function saveRequestField(id: string, name: string, value: unknown): Promise<FormSaveResult> {
  const current = await loadRequest(id)
  const parsed = requestSchema.safeParse({...formValuesOf(requestFields, current), [name]: value})
  if (!parsed.success) return {ok: false, ...formErrorsFor(formErrorsFromIssues(parsed.error.issues), name)}
  return {ok: true, record: await updateRequest(id, {[name]: value})}
}

// page.tsx, Server-Komponente: der Verweis aus der Liste trägt deren Adresse in `from`
const snapshot = parseCollection(new URLSearchParams(from), {fields: requestFields, views})
const paging = recordPaging(await requestIds(snapshot), id, {href: other => `/requests/${other}?from=${encodeURIComponent(from)}`})
return <RequestRecord request={await loadRequest(id)} paging={paging} back={{href: `/requests?${from}`}} />

// request-record.tsx, Client
const form = useRecordForm({
  fields: requestFields,
  record: request,
  recordKey: request.id,
  schema: requestSchema,
  save: {mode: 'field', saveField: ({name, value}) => saveRequestField(request.id, name, value)},
})
<RecordPage form={form} identifier={request.number} title={request.title} titleField="title" paging={paging} back={back}
  sections={[
    {id: 'details', title: 'Details', fields: ['title', 'description', {field: 'due', actions: ['now', 'clear']}]},
    {id: 'history', title: 'Verlauf', history: {entries: request.history}},
  ]}
  properties={{fields: ['status', 'owner', 'priority']}} />
```

### Command-Palette und Tastatur

- **Command-Palette** auf `cmdk`. Sie kennt die Navigation aus der `AppSidebar`, die Aktionen der Seite und der Auswahl und sucht über Datensätze. Die Suche über Datensätze liefert die Anwendung als Funktion.
- **Feste Kürzel der Seitentypen.** Jede Hauptaktion eines Templates hat ein Kürzel, das die Anwendung nicht vergeben muss. Startwerte, festgehalten im Katalog mit `S-05`:

| Aktion | Kürzel |
| --- | --- |
| Command-Palette | Cmd+K oder Strg+K |
| Suche fokussieren | `/` |
| Filter hinzufügen | `F` |
| Anlegen | `C` |
| Zeile vor und zurück, auch Blättern auf der Datensatzseite | `J` und `K` |
| Zeile auswählen | `X` |
| Öffnen, vollständig öffnen | Eingabe, Cmd+Eingabe |
| Zurück zur Liste, Detail schließen | Escape |
| Formular speichern | Cmd+S |
| Übersicht der Kürzel | `?` |

- **Eigene Aktionen.** Eine Aktion der Anwendung kann ein Kürzel tragen. Menüs und Tooltips zeigen es an.
- **Umsetzung in `S-05`.** `AppShell` bindet Palette und Übersicht einmal ein; die Navigation kommt aus der `AppSidebar`, die Suche über Datensätze als `commandPalette={{search}}`. Die Seitentypen melden ihre Tasten und Aktionen in einer Ablage an, die eine Taste der Seite vorne gibt; ein Dialog davor behält seine Tasten. Die Aktion zum Anlegen trägt `create: true` und bekommt damit `C`. Einzelheiten im README unter „Tastatur und Command-Palette".

### Tokens, Bewegung, Maße, Themes

- **Bewegung.** Tokens für vier Dauern und drei Kurven, dazu benannte Rollen: Rückmeldung auf Zeiger und Druck, Erscheinen und Verschwinden von Menüs und Dialogen, Ein- und Ausfahren von Blättern und Bereichen, Umbau von Layout. Regeln: Bewegt werden nur Deckkraft und Lage. Verschwinden ist schneller als Erscheinen. Nichts im Arbeitsfluss dauert länger als 300 ms. Daten erscheinen ohne Effekt. Die heutigen `duration-*` in den Komponenten weichen den Rollen. `prefers-reduced-motion` bleibt berücksichtigt.
- **Maße.** Eine Stufe ohne Umschaltung der Dichte. Feld und Zeile 40 px, Tabellenkopf 48 px, Zellen mit 16 px Rand; die Größenskala mit 28, 32, 36 und 40 px bleibt ohne Zwischengrößen. Der Rahmen einer Liste ist fest (`R-22`).
- **Themes.** Das neutrale Theme bleibt Vorgabe. Ein Theme ist eine CSS-Datei, die nach `E-07` nur die Tokens aus `brand.css` setzt: Farben, Radien, Schatten und Schriftfamilie, in Hell und Dunkel. Das erfundene Demo-Theme im Storybook wird zum vollwertigen zweiten Theme: dunkel als Ausgangspunkt, halbtransparente Linien, eigener Radius; seit `S-08` ohne eigene Typo-Skala. Es prüft, dass jeder Baustein einem fremden Theme folgt. Marken-Themes liegen nach `E-02` außerhalb.

**Startwerte:** Die Werte für Dichte, Bewegung, Tabellenschrift und Zustandsfarben setzt v4 selbst und begründet sie in den Token-Dateien. `S-06` prüft sie an den Beispielen noch einmal.

### Durchsetzung

Drei Mittel, in dieser Reihenfolge: Was die Bauweise ausschließt, braucht keine Regel. Was sie nicht ausschließt, meldet der Linter, soweit es am Quelltext erkennbar ist. Der Rest steht als Prüfpunkt im Katalog.

| Mittel | Was es abdeckt |
| --- | --- |
| Bauweise | Die Listen-, Datensatz- und Formular-Templates haben nur Slots. Filter, Sortierung, Gruppierung und Ansichten haben keinen Slot mehr; sie entstehen aus Feldern und Sammlung. Typen begrenzen Zeilenaktionen auf eine direkte (`R-12`) und Schnellaktionen am Feld auf drei (`R-19`). |
| Lint-Regeln | Siehe unten. |
| Sichtbare Ausnahme | Eine Seite ohne passenden Seitentyp ist eine freie Arbeitsfläche (`ST-07`): eine `Page` mit eigenen Bereichen und eigenen Tasten über `useShortcuts`. Sie steht im Abgleich der Anwendung. |

Die Regeln liegen unter `@meimberg/ui/eslint` (`eslint/index.mjs`). `recommended` setzt die Regeln zur Liste auf `warn`; `listRules(files)` setzt sie für den Code, den die Anwendung benennt, auf `error`. Die bestehende Regel zur Seiten-Komposition bleibt.

| Regel | Meldet | Katalog |
| --- | --- | --- |
| `meimberg/no-free-list-slots` | Die Props `filters`, `view`, `search`, `filterActions`, `filterBelow`, `filterTint` an `ListPage` und `filters`, `view`, `search`, `actions`, `below`, `tint` an `FilterBar`. Dazu jeden Import von `FilterBar`, einen Spread, dessen Schlüssel die Datei zeigt, und Typen, die diese Props über `ListPageProps` benennen. Greift am heutigen Pulse und zeigt dort, was umzustellen ist; in v4 gibt es diese Props nicht mehr. | `R-03`, `R-04`, `R-09` |
| `meimberg/intro-is-passive` | Im `intro` von `ListPage` jedes Element mit einer Prop, die mit `on` und einem Großbuchstaben beginnt. Eine Kachel filtert über `KpiTile filter` und braucht dafür keinen Handler. Die Regel folgt Fragmenten, Bedingungen, Schleifen und Variablen derselben Datei. | `R-06`, `R-08`, `R-09` |
| `meimberg/collection-needs-list` | `DataTable`, `CollectionTable`, `CollectionList`, `CollectionTiles` und `RowList` in einer Datei, die `Page` rendert und kein `ListPage`, außerhalb von `CollectionSection` | `R-02`, `R-20` |
| `meimberg/toolbar-only-in-list` | `Toolbar`, `FilterMenu`, `FilterControl`, `DisplayMenu`, `ViewTabs` und `FilterRow` im Code der Anwendung. Das Listen-Template rendert diese Zonen selbst; in einer Seite bringt `CollectionSection toolbar` die Werkzeugleiste. `Select variant="pill"` meldet die Regel nicht: Die Pill ist auch ein Feld, das in Dialogen und im Kopf eines Datensatzes einen Wert bearbeitet. | `R-01`, `R-02` |
| `meimberg/no-raw-number-format` | `.toFixed()` und `Intl.NumberFormat` in `.tsx`-Dateien. `toLocaleString` nicht, weil sich eine Zahl ohne Typinformation nicht von einem Datum unterscheiden lässt. | `R-14` |
| `meimberg/no-raw-motion` | `duration-*`, `ease-*` und `transition-all` als Klasse | Bewegung |

Vier weitere Regeln prüfen Zonen, Ton und Server-Komponenten. Jede hat einen eigenen Konfigurationsblock in `eslint/index.mjs`, der sie für die übergebenen Dateien auf `error` setzt.

| Regel | Meldet | Eingestellt in | Einschalten in einer Anwendung |
| --- | --- | --- | --- |
| `meimberg/no-own-buttons-in-zones` | `button`, `Button`, `IconButton`, `ActionButton` und `ActionMenu` im Inhalt von Zeilen und Kacheln (`renderRow`, `renderTile`) und in passiven Teilen eines Kopfs: `title`, `description`, `leading` und `identifier` der Seitentypen, Kopf von `FormDialog`, `DetailPanel`, `SectionCardHeader` und `CollectionSection`, Gruppenkopf der Listen und Tabellen. Die Meldung nennt die Zone für die Aktion (`rowActions`, `actions`, `headerActions`, `footerActions`, `groupActions`). | `zoneRules(files, {ignores?, sources?})`; `recommended` setzt sie auf `warn`. Im Repository gilt sie mit `zoneRules` für `src/examples/**`. | `...zoneRules(['src/**/*.{ts,tsx}'])` nach `recommended` in die eigene Flat-Config hängen. |
| `meimberg/no-badge-beside-chip-fields` | `Badge` und `Chip` als Geschwister neben `RecordFields layout="chips"`. Eine nur lesbare Angabe ist ein Feld der Reihe mit `readOnly` oder `value: row => …`. | `zoneRules`, wie oben; `recommended` setzt sie auf `warn`. | Derselbe Block `zoneRules` schaltet beide Zonenregeln ein. |
| `meimberg/no-raw-strength` | Eine Stärke im Baustein: Deckkraft auf einer Farbklasse (`bg-primary/10`, `hover:bg-surface-hover/40`) und eigene Farbwerte (`bg-[color-mix(…)]`, `[#hex]`, `[hsl(…)]`). Der Baustein nennt eine Rolle aus `tokens/roles.css` (`E-12`). | `colorRules(files, {ignores?})`; `recommended` setzt sie auf `warn`. Im Repository gilt sie mit `colorRules` für `src/**/*.{ts,tsx}`. | `...colorRules(['src/**/*.{ts,tsx}'])` nach `recommended` einhängen. |
| `meimberg/no-off-scale` | Abstände, Schriftgrößen und Radien außerhalb der Skalen der Gestaltungsrichtlinie (`docs/gestaltung.md`). | `scaleRules(files, {ignores?})`; nicht in `recommended`. Im Repository gilt sie mit `scaleRules` für `src/**/*.{ts,tsx}`. | `...scaleRules(['src/**/*.{ts,tsx}'])` einhängen, sobald die Anwendung auf der Skala steht. |
| `meimberg/no-raw-tone-text` | Die Füllfarbe eines Tons als Textfarbe: `text-primary`, `text-success`, `text-warning`, `text-info`, `text-destructive`, auch mit Präfix, Deckkraft und `!`. Schrift und Icons im Ton nutzen `text-<ton>-text`; `eslint --fix` stellt um. | `colorRules(files, {ignores?})`; `recommended` setzt sie auf `warn`. Im Repository gilt sie mit `colorRules` für `src/**/*.{ts,tsx}`. | `...colorRules(['src/**/*.{ts,tsx}'])` nach `recommended` einhängen. |
| `meimberg/no-server-icon-props` | Eine Komponente als Wert von `icon` in einer Datei ohne `'use client'`; Next.js bricht dabei erst zur Laufzeit ab. | `serverComponentRules(files, {ignores?, props?})`; nicht in `recommended`, weil die Dateien der Server-Komponenten vom Aufbau der Anwendung abhängen. Im Repository ist sie nicht eingeschaltet. | `...serverComponentRules(['app/**/*.tsx'])` für die Routen-Dateien einhängen. |

**Grenzen.** Die Regeln lesen eine Datei, nicht den Datenfluss, und kennen nur Bausteine, die aus `@meimberg/ui` importiert sind. `intro-is-passive` ist mit einer Hülle ohne Props umgehbar und meldet die Verwendung eines Bausteins, nicht seine Datei. `no-free-list-slots` sieht keinen Spread, dessen Schlüssel aus einer anderen Datei kommen; gemeldet wird dann der Rückgabetyp des Helfers. Eine Filterzeile aus `div`, eigenem Wrapper und `Select` in der Feld-Variante oder als Pill erkennt keine Regel, solange sie weder eine Zone des Listen-Templates noch einen Inhalt-Baustein nutzt; sie wird bei der Migration im Review gefunden. Was die Zonenregeln nicht sehen, steht im README unter „Was die Listen- und Zonen-Regeln nicht sehen“.

**Probe an Pulse.** Für jeden Befund aus dem [Abgleich](patterns/2026-11-27_abgleich-pulse-linear-twenty-attio.md) liegt ein Beispiel im Test einer Regel, das die Stelle aus Pulse nachstellt: als gemeldeter Fall oder, wo keine Regel greift, als nicht gemeldeter. Zusätzlich liefen die Regeln einmal lesend über den Quelltext von Pulse; das Ergebnis mit Zahlen und Zeilen steht in [migration-v4.md](migration-v4.md).

| Befund in Pulse | Was v4 damit macht |
| --- | --- |
| Kontext-Kacheln und Inbox-Kacheln filtern mit eigenem Zustand (`R-06`) | `intro-is-passive` meldet beide an der Verwendung im `intro` |
| `ShortcutTabs` als eigene Ansichten-Tabs (`R-08`) | `intro-is-passive` meldet die Verwendung im `intro` |
| Zwei Gruppierungs-Umschalter im Einstieg (`R-09`) | `intro-is-passive` meldet beide an der Verwendung, dazu dieselben Bausteine in den zwei Bucket-Ansichten |
| Sortierung im Filter-Slot (`R-09`) | `no-free-list-slots` meldet die Slots und den Import von `FilterBar`. Gemeldet ist der Slot, nicht dass sein Inhalt eine Sortierung ist. |
| Bedingt gezeigter Status-Filter (`R-04`) | `no-free-list-slots` meldet den Rückgabetyp des Slot-Helfers. Die Bedingung selbst wertet keine Regel aus; die neue Bauweise schließt sie aus. |
| Todo-Leiste mit drei Gruppen (`R-03`) | `no-free-list-slots` meldet den Rückgabetyp des Slot-Helfers, nicht den Überlauf. Die neue Bauweise schließt ihn aus. |
| Eigene Filterzeile bei Mails, in den Bucket-Einstellungen und in den Evolution-Einstellungen (`R-02`) | Keine Regel meldet sie: `Select` in der Feld-Variante oder als Pill in einem `div`, darunter eigene Bausteine der Anwendung. Prüfpunkt im Review bei der Migration; `collection-needs-list` greift, sobald der Inhalt ein Baustein der Bibliothek ist. |
| Eigener `PrioFilterChip` neben `Chip` (`R-30`) | Keine Regel meldet den Baustein: ein `button` mit eigener Klasse. Er entfällt, wenn die Todo-Liste ihre Filter aus Feldern bezieht. |
| Missions-Kennzahlen filtern mit eigenem Zustand (`R-06`) | Im Quelltext nicht bestätigt: Die Kacheln haben keinen Klick, keine Regel meldet etwas. Der Abgleich hatte das nur am Screenshot gesehen. |

**Lauf über Pulse auf v4.** Am 29.11.2026 liefen alle Regeln der Bibliothek lesend über die 681 Dateien unter `app/src` von Pulse: `recommended` mit jeder Regel auf `error`, dazu `pageComposition`, `serverComponentRules`, `listRules`, `zoneRules`, `motionRules` und `colorRules`. Pfade sind relativ zu `app/src/`.

| Regel | Befunde | Dateien |
| --- | --- | --- |
| `meimberg/no-badge-beside-chip-fields` | 2 in 2 Dateien | `app/(app)/inbox/components/InboxItemDetailDialog.tsx`, `app/(app)/signals/components/SignalDetailDialog.tsx` |
| `meimberg/no-raw-motion` | 3 in 2 Dateien | `components/atoms/PrioCheck.tsx` (2), `components/atoms/TagSelector.tsx` (1) |
| `meimberg/no-raw-number-format` | 2 in 1 Datei | `components/molecules/AttachmentsSection.tsx` (2), eine Dateigröße in KB und MB |
| `meimberg/no-own-buttons-in-zones`, `meimberg/no-raw-tone-text`, `meimberg/no-server-icon-props`, die vier Regeln zur Liste | 0 | keine |

**Brüche, auf die Pulse bei der Umstellung stieß.**

| Bruch | Stellen in Pulse | Ersatz |
| --- | --- | --- |
| Unterpfad `@meimberg/ui/atoms/icons` | 90 Importe | `@meimberg/ui/icons` |
| Unterpfad `@meimberg/ui/molecules/markdown-renderer` | 3 Importe | `@meimberg/ui/atoms/markdown-renderer` |
| Unterpfad `@meimberg/ui/molecules/icon-picker` | 1 Import | `@meimberg/ui/organisms/icon-picker` |
| `DashboardCard` | 5 | `Dashlet` |
| `DetailDialogWrapper` | 5 | `DetailPanel` neben der Liste, `FormDialog` als Dialog |
| `DetailField` | 4 | `RecordField` mit `readOnly` |
| `ItemActionsMenu` | 2 | `ActionMenu` mit Aktionen als Daten |

### Referenzmasken

Die Referenzmasken liegen als Beispiel-Stories unter `src/examples/` und erscheinen im Storybook im Abschnitt „08 Beispiele". Jede ist eine vollständige Seite im Rahmen der Anwendung, mit festen erfundenen Daten und festem Tagesdatum.

| Beispiel | Seitentyp | Was es prüft |
| --- | --- | --- |
| Ticketliste | `ST-02` mit `AA-01` | Tabelle, gruppiert nach Deadline, gespeicherte Ansichten, viele Filter mit Überlauf, Sammelaktionen, Banner, Vorschau als Detail; Server-Betrieb gegen eine nachgestellte Schnittstelle |
| Ticket | `ST-03`, speichert ausdrücklich | Sieben Abschnitte, Eigenschaftenspalte, Verlauf, Blättern, Speicherleiste mit Fehlern vom Server, zwei Vorgänge mit Eingabe, Arbeitszeiten als Kind-Sammlung |
| Auftragsliste | `ST-01`, Variante Auswertung | Breite Tabelle mit festen Spalten; Stunden, Euro und Quoten mit Schwellenfarben; Summen je Gruppe und im Fuß |
| Auftrag | `ST-03`, speichert ausdrücklich | Positionen als bearbeitbare Kind-Zeilen mit Summen |
| Aufgabenliste | `ST-01` mit `AA-02` | Bequeme Zeilenliste, gruppiert, Voreinstellungen als Ansichten, Kennzahl-Kacheln als Filter, Bearbeiten im Dialog; Client-Betrieb |
| Ticket anlegen | `ST-04` als Seite | Formularzustand, Prüfung, alle neuen Felder, Abfrage beim Verlassen |
| Vorhaben | `ST-01` mit `AA-03` | Kartenraster in zwei Gruppen, Kennzahl-Kacheln als Filter, angeheftete Filter, Suche mit Trefferzahl; die Karte selbst ist Fachinhalt des Beispiels |
| Übersicht | `ST-06` | Umschalter aus wählbaren Kacheln, Kennzahlen mit Verlauf und Veränderung, Abschnitte mit Zähler und Aktion, Panels mit Zeilen in zwei Spalten |
| Aufgabe bearbeiten | `ST-04` als Dialog | Zwei Felder für formatierten Text, abhängige Auswahlen, Eigenschaftenzeile aus kompakten Feldern, Nebenaktion im Fuß |
| Vorhaben, Detail | `ST-03`, speichert je Feld | Kennzahlen, gewichteter Fortschritt, zwei Kind-Sammlungen mit Eingriffen in der Zeile |

Die vier Masken aus der Entscheidung sind Ticketliste, Ticket, Auftragsliste und Aufgabenliste. Auftrag und „Ticket anlegen" kommen dazu, weil sonst bearbeitbare Kind-Zeilen und `ST-04` als Seite an keiner echten Maske geprüft wären. Vorhaben, Übersicht, „Aufgabe bearbeiten" und das Detail eines Vorhabens kommen dazu, weil der Inhaber diese Masken zur Abnahme sehen will: Sie stellen Seiten aus Pulse nach. Vorhaben und Übersicht entstehen in `S-03`, die beiden anderen in `S-04`. Tabs auf der Datensatzseite zeigt eine eigene Story: Das Ticket bleibt mit sieben Abschnitten unter der Schwelle aus `R-16`.

**Maßstab „ohne eigene Mechanik":** Ein Beispiel enthält Felddefinitionen, Daten, Aktionen und Fachinhalt. Es hält keinen eigenen Zustand für Filter, Sortierung, Gruppierung, Auswahl oder Ansichten und besteht alle Lint-Regeln ohne Ausnahme-Kommentar. Die Lint-Regeln für Anwendungen laufen dafür auch über `src/examples/`.

**Varianten:** Jedes Beispiel wird in beiden Themes, in Hell und Dunkel, bequem und dicht verglichen, dazu einmal schmal.

**Beispiele sind kein Teil des Pakets.** Das Root-Barrel exportiert sie nicht. Eine Anwendung kann sie lesen und kopieren, aber nicht importieren.

**Starter:** `examples/next-starter/` bleibt die Vorlage für eine neue Anwendung und der Integrationstest mit Next. Er bekommt eine Liste mit Datensatzseite und Formular auf Basis derselben erfundenen Daten und prüft den Zustand in der Adresse im Client und in einer Server-Komponente.

### Screenshot-Vergleiche

- **Storybook.** Jede Story im neutralen Theme in Hell und Dunkel. Die Beispiele zusätzlich als ganze Seite. Templates und Organisms zusätzlich im Demo-Theme.
- **Beispiele.** Jedes Beispiel in beiden Themes, Hell und Dunkel, bequem und dicht, dazu einmal schmal.
- **Starter.** Seine Seiten in Hell und Dunkel gegen den gestarteten Starter.
- **Barrierefreiheit im selben Lauf.** Jede Story wird mit axe geprüft. Bekannte Befunde stehen in einer Liste, die nur kürzer werden darf.
- **Ablauf.** Ein Befehl `make visual` läuft lokal im Playwright-Container, auf Anforderung; in der CI läuft er nicht, weil häufige Releases sonst je eine halbe Stunde auf ihn warten. Eine gewollte Änderung aktualisiert die Vergleichsbilder im selben Commit; das Diff der Bilder ist Teil der Prüfung.
- **Gleiche Architektur.** Der Entwicklungsrechner ist arm64, die CI läuft heute auf amd64. Der Vergleichslauf zieht in der CI auf einen arm64-Runner. Der erste Arbeitsschritt von `S-01` belegt, dass lokal und CI dieselben Bilder liefern. Gelingt das nicht, erzeugt ein Workflow die Bilder und schreibt sie in den Zweig zurück; die Regel „im selben Commit" wird dann zu „im selben Push".
- **Ablage.** Die Vergleichsbilder liegen im Repository und sind per `export-ignore` vom Archiv ausgenommen, das Anwendungen bei der Installation laden.
- **Vorschau.** GitHub Pages zeigt unter `/next/` das Storybook vom Stand `main`, daneben wie bisher den Stand des letzten Release. Dafür baut ein Lauf beide Stände in ein Artefakt, und Vorab-Tags lösen keine Veröffentlichung des Release-Stands aus.

## Scheiben

**Gate jeder Scheibe:** Stories und Tests für alles Neue, `make check` grün, `make visual` grün, Starter gebaut, Katalog und README im selben Commit nachgezogen, Changeset für jeden Bruch. Jedes Template bringt sein Verhalten auf schmalen Bildschirmen nach `R-26` und seine Zustände nach `R-25` in der eigenen Scheibe mit. Jede Scheibe endet mit einem Commit oder wenigen thematischen Commits auf `main`.

| Kennung | Scheibe | Liefert | Zusätzliche Prüfung | Stand |
| --- | --- | --- | --- | --- |
| `S-01` | Fundament | Screenshot-Vergleiche und axe in der CI. Fünf Ebenen mit Umsortierung. Tokens für Bewegung und Dichte. Farbformat nach `E-03`. Demo-Theme als zweites Theme. Neue Particles. Bewegungskonzept im Bestand. Vorschau unter `/next/`. | Die Vergleichsbilder entstehen zuerst am unveränderten v3.2.0. Umsortierung und Farbformat müssen danach ohne ein geändertes Bild durchlaufen. | geliefert am 28.11.2026 |
| `S-02` | Tabelle und Felder | Felddefinition und Formate. Die neuen Felder ohne Formularbindung. Aktionen als Daten. `DataTable` auf TanStack Table mit allen Fähigkeiten aus „AA-01 Tabelle". | Story mit 10.000 Zeilen; ein Playwright-Test an der Story prüft, dass die Zahl der Zeilen im DOM begrenzt bleibt. Story mit verzögerter Server-Antwort. Tastaturtests für Auswahl und Zellbearbeitung. | geliefert am 28.11.2026 |
| `S-03` | Liste | Sammlung, Filtermodell, Ansichten, Adresse. Alle Zonen aus `ST-01`. `RowList`, `TileGrid` an der Sammlung. `CollectionSection`. Neue `ListPage`; die alte Fassung, `FilterBar` und die alte `DataTable` entfallen. Lint-Regeln zur Liste. Beispiele Ticketliste, Auftragsliste und Aufgabenliste. Liste im Starter. | Test: Adresse laden ergibt denselben Zustand, im Client und in einer Server-Komponente. Test: Ansicht speichern, abweichen, zurücksetzen. Beispiele und Starter in den Screenshot-Vergleichen. | geliefert am 29.11.2026 als `v4.0.0-next.0` |
| `S-04` | Datensatz und Formular | Formularzustand mit Prüfung und Bindung der Felder. `FormPage`, `RecordPage`, `ListDetailPage` mit allen Zonen. Bearbeitbare Kind-Zeilen. Beispiele Ticket, Auftrag und „Ticket anlegen", dazu die Vorschau an der Ticketliste. Datensatzseite und Formular im Starter. | Tests für beide Arten zu speichern: je Feld mit Fehlerfall; ausdrücklich mit Speicherleiste, Fehlern vom Server und Abfrage beim Verlassen. Dazu abhängige Felder und Blättern im Listenkontext. Formulare gegen zod 3 und zod 4. | geliefert am 29.11.2026 als `v4.0.0-next.2` |
| `S-05` | Bedienung | Command-Palette, feste Kürzel der Seitentypen, Listen ohne Maus, Kürzel-Übersicht. | Jedes Beispiel wird in einem Playwright-Test einmal vollständig ohne Maus bedient: filtern, auswählen, Sammelaktion, öffnen, blättern, Feld ändern. | geliefert am 29.11.2026; die Prüfung ohne Maus folgt |
| `S-07` | Behälter bestimmen Form | Regel aus `E-08`: Schnellfilter ohne Operator, Vorgabe angehefteter Filter, Chip-Familie, Anatomie der Kachel, Rich Text lesend in eigener Fläche, Aktionszonen nur aus Aktionen, Lint-Regeln. | Stories je Behälter mit allen Eintragsarten; Test, dass eine Eingabe der Anwendung die Form des Behälters bekommt. | geliefert am 29.11.2026: Schnellfilter ohne Operator mit Überlauf „Weitere Filter“ und Vorgabe an der Sammlung, Chip-Familie mit Tags als Chip-Feld, Rich Text lesend in eigener Fläche, Feldformen in einer Reihe, Anatomie von Kachel und Zeile, Aktionszonen nur aus Aktionen mit `Action.confirm`, Dialog-Stufen, Kopfleiste als Zone, zwei Lint-Regeln. Dazu geliefert: Meta-Reihe `MetaRow` für Zeile, Kachel und Köpfe (Audit A-13), Zeichen im Gruppenkopf (A-06), `KpiTile href` und `SelectableTile href` (A-22), `Dashlet` (A-48), `InfoBanner.actions` als `Action[]`, Zielauswahl in Gruppen (`reference` mit `groups`, `TargetPicker`), `SingleCardPage` mit `NotFoundState`, `NoAccessState` und `RouteErrorState standalone`, HTML im `MarkdownRenderer` mit gedämpfter Typografie, `loading` und `collapsed` am Platz; Lücken 147–156. |
| `S-08` | Ebenen | Umsortierung nach `E-07`, Tokens geteilt in Brand und System, Story-Titel, `check-stories`, Changeset major. | `make check` ohne geändertes Verhalten. | geliefert am 29.11.2026: Ebenen Tokens und Layout, neue Particles `BadgeDot` und `Spinner`, 131 Dateien verschoben, `ItemActionsMenu`, `DetailField`, `DetailDialogWrapper` und `DashboardCard` entfernt, Storybook von „01 Tokens“ bis „08 Beispiele“, Unterpfade `atoms/icons` und `molecules/rich-text-field` gebrochen; Zuordnung unter „Zuordnung alt nach neu“. |
| `S-09` | Gestaltung | Schliff nach `E-10` als Bildsprache nach `E-11`: Tokens der Druckskala und der Kontextfarben, Rollen an Feldern, vier neue Bausteine, Listen und Werkzeugleiste, Datensatzseite, Eigenschaftenzeilen. | Abnahme der Richtung durch den Inhaber vor der Übertragung (Gestaltungstafel, abgenommen am 29.11.2026). | geliefert am 30.11.2026: Bildsprache in Grundlagen, Listen und Datensatz; Bildabgleich nach `E-09` steht aus |
| `S-10` | Muster | Muster nach `E-12` in drei Teilen. A: Rollen-Schicht, `Count`, `Tag`, Stärken der Bausteine auf Rollen, `meimberg/no-raw-strength`. B: Chip-Familien aus einer Form, `Card` mit Sekundärbereich, ein Kartenrand. C: Filterleiste in der Karte, Ansichten und Gruppierung als Segmentgruppen, Suche über die Lupe im Sekundärbereich. | Stories je Muster mit allen Zuständen; Tests für Öffnen und Schließen des Sekundärbereichs und die eine Zeile der Filterleiste. | Teil A geliefert am 01.12.2026: Rollen-Schicht `tokens/roles.css`, `Count` und `Tag`, Stärken der Bausteine auf Rollen, `meimberg/no-raw-strength`, neunte Kontextfarbe `sand`. Teil B geliefert am 01.12.2026: die eine Chip-Form `internal/chip-form.ts` mit Filter-Chip, Auswahl-Knopf und Wert-Chip (Controls 28 px, Bedienelemente 6 px, Karten und Leisten 10 px), `surface-card` als der eine Kartenrand, `CardSecondary` und die Schlagwörter eines Datensatzes im Sekundärbereich seiner Karte. Teil C geliefert am 01.12.2026: die `Toolbar` als Karte mit einer Zeile (Schnellfilter nach Nähe ohne sichtbare Beschriftung, Priorität als vier Chips mit Punkt und Zahl, Fälligkeit ohne Zahl, Anzeige als Icon-Knopf, Lupe) und Sekundärbereich (gesetzte Bedingungen, Schlagwörter, Suche), die Ansichten und die Gruppierung über der Karte als zwei Segmentgruppen in 28 px (`SegmentedControl` mit `count`), der Schliff (Hauptknopf fast schwarz, Beschriftungen ohne Versalien, Schrift höchstens 600, Kopfsymbole ohne Kasten) und das Beispiel Aufgabenliste nach dem Entwurf. Die Scheibe ist geliefert am 01.12.2026. Teil D geliefert am 01.12.2026 (Nachtrag: `TagList`, ruhige `PressureChips` ohne Knopf), fünf Lücken, die eine Anwendung beim Umstieg auf 5.0.0 fand: Schlagwörter in der `MetaRow` (`value` eines Felds mit `input: 'tags'` und `{kind: 'tags'}`), `PressureChips` (die Prioritäts-Chips ohne Werkzeugleiste, aus `internal/pressure-chip.tsx`, Stufe `compact` der Chip-Form; `Count` bleibt die Zahl), der Vertrag für eigene Farbtöne einer Anwendung (`tokens/README.md`, Story „App tints“), `FieldOption.tint` an jeder Auswahl als Punkt und der Erledigt-Schalter und jeder Ja/Nein-Schnellfilter, der bei einer Ansicht mit `baseFilters` auf dem Feld entfällt |
| `S-06` | Durchsetzung und Release | Restliche Lint-Regeln mit der Probe an Pulse. Feinschliff an den Referenzmasken. README für v4, Migrationsdokument für Pulse mit der Abdeckung je Maske, Katalog mit aktuellem Stand. v4.0.0 nach dem Release-Ablauf. | Die Beispiele unter `/next/` als Grundlage für die Abnahme durch den Inhaber. Lint-Lauf über Pulse dokumentiert. | geliefert am 29.11.2026 als v4.0.0: `no-raw-tone-text`, Zonenregeln auch für Titel und Kennungen, Migrationsdokument mit Abdeckung je Maske, Lauf über Pulse unter „Durchsetzung“, offene axe-Funde behoben |

**Reihenfolge:** `S-01` zuerst, weil die Screenshot-Vergleiche jede spätere Scheibe absichern. `S-02` vor `S-03`, weil die Liste Tabelle und Felder braucht. `S-04` nach `S-03`, weil Detail und Kind-Sammlung auf der Liste aufsetzen.

**Abnahme:** Ab `S-03` stehen die Beispiele im Storybook unter `/next/`. Nach `E-06` gibt es kein externes Urteil; der Inhaber beurteilt das gelieferte Ganze.

## Offene Punkte aus der Lieferung

Was beim Umsetzen auffällt und nicht sofort behoben wird, steht hier, bis es erledigt ist.

| Punkt | Gefunden in | Vorschlag |
| --- | --- | --- |
| Die Hülle des einfachen Tabellen-Primitives `ui/table` ist ein scrollbarer Bereich ohne Tastaturfokus. `DataTable` hat das Problem nicht mehr. | `S-01` | Mit `CollectionSection` in `S-03` prüfen, ob `ui/table` noch direkt genutzt wird. |
| Der Vergleichslauf der CI brauchte am Ende von `S-03` in vier Teilen 44 Minuten für rund 3300 Prüfungen; seitdem läuft er nicht mehr in der CI, sondern nur lokal und auf Anforderung. | `S-03` | Kein Handlungsbedarf, solange der Abgleich lokal bleibt. |
| Tippt jemand in einer Sprache mit Komma als Dezimaltrenner `1.5`, gilt die Eingabe als ungültig und nicht als 1,5. Das verhindert, dass aus `1.5` still 15 wird. | `S-02` | Bei Rückmeldung aus der Nutzung überdenken. |
| Die Auswahl mit Suche gegen den Server lässt die bisherige Liste sichtbar, solange die neue Antwort aussteht. Per Tastatur ist sie dann nicht wählbar, per Maus schon. | `S-02` | Kein Handlungsbedarf. |
| Eine Zustandsfarbe als Textfarbe (`text-success` statt `text-success-text`) hält den Kontrast nicht. Das Farb-Skript stellt eine Anwendung um. | `S-03` | Erledigt in `S-06`: `meimberg/no-raw-tone-text` meldet die Stellen, `eslint --fix` stellt um; siehe „Durchsetzung“. |
| axe misst weder Hover noch Fokus und stuft je Theme rund 490 Stellen als nicht bestimmbar ein. Der Kontrast dieser Zustände ist nur über die Token-Werte gerechnet. | `S-03` | In `S-06` die Zustände Hover und Fokus der gefüllten Bausteine einmal nachmessen. |
| Auf schmalen Bildschirmen rendern Tabelle, Werkzeugleiste und Listenseite zuerst ihre breite Form und schalten nach dem ersten Messen um. Das gerenderte HTML des Servers ist immer die breite Form; es flackert kurz und montiert doppelt. | `S-03` | Erledigt in `S-05`. `useIsMobile` fragt über `useSyncExternalStore` dieselbe Media Query wie Tailwinds `max-md:` und kennt die Breite schon im ersten Render im Client; auf dem Server und während der Hydration ist es `false`. `DataTable` und `Toolbar` rendern auf dem Server und während der Hydration beide Formen, CSS zeigt die passende (`md:hidden!`, `max-md:hidden!`), danach bleibt nur sie stehen, ohne neu zu montieren. Allein über CSS geht es nicht: Karten und Tabelle, schmale und breite Leiste sind verschiedene Bäume mit eigenem Zustand. Die Listenseite schaltet ihr Layout schon über `md:`-Klassen; nur ihr Kontextwert `fill` folgt auf dem Telefon erst nach der Hydration, `CollectionTable` hängt daran nur `md:`-Klassen. Offen: Die Werkzeugleiste, die auf breiten Fenstern aus Platzmangel schmal wird, misst weiter per Script, weil das vom Inhalt abhängt. Dabei aufgefallen, nicht behoben: Überlauf der Ansichts-Tabs (`useOverflow`) und Form der Werkzeugleiste bleiben bei den Breiten der Ersatzschrift stehen, wenn die Webschrift nach dem Messen kommt; die Tabelle misst dann neu. Einfach neu zu messen schließt ein offenes „Mehr“-Menü, weil dabei alle Einträge einmal gerendert werden; das braucht ein Messen der verborgenen Einträge außerhalb des Baums. |
| Die Liste der bekannten axe-Befunde führt noch 13 Stories, ohne Kontrast: Beschriftung bei `TextField` und Tabellen im Markdown, Reihenfolge der Überschriften im Kartenraster (die Gruppe ist immer eine `h3`), scrollbare Bereiche ohne Fokus in zwei Foundation-Stories, ein Pill-Select ohne Namen, eine doppelte Landmarke. | `S-03` | In `S-06` die Liste leeren; die Ebene der Gruppenüberschrift folgt dann der Seite. |
| Im Storybook im Browser kommt mit `userEvent.type` getippter Text nicht in einem gesteuerten `textarea` an; in jsdom schon. Der Ablauf einer Story nutzt deshalb `fireEvent.input`. | `S-04` | Geklärt in `S-05`, keine Ursache in der Bibliothek. user-event 14.6 (in `storybook/test`) legt sein Abfangen des Werts erst beim `focus`-Ereignis an. Chrome feuert keine Fokus-Ereignisse, solange das Fenster keinen Systemfokus hat, etwa Storybook neben dem Editor. Dann setzt `userEvent.type` den Wert über den Setter, den React zur Wertverfolgung legt; React sieht keine Änderung und verwirft das `input`-Ereignis. Es betrifft jedes gesteuerte Feld, nicht nur die Textfläche. In jsdom und in Playwright (Fokus emuliert) tritt es nicht auf. Die vier Abläufe behalten `fireEvent.input`; ihr Kommentar sagt jetzt, warum. |
| Die Story „Auftrag mit Fehlern in Positionen" steht nach dem Speichern im dunklen Theme mal um rund 12 Pixel anders gescrollt; Fokus, Scrollen der Tabelle und die erscheinende Speicherleiste landen in wechselnder Reihenfolge. Der Vergleichslauf wartet schon auf das Ende des Play-Ablaufs, der Animationen und des Scrollens. | `S-04` | Geklärt und behoben in `S-05`. Die Speicherleiste erscheint in dieser Story nicht, das Formular ist unverändert. Zwei Ursachen: Der Ablauf scheiterte still, weil der Fokus nach dem Speichern auf dem Rahmen von `RecordRows` blieb und nie in die Tabelle kam; das Bild stand deshalb dort, wo das Scrollen zum Fokus endete. Und die Webschrift kam je nach Lauf vor oder nach diesem Scrollen; kam sie danach, glich das Scroll-Anchoring die um 12 px höheren Kennzahlen darüber nicht aus. Jetzt lädt die Vorschau des Storybooks die Schrift, bevor eine Story rendert, und `RecordRows` gibt den Fokus an die fehlerhafte Zelle weiter, ohne Spalte an die Zeile. Zehn Läufe je Bild in Hell, Dunkel, beiden Dichten und schmal waren gleich. Die Vergleichsbilder der Story sind neu zu schreiben. |
| Die Seitenleiste des Vendor-Bausteins schaltet mit Cmd+B oder Strg+B auch, während der Fokus in einem Textfeld oder im Markdown-Editor steht, wo Strg+B fett setzen würde. | `S-05` | Erledigt in `S-05`. `AppShell` schaltet den eigenen Listener der Seitenleiste ab (`keyboardShortcut={false}`) und meldet Cmd+B in der Ablage der Kürzel an, mit `whileTyping: false`: Im Textfeld und im Editor bleibt die Taste beim Feld. |
| Neue Stories von `S-05` (Command-Palette, Übersicht, `Kbd`) haben noch keine Vergleichsbilder. | `S-05` | Erledigt in `S-05`, aufgenommen samt axe-Liste. Der axe-Lauf fand dabei zwei Fehler der Palette, beide behoben: Lade- und Fehlerzeile der Suche standen in der Listbox, und nach dem Öffnen von Unteraktionen zeigte `aria-activedescendant` auf den Eintrag, der sie geöffnet hatte. Mit der Schrift, die die Vorschau jetzt vor dem Render lädt, messen Ansichts-Tabs und Werkzeugleiste mit der echten Breite; in der schmalen Auftragsliste rückt deshalb „Alle laufenden“ ins Menü „Mehr“ und in „Toolbar › Fits Its Own Width“ ein Icon ins Aktionsmenü. Beide Grenzfälle passten vorher nur, weil mit der schmaleren Ersatzschrift gemessen wurde. |
| Farbverläufe weichen seit der Umstellung der Farb-Tokens um höchstens eine von 255 Stufen je Kanal ab, weil der Build Farbwerte auf Hex rundet. Flächenfarben sind unverändert. | `S-01` | Kein Handlungsbedarf. |
| Zu entscheiden: 26 Bausteine stehen anders, als ihre Zusammensetzung nach `E-07` ergäbe, etwa `ActionButton` und `EditableInlineHeading` als Atom aus zwei Atoms, `FieldInput` als Molecule mit nachgeladenem Organism `RichTextField`, `CommandPalette` als Organism ohne Molecule (Tabelle unter „Zuordnung alt nach neu“). | `S-08` | Entschieden am 29.11.2026: Die Ebene nennt die Rolle nach Atomic Design (`E-07`), keine Untergrenze der Zusammensetzung; Ausnahmen gibt es damit keine. Drei Bausteine sind umgezogen, siehe „Zuordnung nach Rolle“. |
| `@meimberg/ui/molecules/markdown-renderer` und `@meimberg/ui/molecules/icon-picker` zeigten nach `S-08` zunächst weiter auf ihr Atom und ihren Organism. | `S-08` | Entschieden am 29.11.2026: Sie brechen mit v4.0.0 ohne Weiterleitung, damit jeder Unterpfad seine Ebene nennt. |
| `system.css` hält keine Tokens für die Stapelung (`z-index`); `E-07` nennt „Ebenen“ als Teil des Systems. Die Bausteine setzen die Stapelung mit Tailwind-Klassen wie `z-50`. | `S-08` | In `S-09` Stapel-Tokens einführen, falls der Schliff eigene Ebenen braucht; bis dahin kein Handlungsbedarf. |
| `pnpm check:record` im Starter scheiterte in einem von sechs Läufen im Schritt der Command-Palette mit `page.waitForURL: Timeout 15000ms exceeded`, die übrigen fünf liefen durch. Ob der Schritt schon vor `S-08` so wackelte, ist nicht geprüft. | `S-08` | Beim nächsten Fehlschlag die Wartezeit des Schritts gegen die erste Übersetzung der Seite durch den Server prüfen. |
| Zwei sichtbare Änderungen aus `S-08` für den Bildabgleich nach `E-09`: Das Demo-Theme setzt keine Typo-Skala mehr, seine Überschriften stehen in der Skala des Systems (26 auf 24 px, 21 auf 20 px). Ein Knopf mit `busy` zeigt den `Spinner` an Stelle seines Icons, statt das eigene Icon zu drehen. | `S-08` | Die Vergleichsbilder der betroffenen Stories im Demo-Theme und der Stories mit `busy` beim nächsten Abgleich neu schreiben; dabei entfallen auch die Bilder der entfernten Story `ChipGroupWiderThanARow` und die Liste `a11y-known.json` wird neu erzeugt. |

## Lücken aus den Beispielen

Die drei Listen-Beispiele sind mit dem Auftrag entstanden, nichts zu umgehen: Was die Bibliothek nicht ohne eigene Mechanik kann, blieb im Beispiel weg und steht hier. Jede Lücke wird vor v4.0.0 geschlossen, es sei denn, die Spalte „Entscheidung" sagt etwas anderes.

| Nr. | Lücke | Entscheidung | Stand |
| --- | --- | --- | --- |
| 1 | Eine Summe kann nur Summe, Mittel, Minimum, Maximum oder Anzahl sein; eine Quote als Verhältnis zweier Summen geht nicht. | Eigene Summenfunktion je Feld. | geschlossen |
| 2 | Schwellenfarben gelten in Zellen, nicht in Gruppen- und Fußsummen. | Auch an Summen anwenden. | geschlossen |
| 3 | Schwellen sind feste Bereiche; eine Färbung gegen einen Wert derselben Zeile fehlt. Ein Datumsfeld lässt sich gar nicht färben. | Ton als Funktion von Wert und Zeile, für Zahlen und Datum. | geschlossen |
| 4 | Auf der Listenseite stehen die Summen als Liste im Fuß und nicht unter ihren Spalten. | In der Tabelle zeigt die Summenzeile der Tabelle die Summen; der Fuß zeigt dann nur Anzahl und Blättern. | geschlossen |
| 5 | Der Spaltenkopf kennt kein Kurzlabel und keine Erklärung. | Kurzlabel und Beschreibung am Feld, Beschreibung als Tooltip am Kopf. | geschlossen |
| 6 | Eine eigene Zelle ersetzt die Standardzelle ganz; die Standarddarstellung ist nicht wiederverwendbar. | Standardzelle als Baustein exportieren. | geschlossen |
| 7 | Ein Datumsfeld gruppiert nur je Tag; Gruppen wie „Überfällig" und „Diese Woche" brauchen ein abgeleitetes Feld, das dann als Spalte und Filter auftaucht. | Gruppierung eines Datumsfelds nach Tag, Woche, Monat oder Fälligkeit; Felder, die nie Spalte sind. | geschlossen |
| 8 | Die Spalte, nach der gruppiert ist, lässt sich nicht automatisch ausblenden. | Option an der Tabelle, Vorgabe an. | geschlossen |
| 9 | Der Inhalt kann die Resthöhe der Seite nicht füllen; eine feste Höhe führt zu verschachteltem Scrollen. | Listenseite mit füllendem Inhalt als Vorgabe für Tabelle und Zeilenliste. Bleiben dem Inhalt weniger als 320 px, fließt die Seite und der Hauptbereich scrollt. | geschlossen |
| 10 | Blättern im Client schneidet die Zeilen nicht. | Fehler, beheben. | geschlossen |
| 11 | Spaltenbreiten sind nicht Teil der Ansicht. | In den Zustand der Sammlung aufnehmen. | geschlossen |
| 12 | Die Sammlung hat keine Startauswahl, keine steuerbare Auswahl und keinen Startzustand ohne Steuerung. | Alle drei ergänzen. | geschlossen |
| 13 | Ein Filter kann nicht „ich" sagen; eine Ansicht „Meine offenen" trägt eine feste Benutzer-Kennung. | Wert `@me`, aufgelöst gegen den Benutzer der Sammlung. | geschlossen |
| 14 | Beim Überlauf der angehefteten Filter zeigt nichts, wie viele fehlen. | Zähler am Filter-Knopf. Anheften in der Oberfläche kommt später. | geschlossen |
| 15 | Das Anzeige-Menü zeigt „Spalten" auch bei Ansichtsarten ohne Spalten. | Ansichtsart sagt, ob sie Spalten hat. | geschlossen |
| 16 | Das Zeitformat muss jede Anwendung selbst als Anzeige-Option deklarieren. | Eingebaute Option, sobald ein sichtbares Feld eine Dauer ist. | geschlossen |
| 17 | Eine Aktion hat kein Untermenü; „Status setzen" ist je Zielstatus eine eigene Aktion. | Aktionen mit Unteraktionen. Der Eingabeschritt folgt mit `R-18` in `S-04`. | geschlossen |
| 18 | Zeilenliste und Kartenraster haben keinen Platz im Gruppenkopf. | Beschriftung und Aktionen je Gruppe wie in der Tabelle. | geschlossen |
| 19 | `KpiTile` hat keinen Platz für eigenen Inhalt. | Slot ergänzen. | geschlossen |
| 20 | `Grid` kennt keine Spaltenzahl je Breite. | Spaltenzahl je Breakpoint. | geschlossen |
| 21 | Checkbox und Schalter fehlen als Atoms im Root-Barrel. | `Checkbox` und `Switch` mit Beschriftung. | geschlossen |
| 22 | `DatePicker` kennt kein festes Heute. | Ergänzen. | geschlossen |
| 23 | `InfoBanner` hat weder Ton noch Icon noch Aktion. | Ergänzen; der Banner-Platz der Templates nutzt ihn. | geschlossen |
| 24 | `UserMenu` passt nur in den Fuß der Seitenleiste; der Katalog sieht es rechts in der Kopfzeile. | Form für die Kopfzeile. | geschlossen |
| 25 | Die Suche schrumpft schmal auf wenige Zeichen; `Breadcrumbs` haben keine schmale Form. | Beides beheben. | geschlossen |
| 26 | Für den Server-Betrieb fehlen öffentliche reine Funktionen zum Sortieren, Gruppieren und Summieren. | Unter `@meimberg/ui/collection` exportieren. | geschlossen |
| 27 | Im Server-Betrieb stehen beim Blättern die Köpfe aller Gruppen auf jeder Seite. | Nur Gruppen mit Zeilen auf der Seite. | geschlossen |
| 28 | Der Rahmen der Anwendung bringt drei axe-Befunde in jede Seite: Listenstruktur der Navigation und der Name des Benutzermenüs. | Beheben. | geschlossen |
| 29 | Ansichtenleiste, Werkzeugleiste und Fuß folgen der Dichte der Ansicht nicht. | Die ganze Listenfläche folgt der Dichte der Ansicht: Abstände und Höhen der Leisten gehen mit, die Bedienelemente der Werkzeugleiste bleiben auf ihrer kleinen Stufe. | geschlossen |
| 30 | Bei 1280 px lassen Auswahlspalte, feste Spalten und Aktionsspalte nur ein Drittel der Breite für die übrigen Spalten. | Auswahl- und Aktionsspalte schmaler fassen; die Beispiele heften nur an, was beim Scrollen stehen bleiben muss. | geschlossen |

Aus der Umsetzung der Zonen kamen drei weitere Punkte dazu, alle drei sind geschlossen: Das Löschen einer Ansicht fragt nach. Die Auswertung in der Seitenleiste zählt ohne den eigenen Filter. Ein Filter-Chip auf einen Verweis zeigt auch nach einem Neuladen im Server-Betrieb den Namen.

### Lücken aus dem Abgleich mit den Vorlagen

Die Beispiele werden Zone für Zone mit Bildschirmfotos der Masken abgeglichen, die sie nachstellen. Was eine Vorlage zeigt und die Bibliothek nicht kann, steht hier. Die Lücken 42 bis 60 kommen aus der zweiten Runde der Beispiele. Was davon offen ist, wird nach dem ersten Vorab-Tag geschlossen, parallel zur Umstellung von Pulse. Die Lücken, die hier noch `S-04` tragen, und die offenen von 42 bis 60 werden vor v4.0.0 in `S-06` geschlossen.

| Nr. | Lücke | Entscheidung | Stand |
| --- | --- | --- | --- |
| 31 | Die Ansichtenleiste zeigt nicht, wie viele Zeilen eine Ansicht hat. | Zähler je Ansicht: im Client gerechnet, im Server-Betrieb von der Anwendung geliefert. | geschlossen |
| 32 | Ein angehefteter Filter ist immer eine Auswahl. Die Vorlagen zeigen Filter mit wenigen Werten als Schalter nebeneinander, je mit Trefferzahl. | Darstellung als Chips mit Zähler; ein Ja-Nein-Feld als ein einzelner Schalter. Zustand und Adresse bleiben gleich. | geschlossen |
| 33 | Eine Zelle schneidet langen Text ab. Die Vorlagen zeigen Titel über zwei Zeilen. | Umbruch bis zu einer Zeilenzahl je Feld; die Tabelle misst die Höhe ihrer Zeilen. | geschlossen |
| 34 | Der Gruppenkopf hat Beschriftung, Anzahl und Summen, aber keinen Hinweistext und keine eigenen Zähler. | Beschreibung und passive Zusammenfassung je Gruppe, in Tabelle, Zeilenliste und Kartenraster. | geschlossen |
| 35 | Die Kartenliste der Tabelle auf schmalen Bildschirmen rendert jede Zeile; mit 10.000 Zeilen ist die Seite nicht mehr bedienbar. | Wie in der Tabelle nur der sichtbare Ausschnitt. | geschlossen |
| 36 | In der schmalen Werkzeugleiste bleibt der Suche gut ein Viertel der Breite. | Die Suche bekommt mindestens die halbe Breite. | geschlossen |
| 37 | Formatierter Text ist kein Feld: Der Editor ist ein eigener Baustein ohne Bindung an Formular und Lesedarstellung. | Feld für formatierten Text mit Lese- und Bearbeitungszustand. | geschlossen |
| 38 | Dateien lassen sich an einen Datensatz nicht anhängen. | Feld zur Auswahl von Dateien mit Liste und Entfernen. Das Hochladen bleibt Sache der Anwendung. | geschlossen |
| 39 | Schlagwörter lassen sich nicht frei eingeben. | Eingabe mit Vorschlägen und neuen Werten. | geschlossen |
| 40 | Ein Feld hat keinen Platz für Aktionen an seinem Rand, etwa „jetzt", „leeren" oder „anlegen". | Aktionen am Feld als Daten. | geschlossen |
| 41 | Der Dialog zum Bearbeiten kennt keine Eigenschaftenzeile aus kompakten Feldern für Status, Priorität, Termin und Schlagwörter. | Kompakte Darstellung eines Felds als Chip mit Auswahl. | geschlossen |
| 42 | Die Tabelle hat keine Aktionen am Gruppenkopf; Zeilenliste und Kartenraster haben sie. | `groupActions` auch an der Tabelle. | geschlossen |
| 43 | Eine eigene Gruppenbeschriftung ersetzt die Standardbeschriftung ganz; ein Wochentag oder Icon davor heißt, sie neu zu bauen. | Der Kontext liefert die Standardbeschriftung mit. | geschlossen |
| 44 | Ein Datumsfilter kennt kein „bis einschließlich"; „überfällig oder heute" braucht ein abgeleitetes Feld. Das Kürzel „nächste Woche" fehlt. | Operatoren „bis" und „ab" einschließlich des Tages, Kürzel für die nächste Woche. | geschlossen |
| 45 | Eine Zahl null lässt sich nicht als leere Zelle zeigen. | Option am Zahlenfeld. | geschlossen |
| 46 | Eine Spalte lässt sich nicht hervorheben. | Betonung am Feld als getönte Spalte. | geschlossen |
| 47 | Ein einklappbarer Abschnitt mit Titel fehlt als Baustein. | Molecule zum Auf- und Zuklappen; der Banner-Platz und freie Seiten nutzen ihn. | geschlossen |
| 48 | Nur das Titelfeld öffnet die Zeile; die Vorlagen öffnen auch über die Nummer. | Jedes Feld kann als Verweis auf den Datensatz markiert werden. | geschlossen |
| 49 | Die Spaltenwahl hat keine Suche, auch bei 22 Feldern nicht. | Suche ab zehn Feldern. | geschlossen |
| 50 | Die Gruppe ohne Wert steht immer am Ende. | Lage der Gruppe ohne Wert am Feld wählbar. | geschlossen |
| 51 | `Checkbox` hat keine runde Form und keinen Ton; der Erledigt-Schalter einer Aufgabe ist rund und trägt die Farbe der Priorität. | Form und Ton an der `Checkbox`. | geschlossen |
| 52 | Ein Fortschrittsbalken fehlt im Root-Barrel; drei Beispiele greifen auf die Vendor-Schicht zu. | Atom für Fortschritt mit Ton und Beschriftung. | geschlossen |
| 53 | Karten im Raster tragen keinen Ton, und alle Gruppen haben dieselbe Spaltenzahl. | Ton je Karte und Kartenbreite je Gruppe. | geschlossen |
| 54 | Eine Kennzahl-Kachel kann einen Filter setzen, aber nicht „alle" bedeuten. Die Trefferzahl steht nur im Fuß. | Kachel, die den Filter ihres Felds leert; Trefferzahl wahlweise in der Werkzeugleiste. | geschlossen |
| 55 | `Grid` kennt höchstens vier Spalten. | Bis sechs Spalten. | geschlossen |
| 56 | `SelectableTile` hat keine zweite Zeile. | Unterzeile als Eigenschaft. | geschlossen |
| 57 | `CollectionSection` rahmt Titel, Unterzeile, Aktionen und Zeilen nicht gemeinsam; eine Aktion lässt sich nicht als Verweis zeigen. | Gerahmte Variante mit Unterzeile; Aktion in Verweis-Form. | geschlossen |
| 58 | Über dem Seitenkopf ist kein Platz für einen Umschalter des Kontexts. | Zone über dem Seitenkopf an `Page`. | geschlossen |
| 59 | Die Sortierung, die eine Ansicht selbst mitbringt, erscheint als Chip. | Die Filterzeile zeigt nur, was von der aktiven Ansicht abweicht. | geschlossen |
| 60 | Navigation, Pfad, Benutzermenü und Aktionen nehmen je eine eigene Verweis-Komponente. | Eine Verweis-Komponente, einmal am Provider gesetzt; die Eigenschaft am Baustein bleibt als Ausnahme. | geschlossen |
| 61 | Ein Fortschritt lässt sich nicht per Schieberegler eingeben. | Eingabe `slider` für `percent` und `number` mit Grenzen, in `FieldInput` und als Zelle. | geschlossen |
| 62 | Eine Gewichtung lässt sich nicht per Punkte-Wertung eingeben; `WeightDots` ist eine Gruppe deaktivierter Radios, wenn es nur liest. | Eingabe `rating` für ganze Zahlen; `WeightDots` als `radiogroup`, lesend als Text mit Bild. | geschlossen |
| 63 | Eine eigene Zeile einer Liste kann ein Feld nicht an Ort und Stelle bearbeiten; `RecordRows` kann es, aber nur als Tabelle. | `renderRow` und `renderTile` bekommen gebundene Felder (`RecordField` je Zeile) für das Speichern je Feld. | geschlossen |
| 64 | Ein Abschnitt kann nicht zwei Drittel breit sein. | Breite `twoThirds` an `RecordSection`. | geschlossen |
| 65 | `CollectionSection` hat keine gerahmte Form, ihre Kopfaktionen keine Form nur mit Icon. | Gehört zu Lücke 57; dazu `iconOnly` an Aktionen im Abschnittskopf. | geschlossen |
| 66 | Für relative Zeitangaben („vor 12 Minuten") gibt es keine öffentliche Formatfunktion. | `formatRelativeTime` in den Formaten, dieselbe wie im Verlauf. | geschlossen |
| 67 | `RecordPage` verlangt ein Formular, auch wenn die Seite nur liest. | `form` wird optional; ohne Formular sind die Felder lesend. | geschlossen |
| 68 | Ein Snapshot aus `onSnapshotChange` lässt sich nicht als `defaultSnapshot` zurückgeben (`view` ist einmal `null`, einmal `undefined`). | Beide Typen nehmen `null`. | geschlossen |
| 69 | Die Eingabe eines Verweises zeigt nur das Label; ein Statuspunkt oder eine eigene Darstellung der Option fehlt. | `renderOption` und `renderValue` an Verweis und Person, wie `display` beim Lesen. | geschlossen |
| 70 | Es gibt keinen Feldtyp für Datum mit Uhrzeit. | Feldtyp `datetime` mit Zeitzone, Eingabe, Format, Filter und Sortierung. | geschlossen |
| 71 | Text hat keine mehrzeilige Form. | `multiline` am Textfeld mit Zeilenzahl, ohne Formatierung. | geschlossen |
| 72 | Eine Dauer kann keinen Begleitwert wie einen Prozentanteil zeigen. | Passiver Inhalt `suffix` am Feld, aus Wert und Datensatz berechnet. | geschlossen |
| 73 | Abschnitte haben keine Breite drei Viertel. | Gehört zu Lücke 64: `twoThirds` und `threeQuarters`. | geschlossen |
| 74 | Eine Aktion kennt keinen gedrückten Zustand und keinen Zähler. | `pressed` und `count` an `Action`, gezeigt als Umschalter mit Zahl. | geschlossen |
| 75 | Die Darstellung als ruhiger Text mit Stift lässt sich nicht für ein einzelnes Feld in einem ausdrücklichen Formular wählen. | `presentation` auch am Platz eines Felds und am Abschnitt. | geschlossen |
| 76 | Ein Prozentfeld lässt sich nicht als Balken zeigen. | Anzeige `bar` für `percent`, lesend in Feld, Zelle und Kachel. | geschlossen |
| 77 | Ist das Detail offen, bleibt der Liste knapp über `lg` zu wenig Breite; die Suche ragt unter das Detail. | Mindestbreite der Liste; darunter öffnet das Detail als Blatt. | geschlossen |
| 78 | Ein leeres Dauerfeld zeigt den Platzhalter „0:00" und ist von null kaum zu unterscheiden. | Platzhalter „h:mm" in gedämpfter Schrift. | geschlossen |
| 79 | `RecordField` kann seine Beschriftung nicht sichtbar ausblenden; in einer Zeile mit Regler steht sie in jeder Zeile. | Beschriftung am Platz `hidden`: unsichtbar, bleibt zugänglicher Name. | geschlossen |
| 80 | `Page` kann den Seitenkopf nicht als Panel rahmen. | `framed` am Seitenkopf. | geschlossen |
| 81 | Im schmalen gerahmten Abschnitt bricht eine Link-Aktion unter Titel und Unterzeile um. | Aktionen bleiben oben rechts; nur der Titel bricht um. | geschlossen |
| 82 | Eine Wertung in Chip-Form zeigt die Zahl statt der Punkte. | Chip zeigt die Punkte, klein. | geschlossen |
| 83 | Wird die Werkzeugleiste schmal, verschwinden die angehefteten Filter vor den Beschriftungen der Aktionen. | Die Beschriftungen der Aktionen weichen zuerst; erst dann rücken angeheftete Filter hinter den Filter-Knopf. | geschlossen |
| 84 | `headerEnd` eines Dialogs kann einem Formularwert nicht folgen; eine neue Aufgabe zeigt ihren Bereich erst im Formular. | Gebundene Lesedarstellung eines Felds (`RecordValue name`) für passive Plätze. | geschlossen |
| 85 | `renderOption`, `renderValue` und `suffix` mit JSX stehen an der Felddefinition, die sonst ein Datenmodul ist, das auch der Server importiert. | Darstellung auch am Platz (`FieldPlacement`), dazu eine dokumentierte Erweiterung der Felder im Client. | geschlossen |
| 86 | Neben dem Detail zeigt eine breite Tabelle bei 480 px kaum mehr als die angehefteten Spalten; der Titel ist kaum zu sehen. | Spalten mit `hideBesideDetail` treten neben dem Detail zurück; die Hauptspalte bleibt. | geschlossen |
| 87 | Ein einzelner Verlaufseintrag lässt sich nicht in einem Abschnitt zeigen („letzte Mitteilung"). | `RecordHistory` mit `limit` und ohne Filter und Eingabe als kompakte Form. | geschlossen |
| 88 | Der Auslöser von `DatePicker` hat eine größere Schrift als `Select` daneben. | Gleiche Schriftstufe für alle Feld-Auslöser. | geschlossen |
| 89 | Die Aktion `clear` heißt am Datums-Chip „Datum löschen", am Feld „Leeren". | Ein Label für dieselbe Aktion. | geschlossen |
| 90 | Ein `suffix` bricht nicht um, der Wert davor schon. | Wert und Begleitwert brechen als eine Zeile um. | geschlossen |
| 91 | `ListDetailPage` hält ohne offenen Eintrag eine leere Detailfläche und nimmt der Tabelle Breite. | Ohne offenen Eintrag bekommt die Liste die ganze Breite; der Hinweis entfällt. | geschlossen |
| 92 | `PercentBar` ist rein passiv; eine Fortschrittsanzeige als `progressbar` braucht weiter `ui/progress`. | `PercentBar` mit `role="progressbar"`, wenn sie allein steht; Lücke 52 damit geschlossen. | geschlossen |
| 93 | Eine Listenseite hat keinen Ladezustand ohne Sammlung; `loading.tsx` einer App kann nicht aussehen wie die Liste, die gleich kommt (Pulse L-01). | `ListPageSkeleton` mit Kopf, Werkzeugleiste und Inhalt im Ladezustand der Ansichtsart. | geschlossen |
| 94 | Ein Feld kann die Operatoren, die Werte und die Zahl der Werte seines Filters nicht einschränken; im Server-Betrieb bietet das Menü Bedingungen an, die der Server ablehnt (Pulse L-02, L-I3, L-G3, L-M5). | `operators`, `filterValues` und `maxValues` an der Felddefinition, beachtet von Filter-Menü, Chips, `isFilterValid` und `parseCollection`. | geschlossen |
| 95 | Jede Bedingung einer Ansicht erscheint als Chip, auch eine Grundbedingung wie „Erledigt ist Nein" (Pulse L-03). | `baseFilters` an `CollectionView`: gelten immer, erscheinen nicht als Chip, zählen nicht als Abweichung, im Filter-Menü als Teil der Ansicht lesbar. | geschlossen |
| 96 | Ein Benutzer kann keine Ansicht als seinen Standard wählen (Pulse L-04). | „Als Standard" an der Ansicht, `defaultView` und `onDefaultViewChange` je Benutzer, gelesen von `useUrlCollection` und `parseCollection`. | geschlossen |
| 97 | Im Server-Betrieb gibt es kein Blättern mit Cursor ohne Gesamtzahl (Pulse L-05). | `nextCursor` statt `total`, Fuß mit „Weitere laden", Parameter `after` in der Adresse. | geschlossen |
| 98 | Ein Datum lässt sich nicht nach Alter gruppieren (heute, gestern, diese Woche, älter) (Pulse L-I1). | `groupBy: 'age'`. | geschlossen |
| 99 | Ein angehefteter Filter lässt sich nicht ausblenden, wenn keine Zeile zu ihm passt (Pulse L-I2). | `filterWhen` am Feld; im Server-Betrieb ein Chip ohne Treffer ausblenden statt mit 0 zeigen. | geschlossen |
| 100 | Eine Liste unterscheidet nicht zwischen „nichts da" und „nichts passt" (Pulse L-I4). | `emptyAll` an den Inhalt-Bausteinen, im Server-Betrieb mit der Gesamtmenge ohne Filter. | geschlossen |
| 101 | Eine Zeile lässt sich nicht auf eine andere Gruppe ziehen, um ihr Gruppierungsfeld zu ändern (Pulse L-S1, L-S2). | Ziehen zwischen Gruppen in Liste und Kartenraster bei bearbeitbarem Gruppierungsfeld, mit Tastatur-Alternative im Zeilenmenü; die Bibliothek hebt die Zielgruppe hervor. | geschlossen |
| 102 | `CollectionSection` hat keine Auswahlleiste und keinen Inhalt je Ansichtsart (Pulse L-G1, L-G2). | `bulkActions` und `content` je Ansichtsart wie an `ListPage`. | geschlossen |
| 103 | Eine Kachel lässt sich nicht als Ganzes hervorheben (Pulse L-M1). | Gehört zu Lücke 53: Ton bzw. Hervorhebung je Kachel. | geschlossen |
| 104 | Es gibt keine Ansichtsart für Einträge, die als Fluss umbrechen, etwa eine Wolke von Schlagwörtern (Pulse L-M3). | `CollectionTiles layout="flow"` mit `weight` für die Größe, mit Tastatur und den Zuständen der Liste. | geschlossen |
| 105 | Eine Mehrfachauswahl kennt keine Bedingung „enthält alle" (Pulse L-M4). | Operator `all` für `multiSelect` und Listen von Verweisen. | geschlossen |
| 106 | Eine leere Gruppe lässt sich mit Hinweis zeigen, aber nur in der Tabelle (Pulse L-M6). | `always` und `groupEmpty` an allen Inhalt-Bausteinen. | geschlossen |
| 107 | `useRecordForm` beginnt nach einem Wechsel von `recordKey` ohne `record` ohne die `defaultValues` (Pulse L-F1). | Neubeginn mit den Startwerten, wie das README es beschreibt. | geschlossen |
| 108 | `FormDialog` mit einem Formular, das je Feld speichert, zeigt Speichern und ruft `submit` (Pulse L-F2). | Bei `saveMode: 'field'` nur Schließen; Inhalt und Fehlerübersicht wie im ausdrücklichen Modus. | geschlossen |
| 109 | Der Titel im Kopf eines Dialogs ist kein Formularfeld; Fehler und Speicherzustand haben keinen Platz (Pulse L-F3). | `titleField` an `FormDialog` und `DetailDialogWrapper` wie an `RecordPage`. | geschlossen |
| 110 | Optionen haben kein Icon und keine Unterzeile, eine lange Auswahl hat keine Suche (Pulse L-F4). | `icon` und `description` an `FieldOption`, Suche an der Auswahl. | geschlossen |
| 111 | Ein Platz als Chip übergeht `editor` und `display` (Pulse L-F5). | Eingabe und Darstellung der App auch im Chip. | geschlossen |
| 112 | `saveField` bekommt den Rohwert statt der Ausgabe des Schemas (Pulse L-F6). | Der geprüfte und umgeformte Wert in `FieldChange`. | geschlossen |
| 113 | Ein `richText`-Feld zeigt im Lesemodus seinen Leertext nicht (Pulse L-F7). | `placeholder` auch als Leertext im Lesemodus. | geschlossen |
| 114 | Ein Feld ohne sichtbare Beschriftung braucht eine Beschriftung für Screenreader (Pulse L-F8). | `labelHidden` am Platz. | geschlossen |
| 115 | Eine mehrzeilige Eingabe wächst nicht mit, ein Formular sendet nicht mit Cmd+Eingabe ab (Pulse L-F9). | Mitwachsende Textfläche mit Grenze, Tastenkürzel zum Absenden an `Form` und `FormDialog`. | geschlossen |
| 116 | Nur lesbare Zeilen (`DetailField`) und Felder (`RecordField` inline) stehen nicht in einer Flucht (Pulse L-F10). | Gleiche Beschriftungsspalte für beide. | geschlossen |
| 117 | Ein Wertungsfeld zeigt seinen Wert nicht als Zahl (Pulse L-F11). | Wert neben den Punkten als Option. | geschlossen |
| 118 | Im ausdrücklichen Modus verwirft das Formular einen nachgeladenen `record`, sobald es Änderungen hält (Pulse L-F12). | Unberührte Felder aus dem neuen `record` übernehmen. | geschlossen |
| 119 | Leert `dependsOn` ein Feld und bleibt nur eine Option, wird sie nicht gewählt (Pulse L-F13). | Option am Feld, die die einzige verbleibende Option wählt. | geschlossen |
| 120 | Ein Platz lässt sich nicht sperren und den Grund nennen (Pulse L-F9, L-F14). | `disabled` am Platz, mit Grund wie `Action.disabled`. | geschlossen |
| 121 | Ein Dateifeld lädt sofort hoch; eine Datei bis zum Speichern halten und als Bild zeigen geht nicht (Pulse L-F15). | Modus, der Dateien bis zum Speichern hält, mit Vorschau als Bild oder Avatar. | geschlossen |
| 122 | Ein Textfeld kennt keine maskierte Eingabe für Geheimnisse (Pulse L-F16). | Variante für Geheimnisse an Textfeldern. | geschlossen |
| 123 | Es gibt keinen Feldtyp für Farben (Pulse L-F17). | Feldtyp `color` mit Hex-Text und Rückfall auf einen Standard. | geschlossen |
| 124 | Im Kopf eines Dialogs steht kein Link und keine Aktion; eine externe Aktion öffnet keinen neuen Tab (Pulse L-F18). | Aktionen im Dialogkopf, `external` an `Action`. | geschlossen |
| 125 | Ein Feldsatz, der von einer Auswahl abhängt, braucht alle Felder mit `dependsOn` (Pulse L-F19). | Plätze, die nur bei einer Bedingung erscheinen. | geschlossen |
| 126 | `FormDialog` schließt bei einem `{ok: false}` ohne Meldung, als wäre gespeichert (Pulse L-F20). | Ein abgebrochenes Speichern hält den Dialog offen. | geschlossen |
| 127 | Eine Auswahl kann ihre Optionen nicht abhängig von einem anderen Feld vom Server laden (Pulse L-F21). | `select` und `multiSelect` mit geladenen Optionen samt Lade-, Leer- und Fehlerzustand. | geschlossen |
| 128 | Eine Auswahl lässt sich nicht als Segmente zeigen; ohne Wert steht der Thumb auf der ersten Option (Pulse L-F22). | Eingabe als Segmente, leerer Zustand ohne Thumb. | geschlossen |
| 129 | In einer Eingabe kann kein Element stehen, etwa ein Prüf-Icon mit Tooltip (Pulse L-F23). | Element am Ende der Eingabe am Platz. | geschlossen |
| 130 | Der Hinweis am gesperrten abhängigen Feld nimmt das Label der Definition statt des Platzes (Pulse L-F24). | Label des Platzes im Hinweis; `RecordFields` auch ohne Titel nutzbar. | geschlossen |
| 131 | Ein schwebendes Element der Anwendung, etwa eine Ablage während des Ziehens, kann nicht am unteren Rand des Inhalts stehen, weil der Inhalt in einem Container der Bibliothek scrollt (Pulse L-S2). | Zone am unteren Rand des Inhalts von `ListPage`, die mit der Liste nicht scrollt. | geschlossen |
| 132 | Eine Zeile lässt sich nur ziehen, solange nach einem bearbeitbaren Feld gruppiert ist; Beginn und Ende des Ziehens erfährt die Anwendung nicht (Pulse L-N1). | Ziehbare Zeilen unabhängig von der Gruppierung, Rückmeldung zu Beginn und Ende, dokumentierte Nutzlast. | geschlossen |
| 133 | Der Typ der Gruppenänderung ist nicht exportiert (Pulse L-N2). | `RowGroupChange` exportieren. | geschlossen |
| 134 | Beim Blättern mit Cursor lässt sich die Sammlung nicht ab dem ersten Cursor neu laden (Pulse L-N3). | Neu laden ab dem Anfang, Zeilen entfernen. | geschlossen |
| 135 | `ListPage` zeigt die Suche auch ohne durchsuchbares Feld und lässt sie sich nicht abschalten (Pulse L-N4). | Suche abschaltbar, ohne durchsuchbares Feld aus. | geschlossen |
| 136 | Beim Blättern mit Cursor zählt der Gruppenkopf nur die geladenen Zeilen (Pulse L-N5). | Untergrenze als „50+“ zeigen. | geschlossen |
| 137 | `alwaysGroups` hängt im Server-Betrieb ohne `groups` die fehlende Gruppe hinten an (Pulse L-N6). | Wie im Client-Betrieb einsortieren. | geschlossen |
| 138 | `alwaysGroups` gilt für jedes Gruppierungsfeld gleich (Pulse L-N7). | Schlüssel je Gruppierungsfeld. | geschlossen |
| 139 | `CollectionBreakdown` setzt bei einer Mehrfachauswahl immer `in`, auch wenn das Feld nur `all` erlaubt (Pulse L-N8). | Ersten erlaubten Operator des Felds nehmen. | geschlossen |
| 140 | Eine Bedingung, die Gegenstand der Seite ist, macht die Ansicht „geändert“ (Pulse L-N9). | Feldoption, die die Bedingung beim Vergleich mit der Ansicht nicht zählt. | geschlossen |
| 141 | Ein Titel als Feld geht nur auf der Datensatzseite und in Dialogen (Pulse L-N10). | `titleField` am Seitenkopf oder `RecordTitle` öffentlich. | geschlossen |
| 142 | Optionen vom Server laden erst beim Öffnen; ein gespeicherter Wert zeigt bis dahin seine Kennung, die geladenen Optionen sind für die Anwendung nicht lesbar (Pulse L-N11). | Beim Montieren laden, wenn der Wert fehlt; geladene Optionen am Formular lesbar. | geschlossen |
| 143 | `dependsOn` und der Kontext geladener Optionen kennen nur ein Feld (Pulse L-N12). | Abhängigkeit von mehreren Feldern. | geschlossen |
| 144 | Ein leerer bearbeitbarer Titel zeigt die Feldbeschriftung statt eines eigenen Leertexts (Pulse L-N13). | Eigener Leertext für `titleField`. | geschlossen |
| 145 | Der Grund eines gesperrten Chips steht unter jedem Chip einer Reihe (Pulse L-N14). | Grund im Chip als Tooltip mit Beschreibung, gleiche Gründe einer Reihe einmal. | geschlossen |
| 146 | Am Avatar-Feld lässt sich Entfernen nicht abschalten, es fehlen Initialen als Rückfall, und eine Adresse ohne Bild-Endung gilt nicht als Bild (Pulse L-N15). | `removable`, Initialen als Rückfall, Adresse mit `preview` als Bild werten. | geschlossen |
| 147 | Ein Ziel unter Datensätzen mehrerer Gruppen zu wählen, etwa wohin ein Eintrag verschoben wird, mit Suche, Icons, Zahlen und Tastatur, baut jede Anwendung je Dialog selbst (Audit A-47). | Beide Formen aus denselben Daten: `groups` am `reference`-Feld, Kandidaten mit `group` und `description`, als Liste in der Eingabe (`Combobox groups`); Organism `TargetPicker` als Fläche aus Kacheln, Einzelwahl führt aus, Mehrfachwahl meldet die Kennungen. | geschlossen |
| 148 | Anmelden, Kein Zugriff und „nicht gefunden“ haben keine Vorlage; eine unbekannte Adresse steht ohne Rahmen (Audit A-49). | Template `SingleCardPage` als zentrierte Einzelkarte ohne Hook; `NotFoundState` und `NoAccessState` in der Form von `RouteErrorState`, im Rahmen oder `standalone`; der Starter antwortet einer unbekannten Adresse mit 404 im Rahmen. | geschlossen |
| 149 | HTML-Inhalte wie Mails lesen in einer zweiten Typografie, und ein Baustein für bereinigtes HTML fehlt (Audit A-41). | `MarkdownRenderer format="html"` mit demselben Bereinigungsschema wie Markdown und `typography` `document` oder `damped`; `RichTextField format="html"` liest auf seiner Fläche. | geschlossen |
| 150 | Ein Feld kann nicht warten, bis die Anwendung seine Optionen geladen hat, und nicht erst auf Wunsch erscheinen (Audit A-42). | `loading` und `collapsed` am Platz eines Felds. | geschlossen |
| 151 | Die Kontext-Navigation steht in der Seitenleiste und noch einmal als eigener Umschalter (Audit A-11). | Kein Baustein der Bibliothek nötig: Die Seitenleiste trägt die Navigation, den doppelten Umschalter löst die Anwendung; eine Kachelreihe als Navigation nimmt die Link-Kachel dieser Runde. | geschlossen |
| 152 | Badge, Schlagwort, Verweis und Zähler in der Meta-Zeile von Kachel, Zeile und Kopf stehen in verschiedenen Höhen und Formen, weil `meta` freie Elemente nimmt (Audit A-13). | Molecule `MetaRow` mit Beschreibungen statt Elementen: `text`, `value`, `badge`, `count`, `link`, `person`, `mark`, `field`, alle in der Höhe der Chip-Familie; `meta` von Zeile, Kachel und Fluss, von `Page` und `PageHeader` und `status` von `RecordPage` und `DetailPanel` nehmen sie. | geschlossen |
| 153 | Ein Gruppenkopf zeigt das Icon der Option nicht von selbst; ein Zeichen davor braucht ein eigenes `groupLabel` (Audit A-06). | Das Zeichen des Werts steht in Tabelle, Zeilenliste und Kartenraster von selbst vor der Beschriftung: Icon oder Punkt der Option, Bild einer Person oder eines Verweises; `RowListGroup.mark`. | geschlossen |
| 154 | Eine Kachel, die woandershin führt, gibt es nur im Kartenraster; `KpiTile` kann nur filtern, `SelectableTile` nur schalten (Audit A-22). | `href` an `KpiTile` und `SelectableTile` über die Verweis-Komponente der Provider, mit Zeiger, Hover und Fokusring einer Kachel der Liste. | geschlossen |
| 155 | Die Karten einer Übersichtsseite haben keinen gemeinsamen Behälter; Titel, Aktionen, „Alle anzeigen“, Leer- und Ladezustand baut jede Karte selbst (Audit A-48). | Organism `Dashlet`: Kopf mit Titel, Zahl, Beschreibung, Meta und Aktionen als Daten, `allHref`, darunter der Inhalt, `loading`, `empty` und `flush`. | geschlossen |
| 156 | `InfoBanner.actions` nimmt ein freies Element. | `Action[]`, bis zu zwei als kleine Knöpfe mit Rahmen, der Rest im Menü. | geschlossen |

## Was nicht dazugehört

Diese Bausteine kommen, wenn eine Anwendung sie braucht.

**Vorgezogen sind zwei Dinge,** weil ohne sie gängige Masken einer Geschäftsanwendung nicht umsetzbar wären: bearbeitbare Kind-Zeilen, etwa Positionen an einem Auftrag, und die Felder für Uhrzeit und Monat.

| Baustein | Warum nicht jetzt | Was v4 dafür schon mitbringt |
| --- | --- | --- |
| `AA-04 Board` | Keine der Referenzmasken braucht es. Pulse hat ein eigenes Board, das bis dahin bleibt. | Sammlung und Gruppierung mit Summen gelten für jede Ansichtsart. |
| `AA-05 Kalender`, `AA-06 Zeitachse` | Erst ein Abwesenheitsplaner oder Phasenplan braucht sie. | Ansichtsart als Eintrag im Anzeige-Menü. |
| `ST-05 Assistent` | Erst ein Import mit Datei, Prüfung und Übernahme braucht ihn. | `FormPage` und Formularzustand. |
| Hochladen von Dateien | Die Auswahl von Dateien ist ein Feld (Lücke 38). Übertragung, Fortschritt und Ablage hängen am Server der Anwendung. | Feld zur Auswahl mit Liste und Entfernen. |
| Erweiterter Filter nach `R-28` | Keine der Referenzmasken braucht ihn. | Das Filtermodell sieht Gruppen vor. |

## Der Weg für Pulse

Die Umstellung von Pulse gehört seit dem 28.11.2026 zu diesem Vorhaben: Sie ist die Prüfung, ob die Bibliothek trägt. Sie beginnt nach dem ersten Vorab-Tag am Ende von `S-03`, läuft in einer eigenen Sitzung im Repository von Pulse auf einem Zweig und wird dort erst auf das Wort des Inhabers übernommen. Was Pulse dabei an der Bibliothek vermisst, fließt in `S-04` bis `S-06` zurück, bevor v4.0.0 erscheint. `docs/migration-v4.md` führt jede Zuordnung alt nach neu und die Abdeckung je Maske.

### Brüche

| Bruch | Betrifft in Pulse | Abhilfe |
| --- | --- | --- |
| `ListPage` ohne freie Slots `filters`, `view`, `search`, `filterActions`, `filterBelow`, `filterTint` | 13 Dateien auf sieben Routen, dazu vier Filterleisten, die ihre Slots über den Typ `ListPageProps` liefern | Jede Liste auf Felder und Sammlung umstellen, bevor Pulse auf v4 hebt |
| `FilterBar` entfällt zugunsten von `Toolbar` | eine direkte Nutzung über der Mitgliederliste am Cluster | `CollectionSection` |
| `DataTable` mit neuer Spalten-API | eine Nutzung | Spalten aus Felddefinitionen |
| Farb-Tokens als vollständige Werte nach `E-03` | 93 Stellen in 21 Dateien, darunter die Token-Dateien; ein Dutzend davon mit Transparenz; die Props `heroTint` und `tint` | Mitgeliefertes Skript, Transparenz von Hand, danach Sichtprüfung |
| Peers für Formulare | Pulse hat alle drei in passenden Versionen | nichts, solange die Bereiche aus den Festlegungen halten |
| Aktionen im Seitenkopf als Daten | 24 Dateien mit `Page` oder `ListPage` | Die bisherige Form bleibt in v4 gültig; solche Aktionen fehlen aber in der Command-Palette |
| `Button` hat ohne Angabe `type="button"` | jeder `Button` in Pulse, der ohne `type` ein Formular absendet | `type="submit"` setzen; `SaveButton` setzt es selbst |
| `AppShell` hat die Höhe des Fensters; der Hauptbereich scrollt, nicht das Dokument | jede Seite; Code, der die Scrollposition des Dokuments liest oder setzt | Bei der Umstellung prüfen: Sprungmarken, „nach oben", wiederhergestellte Scrollposition |
| Neue Lint-Regeln | Pulse spreizt die Listen der Bibliothek in eigene Blöcke und bekommt Plugin-Regeln nicht von selbst | Regeln einhängen, zunächst als Warnung, mit der Migration schärfen |

Kein Bruch: die Umsortierung der Ebenen, das neutrale Theme, die bequeme Dichte, die bestehenden Formular-Bausteine, die Übersetzungen, `Page` mit freiem Inhalt.

### Ablauf der Migration

Pulse bleibt auf v3.2.0, bis alle Listen umgestellt sind. Die Arbeit läuft auf einem Zweig gegen den Vorab-Tag.

1. Zweig anlegen, auf `v4.0.0-next.0` heben, Farb-Skript laufen lassen, neue Lint-Regeln einhängen.
2. Die Felder der Sammlungen definieren: Todos, Inbox, Signals, Garden, Missions, Tags. Datenteil für den Server, Darstellung für den Client.
3. Die Ablage der Ansichten an `user_view_prefs` anschließen und bestehende Einträge zuordnen. Die Filter auf dem Server lesen das neue Format der Adresse.
4. Die Listen umstellen. Todo und Inbox zuerst, weil dort der Aufwand liegt: fünf und zwei eigene Leisten und Umschalter, eigenes Adress-Format, gespeicherte Einstellungen. Dabei entfallen `ShortcutTabs`, beide Gruppierungs-Umschalter, `PrioFilterChip` und die eigenen Filterleisten samt ihren Tests.
5. Kacheln im Einstieg an die Sammlung binden. Die Filterzeilen bei Mails und in den Einstellungen von Hand auf `ListPage` bringen. Die Mitgliederliste am Cluster wird eine `CollectionSection`.
6. Auf v4.0.0 heben, Command-Palette und Kürzel einschalten, Lint-Regeln als Fehler schalten, Zweig übernehmen.

### Abdeckung als Abnahme

Die Bibliothek gilt nur als fertig, wenn eine Anwendung ihren Seitenaufbau vollständig aus ihr bezieht. Das Migrationsdokument führt deshalb jede Maske von Pulse mit drei Angaben: das Template, das sie trägt; die Zonen, die sie füllt; und was eigen bleibt. Eigen bleiben darf nur Fachinhalt nach `R-30`, etwa die Karte einer Mission. Steht dort Mechanik oder Seitenaufbau, fehlt der Bibliothek etwas, und es wird vor v4.0.0 ergänzt.

## Risiken

| Risiko | Gegenmittel |
| --- | --- |
| Gruppierung, feste Spalten, Virtualisierung und Zellbearbeitung zusammen sind die schwierigste Stelle der Tabelle. | Jede Kombination hat eine Story und ein Vergleichsbild. Das Beispiel Auftragsliste prüft drei davon gemeinsam. |
| Agenten liefern Breite schnell und beurteilen Feinschliff schlecht. | Beispiele an echten Masken, Vergleichsbilder, axe, ein unabhängiges Review je Scheibe und ein eigener Durchgang zum Feinschliff in `S-06`. |
| Vergleichsbilder schwanken zwischen Rechnern. | Ein Container und eine Architektur für lokal und CI, feste Schrift, festes Datum, Animationen im Test abgeschaltet. Der Ausweg steht unter „Screenshot-Vergleiche". |
| Die Felddefinition wird zu starr für Fachinhalt. | Jede Stelle erlaubt eine eigene Darstellung. Das Beispiel Aufgabenliste mit eigenen Zeilen ist der Prüffall. |
| Der Server-Betrieb wird erst spät erprobt. | Das Beispiel Ticketliste und die Liste im Starter laufen von Anfang an im Server-Betrieb. |

## Was am Ende berichtet wird

- Was am Aussehen noch nicht den Stand der Beispiele erreicht hat, mit Bild.
- Was Pulse für die Migration braucht: das Migrationsdokument, das Ergebnis des Lint-Laufs, die Reihenfolge der Seiten.
- Was eine Regel anderen vorbehält, als eine kurze Liste.
