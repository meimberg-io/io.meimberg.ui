---
validity: living
---

# Pattern-Katalog für Business-Anwendungen

Der Katalog legt fest, aus welchen Seitentypen, Zonen und Regeln eine Anwendung auf `@meimberg/ui` besteht. Er beschreibt Aufbau und Verhalten, nicht das Aussehen. Farben, Abstände und Bewegung kommen aus den Tokens.

**Zweck:** Eine Maske wird zugeordnet, nicht entworfen. Wer eine neue Liste braucht, wählt den Seitentyp und füllt dessen Zonen. Was nicht hineinpasst, wird hier als Regel entschieden und nicht in der einzelnen App.

**Abnahme:** Der Katalog gilt als ausreichend, wenn sich die Masken einer Bestandsanwendung, von Pulse, Linear und Twenty zuordnen lassen und die Ausnahmen dabei benannt und begründet sind. Attio ist als weiterer Fall an zwei Masken geprüft. Die Abgleiche liegen als Momentaufnahmen neben diesem Dokument, siehe [README](README.md); der Abgleich der Bestandsanwendung liegt nicht in diesem Repository.

## Begriffe

| Begriff | Bedeutung |
| --- | --- |
| Sammlung | Eine Menge gleichartiger Datensätze, etwa alle Tickets oder alle Aufträge. |
| Seitentyp | Der feste Grundriss einer Seite. Er bestimmt, welche Zonen es gibt. |
| Zone | Ein benannter Bereich eines Seitentyps mit festem Platz und festem Inhalt. |
| Ansichtsart | Die Darstellung einer Sammlung, etwa Tabelle oder Board. Sie wechselt, ohne dass sich Filter oder Seitentyp ändern. |
| Ansicht | Ein gespeicherter Zustand aus Filtern, Anzeige-Einstellungen und Ansichtsart. |
| Regel | Eine Festlegung, die über alle Seitentypen gilt oder den Überlauf einer Zone entscheidet. |
| Bestandsanwendung | Eine große Geschäftsanwendung, die als Prüffall diente. Sie wird hier nicht benannt. |

Kennungen sind laufende Nummern mit Typ-Präfix: `ST` für Seitentypen, `AA` für Ansichtsarten, `R` für Regeln. Eine vergebene Nummer wird nicht neu vergeben. Neue Einträge kommen ans Ende; die Tabellen unten sind nach Thema gruppiert, nicht nach Nummer.

## Ebenen

Der Katalog ergänzt Atomic Design um die oberste Ebene und um Regeln. Atomic Design sagt, wo ein Baustein liegt. Der Katalog sagt, wie sich eine Seite verhält.

| Ebene | Inhalt | Ort in `@meimberg/ui` |
| --- | --- | --- |
| Tokens | Farbe, Radius, Schatten und Schrift einer Marke; Typo-Skala, Abstände, feste Maße und Bewegung des Systems | `src/tokens` |
| Layout | Anordnung ohne Bedienung: Fläche, Stapel, Raster, Seitenbreite, Feldreihe | `src/layout` |
| Particles | Material der Atoms ohne Bedienung: Text, Überschrift, Icon, Logo, Punkt, Spinner, Tastenkappe | `src/particles` |
| Atoms | Aus Particles gebaut, ein Bedienelement oder ein Anzeigeelement | `src/atoms` |
| Molecules | Setzen Atoms zusammen, etwa ein Formularfeld | `src/molecules` |
| Organisms | Setzen Molecules zusammen und füllen eine Zone, etwa ein ganzes Formular | `src/organisms` |
| Templates | Rahmen, Seitentypen mit festen Zonen und die Zustände einer Route | `src/templates` |

**Nicht Teil des Katalogs:** Datenhaltung, Abgleich mit dem Server und sofortige Rückmeldung vor der Serverantwort. Das entscheidet die Architektur der Anwendung. Der Katalog setzt nur voraus, dass eine Änderung sofort sichtbar ist.

## Seitentyp wählen

Die Datenform entscheidet, nicht der Geschmack.

| Frage | Seitentyp |
| --- | --- |
| Zeigt die Seite viele Datensätze derselben Art, und öffnet ein Datensatz als eigene Seite oder gar nicht? | `ST-01 Liste` |
| Zeigt die Seite viele Datensätze, und soll einer angesehen werden, ohne die Liste zu verlassen? | `ST-02 Liste mit Detail` |
| Zeigt die Seite einen einzelnen Datensatz vollständig? | `ST-03 Datensatzseite` |
| Wird ein Datensatz angelegt oder in einem Zug geändert und dann gespeichert? | `ST-04 Formular` |
| Braucht die Eingabe mehrere Schritte, die aufeinander aufbauen? | `ST-05 Assistent` |
| Fasst die Seite Kennzahlen und Ausschnitte mehrerer Sammlungen zusammen? | `ST-06 Übersicht` |
| Ist der Inhalt ein Editor oder eine Zeichenfläche? | `ST-07 Arbeitsfläche` |
| Ist der Inhalt Lesetext ohne Datensatz dahinter? | `ST-08 Inhaltsseite` |

Die Fragen gelten in dieser Reihenfolge; die erste, die zutrifft, entscheidet.

**Schwelle zwischen Detail und Datensatzseite:** Das Detail aus `ST-02` genügt bis etwa sechs Felder ohne Kind-Sammlung und ohne Verlauf. Darüber öffnet der Datensatz als `ST-03`. Der Wert ist ein Startwert, angelehnt an die Form Patterns von Dynamics 365, und am ersten Pilotmodul zu prüfen.

## Rahmen der Anwendung

Der Rahmen umgibt jeden Seitentyp und gehört zu keinem.

| Zone | Inhalt | Stand in `@meimberg/ui` |
| --- | --- | --- |
| Navigation | Bereiche der Anwendung, Favoriten, Arbeitsbereichswechsel | `AppSidebar` |
| Kopfzeile | Brotkrumen links, globale Aktionen und Benutzermenü rechts | `AppShell`: `headerStart` mit `Breadcrumbs`, am Ende die Zone `headerActions` (Aktionen als Daten, als Icon-Knöpfe in der Größe der Leiste), danach `themeToggle` und `userMenu` (die Props von `UserMenu`) |
| Globale Suche | Suche über alle Sammlungen und alle Aktionen, siehe `R-24 Tastatur und Command-Palette` | `CommandPalette` in `AppShell`, `ShortcutOverview` |
| Unterrahmen | Zweite Navigationsebene für Einstellungen | `SubNavLayout` |

Einstellungen sind kein eigener Seitentyp. Sie bestehen aus dem Unterrahmen und darin aus `ST-01 Liste` oder `ST-04 Formular`.

## Seitentypen

### ST-01 Liste

Zeigt eine Sammlung. Die Zonen stehen in dieser Reihenfolge von oben nach unten.

| Zone | Inhalt | Ruhezustand | Stand in `@meimberg/ui` |
| --- | --- | --- | --- |
| Seitenkopf | Titel, Beschreibung, rechts die Anlegen-Aktion | sichtbar | `Page`, `PageHeader`; Aktionen als Daten, die Aktion mit `create` bekommt das Kürzel `C` |
| Einstieg | Kennzahlen zur Sammlung | ausgeblendet, wenn leer | `ListPage` Slot `intro` |
| Ansichtenleiste | Gespeicherte Ansichten als Tabs, mitgelieferte und eigene in je einer Segmentgruppe | sichtbar ab der zweiten Ansicht; Verwerfen und Speichern einer geänderten Ansicht stehen am Ende der Werkzeugleiste | `ViewTabs` |
| Werkzeugleiste | Drei Gruppen in fester Reihenfolge: Filter, Suche, Aktionen; das Anzeige-Menü steht auf einer Listenseite rechts in der Ansichtenleiste neben der Gruppierung | sichtbar | `Toolbar`, von `ListPage` selbst gerendert: angeheftete Filter als Schnellfilter mit Überlauf in „Weitere Filter“, `FilterMenu`, `DisplayMenu`, Suche (abschaltbar mit `search`) und `toolbarActions` |
| Filterzeile | Teil der Werkzeugleiste: aktive Filter als entfernbare Chips, soweit kein sichtbarer angehefteter Filter sie schon zeigt, dazu eine abweichende Sortierung | ausgeblendet, wenn leer | `FilterRow`, von `ListPage` unter der Werkzeugleiste gerendert |
| Inhalt | Die Sammlung in einer Ansichtsart | sichtbar | `ListPage` `content` mit einem Inhalt-Baustein je Ansichtsart: `CollectionTable`, `CollectionList`, `CollectionTiles` |
| Auswahlleiste | Anzahl der gewählten Datensätze und Sammelaktionen | nur bei Auswahl | `BulkActionBar` |
| Fuß | Anzahl, Summen, Blättern oder Nachladen | sichtbar | `ListFooter`; in der Tabelle stehen die Summen unter den Spalten |
| Seitenleiste | Auswertung der Sammlung nach Merkmalen | eingeklappt | `ListAside` mit `CollectionBreakdown`, Schalter in der Werkzeugleiste |

**Variante Auswertung:** Eine Liste mit vielen Zahlenspalten und Summen bleibt `ST-01`. Sie nutzt `AA-01 Tabelle`, siehe `R-13 Breite Tabellen`.

### ST-02 Liste mit Detail

Wie `ST-01`, dazu ein Detailbereich neben der Liste. Die Liste bleibt sichtbar und behält Auswahl, Filter und Position.

| Zone | Inhalt | Stand in `@meimberg/ui` |
| --- | --- | --- |
| Alle Zonen aus `ST-01` | unverändert | `ListDetailPage` mit den Zonen von `ListPage` |
| Detail | Der gewählte Datensatz als Seitenbereich, auf schmalen Bildschirmen als Blatt von der Seite | `DetailPanel` in `ListDetailPage`: neben der Liste, schmal oder neben zu wenig Listenbreite als Blatt; geöffneter Eintrag als `?open=` über `useUrlDetail` |

**Überlauf:** Braucht das Detail mehr als die Schwelle aus „Seitentyp wählen", öffnet es als `ST-03 Datensatzseite`. Der Detailbereich bietet dafür eine Aktion „Vollständig öffnen" (`fullHref` oder `onOpenFull`).

**Mehrfachauswahl:** Sind mehrere Datensätze gewählt, zeigt das Detail einen Hinweis und keine Felder.

**Variante Abarbeiten:** Eine Eingangsliste, deren Einträge einzeln entschieden werden, ist `ST-02` mit Aktionen am Detail, etwa Annehmen, Ablehnen, Zurückstellen. Nach der Aktion springt die Auswahl zum nächsten Eintrag (`workThrough`). Jede Aktion hat ein Kürzel.

### ST-03 Datensatzseite

Zeigt einen Datensatz vollständig.

| Zone | Inhalt | Stand in `@meimberg/ui` |
| --- | --- | --- |
| Datensatzkopf | Kennung, Titel, Status als Anzeige, Aktionen, Blättern im Listenkontext | `RecordPage` mit `identifier`, `title`, `status` (Beschreibungen einer `MetaRow`), `actions` als Daten, `paging` und `back`; mit `titleField` ist der Titel ein Feld |
| Kennzahlen | Wenige berechnete Werte zum Datensatz, nur wenn er selbst etwas zusammenfasst | `RecordPage` `kpis` als Daten (`label`, `value`, `of`, `progress`, `tone`, `hint`, `trend`, `delta`): mit `framedHeader` als Streifen im Kopf, sonst als `KpiTile`-Kacheln |
| Hauptbereich | Inhalt in Abschnitten, etwa Beschreibung, Felder nach Thema, Kind-Sammlungen, optional in Bereichen unter Überschriften | `RecordPage` `sections`: Felder als `RecordFields`, eigener Inhalt, Kind-Sammlung als `CollectionSection` oder `RecordRows`, angeheftete Aktion als `ActionInputForm`; `areas` gruppiert sie in Reihen oder Spalten; Tabs ab dem achten Abschnitt, mit Bereichen ab dem achten Bereich |
| Eigenschaftenspalte | Kurze Felder, die den Datensatz einordnen: Status, Zuständige, Termine, Verknüpfungen | `RecordPage` `properties`, schmal unter dem Hauptbereich |
| Verlauf | Mitteilungen und Änderungen in zeitlicher Folge | `RecordPage` Abschnitt mit `history` (die Angaben von `RecordHistory`) |

**Überlauf:** Bis sieben Abschnitte stehen untereinander. Ab dem achten werden sie in Tabs gruppiert, siehe `R-16 Abschnitte der Datensatzseite`.

### ST-04 Formular

Legt einen Datensatz an oder ändert ihn in einem Zug.

| Form | Wann | Stand in `@meimberg/ui` |
| --- | --- | --- |
| Dialog | Wenige Felder, kein Seitenwechsel nötig | `FormDialog` mit `form` aus `useRecordForm`, Felder als `RecordFields`; ohne `form` gesteuert mit `FormSection`, `FormRow`, `FormField`, `FormActions` |
| Seite | Viele Felder, Kind-Zeilen wie Positionen, oder ein Vorgang, der Zeit braucht | `FormPage` mit Abschnitten, Kind-Zeilen als `RecordRows` |

**Speichern:** Ein Formular speichert ausdrücklich, siehe `R-17 Speichern`. Ungespeicherte Änderungen werden beim Verlassen abgefragt. `FormPage` und `FormDialog` bringen Fehlerübersicht (`FormErrorSummary`), Fuß mit Speichern und Abbrechen und die Abfrage selbst mit.

**Variante Sofort anlegen:** Hat ein Datensatz keine Pflichtfelder außer dem Titel, wird er ohne Formular angelegt und öffnet als Detail oder als `ST-03 Datensatzseite`. Die weitere Eingabe folgt dann den Regeln der Datensatzseite.

### ST-05 Assistent

Führt in Schritten durch eine Eingabe, deren spätere Schritte von früheren abhängen. Zonen: Schrittfolge, Schrittinhalt, Fuß mit Zurück und Weiter. In `@meimberg/ui` fehlt er. Er wird erst entwickelt, wenn ein Modul ihn verlangt; Kandidaten sind Importe mit Datei, Prüfung und Übernahme.

### ST-06 Übersicht

Fasst Kennzahlen und Ausschnitte zusammen.

| Zone | Inhalt | Stand in `@meimberg/ui` |
| --- | --- | --- |
| Seitenkopf | Titel, Zeitraum oder Kontext | `Page` |
| Kennzahlen | Kacheln mit Wert und Vergleich, auf Wunsch als Verweis in ihre Liste | `KpiTile`, `KpiTile href` |
| Karten | Ausschnitte von Sammlungen, Diagramme | `Dashlet` mit `RowList`, `Donut`, `Sparkline` |

**Verweis auf die Liste:** Eine Karte zeigt einen Ausschnitt und verlinkt auf die Liste mit demselben Filter (`Dashlet allHref`). Sie ersetzt die Liste nicht.

### ST-07 Arbeitsfläche

Erklärte Ausnahme für Editoren, Zeichenflächen, Regel-Baukästen und Auswertungen mit frei wählbaren Achsen. Der Rahmen und ein Seitenkopf sind fest, der Inhalt ist frei. Jede Nutzung wird im Abgleich der Anwendung einzeln genannt. So bleibt sichtbar, wie viel einer Anwendung außerhalb des Katalogs liegt. In `@meimberg/ui` ist eine Arbeitsfläche eine `Page` mit eigenen Bereichen; eigene Tasten meldet sie mit `useShortcuts` an.

### ST-08 Inhaltsseite

Zeigt Lesetext: Hilfe, Neuigkeiten, rechtliche Hinweise, Dokumente. Zonen: Seitenkopf, Text in Lesebreite, bei langen Texten ein Inhaltsverzeichnis am Rand. In `@meimberg/ui` deckt `Page` mit `MarkdownRenderer` aus `@meimberg/ui/atoms/markdown-renderer` das ab; ein Inhaltsverzeichnis am Rand fehlt.

## Ansichtsarten

Eine Sammlung hat eine oder mehrere Ansichtsarten. Der Wechsel steht in der Gruppe Anzeige der Werkzeugleiste. Filter, Suche und Auswahl bleiben beim Wechsel erhalten.

| Kennung | Ansichtsart | Wann | Stand in `@meimberg/ui` |
| --- | --- | --- | --- |
| `AA-01` | Tabelle | Viele Felder je Datensatz, Vergleich über Spalten, Summen | `CollectionTable` an der Sammlung, darunter `DataTable` mit Sortierung, Auswahl, Gruppierung mit Summen, festen Spalten, Zellbearbeitung und Virtualisierung |
| `AA-02` | Zeilenliste | Ein Titel und wenige Merkmale je Datensatz | `CollectionList`; die Zeile beschreibt die Anwendung als `RowParts` mit `renderRow`, die Liste gibt Form und Abstand vor. `RowList` zeigt Zeilen ohne Sammlung, etwa in einem `Dashlet` |
| `AA-03` | Kartenraster | Bild oder Vorschau zählt mehr als Vergleich | `CollectionTiles`; die Kachel beschreibt die Anwendung als `TileParts` mit `renderTile` (Kopf mit Titel, Meta und Menü, darunter Inhalt und Fuß); mit `layout="flow"` brechen kleine Einträge wie Wörter um. `SelectableTile` als einzelne wählbare Kachel |
| `AA-04` | Board | Datensätze wandern durch Zustände | fehlt |
| `AA-05` | Kalender | Datensätze haben einen Termin | fehlt |
| `AA-06` | Zeitachse | Datensätze haben Beginn und Ende | fehlt |

## Regeln

### Filter und Ansichten

| Kennung | Regel | Beleg |
| --- | --- | --- |
| `R-01` | **Vier Dinge getrennt.** Ansicht, Filter, Anzeige und Aktion haben je einen eigenen Ort. Die Ansicht steht in der Ansichtenleiste, die anderen drei in getrennten Gruppen der Werkzeugleiste. | Die Bestandsanwendung mischt alle vier in einem Panel; Linear trennt sie. |
| `R-02` | **Eine Filterleiste je Sammlung.** Alle Filter und die Suche gehören zur Werkzeugleiste und haben nur dort ihren Zustand. Die Filterzeile zeigt, was gesetzt ist. Kacheln nach `R-06` und der Dialog nach `R-28` setzen Filter dieser Leiste und führen keine eigenen. | Fiori Filter Bar; Pulse hat auf Todo und Inbox mehrere Filterorte. |
| `R-03` | **Überlauf der Filter.** Sichtbar sind die angehefteten Filter der Ansicht als Schnellfilter, ohne Auswahl des Operators und alle in einer Form. Sie bleiben in einer Zeile mit Filter-Knopf, Anzeige, Suchfeld und Aktionen, auch in Gruppen (`E-12`); was nicht passt, rückt vom Ende her in ein Menü „Weitere Filter“, das zeigt, wie viele seiner Bedingungen gesetzt sind. Ein Ja-Nein-Feld erscheint als ein Schalter. Weitere Filter und die Operatoren kommen über „Filter hinzufügen" und erscheinen in der Filterzeile. | Die Ticketliste der Bestandsanwendung bricht in zwei Zeilen um; Fiori „Filter anpassen". In `@meimberg/ui` seit `S-07` nach `E-08`: `Toolbar`, angeheftete Filter als Vorgabe an der Sammlung (`pinnedFilters`). |
| `R-04` | **Abhängige Filter.** Ein Filter, der von einem anderen abhängt, steht in derselben Leiste. Er ist gesperrt, bis der andere gesetzt ist, und schränkt dann nur seine Werteliste ein. Ändert sich der andere, gilt `R-27 Abhängige Felder` sinngemäß. | Pulse Garden: Status erscheint erst nach der Stage. |
| `R-05` | **Mehrfachwerte.** Jeder Auswahlfilter nimmt mehrere Werte. Ein Zusatzknopf für einen zweiten Wert entfällt. | Die Bestandsanwendung hat „+" neben fast jedem Filter. |
| `R-06` | **Kennzahl als Filter.** Eine Kachel im Einstieg darf filtern. Sie setzt dann einen Filter der Werkzeugleiste und erscheint in der Filterzeile. Einen eigenen Filterzustand hat sie nicht. | Pulse `ContextCardsStrip` und `InboxStatsBar`. |
| `R-07` | **Gespeicherte Ansicht.** Eine Ansicht speichert Filter, Anzeige-Einstellungen und Ansichtsart gemeinsam. Weicht der aktuelle Zustand ab, zeigt die Ansichtenleiste das an und bietet Speichern an. | „Report" in der Bestandsanwendung; Fiori Variant Management; Linear View-Tabs. |
| `R-08` | **Voreinstellungen sind Ansichten.** Mitgelieferte Schnellzugriffe sind schreibgeschützte Ansichten und kein dritter Mechanismus. | Pulse `ShortcutTabs`. |
| `R-09` | **Sortierung ist Anzeige, Gruppierung steht sichtbar.** Die Sortierung wird im Anzeige-Menü eingestellt, nicht bei den Filtern und nicht im Einstieg; weicht sie von der der Ansicht ab, zeigt der Sekundärbereich der Filterleiste sie als Chip. Die Gruppierung steht als Segmentgruppe rechts über der Filterleiste, gegenüber den Ansichten, und das Anzeige-Menü gleich daneben (`E-12`). | Pulse hat Sortierung im Filter-Slot; Attio und Twenty zeigen die Sortierung als Chip; die Gruppierung im alten Pulse als Umschalter mit Symbolen. |
| `R-28` | **Erweiterter Filter.** Bedingungen mit UND und ODER in Gruppen werden in einem eigenen Dialog zusammengestellt und erscheinen in der Filterzeile als ein Chip. | Twenty „advanced rules"; Linear „Advanced filter". |
| `R-29` | **Zustand in der Adresse.** Ansicht, Filter und Suche stehen in der Adresse der Seite. Ein Link öffnet dieselbe Liste im selben Zustand. | Linear; Pulse hält Filter teils in der Adresse, teils je Benutzer gespeichert. |

### Sammlung und Tabelle

| Kennung | Regel | Beleg |
| --- | --- | --- |
| `R-10` | **Gruppierung mit Summen.** Gruppiert wird auf einer Ebene. Eine gruppierte Sammlung zeigt je Gruppe Kopf, Anzahl und bei Zahlenfeldern eine Summe. Das gilt in jeder Ansichtsart, im Board je Spalte. In der Tabelle steht der Spaltenkopf einmal und bleibt beim Scrollen stehen. | Bestandsanwendung: Ticketliste nach Deadline, Auftragsliste nach Auftragsart; Attio „Add calculation" je Board-Spalte. |
| `R-11` | **Auswahl und Sammelaktionen.** Die Auswahl sitzt an der Zeile und im Kopf. Sobald etwas gewählt ist, erscheint die Auswahlleiste mit den Aktionen; „Auswahl aufheben" ist immer dabei. | PatternFly Bulk Selection; Pulse Cluster-Board. |
| `R-12` | **Zeilenaktionen.** Eine Zeile zeigt höchstens eine Aktion direkt, weitere im Menü. Sprünge zu verknüpften Sammlungen stehen im selben Menü. | Die Auftragsliste der Bestandsanwendung zeigt fünf Icons je Zeile. |
| `R-13` | **Breite Tabellen.** Die erste Spalte mit Kennung und Titel bleibt stehen, der Rest scrollt innerhalb der Tabelle. Welche Spalten sichtbar sind, legt das Anzeige-Menü fest. | Auftragsliste der Bestandsanwendung; dort auch „Spalten" im Filterpanel. |
| `R-14` | **Zahlen und Einheiten.** Dauer, Währung und Prozent haben je ein festes Format und stehen rechtsbündig. Eine Färbung nach Schwellen nutzt die Töne des Design-Systems. | Auftragsliste der Bestandsanwendung: Stunden, Euro, Quoten in Rot und Grün. |
| `R-31` | **Bearbeiten in der Zelle.** In `AA-01 Tabelle` ist eine Zelle direkt bearbeitbar, wenn der Datensatz je Feld speichert, siehe `R-17 Speichern`. Felder mit Abhängigkeiten oder Pflichtprüfung über mehrere Felder öffnen stattdessen das Detail. | Twenty bearbeitet in der Tabellenzelle; die Bestandsanwendung bearbeitet nur in der Maske. |
| `R-15` | **Blättern im Listenkontext.** Wer aus einer Liste einen Datensatz öffnet, kann zum vorigen und nächsten wechseln und sieht die Position. Zurück führt in die Liste mit unverändertem Zustand. | Linear „6 / 49". In `@meimberg/ui`: `recordPaging` mit `orderRows` für die Reihenfolge der Liste, `paging` und `back` an `RecordPage`, J und K blättern. |

### Datensatz und Formular

| Kennung | Regel | Beleg |
| --- | --- | --- |
| `R-16` | **Abschnitte der Datensatzseite.** Felder stehen in benannten Abschnitten. Kurze, einordnende Felder gehören in die Eigenschaftenspalte, alles andere in den Hauptbereich. Bis sieben Abschnitte stehen untereinander, ab dem achten werden sie in Tabs gruppiert. | Das Ticket der Bestandsanwendung hat sieben Panels; Linear hat eine Eigenschaftenspalte. In `@meimberg/ui`: `RecordPage` mit `sections` und `properties`; die Tabs rechnet `recordSectionLayout`. |
| `R-17` | **Speichern.** Ein Datensatz speichert auf eine von zwei Arten: je Feld sofort, mit Fehler am Feld, oder ausdrücklich als Ganzes, mit Speichern und Verwerfen. Die Art gehört zum Datensatz und nicht zum Seitentyp. Ausdrücklich speichert ein Datensatz, dessen Server je Speichern eine Version oder einen Historieneintrag schreibt oder mehrere Felder gemeinsam prüft. Die Datensatzseite kann beides, das Detail aus `ST-02` speichert wie die Datensatzseite desselben Datensatzes, das Formular speichert immer ausdrücklich. Eine Seite mischt beides nicht. Ungespeicherte Änderungen werden beim Verlassen abgefragt. | Linear speichert je Eigenschaft; die Bestandsanwendung speichert den ganzen Datensatz und schreibt dabei Version und Historie. In `@meimberg/ui`: `useRecordForm` mit `save.mode` `field` oder `explicit`; ausdrücklich mit `SaveBar` und `FormErrorSummary`, die Abfrage beim Verlassen über `Form`. |
| `R-18` | **Aktion mit Eingabe.** Ein Vorgang am Datensatz, der Eingaben braucht, öffnet ein kleines Formular aus dem Datensatzkopf. Wird er ständig gebraucht, darf er als Abschnitt angeheftet sein. | Bestandsanwendung: „Workflow" mit Mitteilung und „Buchen". In `@meimberg/ui`: `Action.input` mit `actionInput`, geöffnet als `ActionInputDialog` von jeder Stelle, die Aktionen zeigt, angeheftet als `ActionInputForm`. |
| `R-19` | **Feld mit Schnellaktionen.** Ein Feld hat einen festen Platz für höchstens drei Aktionen rechts neben dem Feld, nie in dessen Rahmen, weitere im Menü. | Bestandsanwendung: Deadline mit drei Icons, Release und Auftragsposition mit je einem. In `@meimberg/ui`: `FieldPlacement.actions` lässt höchstens drei zu, mitgeliefert `clear`, `now`, `tomorrow` und `me`, ein `FieldAction` mit `pressed` ist ein Umschalter, weitere in `menuActions`. |
| `R-20` | **Kind-Sammlungen.** Eine verknüpfte Sammlung erscheint als Abschnitt mit einer verkleinerten `ST-01 Liste` ohne Ansichtenleiste und Einstieg; eine Werkzeugleiste hat sie nur, wenn sie gefiltert werden muss. Gehören die Zeilen zum Datensatz selbst, etwa Positionen eines Auftrags, sind sie in der Tabelle bearbeitbar und speichern wie ihr Datensatz nach `R-17`: je Zeile sofort oder mit dem Datensatz. | Die Bestandsanwendung bettet in etwa 25 Masken Unterlisten ein, etwa Positionen im Auftrag. In `@meimberg/ui`: `CollectionSection` für verknüpfte Sammlungen, `RecordRows` für eigene Zeilen mit Summen im Fuß, in beiden Speicherweisen. |
| `R-27` | **Abhängige Felder.** Ein Feld, dessen Werte von einem anderen abhängen, ist gesperrt, bis das andere gesetzt ist. Ändert sich das andere, wird der Wert geprüft und bei Ungültigkeit geleert, mit Hinweis am Feld. | Die Bestandsanwendung lädt Felder und Panels bei Änderung neu. In `@meimberg/ui`: `dependsOn` mit `optionsFor` und `isValidFor` an der Felddefinition, Hinweis am geleerten Feld; `resolveDependentChange` rechnet dasselbe ohne React. |

### Querschnitt

| Kennung | Regel | Beleg |
| --- | --- | --- |
| `R-21` | **Ruhezustand.** Jede Zone mit wahlfreiem Inhalt hat einen Zustand für „nichts zu zeigen" und ist dann ausgeblendet oder eingeklappt. Seitenkopf, Werkzeugleiste, Inhalt und Fuß bleiben stehen; ein leerer Inhalt folgt `R-25 Leer, Laden, Fehler`. Sichtbar ist, was die Ansicht anheftet. | Linear zeigt kein Filterpanel, solange kein Filter gesetzt ist. |
| `R-22` | **Feste Maße.** Es gibt eine Stufe und keine Umschaltung der Dichte: Feld und Zeile 40 px, Tabellenkopf 48 px, Zellen mit 16 px Rand. Der Rahmen der Liste (Ansichtenleiste, Werkzeugleiste, Fuß, Auswahlleiste, Seitenleiste) hat in jeder Liste dieselben Abstände. | Eine Umschaltung zwischen bequem und dicht änderte in Pulse kaum etwas und ließ die Werkzeugleisten zweier Listen verschieden aussehen. |
| `R-23` | **Meldungen.** Das Ergebnis einer Aktion erscheint als vergängliche Meldung. Ein Zustand der Seite steht als Banner an einem festen Platz unter dem Seitenkopf oder Datensatzkopf. Meldungen stapeln sich nicht dauerhaft über dem Inhalt. | Die Bestandsanwendung zeigt zwei Banner über der Ticketliste. |
| `R-24` | **Tastatur und Command-Palette.** Jede Hauptaktion eines Seitentyps hat ein Kürzel; die Kürzel stehen in der Tabelle unter den Regeln. Die Command-Palette kennt jede Navigation und jede Aktion der aktuellen Seite und der aktuellen Auswahl und sucht über die Datensätze aller Sammlungen. Zeilenmenü, Kontextmenü und Command-Palette zeigen dieselben Aktionen. Eine Taste gehört der Seite vorne; ein Dialog davor behält seine Tasten. | Linear, Twenty, Attio; in Pulse fehlt beides. In `@meimberg/ui`: `CommandPalette` und `ShortcutOverview` in `AppShell`, die Seitentypen melden ihre Kürzel selbst an. |
| `R-25` | **Leer, Laden, Fehler.** Jede Zone mit Daten hat diese drei Zustände in einheitlicher Form. | In `@meimberg/ui` an die Zonen gebunden: Die Inhalt-Bausteine einer Sammlung zeigen Laden, Fehler mit erneutem Versuch und Leer aus `loading` und `error` der Sammlung, Leer unterschieden in „nichts da“ (`emptyAll`) und „nichts passt“ (`empty`); `Dashlet` mit `loading` und `empty`, `RecordHistory` mit eigenem Leer- und Ladezustand. Bevor eine Sammlung da ist, steht `ListPageSkeleton`. Für eine ganze Route stehen `RouteErrorState`, `NotFoundState` und `NoAccessState` in einer Form, im Rahmen oder als einzelne Karte (`SingleCardPage`). |
| `R-26` | **Schmale Bildschirme.** Die Tabelle wird zur Kartenliste, die Werkzeugleiste zu einem Blatt, die Eigenschaftenspalte rutscht unter den Hauptbereich. | In `@meimberg/ui` alle drei: `DataTable` als Kartenliste, `Toolbar` als Suche und ein Knopf zu einem Blatt mit Filtern und Anzeige, `RecordPage` mit der Eigenschaftenspalte unter dem Hauptbereich. Der Server rendert Tabelle und Werkzeugleiste in beiden Formen, CSS zeigt die passende. |
| `R-30` | **Eigene Bausteine der Anwendung.** Fachinhalt gehört in die Anwendung: wie eine Karte, eine Kachel oder ein Fortschritt aussieht. Mechanik gehört in die Bibliothek: filtern, gruppieren, auswählen, Ansichten speichern. Ein eigener Baustein besteht aus Atoms und Molecules der Bibliothek, füllt eine Zone und verändert sie nicht. Braucht eine zweite Anwendung ihn genauso, wandert er in die Bibliothek. | Pulse hat eigene Karten für Missions und Kontexte, aber auch zwei eigene Gruppierungs-Umschalter und eigene Ansichten-Tabs. |

### Kürzel der Seitentypen

Festgehalten mit `S-05`. Eine Anwendung vergibt keines davon selbst; eigene Aktionen tragen andere Tasten.

| Aktion | Kürzel | Seitentypen |
| --- | --- | --- |
| Command-Palette | Cmd+K oder Strg+K | alle, im Rahmen |
| Übersicht der Kürzel | `?` | alle, im Rahmen |
| Suche fokussieren | `/` | `ST-01`, `ST-02` |
| Filter hinzufügen | `F` | `ST-01`, `ST-02` |
| Anlegen | `C` | jeder Seitenkopf mit einer Aktion zum Anlegen |
| Zeile vor und zurück, auch Blättern auf der Datensatzseite | `J` und `K` | `ST-01`, `ST-02`, `ST-03` |
| Zeile auswählen | `X` | `ST-01`, `ST-02` mit Sammelaktionen |
| Öffnen, vollständig öffnen | Eingabe, Cmd+Eingabe | `ST-01`, `ST-02` |
| Zurück zur Liste, Detail schließen | Escape | `ST-02`, `ST-03`, Dialoge |
| Formular speichern | Cmd+S | `ST-02`, `ST-03`, `ST-04` beim ausdrücklichen Speichern |
| Formular absenden, Mitteilung senden | Cmd+Eingabe | Dialog und Formular, die es einschalten (`submitShortcut`); Eingabe im Verlauf der Datensatzseite |
| Position nach oben und unten verschieben | Alt+Pfeil hoch, Alt+Pfeil runter | bearbeitbare Kind-Zeilen (`RecordRows`) |
| Seitenleiste ein- und ausklappen | Cmd+B | alle, im Rahmen; nicht beim Tippen |

Cmd steht auf anderen Systemen für Strg. Eine Taste ohne Cmd, Strg oder Alt gilt nicht, solange der Fokus in einem Textfeld, einer Auswahlliste oder einem Menü steht.

## Wie der Katalog durchgesetzt wird

- **Slots statt freier Kinder.** Ein Seitentyp ist eine Komponente mit festen Zonen. `ListPage`, `ListDetailPage`, `RecordPage` und `FormPage` arbeiten so; `Page` behält freien Inhalt für Übersicht und Inhaltsseite.
- **Beschreibungen statt freier Elemente.** Leisten, Reihen und Kacheln nehmen Felder, Aktionen und Optionen als Daten und geben jedem Eintrag Größe, Form und Abstand vor (`E-08` im [Konzept](../v4-konzept.md#e-08-der-behälter-bestimmt-die-form-seiner-einträge)).
- **Lint-Regeln.** Was eine Regel verbietet, meldet `@meimberg/ui/eslint`, etwa freie Slots an einer Listenseite, eine Sammlung ohne Liste oder eigene Knöpfe in einer Zone, die Aktionen nimmt.
- **Ausnahmen sind sichtbar.** Eine Maske, die keinen Seitentyp trifft, nutzt `ST-07 Arbeitsfläche` und steht im Abgleich der Anwendung.

## Quellen

Die Methode folgt veröffentlichten Regelwerken. Übernommen sind die Ideen, nicht Texte oder Aussehen.

- [SAP Fiori: List Report](https://www.sap.com/design-system/fiori-design-web/v1-148/page-types/floorplans/list-report-floorplan-sap-fiori-element/usage), [Filter Bar](https://www.sap.com/design-system/fiori-design-web/v1-148/ui-elements/filter-bar/usage), [Variant Management](https://www.sap.com/design-system/fiori-design-web/v1-139/ui-elements/variant-management/usage)
- [Dynamics 365 Finance & Operations: Form styles and patterns](https://learn.microsoft.com/en-ca/dynamics365/fin-ops-core/dev-itpro/user-interface/form-styles-patterns)
- [PatternFly: Filters](https://www.patternfly.org/patterns/filters/design-guidelines), [Bulk selection](https://www.patternfly.org/patterns/bulk-selection/), [Primary-detail](https://www.patternfly.org/patterns/primary-detail/design-guidelines)
