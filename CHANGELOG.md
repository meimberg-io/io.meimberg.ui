# @meimberg/ui

## 9.7.1

### Patch Changes

- 4f57438: Die Bibliothek erscheint als Paket `@meimberg-io/ui` auf GitHub Packages. Eine Anwendung trägt `"@meimberg/ui": "npm:@meimberg-io/ui@X.Y.Z"` statt des Git-Tags ein; Importe bleiben unverändert.

## 9.7.0

### Minor Changes

- ee4ae0b: Filter: Ein Ja/Nein-Feld mit `filterAs: 'icon'` steht in der Werkzeugleiste als Schalter, der nur das Icon des Feldes zeigt. Die Beschriftung des Feldes ist sein Tooltip und sein zugänglicher Name.

## 9.6.0

### Minor Changes

- 7f8aacb: Zeilen einer Liste: In einer breiten Zeile stehen Meta-Einträge ohne feste Breite (`width`), etwa Schlagwörter, jetzt vor allen Spalten, auch vor der Fälligkeit. Fälligkeit, Einträge mit `width` und die Kachel des Kontexts stehen damit in jeder Zeile an derselben Stelle, egal wie viele Schlagwörter ein Eintrag trägt. In einer schmalen Zeile bleibt die Reihenfolge wie bisher.

## 9.5.3

### Patch Changes

- 7c7a967: `TagPicker`: Bringt ein Schlagwort eine eigene Farbe mit (`color` der Option), steht sie in der Auswahl als Punkt vor dem Namen, wie bisher schon in den Filtern.

  Die Umrandung eines gewählten Schlagworts wird am oberen Rand der Liste nicht mehr abgeschnitten.

## 9.5.2

### Patch Changes

- 93b5705: `Dashlet`: Auf schmalen Karten, etwa auf dem Handy, rücken die Aktionen im Kopf unter den Titel, sobald neben ihnen weniger als 160 px für ihn bleiben. Bisher brach der Titel neben den Knöpfen Wort für Wort um.

## 9.5.1

### Patch Changes

- ea173ff: `useUrlDetail` übergibt die Adresse jetzt wirklich an den Router von Next:

  - **`?open=` bleibt nach einem `refresh()` stehen:** Der Hook gab der History den Zustand des Routers mit, und Next übersah die Änderung deshalb. Nach einem Speichern mit `refresh()` sprang die Adresse auf einen früheren Eintrag zurück. Öffnen und Schließen lösen weiterhin keine Server-Anfrage aus.
  - **Zurück und Vorwärts mit `history: 'push'`:** Der zuletzt gewählte Eintrag galt wieder, sobald die Adresse zu ihrem Stand vor der Wahl zurückkehrte. Jetzt gilt dann allein die Adresse.

  Eine App, die die Adresse selbst mit `history.replaceState(null, …)` nachgereicht hat, kann das entfernen.

## 9.5.0

### Minor Changes

- cf053f0: Das Detail neben der Liste öffnet ohne Ruckeln und ohne Wartezeit:

  - **Nur das Detail bewegt sich:** Der Detailbereich von `ListDetailPage` animiert nicht mehr seine Breite; dabei wurde in jedem Bild das Layout der ganzen Seite neu berechnet. Das Layout ändert sich jetzt einmal, das Detail fährt per Transform herein, die Liste nimmt ihre Spalten sofort ein. Beim Schließen fährt das Detail hinaus, erst dann ändert sich das Layout; bis dahin gilt die Liste als „neben dem Detail“ (`besideOpen`). Das Gleiten der Kacheln an neue Plätze entfällt.
  - **Kein Server-Durchlauf beim Öffnen:** `useUrlDetail` schreibt die Adresse über die History des Browsers, die Next in seinen Router übernimmt. Bisher war jedes Öffnen eine Navigation, bei der die Seite auf dem Server neu gerendert und an den Client geschickt wurde. Nur solange eine Änderung der Sammlung noch unterwegs ist, geht es weiter über den Router.
  - **Kacheln halten ihre Breite ohne eigene Mechanik:** Die Liste meldet, wie breit ihre Kacheln ohne Detail sind, und zwar nur, wenn sich ihre Breite ändert. Der Detailbereich nimmt die Breite, die der Liste ganze Spalten lässt, damit behalten die Kacheln ihre Breite von selbst. Entfallen ist `CollectionTiles tileWidth`, das erst seit 9.4.0 bestand.
  - **`Grid stretch={false}`** verteilt die Spalten nicht mehr über die Zeile, sie stehen am Zeilenanfang. So rückt keine Kachel, solange sich die Breite ändert.

## 9.4.0

### Minor Changes

- 71a50a0: Bewegung, Teil 2:

  - **`Reflow`, `ReflowItem`, `AutoHeight`, `Collapse`** (Layout): Einträge, die weich kommen, gehen und nachrücken; ein Block, dessen Höhe seinem Inhalt folgt, sodass was darunter steht mitrückt; ein Block, der weich auf- und zuklappt, etwa die Unterordner eines Ordners.
  - **`SegmentedControl`:** Der Thumb gleitet mit Motion statt per CSS-Übergang und gleitet damit auch beim Wechsel des Themes, der alle Übergänge kurz abschaltet. `ThemeToggle` gleitet beim Laden nicht von „System“ auf die Einstellung.
  - **Detail:** Der Wechsel zu einem anderen Eintrag blendet nicht mehr über; der Kopf wechselt ruhig an Ort und Stelle.
  - **Einträge einer neuen Menge** blenden nacheinander an ihrem Platz ein, statt von unten aufzusteigen.
  - **`AppShell`:** Der Hauptbereich hält den Platz der Scrollleiste frei, die Seite rückt nicht seitwärts, wenn sie erscheint oder geht.
  - **Chip:** Das Zahlenfach reicht bis an den Rand, ohne helle Lücke davor.
  - **`motion-reveal`** (neues Utility, Token `--motion-duration-reveal`): Ein Bild, das angekommen ist, blendet gleichmäßig aus seinem Platzhalter auf, nicht mit dem schnellen Start von `ease-out`.
  - **`skeleton-shimmer`:** Platzhalter pulsieren ruhig und gleichmäßig in ihrer Farbe, statt dass ein Licht über sie läuft. Der Lichtlauf über vielen Platzhaltern wirkte wie Flimmern.
  - **`ListPageSkeleton`:** `facets` stellt die Facettenspalte daneben, so wie `ListPage` sie zeigt. `tile` setzt den Platzhalter für Kacheln mit eigener Form.
  - **`ListDetailPage`:** Der Detailbereich wächst mit der Bewegung, die Liste wird dabei gleichmäßig schmaler, und sein Inhalt fährt von rechts herein. Kacheln daneben gleiten an ihre neuen Plätze, sobald die Breite sie dorthin schiebt (FLIP).
  - **Kachelbreite halten:** `CollectionTiles tileWidth="hold"`: Die Kacheln füllen die Zeile. Geht daneben ein Detailbereich auf, behalten sie die Breite, die sie in diesem Moment hatten, und sortieren sich nur um, ohne ihre Größe zu ändern (darunter `Grid stretch={false}`). Sobald der Bereich zu ist und die Liste ihre Breite zurück hat, füllen sie die Zeile wieder.
  - **Detailbreite passend zu den Kacheln:** Neben Kacheln mit `tileWidth="hold"` nimmt der Detailbereich von `ListDetailPage` die Breite, die der Liste ganze Spalten mit ihrem gewohnten Abstand lässt. Die Abstände bleiben so gleich wie ohne Detail. Gewählt wird die Spaltenzahl, deren Detailbreite am nächsten am Goldenen Schnitt liegt. Dafür darf der Bereich auch über 560 px wachsen.
  - **`useUrlDetail`:** Der gewählte Eintrag gilt sofort, nicht erst wenn der Router die neue Adresse vom Server gerendert hat. Markierung und Detail erscheinen ohne Wartezeit. Sobald die Adresse nachzieht, gilt wieder sie.
  - **`SortOption.icon`:** Eine Sortierung kann ein Icon tragen. Es steht im Auslöser und im Menü, unter `sm` steht es allein, sodass die Leiste über der Liste auf dem Telefon in eine Zeile passt.
  - **Tap-Fläche (`tap-area`):** Buttons, Icon-Buttons und Chips wachsen auf Touch-Geräten nicht mehr sichtbar auf 44 px. Ein unsichtbares Pseudo-Element gibt ihnen die Trefferfläche. In einem Chip, der selbst kein Button ist, bekommen seine Buttons diese Fläche.
  - **`Grid` mit `stretch={false}`:** Ab `lg` haben die Spalten die feste Breite und verteilen sich über die Zeile. Der Rest vergrößert die Abstände, die Reihe ist an beiden Enden bündig. Darunter teilen sich die Spalten die Breite, sodass auf dem Telefon keine Lücke neben der einen Spalte bleibt.
  - **Filter-Chips in der Form `values`** (`FilterRow chipForm`, `Toolbar filterChips`, `ListPage filterChips`): ein Chip pro gewähltem Wert. Er zeigt das Icon oder den Punkt des Werts, sonst das Icon des Felds, und den Wert allein. Das Feld steht nur für Screenreader. Das Kreuz entfernt nur diesen Wert. Andere Bedingungen zeigen das Icon des Felds statt seines Namens.
  - **`FieldOption.color`:** eine Farbe aus den Daten, z. B. die eines Tags im Quellsystem. Ein Punkt in ihr steht überall dort, wo die Option ihre Markierung zeigt.
  - **`Toolbar`, schmale Form:** Auf dem Telefon stehen die Elemente der Zeile 8 px statt 12 px auseinander, damit die Suche mehr Platz hat.

## 9.3.1

### Patch Changes

- 73cc876: Kachel: Unter dem Zeiger hebt sie sich nicht mehr an, sie bekommt nur noch den Schatten des Schwebenden (`motion-lift`).

## 9.3.0

### Minor Changes

- bda6abc: Mikroanimationen, gebaut auf Motion und den Bewegungs-Tokens, bei `prefers-reduced-motion` ohne Bewegung:

  - **Detail:** Der Bereich neben der Liste öffnet sich aus der Breite null auf seine eigene und schließt sich zurück; die Liste macht dabei Platz. Ein anderer Eintrag blendet weich ein.
  - **Einträge:** Kacheln, Zeilen und Fluss-Einträge einer neuen Menge (andere Ansicht, anderer Filter) steigen nacheinander auf, je 24 ms versetzt, höchstens bis zum zwölften. Was nachgeladen oder hineingescrollt wird, erscheint ohne Effekt. Kacheln heben sich unter dem Zeiger um 2 px und werfen den Schatten des Schwebenden (`motion-lift`).
  - **Filter-Chips:** Chips kommen und gehen mit Blende und leichter Skalierung, die Nachbarn und „Alle entfernen“ rücken nach.
  - **Zahlen:** `Count` rollt eine neue Zahl herein, von unten, wenn sie wächst, von oben, wenn sie sinkt; die erste Zahl steht einfach da.

  Die Regeln in `tokens/motion.css` nennen jetzt die Breite einer Tafel als bewegte Größe und erlauben das versetzte Erscheinen einer neuen Menge. `@meimberg/ui/testing/setup` schaltet die Animationen in Tests ab; ein Element, das geht, verschwindet dort einen Frame später, ein Test wartet darauf mit `waitFor`.

## 9.2.1

### Patch Changes

- 4ec583f: Kachel: Der Körper (`body`) füllt den Platz, den die Kachel übrig hat. Was die App an sein Ende setzt (`mt-auto`), etwa Tags, steht so in allen Kacheln einer Reihe auf derselben Höhe über dem Fuß.

## 9.2.0

### Minor Changes

- c0ca1ec: DetailPanel: `actionsAlign="split"` stellt die als `primary` markierten Aktionen links in der Akzentfarbe und die übrigen rechts in Grau, etwa Downloads links und Verweise nach außen rechts. Ein Knopf mit eigenem Icon zeigt bei einer `external`-Aktion kein zweites Icon für den neuen Tab mehr; die Worte für Screenreader bleiben.
- 0948221: DetailPanel: Die Nebenaktionen neben der ersten sind graue gefüllte Knöpfe statt Umrissknöpfe, und die Leiste hat oben und unten 12 statt 8 px, im Rhythmus der Tafel. `ActionButton` nimmt dafür einen `tone`, der gilt, wo die Aktion keinen eigenen hat.
- bb586c1: ListDetailPage: `detailBeside="content"` stellt das Detail unter die Ansichten und die Werkzeugleiste, nur neben den Inhalt und seinen Fuß. Die Leiste behält ihre Breite und bricht nicht neu um, wenn ein Eintrag aufgeht oder schließt. `page` (Standard) bleibt wie bisher.
- 76b8d43: Kachel und Facettenspalte für Dokumentansichten: Eine Kachel kann ein Bild über ihrem Kopf tragen (`media` in `TileParts`), randlos, etwa die Vorschau der ersten Seite unter einem Band mit Art und Datum; die Kachel schneidet es an ihren Ecken ab. `ListPage facetsSurface="panel"` stellt die Facetten als eine weiße Fläche an den rechten Rand der Seite, so hoch wie die Seite und schmaler (16 bis 19 rem), die Abschnitte ohne eigene Karte und durch Haarlinien getrennt; `open` (Standard) bleibt wie bisher.

## 9.1.1

### Patch Changes

- e89eeb7: ListPage: Die Leiste über der Liste läuft auf schmalen Bildschirmen nicht mehr rechts hinaus. Sortierung, Ansicht, Gruppierung und Anzeigemenü brechen um, wenn sie neben den Ansichten keinen Platz haben, und die Segmente von Ansicht und Gruppierung sind unter `md` schmaler (8 statt 12 px Innenabstand).

## 9.1.0

### Minor Changes

- 400f3c8: Ein Feld kann sein eigenes Icon mitbringen (`icon`): Es steht im Segment der Gruppierung über der Liste und in der Mulde seines Schnellfilters, statt des Icons seiner Art (sonst gestapelte Ebenen).

## 9.0.0

### Major Changes

- d7ad7c5: Gestaltungsrichtlinie (`docs/gestaltung.md`) und ihr Schliff über die ganze Bibliothek.

  - **Schrift:** Modulare Skala 14 × 1,2ⁿ: 12 · 14 · 17 · 20 · 24 · 29 · 35 px, neu `page-title` (29) und `figure` (35); `micro` (10) und `nano` (8) nur für Initialen in Marken. Die Stufe 13 px (`body-sm`) entfällt: Werte, Felder, Menüeinträge und Bedienelemente ab 32 px lesen in `body`, Bezeichnungen, Metadaten, Chips und 28-px-Bedienelemente in `caption`. Die Klasse `body-sm` bleibt als Alias von `caption`; `Text variant="body-sm"` entfällt (**Bruch**).
  - **Raster:** Abstände auf 2 · 4 · 6 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px. Kachel zu Kachel 16, Karte zu Karte 24, Bereich zu Bereich 32 (`Stack`/`Grid` `gap="2xl"`, neu). Feste Höhen: Bedienelemente 28/32/40, Chips 24/28/32 (vorher 26), Tabellenzeile 44, Eigenschaftszeile 32.
  - **Radien:** 4 · 8 · 12 · 16 · rund, abgeleitet aus `--radius`.
  - **Flächenleiter** in gleichen Schritten der Wahrnehmung (L\*), hell und dunkel: Karte, Hover, Kopf, Seite, gedrückt. Neue Rolle `--surface-selected`: Auswahl und offene Zeile tragen die Akzentfarbe, Hover ist die leiseste Stufe.
  - **Ordnung der Seite:** Kartenkopf in `heading-3` (17 px) auf einem getönten Band mit Haarlinie; eine Tabelle in einer Karte läuft randlos, ihr Kopf bleibt weiß.
  - **Liste und Detail:** Ohne `panelWidth` nimmt das Detail 38,2 % der Zeile (goldener Schnitt), zwischen 360 und 560 px (**Bruch**: vorher eine feste Breite).
  - **`ContextTile`:** Größen 16 · 24 · 28 · 40, Standard 24 (**Bruch**: `size={22}` entfällt).
  - **Lint:** neue Regel `meimberg/no-off-scale` mit dem Block `scaleRules` meldet Abstände, Schriftgrößen und Radien außerhalb der Skalen; nicht in `recommended`.
  - **Kanten:** Der Rand eines Feldes und eines Kontrollkästchens steht mit mindestens 3:1 gegen Feld und Karte, hell, dunkel und im Demo-Theme; der Umriss-Knopf trägt die Haarlinie `--border`. Die Aktion und die Zahl eines Eintrags der Seitenleiste in Größe `lg` stehen mittig.

### Minor Changes

- 57ab27d: Dark Mode mit klareren Kontrasten: Die Flächenleiter ist fast farblos und weiter gespreizt (Schritte von 4 L\*: Grund 6 %, Karte 11,5 %, Hover 15 %, eingelassene Stufe 18 %, `--border` 28 %), die Kante einer Karte steht mit 14 % statt 7 % der Textfarbe, `line-subtle` mit 85 % der Linienfarbe, gedämpfter Text heller. Neue Rolle `surface-band` mit `PRESSURE_BAND`: Der Kopf einer Gruppe mit Druck (Überfällig, Heute) ist im Dunkeln neutral mit einer Kante in der Druckfarbe statt eines bräunlichen Bandes; im Hellen bleibt er das weiche Band. Scrollbars sind in Ruhe unsichtbar, im Hellen wie im Dunkeln (`--role-scrollbar`, Leiste durchsichtig); der Griff erscheint erst unter dem Zeiger.

## 8.8.0

### Minor Changes

- 913577e: AppShell: `sidebarWidth="wide"` gibt der Seitenleiste ab `md` 20 rem statt 16 rem, für eine Seitenleiste, die mehr trägt als die Navigation, etwa einen Ordnerbaum. Sidebar: Ein Menüeintrag mit Zahl (`SidebarMenuBadge`) hält rechts Platz für sie frei, mit Aktion daneben für beide, und die Zahl steht dann links von der Aktion; vorher lief die Beschriftung unter die Zahl.

## 8.7.1

### Patch Changes

- e2df50c: Chip: Eine Beschriftung, die länger ist als die größte Breite des Chips, endet jetzt mit „…“ innerhalb des Chips, statt über ihn hinauszulaufen; beim Überfahren zeigt sie sich ganz. Am entfernbaren Chip gilt das für den Wert, das Präfix bleibt stehen.

## 8.7.0

### Minor Changes

- dc7f8af: ListPage und ListDetailPage: `facets` stellt Facetten, etwa je Feld ein `CollapsibleSection framed`, ab `xl` als Spalte neben die ganze Seite, so breit wie der Platz zwischen 20 und 32 rem; mit `layout="flow"` scrollt sie mit der Seite. Unter `xl` öffnet eine Aktion der Werkzeugleiste sie als Sheet von rechts. `facetsTitle` benennt Spalte, Sheet und Aktion (Vorgabe „Verfeinern“ bzw. „Refine“), `facetsDescription` steht unter dem Titel des Sheets.

## 8.6.1

### Patch Changes

- d8da7a0: Toolbar: Beginnt die Zeile mit der Trefferzahl oder mit Bedingungen statt mit einem Knopf, rücken sie so weit ein wie die Beschriftung eines Knopfs; vorher standen sie halb so weit vom Rand.

## 8.6.0

### Minor Changes

- 6e46757: Toolbar, ListPage und ListDetailPage: Mit `conditionsInRow` stehen die gesetzten Bedingungen in der Zeile der Werkzeugleiste vor der Suche statt in einem eigenen Bereich darunter; ist die Zeile zu schmal, brechen sie innerhalb ihrer Gruppe um, und die Suche behält ihre Mindestbreite. Für Listen ohne Schnellfilter, deren Zeile Platz hat.

## 8.5.0

### Minor Changes

- f1fc455: AppSidebar: Der neue Slot `content` steht unter den Navigationsgruppen im scrollenden Bereich der Seitenleiste, etwa für einen Ordnerbaum oder Filter. Er bekommt denselben Kontext wie `header` und `footer` und kann sich mit `collapsed` in der Icon-Leiste selbst ausblenden.
- f1fc455: ListPage und ListDetailPage: `viewTypeControl` zeigt die Ansichtsarten als Segmentgruppe über der Liste, mit Icons und Namen aus `viewTypes` (ab zwei). `sortOptions` bietet benannte Sortierungen wie „Neueste zuerst“ als Menü daneben, Feld und Richtung zusammen; solange es steht, setzt die Filterleiste für eine abweichende Sortierung keinen Chip. `displayMenu={false}` lässt das Anzeige-Menü weg, wenn diese Bedienelemente schon alles tragen, was die Liste an Anzeige bietet. FilterRow: Jeder Filter-Chip trägt das Feld seiner Bedingung als `data-field`, damit eine App ihre Chips nach Feld kennzeichnen kann, etwa in einer eigenen Farbe.

  MetaRow und MetaItems: Ein Eintrag mit `id` trägt sie als `data-id`, damit eine App ihn kennzeichnen kann, etwa den Dokumenttyp einer Kachel in seiner Farbe.

  Toolbar: Eine Liste ohne Ansichten und ohne Ort zum Speichern zeigt kein „Änderungen verwerfen“ mehr; es wiederholte nur „Alle entfernen“.

  Toolbar, ListPage und ListDetailPage: Mit `searchOpen` steht die Suche von Anfang an als Feld statt hinter der Lupe, etwa wo die Suche der Haupteinstieg in eine Liste ist.

## 8.4.0

### Minor Changes

- 4d6424c: FormDialog: `submitTone` nimmt auch `ai`. Der Dialog einer Aktion mit Eingabe übernimmt den Ton `ai` der Aktion für seinen Absenden-Knopf, so wie bisher `destructive`.

### Patch Changes

- 4d6424c: Dashlet, Abschnitte von RecordPage und FormPage: Stehen Aktionen im Kopf, ist die Titelzeile so hoch wie deren Knöpfe und der Titel steht in ihrer Mitte, statt 4 px über der Mitte der Knopfbeschriftung.

## 8.3.1

### Patch Changes

- e44df25: AlertDialog (und damit jede Bestätigung einer Aktion) öffnet an seinem Platz mit Einblenden und leichtem Zoom wie der Dialog, statt von links oben hereinzugleiten.

## 8.3.0

### Minor Changes

- 4dd8d43: PageHeader: Mit `eyebrow` läuft die Kontextzeile über Titelblock und Aktionen, so dass ein Zustand an ihrem Ende rechts im Kopf steht; die Aktionen stehen darunter, bündig mit der letzten Zeile des Titelblocks. Button und IconButton `solid` im Ton `ai` sind nur noch getönt mit Rahmen statt vollflächig gefüllt. Neue Tokens `--action` und `--action-foreground` tragen die Farbe des Hauptknopfs (`state-ink`); vorgegeben bleibt die Textfarbe, eine App kann sie auf ihren Akzent setzen.

## 8.2.2

### Patch Changes

- a4a23a0: Ein `Button` mit `variant="outline"` steht auf der Kartenfläche (`bg-card`) statt auf dem Seitengrund (`bg-background`): Auf dem warmgrauen Grund einer Seite, etwa neben einer Karte, war er kaum zu sehen; auf Karten ändert sich nichts.

## 8.2.1

### Patch Changes

- 48c25ee: Im gerahmten `PageHeader` ohne Band (`strip`) reicht `visual` bis an den oberen, rechten und unteren Rand der Karte und wird links von einer Haarlinie abgeschlossen; sein Inhalt bestimmt die Breite und füllt die Höhe.

## 8.2.0

### Minor Changes

- e8b26e1: `PageHeader`, `Page` und `RecordPage` kennen `eyebrow`, eine Zeile über dem Titel, die die Seite einordnet (in `caption`, gedämpft, außerhalb der Überschrift, über die ganze Breite des Titelblocks, damit ein leiser Zustand an ihrem Ende stehen kann), und `visual`, ein dekoratives Bild am Ende des Kopfes über dessen volle Höhe, nach den Aktionen, auf schmalen Bildschirmen ausgeblendet. Der gerahmte Kopf rückt waagerecht ein wie der Kopf einer Abschnittskarte (`md:px-4.5`), sein Titel steht so bündig mit den Kartentiteln darunter.

## 8.1.0

### Minor Changes

- adbcf3c: Neuer Ton `ai` für das, was ein Modell für den Nutzer tut: Tokens `--ai`, `--ai-foreground` und `--ai-text` in Hell und Dunkel (Violett der Kontextpalette, 4,5 zu 1 eingehalten), Rolle `tint-ai`, Tailwind-Farben `ai`, `ai-foreground` und `ai-text`. `Tone` kennt `ai`; `Button`, `IconButton`, `ActionButton` (also jede `Action` mit `tone: 'ai'`), `Badge`, `Chip`, `InfoBanner` (mit Sparkles-Icon) und die Anzeigen, die einen Ton als Schrift zeigen, tragen ihn. `meimberg/no-raw-tone-text` meldet auch `text-ai`.

## 8.0.8

### Patch Changes

- 2f42e59: Die Filterleiste einer Liste (`Toolbar`) steht im warmen Ton der Kartenköpfe (`--surface-2`) statt in Weiß und hebt sich so als Bedienleiste von den Inhaltskarten ab. Neue Rolle `surface-filter-bar`; `surface-card` liest seine Fläche aus `--role-card-fill`, das nicht erbt.

## 8.0.7

### Patch Changes

- 49e0b24: Die Gruppenkarten einer gruppierten Zeilenliste schließen in einer füllenden `ListPage` bündig mit der Werkzeugleiste ab: Ihre Scrollleiste steht neben der Spalte, im Raum, den der Inhaltsbereich der Seite rechts freihält, statt die Karten um ihre Breite schmaler zu machen.

## 8.0.6

### Patch Changes

- a3d9add: Der ganze Gruppenkopf klappt seine Gruppe auf und zu, in `CollectionList` und `RowList` ebenso wie in `DataTable` und `CollectionTable`, mit Maus wie mit Finger. Auswahl, Aktionen und Verweise im Kopf tun weiter nur das Ihre, eine Textauswahl im Kopf klappt nichts.

## 8.0.5

### Patch Changes

- 4d875cc: Der Gruppenkopf einer gruppierten Zeilenliste ist großzügiger: mindestens 48 px hoch (statt der Zeilenhöhe von 40 px), bei jeder Gruppe gleich.

## 8.0.4

### Patch Changes

- 156c16d: Gruppierte Zeilenlisten (`CollectionList`, `RowList`) stellen jede Gruppe auf eine eigene Karte mit getöntem Kopf und 16 px Abstand zur nächsten, statt alle Gruppen in einem Rahmen mit einem hellen Streifen dazwischen. Ungruppierte Listen behalten den einen Rahmen; die Virtualisierung rechnet Abstand und Kartenkante mit dem Gruppenkopf.

## 8.0.3

### Patch Changes

- d64df16: Klickbare Karten und Kacheln reagieren beim Überfahren mit einem hauchdünnen Schleier im Ton des Seitengrunds (10 %, sofort, ohne Übergang) statt mit kräftigerem Rand, Schatten oder Anheben. Die Rolle `hover-card` (neues Token `--role-hover-veil`, im dunklen Thema ein Hauch Aufhellung) gilt für `Card interactive`, `KpiTile` mit `href` oder `filter`, die Kacheln und Fließ-Einträge von `CollectionTiles` und `SelectableTile`. Rand und Schatten bleiben ruhig; gewählte und getönte Flächen behalten ihren Ton unter dem Schleier.

## 8.0.2

### Patch Changes

- cf99836: Der Seitengrund im hellen Thema (`--surface-0`, damit `--background`) hat den Ton der Gestaltungsvorlage: `hsl(45 17% 91%)` (#ECEAE4) statt `hsl(36 14% 93.5%)`. Karten heben sich dadurch etwas deutlicher ab; das dunkle Thema und das Demo-Thema bleiben unverändert.

## 8.0.1

### Patch Changes

- fa44810: `Dashlet` trägt den Kopf der Sektionskarten: getönte Fläche `surface-card-head` mit Haarlinie, Titel in 15 px halbfett, Beschreibung in `body-sm`, Abstände wie `RecordPage`. Ein `flush`-Inhalt hat keine eigene Linie mehr oben, die Haarlinie des Kopfs trennt ihn.
- f1b3586: Das Test-Setup (`@meimberg/ui/testing/setup`) läuft auch mit jsdom 30 und 31 und mit Vitest 5; die optionalen Peer-Dependencies erlauben `jsdom` `^29.1.1 || ^30 || ^31` und `vitest` `^4.1.5 || ^5`. jsdom 29 löst eine CSS-Variable, die auf keinem Vorfahren gesetzt ist, mit einem Aufwand auf, der sich mit jeder DOM-Ebene verdoppelt. Tabellen lesen beim Mount `--cell-padding-x` und `--row-height` über `getComputedStyle`, und in einer tief geschachtelten Seite kostet das in jsdom 29 pro Mount über eine Sekunde. Consumer-Tests mit Tabellen werden mit jsdom 31 deutlich schneller; jsdom ab 30 braucht Vitest 5, weil Vitest 4 die Bytes eines jsdom-Blobs dort nicht mehr lesen kann (`URL.createObjectURL`).
- 46ebd3c: Der Schreibbereich des `MarkdownEditor` (und damit des `RichTextField`) behält Rolle und Namen. Bisher setzte ein Effekt `role="textbox"`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `id` und die Mindesthöhe nachträglich auf den Editor; `useEditor` von TipTap stellt seine eigenen Optionen aber bei jedem Render wieder her und warf diese Attribute dabei weg, etwa sobald der Bereich den Fokus bekam. Die Attribute gehen jetzt mit den Optionen von `useEditor`.

## 8.0.0

### Major Changes

- 015d348: **Eingabefelder als Linie mit einem Hauch Tönung, Priorität auf fünf Stufen, Aktionen neben dem Feld, Ja/Nein als Checkbox.** Major, weil `Pressure` von vier auf fünf Stufen wächst: ein erschöpfendes `Record<Pressure, …>` in einer Anwendung kennt die Stufe 5 nicht und bricht den Typecheck; die Stufen 3 und 4 meinen jetzt Gelb und Blau, Grau liegt auf 5. Dazu kommen ein neuer Pflichtschlüssel im Sprachpaket (`PriorityCheckLabels.medium`, `RecordFieldLabels.tomorrow` und `me`) und andere Plätze für Aktionen und Leeren-Knöpfe.

  Neu und geändert:

  - **Feldfläche.** Jedes Eingabefeld (`TextField`, Textfläche, `Select`, `Combobox`, `MultiSelect`, `TagInput`, Zahl-, Betrags- und Dauerfelder, die Picker für Datum, Monat und Zeitraum, der Markdown-Editor, die Spur eines `SegmentedControl` im Feld) hat eine Haarlinie in `--input` (jetzt `hsl(38 17% 88%)`) auf dem neuen Token `--field` (kaum dunkler als Weiß, dunkel eine Stufe über der Karte); beim Überfahren dunkelt die Linie zu `--input-hover`. Dazu `--field-due`, `--field-due-border` und `--field-due-foreground` für den Fälligkeitston (`data-due="true"` an `field-shell` und an den Pickern) und `--control-line` für die Checkbox. Ein Theme, das `--field` nicht setzt, bekommt die neutralen Werte; ein dunkles Theme setzt es mit. Knöpfe behalten ihr Weiß.
  - **Druckskala mit fünf Stufen.** `Pressure` ist `1 | 2 | 3 | 4 | 5`: 1 Rot, 2 Orange, 3 Gelb, 4 Schieferblau, 5 warmes Grau. Neu `--pressure-5*`, `tint-pressure-5`, `bg-pressure-5`; `PRESSURES`, `PressureChips`, `PriorityCheck`, die Filter-Chips und die Gruppenköpfe kennen die fünfte Stufe. Fällig heute bleibt Stufe 2 (jetzt Orange). `PriorityCheck` nennt Stufe 3 „Mittel“ (`labels.medium`), 4 „Normal“, 5 „Niedrig“. Die gewählte Zelle der Segmente eines Felds trägt keinen Ring und keinen Schatten: die gewählte Stufe einer Skala ist hell in ihrer Farbe gefüllt (`fill-chosen`, 40 % der Stufenfarbe auf der Karte), Ziffer in der Textfarbe, der Punkt bleibt farbig; eine Option ohne Stufe liegt auf `surface-3`. So steht innerhalb der Haarlinie des Felds keine zweite Linie. Die Stufenfarben sind in beiden Themen gedämpft: Rot, Orange und Gelb erdiger, Stufe 4 Schieferblau, Stufe 5 ein warmes Grau; im dunklen Thema hält jede Schrift mindestens 6,9 zu 1 auf Karte und Band.
  - **`input: 'scale'`** an einer Auswahl mit `role: 'priority'`: eine Spur aus gleich breiten Zellen mit Punkt (7 px) und Wort je Stufe; die gewählte Zelle ist eine weiße Pille mit Ring und Schrift in der Farbe ihrer Stufe. `SegmentedControl` hat dafür `look="field"` und `option.pressure`.
  - **Aktionen neben dem Feld.** `FieldActions` zeichnet Ghost-Knöpfe in der Höhe des Felds neben ihm, nie in dessen Rahmen; das eingebaute Leeren der Auswahlen, Personen, Verweise und Datumsfelder wandert hinaus, sobald `clear` platziert ist. Bis zu drei Aktionen stehen sichtbar (`MAX_FIELD_EDGE_ACTIONS` ist 3, `FieldEdgeActions` ein Tupel bis drei), weitere hinter „…“ in derselben Reihe. Neue Vorgaben `tomorrow` (Datum, Zeitpunkt) und `me` (Personenfeld); `me` setzt die Person aus `UiProviders currentPerson` (neu, auch `UiCurrentPersonProvider` und `useCurrentPerson`) und steht ohne sie nicht da. `FieldAction.pressed(context)` macht eine Aktion zum Umschalter mit `aria-pressed`. `FieldActionsProps.size` hat keinen festen Vorgabewert mehr: ohne ihn hat der Knopf die Höhe eines Felds.
  - **Ja/Nein im Feld ist eine `Checkbox`** (16 px, Radius 4,5 px, Linie 1,5 px in warmem Grau, gewählt dunkelbraun gefüllt mit hellbeigem Häkchen), der Hinweis (`placeholder`) steht als klickbare Beschriftung daneben. Die Gestalt der `Checkbox` selbst folgt dem überall. Neu `--control-checked` und `--control-checked-foreground` (`bg-control-checked`, `text-control-checked-foreground`): die Fläche einer gewählten Checkbox, auch im Zwischenzustand und im Kästchen einer `MultiSelect`-Option (dort bisher Markenfarbe); im dunklen Thema helles Beige mit dunklem Häkchen. Schwarz bleibt der einen Hauptaktion vorbehalten. Ein Theme setzt beide Tokens. Ein `Switch` ist eingeschaltet ebenso in `--control-checked` gefüllt (bisher Markenfarbe), ausgeschaltet in `--control-line`; er bleibt für Einstellungen, die sofort wirken, ohne Speichern. Er ist kleiner: `md` 20 × 34 px (bisher 24 × 44), `sm` 16 × 28 px (bisher 20 × 36).
  - **Fälliges Datum färbt das Feld.** Ein Datums- oder Zeitpunktfeld mit `role: 'due'`, das heute fällig oder überschritten ist, steht als ganzes Feld in Bernstein (`--field-due*`, Schrift halbfett) und nennt hinter dem Datum den Abstand („heute“, „gestern“, „vor 3 Tagen“). `DatePicker` und `DateTimePicker` haben dafür `due` und `note`, `useDueText` liefert den Abstand.
  - **Hervorgehobene Kachel ohne Rahmen.** `tileEmphasis` tönt die Fläche in der Primärfarbe und zeichnet keinen Rahmen und keinen Ring mehr; den Rahmen trägt die Auswahl, so sind beide unterscheidbar.
  - **Fuß einer Karte.** Ein leerer Chip in der Fußzeile einer Datensatzkarte (`footer`, Schlagwörter) wiederholt nicht mehr die Beschriftung daneben: Er sagt „Wählen…“ (`recordField.choose`), Schlagwörter „Hinzufügen“ (`recordField.addValue`); ein `placeholder` am Platz geht vor.
  - **`SaveButton` ist schwarz** wie jede Hauptaktion, in `SaveBar`, `FormPage` und überall (bisher Grün, `tone="success"`); `tone` setzt weiter eine andere Farbe.
  - **`--accent` heißt `--surface-hover`.** Das Token war nie eine Akzentfarbe, sondern die Fläche beim Überfahren und eines geöffneten Menüeintrags. `--accent` und `--accent-foreground` heißen `--surface-hover` und `--surface-hover-foreground`, die Klassen `bg-surface-hover`, `text-surface-hover-foreground` und so fort. `--sidebar-accent` bleibt.
  - Das Beispiel Ticket ist umgestellt: Priorität 1 bis 5 als Skala, Frist mit Heute, Morgen und Leeren, Zuweisung mit „Ich“, „Intern“ als Checkbox, „Abhängig von“ zeigt offene Tickets und mit „Alle zeigen“ alle.
  - **Eine Control-Skala mit drei Stufen.** `sm` 26 px, `md` 30 px (Standard, Default), `lg` 40 px; `xs` und die Stufe 36 px entfallen. Für die Umstellung gilt: `xs` wird `sm`, `sm` wird `md`, `md` bleibt `md`, ist aber jetzt 30 px statt 36 px. Das gilt für `ControlSize` und alles, was sie nutzt (`Button`, `IconButton`, `ActionButton`, `ActionMenu`, `Select`, die Picker, `FieldInput` und `FieldActions`) und ebenso für die Größen von `SegmentedControl`, `SearchInput`, `Chip` und `Combobox` (`xs` wird `sm`, `sm` wird `md`). Buttons und Icon-Knöpfe sind 30 px hoch wie Felder; `--field-height` und damit `h-field` und `field-shell` sind 30 px (bisher 32). Chips, Filter-Pills, die Segmentgruppe und Suche der Filterleiste stehen in 26 px, das Fach eines Auswahl-Knopfs ist 24 px; Felder und was neben einem Feld steht in 30 px. `--row-control` (Knöpfe in Tabellenzeilen) ist 30 px statt 32 px; Zeilenhöhe und Zellabstand bleiben. Die Ansichten und die Gruppierung über der Liste sind 30 px hoch statt 36 px. Die Zeilen einer Eigenschaftenspalte (`RecordField` mit `layout="property"`, etwa in `RecordPage` und `DetailPanel`) sind mindestens 30 px hoch statt 36 px, die Beschriftung steht mittig dazu.

  Umstellung in einer Anwendung:

  - `Record<Pressure, …>` um die Stufe 5 ergänzen; eine Priorität „Normal“ auf Blau gehört auf Stufe 4, „Niedrig“ auf 5 (bisher 3 und 4). Eigene Themes setzen `--pressure-5*` und `--field`, `--input-hover`, `--control-line*`.
  - Eigene Sprachpakete ergänzen `priorityCheck.medium` und `recordField.tomorrow` und `me`.
  - Wer das Leeren eines Auswahlfelds im Feld erwartete (`hasOwnClear` entfällt), findet den Knopf jetzt neben dem Feld; eine eigene Eingabe mit `FieldInput` setzt dafür `FieldActions` daneben, wie es `RecordField` tut. `FieldInput` im Feld hat keine eigenen Leeren-Knöpfe mehr.
  - Wer `Switch` für ein Ja/Nein-Feld erwartete, erhält eine `Checkbox`; ein `role="switch"`-Selektor in Tests wird `role="checkbox"`.
  - `--accent` und `--accent-foreground` in eigenen Themes und Klassen in `--surface-hover` und `--surface-hover-foreground` umbenennen (`bg-accent` wird `bg-surface-hover`, `var(--accent)` wird `var(--surface-hover)`). Ein Theme setzt zusätzlich `--field-due-foreground`.

## 7.1.1

### Patch Changes

- f427e9c: Die Spur eines Balkens (`PercentBar`, `Progress`, `Slider`, Upload-Fortschritt im `FileField`) liegt auf `--surface-3` statt `--secondary`. Seit `--secondary` auf die eingelassene Stufe `--surface-2` zeigt, war die Spur auf weißen und getönten Karten kaum noch zu sehen.

## 7.1.0

### Minor Changes

- b949d9f: Kennzahlen der `RecordPage` zeigen auch einen Verlauf: `RecordKpi` hat `hint` (eine Zeile, was die Zahl zählt), `trend` (Sparkline), `delta` (Veränderung wie an `KpiTile`) und `comparison` (Vergleichszeitraum, Vorgabe `kpiTile.comparison`). Kacheln und Kopfstreifen zeigen sie gleich; die Veränderung ist dafür aus `KpiTile` in ein gemeinsames Teil gezogen, ohne sichtbare Änderung an `KpiTile`.

## 7.0.0

### Major Changes

- eb06f1d: Bereiche, Spalten und Kennzahlen als Daten auf der `RecordPage`.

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

### Minor Changes

- 646f81f: Flächen und Schatten nach einem Konzept statt einzelner Grauwerte.

  - Flächenleiter: Die Rollen zeigen auf vier Stufen (`--surface-0` Grund, `--surface-1` Karte, `--surface-2` eingelassen, `--surface-3` kräftig). `--background`, `--muted`, `--secondary`, `--accent` und die Seitenleiste haben keinen eigenen Grauwert mehr.
  - Die Flächen sind warm-neutral (hell Farbton 36, dunkel 30), Text bleibt kühl. Der Seitengrund ist dunkler (93,5 %), Karten bleiben weiß.
  - Kartenkopf: Neue Rolle `surface-card-head`, Stufe `--surface-2` mit Haarlinie, gleich wie der Kartenfuß (`surface-secondary`). Sektionen, Formularseiten, Historie und Sammlungen tragen sie.
  - Neues Token `--elev-section` für Karten auf dem Grund: ein kurzer, weicher Schatten. Die Kante ist ein Haarstrich von 6 % (dunkel 7 %), der auf dem Grund liegt, damit am Kopf kein heller Saum entsteht. `--elev-card` bleibt für kleine erhabene Elemente.
  - Der Kopf eines `FormDialog` ist flach (`surface-hero`); die Tönung (`surface-hero-tinted`) liegt als Fläche darüber statt als Verlauf. `--role-secondary-fill` entfällt.
  - Listen, Tabellen, Kacheln und die Werkzeugleiste in einer gerahmten `CollectionSection` und Listen und Tabellen in einem `Dashlet` tragen keinen eigenen Schatten mehr, damit keine Karte in einer Karte schwebt.

## 6.1.1

### Patch Changes

- 11789d2: Barrierefreiheit nach dem vollen axe-Lauf: Keine Story hat mehr einen Befund.

  - Die graue Zahl (`Count`) erreicht im Dunkelmodus wieder 4,5:1 auf dem grauen Band eines Gruppenkopfs; ihre Fläche ist dort schwächer.
  - `MonthPicker`: Ist der gewählte Monat zugleich der aktuelle, steht er wie gewählt da, statt weiß auf fast weißem Grund.
  - `Dashlet`: Der Kopf einer Kachel ist kein Seiten-Banner mehr.
  - Der Knopf, der einem Feld mit mehreren Werten einen hinzufügt, heißt jetzt mit dem Wort, das er zeigt, vorn („Hinzufügen, Tags: Mail“), damit Sprachsteuerung ihn findet.

## 6.1.0

### Minor Changes

- 10fa6ad: Ein Filter-Chip schaltet genau sich selbst um. Bisher kehrte ein Feld, dessen letzter Chip ausgeschaltet wurde, zur Bedingung der aktiven Ansicht zurück: In einer Ansicht mit „fällig bis heute“ ließen sich „Überfällig“ und „Heute“ nie beide abwählen, ein Klick auf „Heute“ drückte wieder „Überfällig“ und „Heute“. Jetzt ist, was gedrückt ist, der Filter des Feldes; der letzte Chip lässt das Feld ohne Bedingung. Eine Ansicht, die nicht weiter werden darf, hält ihre Bedingung in `baseFilters`.

  Neu: `filterChipLabels` an einem Datumsfeld benennt einzelne Chips, etwa `{thisWeek: 'Woche'}`. Das Beispiel Aufgabenliste bietet Überfällig, Heute und Woche.

- c5dbb54: Ruhigere Liste und breiterer Dialog:

  - Der Titel eines Eintrags steht in 13 px und normaler Schrift statt größer und halbfett; zwischen den Gruppen einer Liste stehen 16 px Abstand; der Kreis vor einem Eintrag ist 16 statt 20 px groß (`PriorityCheck` kennt dafür die Größe `16`).
  - Der Dialog der mittleren Größe (`FormDialog`, Vorgabe `md`) ist 680 statt 620 px breit, sodass die Werkzeugleiste eines Rich-Text-Felds in eine Zeile passt.
  - Ein Feld zeigt sein Symbol überall gleich: Die Gruppierung über der Liste und die Pill seines Filters nutzen dasselbe (der Kontext das Raster, eine Auswahl die Ebenen). Eine Auswahl, deren Optionen Symbole tragen, zeigt es in ihrer Pill auch, solange nichts gewählt ist. In der ruhigen Filterleiste steht das Symbol ohne grauen Grund.

- ffb3b16: Die Ansichten-Tabs und die Gruppierung über einer Liste stehen ohne graue Bahn als Reihe von Tabs auf der Seite; der gewählte Tab ist halbfett und trägt eine Linie in der Primärfarbe an seinem Fuß (neue Rolle `edge-chosen`). Grau auf grauer Seite ging unter.

## 6.0.0

### Major Changes

- eea6267: Die Dichte ist entfernt. Es gibt eine Stufe und keine Umschaltung zwischen bequem und dicht mehr: Feld und Zeile sind 40 px hoch, der Tabellenkopf 48 px, Zellen haben 16 px Rand. Der Rahmen einer Liste ist fest: Ansichtenleiste, Werkzeugleiste, Fuß, Auswahlleiste, Seitenleiste und die Abstände der `ListPage` sehen in jeder Liste gleich aus. Die Werkzeugleiste ist 48 px hoch, ihre Bedienelemente stehen an jedem Rand 10 px vom Kartenrand entfernt, auch in den Zellen am Ende und im Sekundärbereich.

  Was eine Anwendung ändert:

  - `density` aus `defaults`, aus dem `state` einer Ansicht und aus `initialState` streichen. `CollectionDensity`, `CollectionState.density` und `setDensity` gibt es nicht mehr.
  - Das Anzeige-Menü hat keinen Abschnitt „Dichte“ mehr; die Labels `density`, `comfortable` und `compact` von `displayMenu` entfallen.
  - `ListPageSkeleton` nimmt kein `density` mehr.
  - `data-density` an einem Element wirkt nicht mehr. Die Tokens `--density-*` heißen jetzt `--field-height`, `--row-height`, `--row-control`, `--row-head-height`, `--cell-padding-x`, `--cell-padding-y` und `--card-inset`; die Klassen `h-field`, `h-row`, `size-row-control`, `h-row-head`, `px-cell-x`, `py-cell-y`, `px-card-x` und `py-card-y` bleiben. `gap-density` und `gap-section` entfallen, ebenso die Abstände `density` und `section` von `Stack` und `Grid`; an ihre Stelle treten `lg` (16 px) und `xl` (24 px).
  - Eine Adresse mit `density=` aus einer älteren Version wird ohne Fehler gelesen; der Parameter wird übergangen.

## 5.4.1

### Patch Changes

- 6fae376: **Beispiel Aufgabenliste wie das Todo von Pulse.** Bucket als eine Wahl mit Symbol, Tags unter den Köpfen ihrer Vokabulare am Ende der Leiste, Fälligkeit als „Überfällig“ und „Heute“, die Ansichten mit Grundfiltern und „Erledigt“, kein allgemeines Filter-Menü.

## 5.4.0

### Minor Changes

- f368b15: **Filterleiste ruhiger.**

  - **Gruppierung nur als Symbole:** Jedes Segment ist ein Icon nach der Art des Felds, benannt durch „Pro …“, das auch sein Tooltip ist. Die Beschriftung „Gruppieren“ entfällt (Label `groupingCaption` entfernt).
  - **Suche als Lupe:** Die Suche steht immer als Lupe am Ende der Zeile. Sie öffnet das Feld an ihrem Platz, mit dem Fokus darin; das Feld bleibt offen, solange es den Fokus oder einen Begriff hat, Escape in einem leeren Feld schließt es. `/` öffnet und fokussiert sie.
  - **„Filter“ abschaltbar:** Neu `filterMenu` an `ListPage` und `Toolbar` (Vorgabe `true`). Mit `false` fehlt das allgemeine Filter-Menü, wenn die angehefteten Schnellfilter alles Nötige erreichen; Bedingungen auf anderen Feldern stehen weiter im Sekundärbereich.

## 5.3.0

### Minor Changes

- 81869f8: **Auswahl in Gruppen, `TagPicker`, Anzeige neben der Gruppierung.**

  - **Anzeige-Menü neben der Gruppierung:** `ListPage` stellt das Anzeige-Menü rechts neben die Gruppierung über der Karte. Neu `Toolbar display` (Vorgabe `true`); `ListPage` setzt es auf `false`.
  - **Ein Zähler in einem Bedienelement ist sein bündiges Fach am Ende, ohne Pfeil dahinter**, auch auf „Weitere Filter“.
  - **Auswahlfelder in Gruppen:** `FieldOption.group` und `SelectFieldProps.groups` gruppieren die Optionen wie bei Datensatzfeldern, im Combobox des Formulars und in der Werteliste des Filters, unter einem Kopf (`ListGroup`). Die Werteliste eines Filters sucht ab neun Werten.
  - **Kontext-Töne:** Jeder `tint-context-*` gibt Text im eigenen Ton (`--role-text`), so unterscheiden sich Schlagwörter verschiedener Vokabulare.
  - **`TagPicker`** (Molecule, `@meimberg/ui/forms`): die eine Art, Schlagwörter zu wählen, im Formular und im Filter. Suche, dann die Schlagwörter je Gruppe als Wolke in ihren Farben, gewählte mit Haken; ein neues Schlagwort in einer der Gruppen aus `createIn` anlegen. `FieldDefinition.create` bekommt die Gruppe als zweites Argument (`create(label, group)`), neu `createIn`. Typ `TagPickerLabels`, Labels unter `tagPicker`.
  - **Hinzufügen-Chip in Chip-Höhe** neben den Chips eines Datensatzkopfs.

- 81869f8: **Filterleiste neu geordnet.** Die Werkzeugleiste zeigt, was gilt, ohne ein Menü zu öffnen.

  - **Ruhige Zeile in Zellen:** Die Zeile ist 48 px hoch und in Zellen geteilt (Filter, Suche, Änderungen an der Ansicht, Aktionen), getrennt durch Haarlinien über die volle Höhe. Ihre Bedienelemente stehen in 13 px, haben keine eigene Fläche und keinen Rand, solange sie aus sind, und tragen gewählt die getönte Fläche mit Rand, halbfett. Zahlen sind dort bloßer Text: neu `Count form="plain"`. Ansichten und Gruppierung stehen in 36 px mit 13 px Schrift, die Zahl einer Ansicht gedämpft als Text, ohne Pfeil am aktiven Tab; die Segmente der Gruppierung sind so breit wie ihr Text. Jede Segmentgruppe (`SegmentedControl`, Ansichten, Gruppierung, „Mehr“, Anzeige-Knopf) ist eine Pille: Bahn und gewähltes Segment ganz rund. Der Rand der Werkzeugleiste bleibt neutral, auch wenn ein Kontext gewählt ist. Neu `CollectionView.icon`: das Zeichen einer eigenen Ansicht im Tab statt des Lesezeichens, von der App gegeben und nicht gespeichert. Ein Schalter mit Ton zeigt die Farbe auch aus an seinem Icon. Der Kontext steht mit runder Kachel vor dem Namen, eine Option mit Icon in einem kleinen Kreis. Neu `CHIP_OFF_QUIET` und der Kontext `QuietChipsContext` (intern).
  - **Suche als Feld:** Die Suche steht als Feld in der Zeile und nimmt den Platz, den die anderen Gruppen lassen, mindestens 160 px. Fehlt der Platz, wird sie zur Lupe, bevor ein Schnellfilter weicht; die Lupe öffnet das Feld in der Zeile. Das Suchfeld im Sekundärbereich entfällt; `/` fokussiert die Suche.
  - **Verwerfen und Speichern am Ende der Karte:** Bei geänderter Ansicht stehen „Änderungen verwerfen“ und „Speichern“ (eine grüne Diskette, neu `SaveViewIcon`) als ruhige Symbolknöpfe in einer eigenen Zelle am Ende der `Toolbar`, auch in der schmalen Form. In einer eigenen Ansicht speichert „Speichern“ in sie, in einer mitgelieferten fragt es nach dem Namen einer neuen. Eine eigene Ansicht wird über das Menü ihres Tabs als neue gespeichert.
  - **Ansichten in zwei Gruppen:** `ViewTabs` stellt die mitgelieferten und die eigenen Ansichten in je eine Segmentgruppe, die eigenen mit Lesezeichen. Die Leiste erscheint ab der zweiten Ansicht; eine geänderte einzelne Ansicht zeigt ihre Knöpfe in der Werkzeugleiste.
  - **Gruppierung:** vor den Segmenten die Beschriftung „Gruppieren“ (`groupingCaption`), „Keine“ statt „Flach“, Segmente nur mit Text. Die Ansichten haben Vorrang: Würde eine unter „Mehr“ rücken, zeigt die Gruppierung nur Icons und keine Beschriftung (`GroupingControl compact`, `ViewTabs onOverflow`). „Mehr“ und das Anzeige-Menü stehen in der Form der Segmentgruppen.
  - **Schlagwörter neben ihrer Pill:** Die gewählten Werte eines angehefteten Felds mit `input: 'tags'` stehen neben der Pill als entfernbare Schlagwörter, höchstens drei, der Rest als „+n“. Die Pill nennt nur das Feld und zählt nicht mehr; der Sekundärbereich wiederholt sie nicht.
  - **Filter-Menü nur bei Bedarf:** „Filter“ steht nur, solange ein filterbares Feld nicht angeheftet ist.
  - **Hinzufügen in der Form der Nachbarn:** Im Schlagwortbereich einer Karte bleibt das Hinzufügen ein gestricheltes Schlagwort; neben Chips ist es ein Chip.
  - **Abstand zum Einstieg:** Der Einstieg (`intro`, etwa Kennzahl-Kacheln) steht mit 12 px mehr Abstand über Ansichten und Werkzeugleiste, in kompakter Dichte 8 px.

## 5.2.0

### Minor Changes

- 21c8260: `ListPage`: Der Einstieg (`intro`) steht jetzt über der Ansichtenleiste. Ansichten und Gruppierung stehen damit direkt über der Werkzeugleiste, zu der sie gehören.

  `ContextTile` zeigt mit `imageUrl` das Logo eines Kontexts statt Farbe und Kürzel. `FieldOption.imageUrl` und `FieldReference.imageUrl` reichen es auf einem Feld mit `role: 'context'` überall durch, wo die Kachel steht: Zelle, Chip, Eigenschaft, Menü, Zeile, Gruppenkopf und das Fach des Auswahl-Knopfs.

## 5.1.1

### Patch Changes

- c35904f: **Muster, Nachtrag zu Teil D.** `PressureChips` ohne `onPressedChange` zeichnet ruhige Chips ohne Knopf (`Chip readOnly`: ein `<span>` derselben Form ohne Fokus und Hover, der Name als Text für Screenreader); sie dürfen im Link einer Kachel stehen. Neu `TagList` (mit `TAG_LIST_MAX`): die Schlagwörter eines Datensatzes in einer Zeile mit „+n“ für den Rest, als eigener Baustein für den Körper einer Kachel; die Meta-Reihe zeigt ihre Schlagwörter damit (`data-slot="tag-list"` statt `meta-tags`).

## 5.1.0

### Minor Changes

- 3f8f66b: **Muster, Teil D: fünf Lücken beim Umstieg auf 5.0.** Dieselbe Bedeutung hat dieselbe Form, jedes Muster ist einmal gebaut.

  - **Schlagwörter in der `MetaRow`** (`L-V1`): `{kind: 'value'}` mit einem Feld, das `input: 'tags'` hat, zeigt die Werte als `Tag`s in der Farbe ihrer Optionen; neu `{kind: 'tags', tags: {label, tint?}[], max?}` für Daten ohne Feld. Beides steht in einer Zeile in der Höhe der Reihe; was über `max` (Vorgabe `META_TAGS_MAX` = 3) hinausgeht, steht als „+n“ (`Count sign`) mit den Namen als Tooltip. Neue Typen `MetaTags`, Konstante `META_TAGS_MAX`.
  - **`PressureChips`** (Molecule, `L-V2`): die Prioritäts-Chips der Filterleiste (Punkt und Zahl, gedrückt `tint-pressure-n`, das Wort als Tooltip und Name) als gesteuerter Baustein ohne Werkzeugleiste und Sammlung: `labels`, `counts`, `pressed`, `onPressedChange`, `extra` (`PressureChipsExtra`: Einträge wie die Zahl der Erledigten), `size="compact"`, `label`, `countLabels`; Typ `PressureChipKey`. Gebaut aus der einen Chip-Form, dieselbe `PressureChip` zeichnet den Schnellfilter der Priorität. Neu: `Chip size="compact"` (24 px, `CHIP_FORM_COMPACT`). `Count` bleibt die Zahl und bekommt keinen Ton- oder Knopfmodus.
  - **Eigene Farbtöne einer Anwendung** (`L-V3`): der Vertrag `@utility tint-<name> { --role-c; --role-text; --role-on }` mit Kontrastregel und ohne Rot und Amber steht in `src/tokens/README.md` und im README; die Story „01 Tokens/App tints“ zeigt einen erfundenen Ton mit `state-tinted`, `state-soft` und `state-solid`; `meimberg/no-raw-strength` meldet ein solches Utility nicht (Test ergänzt).
  - **`FieldOption.tint` an jeder Auswahl** (`L-V4`): ein Punkt in dieser Farbe steht in Zelle, `MetaRow`-Wert, Filter-Chip, Wertliste des Filter-Menüs, Auslöser und Liste der Eingabe und Gruppenkopf; `tone` wirkt weiter, bei beidem gewinnt `tint`.
  - **Erledigt-Schalter und Ansichten mit `baseFilters`** (`L-V5`): setzt die aktive Ansicht ein Ja/Nein-Feld mit `baseFilters`, wird der Schalter (und jeder Ja/Nein-Schnellfilter dieses Felds) nicht angeboten: nicht in der Zeile, nicht in „Weitere Filter“, kein `FilterChips`. Sonst unverändert.

## 5.0.0

### Major Changes

- bd5db2b: **Muster, Teil C: Filterleiste in der Karte, Ansichten und Gruppierung als Segmentgruppen, Schliff.** Kein Export entfällt. Major, weil sich die Bedeutung von drei öffentlichen Dingen ändert: `quickFilterGroups[].label` ist nicht mehr eine sichtbare Überschrift, sondern der zugängliche Name der Gruppe; eine `FilterRow` neben einer `Toolbar` derselben Sammlung rendert nichts mehr; die Suche der breiten `Toolbar` steht erst, wenn die Lupe sie öffnet. Dazu kommen neue Pflichtschlüssel in den Sprachpaketen (`ToolbarLabels.search`, `grouping`, `groupFlat`, `groupBy`; `FilterMenuLabels.chipDone`; `tag` in `BadgesMessages`), die ein vollständiges eigenes Paket ergänzt. Was eine Anwendung ändert, steht in `docs/migration-v4.md`, Abschnitt „Von 4.1 auf 5.0“.

  **Was sich sichtbar ändert**

  - **Die Werkzeugleiste ist eine Karte** (`surface-card`) mit einer Zeile, immer einer: die Schnellfilter in Gruppen nach Nähe (5 px zwischen den Bedienelementen, 16 px und eine Haarlinie zwischen Gruppen, keine sichtbare Beschriftung), dann Filter-Menü, die Anzeige als Icon-Knopf, die Lupe und die Aktionen. Was nicht passt, rückt von hinten, eine Gruppe als Ganzes, in „Weitere Filter“ mit einem bündigen `Count` der gesetzten Bedingungen. Gruppierte Schnellfilter nehmen keine zweite Zeile mehr.
  - **Die Priorität** ist als Filter vier Chips mit Punkt und Zahl, ein Klick je Stufe, das Wort als Tooltip und zugänglicher Name; die Chips einer Fälligkeit (`role: 'due'`) zeigen keine Zahl.
  - **Die Suche** ist eine Lupe (`aria-expanded`, gedrückt, solange sie offen ist). Sie öffnet das Feld im Sekundärbereich der Karte, rechts an der Kante, mit dem Fokus darin; es bleibt offen, solange es einen Wert oder den Fokus hat, Escape in einem leeren Feld schließt es und gibt den Fokus an die Lupe zurück, die Taste `/` öffnet und fokussiert. `SearchInput` hat dafür `bordered`.
  - **Die gesetzten Bedingungen stehen im Sekundärbereich der Karte**, links: Chips mit Kreuz, „Alle entfernen“, eine abweichende Sortierung, die Werte eines angehefteten Felds mit `input: 'tags'` als entfernbare Schlagwörter in der Farbe ihres Vokabulars. Der Bereich ist offen, solange er etwas trägt oder die Suche offen ist, und fährt auf und zu. `ListPage` und `CollectionSection` zeigen die Filterzeile nicht mehr zusätzlich; `FilterRow` bleibt exportiert, `useFilterRowContent` gibt der Leiste denselben Inhalt.
  - **Der Umfangsschalter eines Felds mit `role: 'done'`** („Erledigte“, Text `filterMenu.chipDone`) sagt seine Bedingung durch seinen Zustand: aus ist „erledigt ist Nein“, an ist keine Bedingung; der Chip „Erledigt ist Nein“ entfällt. Bedingungen von Filtern, die in „Weitere Filter“ gerückt sind, stehen nicht doppelt im Sekundärbereich.
  - **Ansichten und Gruppierung über der Karte** als zwei Segmentgruppen in 28 px, graue Bahn, das gewählte Segment weiß mit leichtem Schatten: links `ViewTabs` mit der Zahl je Ansicht (Überlauf nach „Mehr“, Markierung und Speichern einer geänderten Ansicht bleiben), rechts die Gruppierung als „Flach“ und je ein Segment mit Icon je gruppierbarem Feld (unter `md` nur die Icons). Hat die Sammlung mehr als vier gruppierbare Felder oder keines, bleibt die Gruppierung im Anzeige-Menü. `SegmentedControl` trägt je Option `count` und `countLabel`.
  - **Schliff:** Der Hauptknopf (`Button` und `IconButton`, `variant="solid"`, `tone="primary"`) ist fast schwarz (neue Rolle `state-ink`); Blau bleibt für „an“, Verweise und Status. Beschriftungen stehen nie in Versalien mit Sperrung: `eyebrow` und die Gruppenüberschriften der Seitenleiste sind Satzschrift in 12 px, Gewicht 500, gedämpft. Die Schrift ist höchstens 600 stark. Symbole im Kopf einer Karte (`KpiTile icon`) stehen ohne Kasten.
  - **Das Beispiel Aufgabenliste** zeigt die Seite nach dem Entwurf; `ListPageSkeleton` hat die neue Form.
  - **Ja/Nein-Schalter** (Umfang, „Erledigte“) sind neutral getönt, solange sie an sind; Priorität und Fälligkeit behalten die Tönung ihrer Druckstufe. „Weitere Filter“ zählt die Bedienelemente darin, die an sind. Der Auslöser eines angehefteten Tag-Felds zählt seine Werte, die Schlagwörter stehen im Sekundärbereich.
  - **Flächen:** Tabelle, Auswahlleiste und Sammelleiste nutzen `surface-card` und `surface-raised`; der Kopf eines Dialogs ist die Rolle `surface-hero` (`surface-hero-tinted` mit Farbe); Einträge im Fluss sind keine Vollrundung mehr; die Zahl im Menüpunkt der Seitenleiste ist eine gedämpfte Zahl ohne Fläche.

### Minor Changes

- 9880eef: **Muster, Teil B: Chip-Familien aus einer Form, Karte mit Sekundärbereich, ein Kartenrand.** Es bleibt eine API ohne entfernte Exporte; sichtbar ändern sich Maße, Rundungen und der Ort der Schlagwörter.

  - **Eine Chip-Form** (`internal/chip-form.ts`): 28 px hoch mit 1 px Rand, 12 px halbfett, Innenabstand 10 px, 7 px zwischen den Teilen, Icon 14 px, Rundung `rounded-control`. Darauf bauen die vier Familien: Filter-Chip (`Chip`, `FilterChips`, Chips der `Toolbar`; an ist `state-tinted` in der Farbe seiner Bedeutung, der Umfangsschalter `tone="neutral"` neutral getönt), Auswahl-Knopf (`FilterControl` und `Select variant="pill"` mit bündigem 26-px-Fach für `ContextTile` oder Icon, blasser Pfeil), Wert-Chip (Kopfreihe eines Datensatzes) und Knopf. Die Duplikate `QUICK_FILTER_FORM`, `CHIP_SHAPE`, `PILL_CLASS`, die eigene Form von `Chip` (`xs` rund, `sm` eckig) und das eigene Fach von `Select` sind entfernt; `FilterChips` legt nicht mehr zwei Klassensysteme auf ein Element. Die Bedingung der `FilterRow` ist ein Chip der Form mit Kreuz.
  - **Control-Skala `xs` jetzt 28 px** statt 26 px: `Button`, `IconButton`, `SegmentedControl`, `SearchInput`, `Select`, `Chip`, die Picker und `MetaRow` in der Kompaktdichte `--density-row-control`. Eine Anwendung, die auf 26 px rechnet, stellt ihre Höhen um.
  - **Eine Rundung:** Bedienelemente 6 px (`rounded-control`, `--role-radius-control`, auch `field-shell`), Karten und Leisten 10 px (`rounded-card`, `--role-radius-card`); nur das `Tag` ist ganz rund.
  - **Karte:** `surface-card` ist jetzt Kartenfläche, Rand in der Textfarbe mit 12 % (`--role-card-edge`), Radius 10 und Kartenschatten. `Card`, `SECTION_CARD`, `CollapsibleSection`, `ListAside`, `KpiTile`, `SingleCardPage`, das Detail von `ListDetailPage`, der Rahmen der Zeilenliste, `SelectableTile` und der Rahmen der `Toolbar` (statt 1,5 px) nehmen sie. Neue Rollen `surface-secondary`, `surface-control` und `edge-tinted`; neue Stärke `--role-secondary-fill`. `Surface` bleibt die freie Flächenhülle ohne Rolle.
  - **Sekundärbereich** `CardSecondary` (`ui/card`): am Fuß einer Karte, Haarlinie oben, Fläche eine Stufe unter der Karte, Innenabstand der Karte (`--density-card-x`, `--density-card-y`); zu ohne Inhalt oder mit `open={false}` (Höhe 0, `inert`), auf und zu über 260 ms (`motion-layout`, Zeilen `0fr` ↔ `1fr`, bei reduzierter Bewegung sofort). Werte links, `end` rechts an der Kante.
  - **Schlagwörter am Datensatz:** Ein Abschnitt oder die Eigenschaftenspalte der `RecordPage` zeigt ein Feld mit `input: 'tags'` im Sekundärbereich der Karte statt als Zeile: Beschriftung gedämpft links, die Schlagwörter, das gestrichelte Schlagwort zum Hinzufügen. Ein Feld mit `collapsed` oder `span` über 1 bleibt Zeile; die Formularseite ändert sich nicht. In der Chip-Reihe ist das Hinzufügen eines Schlagworts jetzt das gestrichelte `TagAddButton`.
  - `ActionButton` mit Rand (`variant="outline"`) zeichnet seinen Zähler als bündiges Fach (`form="flush"`).

- 681b1ed: **Muster, Teil A: Rollen, Zähler, Schlagwort.** Jede Bedeutung hat eine Form, und Stärken stehen nur noch an einer Stelle.

  - **Rollen-Schicht** (`@meimberg/ui/tokens`, neue Datei `roles.css`): `surface-*`, `state-hover`, `state-active`, `state-selected`, `state-tinted`, `state-soft`, `state-solid`, `callout`, `line-subtle`, `line-strong`, `line-tinted`, `text-faint`, `mark-neutral`, `ring-focus`, `ring-halo`, `ring-invalid`, `pressed-ring`, `scrim` und die Farbbedeutungen `tint-*`. Deckkraft, Mischanteil und Randstärke sind Custom Properties `--role-*`, die ein Theme überschreibt. Die Bausteine der Bibliothek zeichnen Zustände mit Rollen; das Aussehen bleibt gleich, nur wo zwei Stellen dieselbe Bedeutung in verschiedener Stärke zeichneten (`/30` und `/35`, `/40` und `/50`), teilen sie jetzt eine.
  - **`Count`** (Particle): der eine Zähler, frei als kleine Fläche (`form="free"`) oder bündiges Fach in einem Bedienelement mit Rand (`form="flush"`), `tone="muted"` oder `"inherit"`, `max`, `atLeast`, `sign`. Gruppenköpfe, Filter-Menü, „Weitere Filter“, Filter und Anzeige, Ansichten-Tabs, `Dashlet`, `MetaCount`, `ActionButton`, `ActionMenu`, Aufschlüsselung, Zielauswahl und `+N` der Mehrfachauswahl zeichnen ihre Zahl damit. `Chip count` ist ein bündiges Fach; neu `Chip countLabel` nennt, was die Zahl zählt.
  - **`Tag`** und **`TagAddButton`** (Atoms): das Schlagwort, rund, 20 px, weich in der Farbe seines Vokabulars (`tint` der Option). Die Werte eines Felds mit `input: 'tags'` sind überall Schlagwörter: Tabellenzelle, `FieldValue`, `RecordValue`, die Chip-Reihe eines Datensatzes und `TagInput`. Eine Mehrfachauswahl ohne `input: 'tags'` behält Chip und Badge. `Tag` hat deutsche Texte im Sprachpaket (`tag`).
  - **Neunte Kontextfarbe `sand`** (warmes Beige, kein Amber): `ContextTint`, `CONTEXT_TINTS`, `--context-sand`, `tint-context-sand` und das Demo-Theme. Ein Theme, das eigene Kontextfarben setzt, ergänzt `--context-sand`.
  - **`meimberg/no-raw-strength`** (`@meimberg/ui/eslint`): meldet Deckkraft auf Farbklassen (`bg-primary/10`) und eigene Farbwerte (`bg-[color-mix(…)]`) im Baustein. `recommended` setzt sie auf `warn`, `colorRules` auf `error`. Eine Anwendung, die Bausteine mit solchen Klassen überschreibt, stellt auf Rollen um.
  - `MetaCount` ohne `solid` zeichnet Symbol und Zahl in der Farbe des Tons ohne eigene Fläche; mit `solid` bleibt die gefüllte Fläche.

## 4.1.0

### Minor Changes

- 146ede8: **Bildsprache auf der Datensatzseite:** Die Datensatzseite sieht aus wie „Todo im Detail“ der Bildsprache.

  - **Flächen:** Die Seite steht auf dem getönten Grund, jeder Abschnitt, die Eigenschaftenspalte und der Verlauf in einer Karte mit Titel in 15 px; in einer Karte gliedern nur Abstand und Haarlinien. Das gilt in `RecordPage`, `FormPage` und für eine `CollectionSection` mit `framed`. Kind-Zeilen in einer Karte verlieren den eigenen Kasten ihrer Tabelle. Formatierter Text (`RichTextField` mit `mode: 'read'`) liest sich ohne Rahmen und Werkzeugleiste; ein Klick auf den Text oder der beim Überfahren erscheinende Stift öffnet den Editor. In Abschnitten der Datensatzseite steht formatierter Text so, auch wenn das Formular ausdrücklich speichert.
  - **Kopf:** Mit einem Feld `role: 'priority'` und einem Feld `role: 'done'` steht vor dem Titel der Abhakkreis (`PriorityCheck` in 28); er hakt über das Erledigt-Feld ab. Neu an `Page` und `PageHeader`: `titleLeading`. Chips einer Priorität und einer überfälligen oder heute fälligen Fälligkeit stehen auf dem getönten Band ihrer Stufe. Neue Angabe der `MetaRow`: `{kind: 'origin', label, icon, reference}` für die Herkunft mit Nummer in Monospace. Eine Person steht in `MetaRow` und in Zellen rund.
  - **Eigenschaften:** `layout: 'property'` an `RecordFields` und `RecordField`, die Eigenschaftenspalte der Datensatzseite nutzt es: Beschriftung in fester Spalte, Werte als Text ohne Rahmen, auch wenn das Formular ausdrücklich speichert; die Zeile hellt beim Überfahren auf, zeigt Pfeil oder Stift und öffnet die Eingabe als ein Bedienelement. Eine Mehrfachauswahl steht dort als Chips mit gestricheltem „Hinzufügen“ (neuer Text `recordField.addValue`); dieser Chip ersetzt auch in der Kopfreihe den Chip mit Plus.
  - **Detail neben der Liste:** `DetailPanel` zeigt seine Felder als Zeilen der Eigenschaftenspalte (`layout` jetzt mit Vorgabe `property` statt `inline`).
  - **Verlauf:** `RecordHistory` ist eine Karte „Verlauf“ mit dem Filter Alles · Notizen · Änderungen im Kopf. Die Eingabe ist ein Rahmen mit Fokusring, Marke des Schreibenden (`compose.author`), „Notiz schreiben …“, Hinweis „⌘ ↵ zum Senden“ (neuer Text `recordHistory.sendHint`) und Senden. Eine Haarlinie läuft durch die Marken (`EventMarker`, eine Größe); Tage stehen als Beschriftung mit Haarlinie, Notizen in einer Sprechblase, Änderungen in einer Zeile „Priorität Normal → Dringend“ mit Werten nach ihrer Rolle. Ein Eintrag ohne Autor zeigt das Zeichen seiner Herkunft (`RecordHistoryEntry.icon`). Die Texte `changed`, `set` und `cleared` lauten jetzt „{field} {from} → {to}“, „{field} {to}“ und „{field} geleert“, „Mitteilung“ heißt „Notiz“.
  - **Zahlen:** Zahl, Betrag, Prozent und Dauer stehen im einzelnen Feld linksbündig, in einer Spalte weiter rechtsbündig. Eine Dauer liest sich am Datensatz mit Einheiten, „1 Std. 30 Min.“; neue Anzeige `display: 'units'` für `formatDuration` und Dauerfelder.

- 82daff5: **Bildsprache, Grundlagen:** Die Bibliothek legt fest, welche Bedeutung welches Mittel trägt; die Übersicht steht im Storybook unter „01 Tokens/Bildsprache“.

  - **Tokens:** Druckskala `--pressure-1` bis `--pressure-4` mit `-text` und `-soft`, geteilt von Priorität und Fälligkeit, und acht Kontextfarben `--context-teal` bis `--context-olive` ohne Rot und Amber, in Hell und Dunkel, als Tailwind-Klassen (`bg-pressure-1`, `text-pressure-1-text`, `bg-pressure-1-soft`, `bg-context-teal`) und im Demo-Theme. Neue Bewegungsrolle `motion-spring`.
  - **Rollen an Feldern:** `role: 'priority'` (`select`, Optionen mit `pressure`), `role: 'due'` (`date`, `datetime`), `role: 'context'` (`select` mit `tint` und `initials` an den Optionen, `reference` mit `tint` und `initials` am Datensatz) und `role: 'done'` (`boolean`). Eine Rolle passt nur zu ihren Feldtypen; dafür sind `SelectFieldDefinition`, `DateFieldDefinition` und `ReferenceFieldDefinition` jetzt Typ-Aliase statt Interfaces. Zelle, `FieldValue`, `RecordValue` und die Chips eines Datensatzes zeigen eine Priorität als Punkt und Wort in der Farbe ihrer Stufe, ein Fälligkeitsdatum als `DueLabel` (ohne Datum nichts statt „–“) und einen Kontext als Kachel mit Namen. Felder ohne Rolle sehen aus wie bisher.
  - **Neue Bausteine:** `ContextTile` und `EventMarker` (Particles), `PriorityCheck` und `DueLabel` (Atoms), Texte auf Deutsch und Englisch.
  - **Typen und Funktionen:** `Pressure`, `ContextTint`, `FieldRole`, `fieldRoleOf`, `dueStatusOf`, `dueDaysOf`, `PRESSURES`, `CONTEXT_TINTS` und `CollectionDefaults.quickFilterGroups` für Schnellfilter unter Überschriften.

- 146ede8: **Bildsprache in Listen und Werkzeugleiste:** Eine Liste sieht aus wie die Todo-Liste der Bildsprache, allein aus den Rollen ihrer Felder.

  - **Zeilen und Kacheln** (`CollectionList`, `CollectionTiles`): Mit einem Feld `role: 'priority'` führt jede Zeile ein `PriorityCheck` in der Stufe ihrer Priorität an, gefüllt, solange das Feld `role: 'done'` Ja ist. Mit `rowForm` und einem `editable` Feld `done` hakt der Kreis ab und speichert das Feld über das Formular der Zeile; sonst ist er eine Markierung. Fälligkeit (`DueLabel`) und Kontext (Kachel in 22 px, ganz am Ende) stehen in festen Spalten über alle Zeilen, ein fehlender Wert lässt seine Spalte leer. Eine erledigte Zeile streicht ihren Titel in der gedämpften Schriftfarbe durch; die Zeile wird nicht blasser, damit der Titel AA hält.
  - **Gruppenköpfe:** Gruppiert nach einem Datum mit `role: 'due'` und `groupBy: 'due'` stehen „Überfällig“ und „Heute“ auf dem getönten Band ihrer Druckstufe, mit Warnzeichen und Uhr; die übrigen Köpfe bleiben ruhig. Gruppiert nach einem Kontext zeigt der Kopf dessen Kachel, nach einer Priorität den Punkt ihrer Stufe. `RowListGroup` hat dafür `pressure`, `GroupMark` die Formen `{context}` und `{pressure}`. Mit einem Feld `role: 'done'` zählt der Kopf nur die offenen Zeilen, in Liste, Kacheln und Tabelle.
  - **Werkzeugleiste:** `quickFilterGroups` stellt die angehefteten Filter unter Überschriften mit Haarlinie dazwischen. Gruppierte Schnellfilter dürfen eine zweite Zeile nehmen; Filter-Menü, Anzeige und Suche bleiben am Ende der ersten. Eine Gruppe rückt erst als Ganzes in „Weitere Filter“, wenn auch zwei Zeilen nicht reichen. Neue Typorolle `eyebrow` (11 px, halbfett, Versalien) für die Überschriften. Eine Priorität und ein Fälligkeitsdatum sind ohne `filterAs` Chips: Punkt und Wort je Stufe, „Überfällig“, „Heute“ und „Diese Woche“ mit Zeichen und Zahl, gedrückt in der Farbe ihrer Stufe; ein Chip ohne Zeilen dimmt sein Zeichen. Die Wahl eines Kontexts zeigt die Kachel bündig am Anfang der Pill, ihr Menü jede Kachel in 22 px; ist auf einen Kontext gefiltert, nimmt der Rahmen der Leiste dessen Farbe an.
  - **Kontrast:** Die Kontextfarben `teal`, `sky`, `indigo`, `violet`, `green` und `olive` sind in Hell oder Dunkel etwas dunkler, damit die weißen Kürzel überall 4,5:1 erreichen; im Demo-Theme ebenso.
  - **Summen einer Dauer:** Gruppenkopf, Fuß der Liste und Summenzeile der Tabelle lesen die Summe einer Dauer mit Einheiten („5 Std. 30 Min.“), solange Feld und Ansicht keine Form setzen (`formatFieldAggregate`); die Zellen bleiben bei 5:30.

## 4.0.0

### Major Changes

- 796d579: Chip-Familie der Kopfreihe eines Datensatzes und Feldformen (`S-07`, `E-08`): Die Reihe `RecordFields layout="chips"` gibt jedem Eintrag eine Höhe (26 px), einen Radius (`rounded-md`) und eine Schrift (`caption`, mittelfett), die der Pills der Werkzeugleiste.

  - **Bearbeitbarer Chip.** Eine Auswahl ist ein Chip mit dem Icon oder Punkt der gewählten Option und einem Pfeil; er öffnet ein Menü mit einer Wahl, Icon je Option und Haken am gewählten Wert, auch per Tastatur (`menuitemradio`). `clear` steht als „Leeren" im Menü. Bruch: Der Chip einer Auswahl ist kein `combobox` mit `option`s mehr, sondern ein Knopf mit Menü; der Chip eines Felds ist 26 statt 32 px hoch. Eine Auswahl mit Suche, Person und Verweis bleiben eine Combobox in Chip-Form (`Combobox size="xs"`), Datum, Monat und Zeitraum ein Picker in Chip-Form (`size="xs"` an `DatePicker`, `MonthPicker`, `DateRangePicker`, neu). Ein Zeitpunkt ist ein Chip, dessen Popover Tag und Uhrzeit hält, statt zweier Eingaben nebeneinander.
  - **Schalter.** Ja/Nein ist ein Schalt-Chip mit der Beschriftung des Feldes und einem Haken, solange er an ist.
  - **Nur lesbarer Chip.** Ein Feld, das am Platz nicht bearbeitet wird (`readOnly` am Platz oder nicht `editable` in der Definition), steht in der Reihe als Chip derselben Form ohne Pfeil und ohne Druckfläche, eine Auswahl mit dem Punkt ihres Tons, ein Ja/Nein-Feld mit `labels` als Beschriftung seines Werts. Damit ersetzt ein Feld den freien `Badge` neben der Reihe, etwa für die Herkunft oder den Status eines Datensatzes. Bruch: Ein nur lesbares Feld in der Reihe war bisher eine Zeile in Feldhöhe. Die Kopfzeile von `RecordPage` liest das Formular, sodass `status` und `meta` eine solche Reihe tragen.
  - **Eingabe der Anwendung.** `editor` am Platz rendert in der Reihe nicht mehr den Chip selbst: Der Chip bleibt der der Bibliothek und öffnet ein Popover mit dem Editor; `FieldEditorContext.appearance` (neu, `'field' | 'chip'`) sagt dem Editor, in welcher Form er steht, `onCommit` schließt das Popover. `display` ist, was der Chip liest. Neu an `FieldInput`: `editor` für die Chip-Form. Bruch: Ein Editor, der seinen eigenen Auslöser rendert, steht jetzt im Popover; der Auslöser entfällt.
  - **Mehrere Werte.** Eine Mehrfachauswahl, mit `create` die Schlagwörter, zeigt ihre Werte als Chips mit Kreuz zum Entfernen und daneben einen Chip mit Plus, der die Eingabe (`TagInput` oder die Liste der Optionen mit Icon) im Popover öffnet; keine Eingabe in Feldhöhe in der Reihe. Neues Label `recordField.removeValue`.
  - **Rich Text lesend.** `RichTextField` steht lesend (`mode="read"`, `readOnly`) auf einer eigenen Fläche mit dem Rahmen eines Felds, bearbeitbar auf der Kartenfläche mit „Bearbeiten" im Kopf der Fläche, nur lesbar gedämpft. Überschriften des Inhalts stehen in der Größe des Fließtexts (`body-sm`), nur fetter; ein langer Text steht in `maxHeight` (neu, Vorgabe 240 px, `false` ohne Grenze) mit „Mehr anzeigen", ein leerer zeigt seinen Leertext auf der Fläche. Neue Labels `richTextField.showMore` und `showLess`. Bruch: Die Fläche und die gedämpften Überschriften ändern das Bild jedes lesenden Rich-Text-Felds.
  - **Feldformen in einer Reihe.** Unter offenen Eingaben (`control`) steht ein nur lesbarer Wert im Rahmen eines Felds, eine Auswahl darin mit Icon oder Punkt wie die Auswahl daneben statt als Badge; ruhig gelesen bleibt er Text. `clear` steht bei Eingaben mit eigenem Leeren (Datum, Zeitpunkt, Monat, Zeitraum, Auswahl, Person, Verweis) im Feld statt als Knopf daneben, solange die Eingabe offen steht; neu `hasOwnClear(field)`, `onClear` und `clearButtonLabel` an `Select`, `allowClear` reicht `FieldInput` an Datum und Zeitpunkt durch. Bruch: Der Knopf „Leeren" neben solchen Feldern entfällt.
  - **Optional.** `optional` an Platz und `FormField` markiert ein Feld, das leer bleiben darf, in festen Worten (`recordField.optional`, „optional") statt eines freien `hint`.
  - **Beispiele.** Die Aufgabe im Dialog zeigt die Chip-Familie mit der Liste als nur lesbarem Chip und dem Ziel, das im Feld leert; Ticket und Auftrag zeigen ihren Status als nur lesbaren Chip im Kopf, das Vorhaben-Detail Status, Kategorie, Fokus und Meilenstein als Reihe nur lesbarer Chips statt Badges.

- 8777d37: Farb-Tokens sind vollständige Farbwerte. Bisher war ein Token ein HSL-Kanal-Tripel ohne Funktion (`--primary: 221 83% 53%`, verwendet als `hsl(var(--primary))`); jetzt ist es ein CSS-Farbwert in beliebiger Schreibweise (`--primary: hsl(221 83% 53%)`, verwendet als `var(--primary)`). Ein Theme kann damit auch Transparenz und andere Schreibweisen als HSL festlegen.

  **Umstellung einer Anwendung:** `pnpm exec meimberg-ui-codemod-colors src` schreibt Token-Deklarationen und Verwendungen um; Transparenz wird zu `color-mix(in srgb, var(--token) 40%, transparent)`. Stellen, an denen `hsl()` aus einem Laufzeitwert zusammengesetzt wird, meldet das Skript.

  **Geänderte Prop:** `FormDialog.heroTint` erwartet einen vollständigen Farbwert statt eines Kanal-Tripels.

- 27289f6: `DataTable` ist auf TanStack Table neu umgesetzt und rendert Zeilen aus Felddefinitionen. Die bisherige Spalten-API (`DataTableColumn` mit `header`, `cell`, `cardLabel`, `hideOnCard`) entfällt.

  **Neu:** Sortierung mit mehreren Spalten, Auswahl mit Bereich und je Gruppe, Gruppierung mit Summen, feste Spalten, Spaltenbreite, Virtualisierung, Server-Betrieb, Zustände für Laden, Fehler und Leer, Bedienung mit der Tastatur.

  **Umstellung:** Die Spalten werden zu Feldern (`defineFields`), `columns={…}` zu `fields={…}`, `getRowKey` zu `getRowId`. Eine eigene Zelldarstellung wandert aus `cell` in die Prop `cells` unter der Kennung des Feldes.

- 2e83323: Ebenen nach der Zusammensetzung (`E-07`): Tokens und Layout sind eigene Ebenen, dazu Particles, Atoms, Molecules, Organisms und Templates.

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

- 5734c5e: `ListPage` ist der Seitentyp `ST-01` mit festen Zonen und liest eine Sammlung. Die freien Slots `filters`, `view`, `search`, `filterActions`, `filterTint`, `filterBelow` und `children` entfallen, ebenso `FilterBar` mit `FilterBarProps`.

  **Neu an `ListPage`:** `collection` (aus `useCollection`), `content` mit einem Inhalt-Baustein je Ansichtsart, `intro`, `toolbarActions`, `viewTypes`, `displayOptions`, `rowActions`, `onRowOpen`, `bulkActions`, `aside`, `asideTitle`, `pageSize`, `totals`, `searchPlaceholder`. Die Seite zeigt Ansichtenleiste, Werkzeugleiste, Filterzeile, Inhalt, Auswahlleiste, Fuß und Seitenleiste in fester Reihenfolge; eine Zone ohne Inhalt blendet sich aus.

  **Neue Inhalt-Bausteine an der Sammlung:** `CollectionTable` (`DataTable`), `CollectionList` (Zeilenliste mit `renderRow`), `CollectionTiles` (Kartenraster mit `renderTile`). Sortierung, Gruppierung mit Summen, Auswahl, Zeilenaktionen, Dichte und die Zustände Laden, Leer und Fehler verhalten sich in allen drei gleich. `RowList` ist die Zeilenliste ohne Sammlung. `CollectionSection` ist eine Sammlung innerhalb einer anderen Seite, mit Werkzeugleiste nur auf Wunsch.

  **Neu an `Page`:** `actions` nimmt neben `ReactNode` auch `Action[]` (erste Aktion als Hauptknopf, bis zu zwei weitere als Knöpfe, der Rest im Menü), dazu `linkComponent` für Aktionen mit `href` und der Slot `banner` unter dem Seitenkopf. Die bisherige Nutzung von `Page` bleibt gültig.

  **Umstellung:** Die Felder der Liste einmal mit `defineFields` beschreiben, den Zustand mit `useCollection` halten und an `ListPage` geben. Filter, Sortierung, Suche und Ansichtsumschalter aus den alten Slots entfallen ersatzlos, sie entstehen aus Feldern und Sammlung. Die bisherigen `children` werden zu `content`: eine Tabelle zu `CollectionTable`, eigene Zeilen zu `CollectionList` mit `renderRow`, eigene Karten zu `CollectionTiles` mit `renderTile`. Eine `FilterBar` über einer Liste innerhalb einer Seite wird eine `CollectionSection` mit `toolbar`.

- a9c941b: Fehlende Bausteine nach `E-08`: Meta-Reihe, Zeichen im Gruppenkopf, Kacheln als Verweis, Dashlet, Aktionen am Banner.

  - **Meta-Reihe.** Neu `MetaRow` mit `MetaItem`: die Angaben eines Datensatzes als Beschreibungen, `text`, `value` (Wert eines Felds, formatiert und getönt wie in seiner Spalte), `badge`, `count`, `link` (über die Verweis-Komponente, `external`), `person`, `mark` und `field` (ein Feld des umgebenden Formulars als Chip, mit `presentation: 'control'` offen). Jeder Eintrag steht in der Höhe der Chip-Familie (26 px), mit einem Radius und einer Schrift; `width` und `align` geben einem Eintrag in der breiten Zeile einer Liste eine Spalte. Bruch: `meta` von `RowParts`, `TileParts` und `FlowEntryParts`, `meta` von `Page` und `PageHeader` und `status` von `RecordPage` und `DetailPanel` nehmen `MetaItem[]` statt eines freien Elements.
  - **Zeichen im Gruppenkopf.** Tabelle, Zeilenliste und Kartenraster zeigen vor der Beschriftung einer Gruppe von selbst das Zeichen ihres Werts: das Icon einer Option in ihrem Ton, sonst den Punkt ihres Tons, das Bild einer Person oder eines Verweises mit Bild; auch neben einem eigenen `groupLabel`. Neu `RowListGroup.mark` und der Typ `GroupMark`. Bruch im Bild: Gruppenköpfe nach einem Feld mit Tönen oder Icons zeigen ein Zeichen mehr.
  - **Kacheln als Verweis.** `KpiTile href` und `SelectableTile href` machen die ganze Kachel zu einem Verweis über die Verweis-Komponente der Provider, mit Zeiger, Hover und Fokusring einer Kachel der Liste; `SelectableTile` markiert die aktuelle Seite mit `aria-current="page"`. Eine `KpiTile` filtert oder verweist. Eine gebundene `KpiTile` und eine Kachel von `CollectionTiles` haben denselben Hover. Bruch: die Props von `SelectableTile` sind eine Vereinigung aus Schalter und Verweis.
  - **Dashlet.** Neu `Dashlet`, die Karte einer Übersichtsseite: Kopf mit `title`, `count`, `description`, `meta`, `actions` als Daten und `allHref` („Alle anzeigen"), darunter der Inhalt, mit `loading`, `empty` und `flush`. Neue Labels `dashlet.showAll` und `dashlet.loading`.
  - **Banner.** Bruch: `InfoBanner.actions` nimmt `Action[]` statt eines freien Elements, bis zu zwei als kleine Knöpfe mit Rahmen, der Rest im Menü; neu `linkComponent`.

- 796d579: Schnellfilter der Werkzeugleiste (`S-07`, `E-08`): Ein angehefteter Filter bietet nie eine Wahl des Operators; die Operatoren stehen im Filter-Menü. Die Leiste gibt jedem angehefteten Filter Form und Platz vor.

  - **Formen nach Feld.** `FilterControl` öffnet für ein Auswahl-, Personen- oder Verweisfeld mit `maxValues: 1` ein Menü mit „Alle", dem Icon jeder Option (`FieldOption.icon`), ihrer Zahl, wo die Sammlung sie kennt, und einem Haken am gewählten Wert; die Pill zeigt den gewählten Wert mit Icon, sonst die Beschriftung des Feldes. Mit mehreren Werten öffnet es eine Liste mit Kästchen, Icon und Zahl. Jedes andere Feld öffnet den Wert-Editor seines ersten Operators. Datumsfelder behalten ihre Chips (`filterChips`).
  - **Andere Bedingungen.** Eine Bedingung, die der Schnellfilter nicht ausdrückt („ist keines von", zwei Bedingungen auf dem Feld), steht als Pill mit ihrer Beschreibung und öffnet das Filter-Menü an ihrem Feld (`FilterPanel initialField`).
  - **Beschriftung.** Eine Pill heißt nach dem Feld, solange sie nichts trägt, und nach Feld und Werten, sobald sie etwas trägt, nie nach dem Operator („Fällig: Diese Woche").
  - **Ja/Nein als Schalter.** Ein Ja/Nein-Feld ohne `filterAs` ist angeheftet ein Chip mit der Beschriftung des Feldes, gedrückt `is true` (`filterAs: 'toggle'`, neuer Typ `BooleanFilterPresentation`); `filterAs: 'chips'` zeigt einen Ja- und einen Nein-Chip. Ein Ja/Nein-Feld, das über `filterValues` einen Wert bietet, ist ein Chip mit der Beschriftung des Feldes und seiner Zahl. Bruch: `filterAs: 'menu'` gibt es an Ja/Nein-Feldern nicht mehr.
  - **Eine Form.** Pills, Chips, Schalter und „Weitere Filter" einer Leiste haben eine Höhe, einen Radius und eine Schrift; ein Chip zeigt das Icon seiner Option. Bruch: Die Chips der Leiste sind nicht mehr rund, eine Pill mit Bedingung ist getönt wie ein gedrückter Chip.
  - **Eine Zeile.** Die angehefteten Filter bleiben in einer Zeile; was nicht passt, rückt von hinten in das Menü „Weitere Filter" am Ende der Zeile, das die Bedingungen darin zählt. Bruch: keine zweite Zeile mehr, `FilterMenu` verliert `hiddenPinned`, das Sprachpaket `filterMenu.hiddenCount`; neu sind `toolbar.moreFilters` und `filterMenu.all`.
  - **Vorgabe an der Sammlung.** `defaults.pinnedFilters` (neuer Typ `CollectionDefaults`) gilt für jede Ansicht ohne eigene `pinnedFilters`, Ansichten des Benutzers und eine Sammlung ohne Ansichten eingeschlossen; „Speichern als…" übernimmt die Liste der aktiven Ansicht. `useCollection`, `useUrlCollection`, `parseCollection` und `serializeCollection` nehmen dieselben `defaults`; die Liste gehört nicht zum Zustand und nicht in die Adresse. Neu: `collection.pinnedFilters`, `pinnedFiltersOf(view, defaults)`.
  - **Grenze der Werte.** Eine Wahl eines Werts im Filter-Menü steht bei `maxValues: 1` als Liste mit Haken statt Kästchen. `filterWriter.toggle`, das auch `KpiTile filter` schreibt, hält sich an `maxValues`: bei 1 ersetzt der Wert den gewählten.
  - **Beispiele.** Der Bereich der Beispiel-Anwendung ist ein Feld, einmal definiert (`contextField()`), mit Icon je Bereich und `maxValues: 1`; die Listen heften ihre Filter über `defaults.pinnedFilters` an, „Erledigt" ist ein Schalter.

- 796d579: Aktionszonen, Zeilen und Kacheln (`S-07`, `E-08`): Leisten, Köpfe, Füße, Zeilen und Kacheln nehmen Aktionen und Teile als Daten und geben jedem Eintrag Größe, Form und Abstand.

  **Kacheln:** `renderTile` gibt `TileParts` zurück (`title`, `leading`, `meta`, `body`, `footer`). Leading, Meta und das Zeilenmenü stehen in der ersten Zeile des Kopfs, der Titel darunter über die ganze Breite, höchstens zwei Zeilen, als Überschrift eine Ebene unter der Gruppe; ohne Leading und Meta steht er in der ersten Zeile. Ein langes Datum oder das Menü verdrängen den Titel nicht mehr. Im Fluss nimmt `renderTile` `title`, `leading` und `meta`. `minTileWidth` hat die Vorgabe `18rem`. Bruch.

  **Zeilen:** `renderRow` an `CollectionList` und `RowList` gibt `RowParts` zurück (`title`, `leading`, `description`, `meta`). Die Zeile richtet sich nach ihrer eigenen Breite: ab 28rem Titel und Meta in einer Zeile, schmaler Meta unter dem Titel und der Titel in bis zu zwei Zeilen. Bruch.

  **Aktionen an Zeile und Kachel:** Das Menü hält alle Aktionen, die direkte zuerst; ihr Knopf steht nur in einer breiten Zeile oder Kachel, eine schmale zeigt das Menü allein.

  **Rückfrage:** `Action.confirm` (`true` oder `{title, description, confirmLabel}`) fragt vor `run`, mit demselben Dialog in Seitenkopf, Menüs, Kontextmenü, Auswahlleiste, Detail, Dialogen, auf der Taste und in der Palette. `UiProviders` stellt ihn, `ActionConfirmHostProvider` ist für eigene Provider-Bäume exportiert. Neue Labels `actionConfirm`.

  **Seitenkopf:** `Page.actions` nimmt nur `Action[]`. `PageHeader` hat `actions` und `linkComponent` statt `children`, `actionLabel`, `actionIcon` und `onAction`. Bruch.

  **Dialog:** `FormDialog.footerActions` nimmt `Action[]`, `footerInfo` Text. Statt freier Werte nimmt der Dialog Stufen: `size` (`sm`, `md`, `lg`, `xl`) statt `maxWidth`, `purpose` (`create`, `save`) für Beschriftung und Icon des Speichern-Knopfs, `icon` mit `iconTone`. `submitIcon` entfällt, `submitTone` kennt nur `destructive`, `submitLabel` ist Text. Neues Label `formDialog.create`. Bruch.

  **Kopfleiste:** `AppShell` hat statt `headerEnd` die Zone `headerActions` (Icon-Knöpfe in der Größe der Leiste, in der Palette) und die Ausgänge `themeToggle` und `userMenu`. Neues Label `appShell.appActions`. `ThemeToggle` und `SegmentedControl` haben die Größe `sm`. Bruch.

  **Weitere Zonen:** `SectionCardHeader` nimmt `actions: Action[]` statt `action`, `CardActions` nimmt `actions: RowActions` statt freier Kinder, `EmptyState` nimmt `action: Action` statt `actionLabel`, `onAction` und eines freien Elements und nennt eine Aktion, die nichts tut, während der Entwicklung in der Konsole. `Badge` gibt `leading` die Größe vor. Der Gruppenkopf gibt einem eigenen `groupLabel` eine Zeile und Icons in Schriftgröße. Bruch.

  **Lint:** neue Regeln `meimberg/no-own-buttons-in-zones` (eigene Knöpfe in Zeilen, Kacheln und passiven Teilen von Köpfen) und `meimberg/no-badge-beside-chip-fields` (rohe Badges neben `RecordFields layout="chips"`), in `recommended` als `warn`, mit `zoneRules(files)` als `error`. `meimberg/no-server-icon-props` prüft nur noch `icon`.

### Minor Changes

- ac2425c: Bausteine, Felder und Abschnitte aus dem Abgleich der Beispiele mit ihren Vorlagen fertig (Lücken 47, 51, 52 mit 92, 54, 55, 56, 79, 81, 82, 88, 89, 90).

  **Einklappbarer Abschnitt (Lücke 47):** Neues Molecule `CollapsibleSection`: ein Abschnitt mit Titel, der seinen Inhalt auf- und zuklappt, für den Banner-Platz und freie Seiten. Der Titel ist ein Knopf in der Überschrift mit `aria-expanded`; geschlossen bleibt der Inhalt eingehängt und behält seinen Zustand. `open` mit `onOpenChange` oder `defaultOpen`, dazu `description`, `meta`, `headingLevel` und `framed`.

  **Runde Checkbox mit Ton (Lücke 51):** `Checkbox` nimmt `shape` (`square` | `round`) und `tone`. Rand und Füllung stehen im Ton, ungewählt mit einer leichten Tönung, etwa der Erledigt-Schalter einer Aufgabe in der Farbe ihrer Priorität.

  **Fortschritt (Lücken 52 und 92):** `PercentBar` steht mit `label` oder `aria-label` allein als Fortschrittsanzeige (`role="progressbar"`, Wert von 0 bis 100); `label` steht sichtbar über dem Balken, der Wert am Ende der Zeile. `size="sm"` zeichnet eine Linie von 2 px. In Zelle, Feld und Kachel bleibt der Balken passiv. Apps brauchen `@meimberg/ui/ui/progress` dafür nicht mehr.

  **Kachel „Alle" (Lücke 54):** `KpiTile filter={{field}}` ohne `value` ist gedrückt, solange das Feld keinen Filter trägt, und entfernt beim Klick jede Bedingung auf dem Feld. `KpiTileFilter.value` ist dafür optional.

  **Fünf Spalten (Lücke 55):** `Grid columns` nimmt 1 bis 6 (und 12), auch je Breakpoint, etwa `{base: 2, md: 3, xl: 5}`.

  **Zweite Zeile an der Kachel (Lücke 56):** `SelectableTile description` ist eine gedämpfte zweite Zeile unter der Beschriftung; `TileGrid` reicht sie je Kachel weiter.

  **Unsichtbare Beschriftung (Lücke 79):** `labelHidden` am Platz eines Felds (`FieldPlacement`, `RecordField`) blendet die Beschriftung aus; sie bleibt der zugängliche Name der Eingabe.

  **Aktionen bleiben oben rechts (Lücke 81):** Im schmalen Abschnitt von `CollectionSection` brechen nur Titel und Unterzeile um, die Aktionen bleiben stehen.

  **Wertung als Chip (Lücke 82):** Eine Punkte-Wertung zeigt im Chip ihre Punkte klein statt der Zahl; der Chip heißt etwa „Gewichtung: 3 von 5". `WeightDots` nimmt `size` (`sm` | `md`).

  **Eine Schriftstufe für Feld-Auslöser (Lücke 88):** `DatePicker`, `MonthPicker`, `DateRangePicker` und `DateTimePicker` stehen in der Schriftstufe von `Select` und `TextField` (`body-sm`), auch mit `size="lg"`.

  **Ein Label fürs Leeren (Lücke 89):** Das X einer Auswahl an einem Feld heißt wie die Aktion `clear` (`recordField.clear`, „Leeren"), im Chip wie im Feld, an Datum, Zeitpunkt, Monat und Zeitraum. `DateTimePickerLabels` hat dafür `clear`.

  **Begleitwert bricht mit (Lücke 90):** Lesend sind Wert und `suffix` eine Zeile Text und brechen gemeinsam um; neben einem Balken steht der Begleitwert weiter daneben.

  **Umstellung:** Nichts ist Pflicht. Wer `ui/progress` nutzt, kann auf `PercentBar` mit `label` oder `size="sm"` umstellen. Tests, die das X eines Datums im Chip als „Datum löschen" suchen, suchen es als „Leeren". Wer `DateTimePickerLabels` vollständig setzt, ergänzt `clear`.

- 61c4850: **Enter in Befehlspalette und Filtermenü:** Enter führt in der Befehlspalette den ersten verfügbaren Eintrag aus, auch im selben Moment, in dem die Treffer einer Suche eintreffen oder eine Unterseite aufgeht. In der Feldsuche des Filtermenüs öffnet Enter das Feld, wenn die Suche genau eines übrig lässt.

  **Scrollbare Rahmen per Tastatur:** `ScrollableContent` und der Rahmen von `Table` sind fokussierbar und zeigen den Fokusring, solange ihr Inhalt überläuft; passt er, gibt es keinen Tab-Stopp. `ScrollableContent label` macht den Rahmen zur benannten Region.

  **Überschriften folgen der Gliederung:** Gruppen und Kacheln einer Listenseite stehen eine und zwei Ebenen unter der Seitenüberschrift (h2, h3), in einer `CollectionSection` unter ihrem `headingLevel`. Aufgaben in Markdown tragen den Text ihres Punkts als Namen.

- b71080d: Listen auf Sammlungen: Einträge lassen sich auf Ziele der Anwendung ziehen, Blättern mit Cursor lädt neu und nimmt Zeilen heraus, und Gruppen, Suche, Auswertung und Ansichten halten sich genauer an die Felder.

  - **Ziehen auf Ziele der Anwendung.** `rowDraggable` an `CollectionList`, `CollectionTiles` und `RowList` macht Einträge ziehbar, unabhängig von der Gruppierung (`true` oder eine Funktion je Zeile). `onRowDragStart({row, id, dataTransfer})` und `onRowDragEnd({row, id, dropped})` melden Beginn und Ende, das Ende auch, wenn der Eintrag beim Ablegen aus der Liste verschwindet. Das Ziehen trägt die Kennung als `text/plain` und als `ROW_DRAG_TYPE`. Das Verschieben zwischen Gruppen bleibt, wie es war; eine Gruppe ist nur für Einträge ein Ziel, die ihre Gruppe wechseln können. Neue Typen: `RowDrag`, `RowDragStart`, `RowDragEnd`, `RowDragProps`.
  - **`RowGroupChange`** ist aus dem Root-Barrel als Typ erreichbar; ein Test hält das fest.
  - **Blättern mit Cursor.** `collection.removeRows(ids)` nimmt Zeilen heraus, ohne neu zu laden; die geladenen Cursor bleiben, die Zeilen bleiben draußen, bis die Anwendung neue `rows` übergibt. `collection.loadFromStart()` lädt nach einer Änderung der Daten ab dem ersten Cursor neu und lässt die gehaltenen Zeilen stehen, bis die Antwort da ist: während `loading` und solange die Zeilen die des vorigen Cursors sind.
  - **Gruppenzähler bei Cursor.** Ohne `groups` der Antwort und solange ein Cursor folgt, zählt die Gruppe der letzten Zeile als Untergrenze („50+“, für Screenreader „Mindestens 50 Einträge“), in Liste, Kartenraster und Tabelle. Neue Beschriftungen `rowList.rowCountAtLeast` und `dataTable.rowCountAtLeast`, neue Eigenschaft `moreRows` an `DataTable`.
  - **`alwaysGroups`** nimmt Schlüssel je Gruppierungsfeld, etwa `{focus: ['true']}`; die bisherigen Formen bleiben. Im Server-Betrieb ohne `groups` steht eine fehlende Gruppe jetzt an ihrem Platz in der Reihenfolge des Felds wie im Client-Betrieb, statt hinten angehängt zu werden; mit `groups` bleibt sie hinten. Das gilt auch für `DataTable` und `CollectionTable`.
  - **Suche abschaltbar.** `ListPage` nimmt `search`. Ohne Angabe zeigt die Werkzeugleiste die Suche nur noch, solange ein Feld durchsuchbar ist (`searchable`); eine Liste ohne solches Feld verliert also ihr Suchfeld. Im Server-Betrieb markiert die Anwendung die Felder, in die der Server schaut, oder gibt `search` an.
  - **`CollectionBreakdown`** schaltet einen Wert mit dem ersten Operator, den das Feld erlaubt, etwa `all`, statt immer mit `in`; ohne passenden Operator ist kein Wert ein Schalter. `filterValues` und `maxValues` gelten wie an den Chips.
  - **`filterScope: 'page'`** am Feld: Die Bedingungen des Felds gehören der Seite, nicht der Ansicht. Sie machen die Ansicht nicht „geändert“, bleiben beim Zurücksetzen und beim Wechsel der Ansicht, zählen in den Zahlen der Ansichten mit und gehören nicht zu einer gespeicherten Ansicht. `isStateDirty` und `diffState` lassen sie mit `{fields}` aus.

- 32ff829: Sammlung, Filter und Ansichten aus der Umstellung einer App auf die Bibliothek (Lücken 94 bis 99 und 105).

  **Filter eines Felds einschränken (Lücke 94):** Eine Felddefinition nimmt `operators` (die Operatoren ihres Filters als Teilmenge der Operatoren ihres Typs, der erste ist die Vorgabe), `filterValues` (die Werte, die eine Bedingung nennen darf, an Auswahl-, Mehrfachauswahl-, Verweis-, Personen- und Ja/Nein-Feldern; `['true']` macht ein Ja/Nein-Feld, das nur „Ja" filtert) und `maxValues` (höchstens so viele Werte je Bedingung). Filter-Menü und Chips bieten nur das an; mit `maxValues: 1` ersetzt eine Wahl die vorige, mit mehr sind die übrigen Werte an der Grenze gesperrt. `isFilterValid`, `applyFilters` und `parseCollection` halten sich daran, eine Adresse kann also keine Bedingung einschleusen, die der Server ablehnt.

  **Grundbedingungen einer Ansicht (Lücke 95):** `CollectionView.baseFilters` gelten, solange die Ansicht aktiv ist, stehen in keinem Chip, zählen nicht als Abweichung und bleiben bei „Alle entfernen". Das Filter-Menü listet sie unter den Feldern als Teil der Ansicht. Die Sammlung wendet sie im Client-Betrieb an (Zeilen, Zähler der Tabs und Chips, `rowsIgnoringFilter`), `collection.baseFilters` trägt sie; ein Server nimmt `appliedFilters(snapshot, views)`. „Speichern als…" übernimmt sie, eine eigene Ansicht trägt sie in der Adresse unter ihren Filtern.

  **Standardansicht je Benutzer (Lücke 96):** `useCollection` nimmt `userDefaultView` und `onUserDefaultViewChange`; die Ansicht des Benutzers gewinnt gegen `defaultView`. `ViewTabs` bietet dann am aktiven Tab jeder Ansicht „Als Standard". `useUrlCollection`, `parseCollection` und `serializeCollection` nehmen `userDefaultView`: Eine Adresse ohne Parameter der Sammlung öffnet sie, die Standardansicht der Anwendung steht dann mit ihrer Kennung in der Adresse, damit ein Link bei jedem dieselbe Ansicht öffnet. Neu an der Sammlung: `defaultView`, `userDefaultView`, `setUserDefaultView`.

  **Blättern mit Cursor (Lücke 97):** Im Server-Betrieb ohne Gesamtzahl nimmt `useCollection` `nextCursor`. Der Fuß bietet „Weitere laden" und „Von vorn zeigen", der Cursor steht als `snapshot.after` im Zustand und als `after=` in der Adresse. Die Sammlung behält die schon geladenen Zeilen und fügt die des nächsten Cursors an; Filter, Suche, Sortierung, Gruppierung und Ansicht beginnen wieder von vorn. Neu an der Sammlung: `nextCursor`, `startsAfter`, `loadMore`, `loadFromStart`.

  **Gruppierung nach Alter (Lücke 98):** `groupBy: 'age'` an einem Datums- oder Zeitpunktfeld bildet die Gruppen Älter, Diese Woche, Gestern, Heute und Ohne Datum (`AGE_GROUP_KEYS`), gegen `today` der Sammlung und den Wochenanfang der Datums-Locale. Die Beschriftungen stehen unter `dataTable` (`ageToday`, `ageYesterday`, `ageThisWeek`, `ageOlder`).

  **Filter nur bei passenden Zeilen (Lücke 99):** `filterWhen` am Feld entscheidet, ob sein angehefteter Filter in der Werkzeugleiste steht: `'matches'` nur, solange einer seiner Werte eine Zeile behält (im Server-Betrieb aus `filterCounts`), oder eine Funktion `({rows, filters}) => boolean`. Ein Chip ohne Treffer entfällt dann, statt „0" zu zeigen; ein Feld mit Bedingung zeigt seinen Filter immer.

  **Enthält alle (Lücke 105):** Neuer Operator `all` („enthält alle von") für Mehrfachauswahlen, im Filter des Clients, in der Adresse (`f.tags=all:a,b`) und im Filter-Menü. `FilterOperatorLabels` hat dafür `all`.

  **Dazu:** `collection.unfilteredTotal` ist die Zahl der Zeilen der Ansicht ohne Filter und Suche (im Server-Betrieb die Option `unfilteredTotal`), damit ein Inhalt „nichts da" von „nichts passt" unterscheidet.

  **Umstellung:** Nichts ist Pflicht. Wer `FilterOperatorLabels`, `ViewTabsLabels`, `FilterMenuLabels`, `ListFooterLabels`, `DataTableLabels` oder `GroupRowsLabels` vollständig setzt, ergänzt die neuen Schlüssel. Eine Mehrfachauswahl bietet im Filter-Menü jetzt „enthält alle von"; wer das nicht beantworten kann, setzt `operators` am Feld.

- 8f1f7d4: Die Sammlung: der eine Zustand einer Liste, den jede Zone liest und schreibt.

  **Zustand und Ansichten:** `CollectionState` hält Filter, Suche, Sortierung, Gruppierung, sichtbare Spalten, Spaltenbreiten, Dichte, Ansichtsart und Anzeigeoptionen. `CollectionView` ist ein gespeicherter Zustand, mitgelieferte Ansichten sind `readonly`. `useCollection` hält den Zustand und liefert die Zeilen, die zu Filter und Suche passen (`collection.rows`); sortiert und gruppiert werden sie im Inhalt-Baustein. Mit `pageSize` ist `collection.rows` die aktuelle Seite, geschnitten aus den sortierten und gruppierten Zeilen. Im Server-Betrieb bleiben die Zeilen, wie die Anwendung sie übergibt. Eine Seite hinter der letzten wird zur letzten, im Snapshot und in der Adresse. `fields`, `rows`, `views`, `userViews`, `viewTypes` und `selection` sind `readonly`-Listen; `DEFAULT_COLLECTION_STATE` ist eingefroren. Eine gespeicherte Ansicht wird ohne Bedingungen auf Felder aufgelöst, die es nicht mehr gibt. `CollectionProvider` und `useCollectionContext` reichen die Sammlung an die Zonen, `useLocalStorageViews` speichert eigene Ansichten im Browser.

  **Filter:** `FilterCondition` aus Feld, Operator und Werten; die Operatoren je Feldart stehen in `FILTER_OPERATORS`. Ein Datumswert darf ein Zeitraum-Kürzel sein (`@thisWeek`), ein Personen- oder Verweiswert `@me` für den angemeldeten Benutzer. Beide werden beim Anwenden aufgelöst, eine gespeicherte Ansicht bleibt also am nächsten Tag und für jeden Benutzer richtig. Ein Datums-Kürzel gilt nur, wenn es eine der Voreinstellungen ist (`DATE_RANGE_PRESET_IDS`). Der Wert eines Personen- oder Verweisfelds ist genau ein Datensatz; Filter, Suche, Sortierung und Gruppierung lesen ihn gleich. Ein Datum mit Zeitanteil zählt überall zu seinem Tag. `applyFilters`, `applySearch`, `sortRows`, `groupRows` und `pageRows` rechnen ohne React.

  **Adresse:** `serializeCollection` und `parseCollection` schreiben und lesen den Zustand als Parameter (`view`, `q`, `f.<feld>`, `sort`, `group`, `cols`, `w.<feld>`, `density`, `as`, `d.<option>`, `page`). Von einer mitgelieferten Ansicht (`readonly: true`) steht nur die Abweichung in der Adresse. Eine Ansicht eines Benutzers steht mit ihrer Kennung und dem ganzen Zustand darin, damit ein Link auch bei jemandem dieselbe Liste öffnet, der die Ansicht nicht hat. `parseCollection` nimmt `viewTypes` und liest dann nur angebotene Ansichtsarten; `sort` und `group` nehmen nur sortierbare und gruppierbare Felder. `serializeCollection` nimmt `fields` und lässt dann eine Spaltenliste mit allen Feldern weg, wie die Sammlung sie nicht als Abweichung zählt. Die Präfixe `f`, `d` und `w` werden mit einem Fehler abgelehnt.

  **Neue Einstiege:**

  - `@meimberg/ui/collection`: Felder, Zustand, Adresse, Filter und Formate ohne React und ohne Client-Module. Eine Server-Komponente liest die Adresse mit demselben Code wie der Client.
  - `@meimberg/ui/next`: `useUrlCollection` hält den Zustand einer Sammlung in der Adresse einer Next.js-App. Der einzige Einstieg, der `next/*` importiert.

  **Suche:** `applySearch` und die Suche der Sammlung finden Zahlen und Daten auch so, wie die Tabelle sie in der Sprache zeigt (`06.05.2026`, `1.234,50`). Ein Feld sagt mit `searchable`, ob die Suche hineinschaut; die Vorgabe folgt `filterable`.

  **Woche und Tag:** Die Sammlung liest den Wochenanfang aus der Datums-Locale, die reinen Funktionen beginnen ohne Angabe am Montag. `weekStartOf(dateLocale)` liefert den Wert für einen Server. Eine Anwendung, die auf dem Server rendert, übergibt `today`.

  **Next.js:** `useUrlCollection` nimmt `userViews` als eigene Option. Beide Hooks lesen eine gemeinsame Konfiguration: `const config = {fields, views, userViews, defaults, defaultView, viewTypes}`, dann `useUrlCollection(config)` und `useCollection({...config, id, rows, getRowId, ...address})`. Zwei Sammlungen in einer Adresse bauen ihre Änderungen aufeinander auf, auch wenn eine Navigation noch unterwegs ist.

  **Gesteuerter Zustand:** Übernimmt der Besitzer eines gesteuerten Snapshots eine Änderung nicht, baut die nächste Änderung auf seinem Snapshot auf und nicht auf der abgelehnten.

  **Öffentliche Namen:** `@meimberg/ui` und `@meimberg/ui/collection` exportieren aus dem Zustand der Sammlung eine feste Liste von Namen. Für den Datensatz eines Verweises gibt es `getFieldReference(value)`.

- 32ff829: Inhalt-Bausteine, Abschnitt und Ladezustand der Listenseite aus der Umstellung einer App auf die Bibliothek (Lücken 93, 100 bis 104 und 106).

  **Ladezustand der Listenseite (Lücke 93):** Neues Template `ListPageSkeleton` für die Zeit, bevor es die Sammlung gibt, etwa als `loading.tsx` im App Router: Seitenkopf wie `Page`, darunter Ansichtenleiste (`views`), Werkzeugleiste (`filters`), Inhalt im Ladezustand der Ansichtsart (`viewType`: `table`, `list`, `tiles`, `flow`; `rows`, `columns`, `minTileWidth`) und Fuß (`footer`) als Platzhalter an den Stellen und in den Höhen von `ListPage`, dazu `density` und `layout`. Die Platzhalter sind für Hilfstechnik ausgeblendet, eine Statusmeldung sagt „Liste lädt" (neues Label `listPage.loading`). Ohne Zustand und Hook rendert die Komponente in einer Server-Komponente. Der Next-Starter zeigt sie unter `/requests`.

  **Nichts da oder nichts passt (Lücke 100):** `CollectionTable`, `CollectionList` und `CollectionTiles` nehmen `emptyAll` für eine Sammlung ohne jede Zeile; `empty` gilt, wenn Filter oder Suche alle Zeilen ausschließen. Ohne `empty` zeigen sie dann „Keine Treffer" statt „Noch nichts da" (neue Labels `noMatchesTitle` und `noMatchesDescription` in `rowList` und `dataTable`). Im Server-Betrieb liest die Unterscheidung `unfilteredTotal` der Sammlung; ohne diese Zahl gilt eine leere Antwort ohne Filter und Suche als „nichts da".

  **Zeile in eine andere Gruppe ziehen (Lücke 101):** `CollectionList` und `CollectionTiles` nehmen `onRowGroupChange({row, field, value, from, to})`. Solange die Sammlung nach einem Feld gruppiert ist, das für die Zeile `editable` ist und dessen Gruppen Werte sind (Auswahl, Ja/Nein, Verweis, Person, Text, Zahl, Datum je Tag), lässt sich ein Eintrag auf eine andere Gruppe ziehen; die Bibliothek hebt die Zielgruppe hervor. Ohne Maus führt „Verschieben nach" im Zeilen- und Kontextmenü zu denselben Gruppen, der Fokus geht mit. Ein Promise markiert den Eintrag als beschäftigt. Neues Label `rowList.moveToGroup`.

  **`CollectionSection` mit Auswahlleiste und Inhalt je Ansichtsart (Lücke 102):** `bulkActions(rows)` bietet die Auswahl an und zeigt die Auswahlleiste unter den Zeilen, bei `framed` in der Karte. `content` nimmt wie an `ListPage` einen Inhalt-Baustein je Ansichtsart, `viewTypes` beschriftet sie im Anzeige-Menü; `children` ist damit optional.

  **Hervorgehobene Karte (Lücke 103):** `tileEmphasis(row)` an `CollectionTiles` hebt eine Karte als Ganzes hervor: getönte Fläche und Rahmen in der Primärfarbe, unterscheidbar von der Auswahl. `tileTone` aus Lücke 53 bleibt für den Ton als Leiste.

  **Fluss als Form des Kartenrasters (Lücke 104):** `CollectionTiles layout="flow"` stellt die Einträge umbrechend wie Wörter, etwa als Wolke von Schlagwörtern; `weight(row)` setzt die Schriftgröße in fünf Stufen vom leichtesten bis zum schwersten Eintrag. Tastatur, Auswahl, Aktionen, Verweise, Gruppen, Laden, Leer und Fehler gelten wie im Raster; hoch und runter führen zum nächsten Eintrag der Zeile darüber oder darunter.

  **Gruppen ohne Zeilen (Lücke 106):** `alwaysGroups` (Schlüssel oder `true` für jede Gruppe, die das Feld ohne Zeilen bilden kann) an `DataTable`, `CollectionTable`, `CollectionList` und `CollectionTiles`, im Client- wie im Server-Betrieb; eine fehlende Gruppe steht an ihrem Platz in der Reihenfolge des Felds. `groupEmpty(context)` gibt einer aufgeklappten Gruppe ohne Zeile einen Hinweis unter ihrem Kopf, auch an `RowList` und in der Kartenliste schmaler Bildschirme; die Pfeiltasten gehen an ihm vorbei.

  Das Beispiel „Vorhaben" zeigt die Gruppe im Fokus auch ohne Vorhaben mit Hinweis und hebt in jeder anderen Gruppierung die Vorhaben im Fokus hervor.

- c058b34: Jede Schrift erreicht in beiden Themes, hell und dunkel, den Kontrast von WCAG AA (4,5 zu 1). axe meldet in keiner Story mehr einen Befund der Regel `color-contrast`.

  **Neue Tokens:** `--primary-text`, `--success-text`, `--warning-text`, `--info-text` und `--destructive-text`, als Klassen `text-primary-text` bis `text-destructive-text`. Sie sind der Ton als Schrift oder Icon auf neutralen Flächen und auf der getönten Fläche desselben Tons (`bg-success/10 text-success-text`). `--<ton>` bleibt die Füllfarbe für Flächen, Tönungen, Rahmen, Punkte und Balken, `--<ton>-foreground` die Schrift auf der gefüllten Fläche. Die Komponenten setzen die Füllfarbe nicht mehr als Schrift.

  **Geänderte Werte im neutralen Theme:** `--muted-foreground` ist dunkler (hell) beziehungsweise heller (dunkel). `--primary`, `--destructive` und `--success` sind in Hell dunkler, damit weiße Schrift auf der gefüllten Fläche auch im Hover hält; in Dunkel ist `--primary` heller und `--destructive` dunkler. `--info-foreground` ist in Hell dunkel statt weiß. Das Demo-Theme ist entsprechend angepasst.

  **Was ein App-Theme festlegen muss:** Ein Theme, das die Füllfarbe eines Tons überschreibt, setzt `--<ton>-foreground` und `--<ton>-text` mit, in `:root` und in `.dark`. `--<ton>-text` braucht 4,5 zu 1 auf jeder neutralen Fläche und auf deren Tönung mit bis zu 20 % der Füllfarbe, `--<ton>-foreground` 4,5 zu 1 auf der Füllfarbe und auf `bg-<ton>/90`, `--muted-foreground` 4,5 zu 1 auf jeder neutralen Fläche. Ohne eigene Werte gelten die blauen, grünen, gelben und roten Vorgaben des neutralen Themes.

  **Umstellung einer Anwendung:** `text-primary`, `text-success`, `text-warning`, `text-info` und `text-destructive` an Schrift und Icons durch `text-<ton>-text` ersetzen. Abgeschwächte Schrift über Deckkraft (`text-muted-foreground/60`, `opacity-60` an Text) entfällt; die Stufe unter `--foreground` ist `--muted-foreground`.

  **Geändertes Aussehen:** Die Initialen-Fläche von `Avatar` mit `tone="auto"` ist bei gelben und grünen Farbtönen dunkler, damit die weiße Schrift lesbar bleibt. Hinweis und Beschreibung in `FormField`, der Zusatz in `FormSection`, Gruppen-Labels der Seitenleiste, Tastenkürzel in Menüs, der Zähler in `Chip` und der Griff von `DragHandle` stehen in `--muted-foreground` beziehungsweise in voller Deckkraft. Punkte, Icons und Sparklines in einem Ton nutzen `--<ton>-text` und sind damit in Hell dunkler als die Füllfarbe. Codeblöcke in `MarkdownRenderer` und `MarkdownEditor` stehen in `--foreground`; in Hell war die Schrift dort hellgrau auf hellem Grund.

  **Laden mit vorhandenen Zeilen:** `DataTable`, `RowList` und die Kartenansichten blenden die Zeilen beim Nachladen nicht mehr auf 60 % ab, weil die Schrift darin unter AA fiel. Die Zeilen behalten den vollen Kontrast und zeigen den Warte-Mauszeiger; `aria-busy` und die Statusmeldung für Screenreader sind unverändert.

- 38c6fc2: Datum mit Uhrzeit, relative Zeitangaben und ein leeres Dauerfeld, das sich von null unterscheidet.

  **Feldtyp `datetime`:** Der Wert ist ein Zeitpunkt in ISO 8601 (`2026-05-20T14:30:00Z`, auch mit Versatz). Er steht in der Anzeigezone: `timeZone` am Feld, sonst die Zeitzone des Benutzers aus `UiProviders timeZone`, sonst die der Laufzeit. Zelle, Chip und Suche zeigen Datum und Uhrzeit der Sprache („20.05.2026, 16:30"). Gefiltert wird mit den Operatoren eines Datums, mit Tagen und Voreinstellungen wie `@today` als ganzem Tag in der Anzeigezone; die Adresse trägt diese Bedingungen wie bei einem Datum. Sortiert wird nach dem Zeitpunkt selbst, gruppiert nach Tag, Woche, Monat oder Fälligkeit in der Anzeigezone (`groupBy`). `tone` und die Aktion `now` (der Zeitpunkt der laufenden Minute) gelten auch hier. Die Aufschlüsselung (`CollectionBreakdown`) zählt nach Tagen.

  **`DateTimePicker`:** neues Atom aus Tagesauswahl und Uhrzeit nebeneinander, mit `timeZone`, `referenceDate`, `allowClear`, `footer`, `defaultTime` und `size`. Ein neuer Tag behält die Uhrzeit, eine neue Uhrzeit den Tag; jede Änderung meldet den ganzen Zeitpunkt in UTC. `FieldInput` nutzt es als Feld und als Chip, die Tabelle als Editor der Zelle, in dem Tab vom Tag zur Uhrzeit wechselt.

  **Zeitzone des Benutzers:** `UiProviders` und `UiI18nProvider` nehmen `timeZone`, `useUiTimeZone()` liest sie. Die reinen Funktionen (`applyFilters`, `applySearch`, `groupRows`, `orderRows`, `formatFieldText`) nehmen sie als Option `timeZone`. Neu sind dazu `formatDateTimeValue`, `zonedDayOf`, `zonedTimeOf`, `zonedInstantOf` und `dayStartInstant`, mit denen ein Server die Tage einer Bedingung in Zeitpunkte umrechnet.

  **`formatRelativeTime(date, {locale, now})`:** schreibt eine Zeit relativ zu `now` („vor 12 Minuten", „in 3 Tagen") mit `Intl.RelativeTimeFormat` in der größten Einheit, die die Spanne ganz füllt. Unter einer Minute heißt es „jetzt", ab 30 Tagen zählen Monate, ab 365 Tagen Jahre. `RecordHistory` nutzt dieselbe Funktion; bis der Verlauf im Browser steht, zeigt er wie bisher Datum und Uhrzeit.

  **Leeres Dauerfeld:** `DurationField` zeigt ohne Wert den Platzhalter „h:mm" (bisher „0:00") gedämpft und linksbündig wie andere Eingaben, `TimeField` ebenso „hh:mm". Ein leeres Feld und der Wert `0:00` sehen damit verschieden aus.

- 5676e89: **Neue Lint-Regel `meimberg/no-raw-tone-text`:** Sie meldet die Füllfarbe eines Tons als Textfarbe (`text-primary`, `text-success`, `text-warning`, `text-info`, `text-destructive`, auch mit Varianten, Deckkraft und `!`) und stellt mit `eslint --fix` auf `text-<ton>-text` um. `recommended` setzt sie auf `warn`, der neue Block `colorRules(files, {ignores?})` auf `error`.

  **`meimberg/no-own-buttons-in-zones` prüft mehr passive Teile:** `title` an `Page`, `PageHeader`, `ListPage`, `ListDetailPage`, `RecordPage`, `FormPage`, `FormDialog` und `DetailPanel`, `identifier` an `RecordPage`, `title` und `description` an `CollectionSection`. Bei `FormPage` verweist die Meldung auf `footerActions`, weil die Seite keine `actions` hat.

  **`Select` als Pill ohne Wert** trägt den Platzhalter als zugänglichen Namen, wenn es kein `clearLabel` gibt. Ein Combobox-Knopf bekommt keinen Namen aus seinem Inhalt; bisher war eine leere Pill für Screenreader namenlos.

  **`RadioGroupItem`** färbt seinen Punkt über `fill-primary` und `stroke-primary` statt über die Textfarbe; das Aussehen ist gleich.

- 27289f6: Felddefinition, Formate und Aktionen als gemeinsame Verträge: `defineFields` mit den Feldtypen Text, Zahl, Währung, Prozent, Dauer, Datum, Uhrzeit, Monat, Zeitraum, Auswahl, Mehrfachauswahl, Verweis, Person und Ja/Nein; `formatNumber`, `formatCurrency`, `formatPercent`, `formatDuration`, `parseNumber`, `parseDuration`; `Action` und `RowActions` mit `ActionButton` und `ActionMenu`.

  Neue Felder: `NumberField`, `CurrencyField`, `PercentField`, `DurationField`, `TimeField`, `MonthPicker`, `DateRangePicker` mit Voreinstellungen und `MultiSelect`. `Combobox` sucht mit `loadItems` gegen den Server, mit Zuständen für Laden, Leer und Fehler.

- 0519812: Fünf Ebenen: `particles` und `templates` kommen zu `atoms`, `molecules` und `organisms` dazu. `Icon`, `IconByName`, `icons`, `PageContainer` und `ScrollableContent` liegen in `particles`, `EditableInlineHeading` und `EditableSection` in `molecules`, `AppShell`, `SubNavLayout`, `Page` und `ListPage` in `templates`. Die Tokens liegen unter `src/particles/tokens`.

  Kein Import bricht: Das Root-Barrel exportiert alle Namen wie bisher, `@meimberg/ui/tokens` bleibt. Die Icons haben den neuen Pfad `@meimberg/ui/icons`; `@meimberg/ui/atoms/icons` bleibt als Alias. `meimberg-ui-check-stories` prüft ohne `--layers` jetzt alle fünf Ordner.

- b71080d: Formulare und Felder schließen weitere Lücken aus der Umstellung einer Anwendung auf die Bibliothek (Lücken 141 bis 146).

  **Titel als Feld im Seitenkopf (Lücke 141):** `PageHeader` und `Page` nehmen `titleField`: Der Titel ist dann dieses Feld des umgebenden `Form` und wird an Ort und Stelle bearbeitet wie an `RecordPage`, mit seinem Fehler unter dem Titel und seinem Speicherzustand daneben. Ob er bearbeitbar ist, sagt `editable` der Definition; außerhalb eines `Form` wirft der Kopf.

  **Geladene Optionen (Lücke 142):** `loadOptionsFor` lädt sofort, solange das Feld einen Wert hält, den keine bekannte Option nennt; ein gespeicherter Wert liest so schon vor dem Öffnen mit seiner Beschriftung, auch in der ruhigen Darstellung und in `RecordValue`. Formular, Eingabe und Chip teilen sich eine Ladung je Kontext. `form.optionsOf(name)` gibt die Optionen eines Felds für die aktuellen Werte als `{options, status}` mit allen eigenen Eigenschaften der Anwendung, `form.loadOptions(name)` lädt sie ohne geöffnete Eingabe. Neue Typen `FieldOptionsState` und `FieldOptionsStatus`.

  **Abhängigkeit von mehreren Feldern (Lücke 143):** `dependsOn` nimmt eine Liste von Feldern. Das Feld ist gesperrt, bis jedes einen Wert hat, und der Hinweis nennt die fehlenden („Zuerst Konto und Bereich wählen"). `optionsFor`, `loadOptionsFor`, `loadOptions` und `isValidFor` bekommen die Werte aller im Kontext, geladene Optionen gelten je Kombination, und ein Wechsel jedes dieser Felder prüft und leert den Wert. Im Filter wartet das Feld auf alle und entfällt, wenn sich eine ihrer Bedingungen ändert. Neu sind `dependencyIdsOf` und `lockingDependencies`.

  **Leertext eines Felds (Lücke 144):** `placeholder` an der Felddefinition, fest oder aus dem Datensatz abgeleitet, ist Platzhalter der Eingabe und das, was ein leerer Wert im Formular liest; ein leerer bearbeitbarer Titel zeigt ihn statt der Feldbeschriftung. Der `placeholder` eines Platzes gewinnt.

  **Grund gesperrter Chips (Lücke 145):** Ein gesperrter Chip zeigt seinen Grund als Tooltip, auch über die Tastatur. In einer Chip-Reihe steht jeder Grund einmal unter der Reihe, gleich wie viele Chips er sperrt, und beschreibt jeden dieser Chips (`aria-describedby`).

  **Avatar am Dateifeld (Lücke 146):** `removable: false` am Dateifeld und an `FileField` bietet kein Entfernen. `avatarName` zeigt mit `preview: 'avatar'` die Initialen eines Namens, solange es kein Bild gibt. Mit `preview` gilt eine Datei mit Adresse und ohne Typ als Bild.

- 32ff829: Formulare und Felder schließen die Lücken, die die Umstellung einer Anwendung auf die Bibliothek gezeigt hat.

  **Optionen:** `FieldOption` hat `icon` (eine Komponente wie an `Action`) und `description`. Das Icon steht in Liste, Eingabe, Chip, Segment und im Badge der Zelle, die Beschreibung als zweite Zeile in der Liste. Eine Auswahl mit mehr als sieben Optionen ist eine durchsuchbare `Combobox`. `loadOptionsFor(context, {signal})` an `select` und `multiSelect` lädt die Optionen für den Wert des Felds aus `dependsOn`, mit Laden, leerer Antwort und Fehler mit „Erneut versuchen"; der Wert bleibt die Kennung der Option. `input: 'segmented'` zeigt eine Auswahl als Segmente, `SegmentedControl` nimmt dafür `value: null` ohne gewähltes Segment. `selectOnlyOption` wählt nach dem Leeren durch `dependsOn` die einzige verbleibende Option; `resolveDependentChange` meldet sie unter `chosen`.

  **Neue Eingaben:** `secret` an einem Textfeld maskiert die Eingabe (`autoComplete="new-password"`, Knopf „Anzeigen"), liest überall als `SECRET_MASK` und wird nie durchsucht. Der Feldtyp `color` speichert `#rrggbb`, mit Farbfläche, Hex-Text (`parseHexColor`) und `fallback`, auf den „Standard verwenden" zurückführt. `multiline: {min, max}` lässt die Textfläche mitwachsen, `TextField` nimmt dafür `maxRows`. `showValue` an einer Wertung zeigt „3 / 5" neben den Punkten. `deferred` an einem Dateifeld hält gewählte Dateien als `File` im Wert, bis das Formular speichert; `preview: 'image'` zeigt Vorschaubilder, `'avatar'` ein rundes Bild mit „Ändern" (`fileField.change`).

  **Plätze:** `disabled` sperrt ein Feld mit Grund unter dem Feld, `trailing` setzt ein Element ans Ende der Eingabe. `editor` und `display` gelten auch im Chip. `visibleWhen` an der Felddefinition zeigt ein Feld nur unter einer Bedingung; das Schema sieht verborgene Felder nicht, `submit` schickt sie nicht, `visibleFormValues` rechnet dasselbe auf dem Server. Der Hinweis eines gesperrten abhängigen Felds und die Fehlerübersicht nennen ein Feld mit dem `label` seines Platzes. `placeholder` ist auch der Leertext von `richText`, wo es nur liest. `RecordFields` nimmt `title` und `description`. `DetailField` steht in den Spalten eines `RecordField` mit `layout="inline"`.

  **Speichern:** `saveField` bekommt `parsed`, den Wert, wie das Schema ihn zurückgibt. Ein nachgeladener `record` mit gleicher Kennung übernimmt die unberührten Felder, auch wenn andere schon geändert sind. `commitPending()` speichert je Feld alles noch nicht Gespeicherte; `discard()` setzt je Feld fehlgeschlagene Werte zurück. `Form` und `FormDialog` nehmen `submitShortcut` für Cmd+Eingabe oder Strg+Eingabe.

  **Dialoge:** `FormDialog` mit einem Formular, das je Feld speichert, zeigt nur „Schließen" und speichert beim Schließen, was noch offen ist. Ein `{ok: false}` ohne Meldung hält den Dialog offen. `titleField` an `FormDialog` und `DetailDialogWrapper` bearbeitet den Titel als Feld, mit Fehler und Speicherzustand; `DetailDialogWrapper` nimmt dafür `form`. `headerActions` stehen im Kopf von `FormDialog`. `external` an `Action` öffnet einen Verweis in neuem Tab, auch über die Link-Komponente der Anwendung, und sagt es (`actionMenu.opensInNewTab`).

- 8f1f7d4: Lücken aus den Beispielen: Rahmen, Banner und Formular-Atoms.

  **Neu:** `Checkbox` und `Switch` im Root-Barrel (`checked` + `onChange(next)`, `label`, `description`, `invalid`, `indeterminate` bzw. `size`). `InfoBanner` mit `tone`, `icon`, `title`, `actions` und `onDismiss`. `UserMenu` mit `placement="header"` für die Kopfzeile. `KpiTile` mit `children` für eigenen Inhalt, `accentBar` und allen Tönen. `Grid` mit `columns` je Breakpoint. `DatePicker` mit `referenceDate`. `Breadcrumbs` zeigen unter `md` einen Zurück-Link und die aktuelle Seite. `SearchInput size="xs"` behält unter `md` eine Inhaltsbreite von 9rem.

  **Geändertes Verhalten:**

  - `UserMenu`: Der Auslöser hat kein `aria-label` mehr. Sein Name ist der sichtbare Text, gefolgt vom Label `trigger`, zum Beispiel „Ada Lovelace ada@example.com Benutzermenü". Tests, die den Knopf mit dem genauen Namen „Benutzermenü" suchen, suchen jetzt mit `/Benutzermenü$/`.
  - `InfoBanner` hat die Rolle `status` und ist eine Client-Komponente.
  - `DatePickerLabels` hat den neuen Schlüssel `dialog`, den Namen des Popovers.
  - `Breadcrumbs` rendern ihre Einträge direkt in der Liste, ohne umschließendes `span`.

- 38c6fc2: Neue Eingaben und Anzeigen an der Felddefinition.

  **Schieberegler:** `input: 'slider'` an einem `number`- oder `percent`-Feld gibt einen Schieberegler zwischen `min` und `max` in Schritten von `step`, Vorgabe 0 bis 100 in Schritten von 1; ein Prozentfeld zählt dabei in Prozent, wie sie dastehen. Der Wert steht daneben und wird als `aria-valuetext` angesagt. Pfeiltasten, Bild auf und ab, Pos1 und Ende bewegen den Griff. Übernommen wird, wenn der Zeiger loslässt, nach Tasten mit Eingabe oder beim Verlassen; im Chip steht der Regler im Popover, in der Tabellenzelle ist er der Editor. Neuer Baustein `SliderField`. Das Zahlenfeld hält einen getippten Wert in gesetzten `min` und `max`.

  **Punkte-Wertung:** `input: 'rating'` an einem `number`-Feld gibt Punkte von 1 bis `max` (Vorgabe 5). `WeightDots` ist dafür eine echte Optionsgruppe: ein Tab-Halt, Pfeiltasten wählen, Pos1 und Ende die Enden, ein Klick wählt und übernimmt. `onChange(value, via)` sagt, ob Zeiger oder Tastatur gewählt haben, und `value` darf `null` sein. Lesend ist `WeightDots` ein Bild mit dem Namen „3 von 5" statt einer Gruppe deaktivierter Optionen; das neue Label `weightDots.value` schreibt ihn. Ein Feld mit Wertung liest sich in Feld und Zelle als seine Punkte und steht auch in der ruhigen Darstellung offen.

  **Eigene Option und eigener Wert:** `renderOption` und `renderValue` an einem `reference`- oder `person`-Feld setzen, wie eine Option in der Liste und der gewählte Datensatz in der Eingabe aussehen, etwa mit dem Statuspunkt. Sie bekommen den Datensatz mit allen Eigenschaften der Anwendung und gelten im Feld, im Chip und im Editor der Zelle. Der Editor der Zelle bietet dazu jetzt die `options` des Felds an und zeigt bei Personen den Avatar.

  **Mehrzeiliger Text:** `multiline` an einem `text`-Feld gibt eine Textfläche, `true` mit drei Zeilen, eine Zahl mit so vielen. Eingabe bricht die Zeile um, Cmd+Eingabe oder Strg+Eingabe und das Verlassen übernehmen, im Feld, im Chip und in der Zelle. Der Wert behält seine Zeilenumbrüche, lesend am Datensatz und in einer Zelle mit `wrap`.

  **Begleitwert:** `suffix: (value, row) => ReactNode` am Feld steht passiv hinter Wert und Eingabe eines `RecordField`, etwa der Anteil einer Dauer an der Summe, und folgt dem Entwurf.

  **Darstellung je Feld:** `presentation` steht jetzt auch am Platz eines Felds (`FieldPlacement`, neuer Typ `FieldPresentation`) und geht der von `RecordFields` vor. So liest ein langer Text in einem ausdrücklichen Formular ruhig mit Stift.

  **Prozent als Balken:** `display: 'bar'` an einem `percent`-Feld zeigt den Wert als Balken mit dem Wert daneben, im Ton des Werts, in Feld, Zelle und `KpiTile` mit `field`. Neuer Baustein `PercentBar`.

  **Hilfsfunktionen:** `numericInputOf`, `numericBoundsOf`, `multilineRowsOf` und `percentDisplayOf` lesen die neuen Angaben ohne React.

  **Barrierefreiheit:** Der Schieberegler aus `ui/slider` trägt Name, Beschreibung, `id` und `aria-invalid` am Griff mit der Rolle `slider` statt an der Wurzel; `getValueText` setzt `aria-valuetext`.

- 13dcd9f: Tastatur und Command-Palette (`S-05`, `R-24`): Jeder Seitentyp bringt seine festen Kürzel mit, und `AppShell` bindet eine Command-Palette und eine Übersicht der Kürzel ein.

  - **Command-Palette.** `CommandPalette` auf `cmdk` öffnet mit Cmd+K oder Strg+K. Sie zeigt zuletzt geöffnete Datensätze (`recent`), die Aktionen vor dem Fokus (offener Eintrag oder Eintrag unter dem Fokus, Auswahl, Liste, Seite), die Navigation der `AppSidebar` und die Datensätze, die die Suche der Anwendung findet (`search: (query, {signal}) => Promise<CommandRecord[]>`, verzögert und abbrechbar, mit Laden, keinem Treffer und Fehler). Unteraktionen öffnen als eigene Seite. `AppShell commandPalette={{search, recent}}` reicht die Suche durch; `commandPalette={false}` lässt Palette und Übersicht weg.
  - **Feste Kürzel.** `/` fokussiert die Suche, `F` öffnet den Filter, `C` führt die Aktion im Seitenkopf mit dem neuen `Action.create` aus, `J` und `K` gehen zum nächsten und vorherigen Eintrag (mit offenem Detail öffnen sie ihn, auf der Datensatzseite blättern sie), `X` wählt aus, Escape schließt das Detail, `?` zeigt die Übersicht. Eingabe, Cmd+Eingabe, Escape auf der Datensatzseite und Cmd+S im Formular bleiben, wie sie waren, und laufen jetzt über dieselbe Ablage.
  - **Eigene Aktionen.** Eine Aktion mit `shortcut` im Seitenkopf, in `toolbarActions`, in `bulkActions` (solange etwas ausgewählt ist), als Zeilenaktion des Eintrags unter dem Fokus oder des offenen, im `DetailPanel` und im `FormDialog` läuft auf ihre Taste, über ihren Knopf, wo einer steht. Deaktivierte und versteckte Aktionen laufen nicht.
  - **Wann eine Taste gilt.** Eine Taste gehört der Seite vorne; ein Dialog oder Popover davor behält seine Tasten. Eine Taste ohne Cmd, Strg oder Alt gilt nicht, solange der Fokus in einem Textfeld, einer Auswahlliste oder einem Menü steht; ein eigenes Kürzel bestimmt das mit `whileTyping`.
  - **Seitenleiste.** Cmd+B oder Strg+B schaltet die Seitenleiste nicht mehr, solange der Fokus in einem Textfeld oder im Editor steht; dort setzt die Taste fett. `SidebarProvider` nimmt dafür `keyboardShortcut`, `AppShell` setzt es auf `false` und meldet die Taste selbst an.
  - **Neu exportiert:** `CommandPalette`, `ShortcutOverview`, `Kbd`, `useShortcuts`, `useActionShortcuts`, `matchesShortcut`, `parseShortcut`, `isPlainShortcut`, `isTypingTarget`, `shortcutKeys`, `formatShortcut`, `ariaKeyShortcuts`, `isMacPlatform` und die Typen dazu; Texte unter `commandPalette`, `shortcutOverview` und `shortcuts`, auf Deutsch im Sprachpaket.
  - **Sichtbar geändert:** Die Kürzel neben den Aktionen des `DetailPanel` stehen als Tastenkappen (`Kbd`). `ActionButton` trägt `data-action-id`.
  - **Neue Abhängigkeit:** `cmdk`.

- c058b34: Die Bausteine der Liste schließen ihre Lücken aus den Beispielen.

  **Zahlen an den Tabs:** `useCollection({viewCounts})` zählt im Client-Betrieb die Zeilen jeder Ansicht mit deren eigenen Filtern und deren eigener Suche; im Server-Betrieb übergibt die Anwendung die Zahlen als Objekt. `collection.viewCounts` trägt sie, `ViewTabs` zeigt sie am Tab und im Menü „Mehr"; die Zahl gehört zum zugänglichen Namen.

  **Angeheftete Filter als Chips:** Ein Feld mit `filterAs: 'chips'` (Auswahl, Person, Verweis, Ja/Nein, Datum) steht in der Werkzeugleiste als Reihe von Schalt-Chips. Neu sind der Baustein `FilterChips`, `filterChips` am Datumsfeld, `options` am Personen- und Verweisfeld und `useCollection({filterCounts})` für die Zahl der Zeilen je Chip. Ein Chip schreibt eine gewöhnliche Bedingung; Zustand und Adresse bleiben, wie sie sind.

  **Tabelle:** `wrap` am Textfeld lässt eine Zelle auf bis zu N Zeilen umbrechen; die virtualisierte Tabelle misst jede Zeile. `<FieldValue wrap />` macht dasselbe in einer eigenen Zelle. Die Auswahlspalte ist 40 statt 48 px breit, die Aktionsspalte 80 statt 104 px, bei grobem Zeiger 44 und 104 px; die ganze Zelle der Auswahlspalte schaltet. Die Kartenliste auf schmalen Bildschirmen hält ab 60 Karten nur die sichtbaren im DOM.

  **Gruppenkopf:** `groupDescription` und `groupSummary` an `DataTable`, `CollectionTable`, `RowList`, `CollectionList` und `CollectionTiles`. `renderRow` und `renderTile` bekommen im Kontext die Gruppe des Eintrags (`group`). Im Kartenraster ist die Beschriftung einer Gruppe eine Überschrift.

  **Behoben:** Die Beschriftung von Gruppenkopf und Summenzeile der Tabelle bleibt beim seitlichen Scrollen stehen; bisher scrollte sie mit den Spalten weg. Eine Werkzeugleiste, deren Zeile keinen Platz mehr hat, blendet alle angehefteten Filter aus, statt sie übereinander zu zeichnen.

  **Dichte:** Ansichtenleiste, Werkzeugleiste, Filterzeile, Auswahlleiste, Fuß, Seitenleiste und die Abstände der `ListPage` folgen der Dichte der Sammlung, nicht nur der Inhalt.

  **Werkzeugleiste auf dem Handy:** Der Knopf für Filter und Anzeige zeigt unter `sm` nur Icon und Zähler, die Suche behält ihre Breite. Der zugängliche Name des Knopfes trennt die Zahl der Filter jetzt mit einem Komma ab.

  **Werkzeugleiste in zwei Zeilen:** Angeheftete Filter fließen in eine zweite Zeile, bevor einer hinter das Filter-Menü rückt; Anzeige, Suche und Aktionen bleiben in der ersten Zeile.

  **Datumsfilter:** Datums-, Monats- und Zeitfelder haben die Operatoren `lte` („bis einschließlich") und `gte` („ab einschließlich"); mit einem Zeitraum-Kürzel meint `lte` das Ende und `gte` den Anfang des Zeitraums. Neu ist das Kürzel `@nextWeek` („Nächste Woche"), auch in `DateRangePicker`. Der Datums-Chip „Überfällig" lässt sich mit einem Zeitraum zusammen drücken, der heute enthält (`today`, `thisWeek`, `thisMonth`, `thisQuarter`, `thisYear`, `last30Days`), und schreibt dann `lte @<Zeitraum>`; „Heute und überfällig" ist damit eine gewöhnliche Bedingung. Mit jedem anderen Zeitraum schließen sich die beiden Chips aus.

  **Chips und Ansicht:** Ein Chip, der eingeschaltet wird, nimmt „ist leer" und „ist nicht leer" vom selben Feld weg. Lässt ein Chip sein Feld ohne Wert zurück, fällt das Feld auf die Bedingung der aktiven Ansicht zurück, statt den Filter ganz zu entfernen. Bedingungen, die denen der Ansicht gleichen, schreibt jede Filter-Zone in der Reihenfolge der Ansicht; Zustand und Adresse weichen dann nicht ab.

  **Neuladen:** Tabelle, Zeilenliste, Kartenraster und Kartenliste zeigen beim Neuladen mit vorhandenen Zeilen eine dünne laufende Linie.

  **Umbruch:** Eine einzeilige Zeile einer Spalte mit `wrap` hat die Zeilenhöhe der Dichte, auch mit einem Titel, der die Zeile öffnet.

  **Geändert:** Das Sprachpaket hat weitere neue Texte: `filterOperators.onOrBefore`, `filterOperators.onOrAfter` und `dateRangePicker.nextWeek`. `RowListItemContext` hat das neue Feld `group` und einen Typparameter für die Zeile (Vorgabe `unknown`). Das Sprachpaket hat neue Texte unter `viewTabs` (`rowCount`, `rowCountOne`) und `filterMenu` (`chipCount`, `chipCountOne`, `chipOverdue`, `chipNoDate`); ein eigenes vollständiges Sprachpaket ergänzt sie. Das Anzeige-Menü zählt ein Feld mit `column: false` nicht mehr als sichtbare Spalte, auch wenn eine gespeicherte Ansicht es nennt.

- 9a92999: **Überlagerung im Inhalt der Listenseite (Lücke 131):** `ListPage overlay` stellt ein Element der Anwendung mittig über den unteren Rand des Inhalts, etwa eine Ablage während des Ziehens. Es scrollt nicht mit, nimmt keinen Platz und fängt nur selbst Zeiger ab. Der Inhalt steht dafür in einem neuen Rahmen (`data-slot="content-frame"`), damit Inhalt und Scrollstand erhalten bleiben, wenn die Überlagerung erscheint.

  **Avatar neben einem Namen:** `Avatar decorative` ist für Hilfstechnik ausgeblendet und zeichnet seine Initialen, statt sie als Text zu schreiben. Personen in Zellen, Feldern und Auswahlen nutzen das; ihr Text ist damit nur noch der Name, und der Name eines Knopfs, der die Person zeigt, enthält seinen sichtbaren Text (WCAG 2.5.3).

- b8e7051: Die Liste schließt die Befunde ihrer Durchsicht: Darstellung, Layout, Bedienung und Zugänglichkeit.

  **Behoben, Absturz:** Die Auswahlleiste und jede andere Leiste, die Einträge hinter ein Menü schiebt, konnte bei bestimmten Breiten in eine Endlosschleife geraten („Maximum update depth exceeded"), etwa die `ListPage` mit Sammelaktionen bei 426 bis 432 px nach dem Ankreuzen einer Zeile. Der Abstand zwischen den Einträgen wird jetzt von einem Element gelesen, das immer da ist (`data-overflow-list`).

  **Werkzeugleiste:** Eine Chip-Gruppe, die breiter als eine Zeile ist, bricht zwischen ihren Chips um und nimmt ganze Zeilen ein; die Einträge danach beginnen in der Zeile darunter und werden weiter gemessen. Bisher verschwanden dann alle angehefteten Filter. Der Knopf des Filter-Menüs steht mit Anzeige, Suche und Aktionen in der ersten Zeile. Der Schalter der Seitenleiste einer `ListPage` steht am Ende der Aktionen der Werkzeugleiste (Symbolknopf mit dem Titel als Namen und `aria-pressed`); die geschlossene Seitenleiste nimmt ab `md` keine eigene Spalte mehr ein.

  **Ja/Nein als Chips:** Ein Ja/Nein-Feld mit `filterAs: 'chips'` zeigt zwei Chips, die einander ausschließen, beschriftet mit `labels.true`/`labels.false` des Feldes oder „Ja"/„Nein" der Sprache, mit der Beschriftung des Feldes davor und als Name der Gruppe. Eine Bedingung `is false` zeigt den Nein-Chip gedrückt; jeder Chip hat seine Zahl.

  **Filterzeile:** Sie wiederholt keine Bedingung, die ein sichtbarer angehefteter Filter der Werkzeugleiste schon zeigt; was hinter den Filter-Knopf gerückt ist oder von Chips nicht dargestellt werden kann, bleibt. Die Sortierung erscheint nur, wenn sie von der der Ansicht abweicht, und ihr Kreuz führt zur Sortierung der Ansicht zurück.

  **Höhe:** Der Inhalt einer füllenden `ListPage` ist mindestens 320 px hoch. In einem niedrigeren Fenster behält er diese Höhe, die Seite wächst und der Hauptbereich scrollt (`data-too-low`).

  **Tabelle:** Die fokussierte Zeile bleibt im DOM, wenn das Mausrad sie aus dem Fenster scrollt, und behält den Fokus; ebenso der fokussierte Eintrag der Zeilenliste. Zahlen, Summen und Gruppensummen schneiden mit Auslassungspunkten ab statt mitten in der Zahl, und eine Spalte mit Summen ist nie schmaler als ihre breiteste Summe der Seite (gemessen in der Schrift der Summe). Der Fokusring einer Zeile läuft über angeheftete Spalten. Der Pfeil der Sortierung steht neben der Beschriftung im Innenabstand der Zelle, die Beschriftung behält ihre Breite. Eine Spalte, die nicht sortiert, aber eine Beschreibung oder Kurzbeschriftung hat, ist per Tastatur und Tippen erreichbar und zeigt ihren Tooltip. Bei grobem Zeiger klappt ein Tipp auf den ganzen Gruppenkopf die Gruppe auf und zu. Die Knöpfe der Zeilenaktionen folgen der Dichte (32 oder 26 px, neues Token `--density-row-control`); eine kompakte Zeile mit Aktionen ist 32 px hoch.

  **Auswahlleiste:** `returnFocus` an `BulkActionBar` gibt den Fokus weiter, wenn die Leiste mit dem Fokus darin verschwindet; die `ListPage` gibt ihn der aktiven Zeile, sonst dem Inhalt.

  **KPI-Kachel:** Die Beschriftung bricht in eine zweite Zeile um, bevor sie abschneidet; die Sparkline gibt zuerst Breite ab (bis 40 px) und entfällt in einer Kachel, deren Inhalt schmaler als 8rem ist.

  **Geändert:** `ListAside` hat `open`, `onOpenChange` und `toggle` (`always` oder `narrow`). Der Inhaltsbereich der `ListPage` ist ein Fokusziel (`tabIndex={-1}`), kein Tab-Stopp. Ein Ja/Nein-Feld mit Chips zählt unter den Schlüsseln `true` und `false`.

- 8f1f7d4: Listenseite und ihre Zonen: Lücken aus den Beispielen geschlossen.

  **Höhe:** `ListPage` hat `layout` (`'fill'` als Vorgabe, `'flow'`). Mit `fill` nimmt die Seite die Höhe ihres Containers, der Inhalt nimmt den Rest und scrollt in sich; Tabelle und Zeilenliste virtualisieren gegen diese Höhe. `CollectionTable`, `CollectionList` und `RowList` nehmen dafür `maxHeight="fill"`. Der Rahmen von `AppShell` hat die Höhe des Viewports, es scrollt der Hauptbereich und nicht mehr das Dokument. Unter `md` fließt die Seite.

  **Summen:** In der Tabelle stehen die Summen unter ihren Spalten in der Summenzeile, der Fuß der Seite zeigt dann nur Anzahl und Blättern. Bei Zeilenliste und Kartenraster zeigt der Fuß die Summen. `CollectionSection` zeigt unter einer Tabelle keinen eigenen Fuß mehr.

  **Blättern:** Der Fuß blättert nach `pageSize` der Sammlung, die im Client-Betrieb auch die Zeilen schneidet. `pageSize` an `ListPage` und `ListFooter` gilt nur noch im Server-Betrieb für eine Sammlung ohne eigene Seitengröße.

  **Aktionen:** `Action` hat `children` für Unteraktionen (Untermenü im Menü und Kontextmenü, Menü am Knopf) und `primary` für die eine Aktion, die im Gruppenkopf als Knopf steht.

  **Gruppenkopf:** `RowList`, `CollectionList` und `CollectionTiles` nehmen `groupLabel` und `groupActions`.

  **Filter und Anzeige:** Der Filter-Knopf zählt angeheftete Filter, die keinen Platz haben. Der Editor eines Personenfelds bietet „Ich" und schreibt `@me`, sobald die Sammlung den Benutzer kennt. Chips und angeheftete Filter fragen `collection.referenceLabel`. Das Anzeige-Menü zeigt „Spalten" nur bei Ansichtsarten mit Spalten (`columns` an `DisplayViewType`) und bietet „Zeitformat" von selbst, sobald ein sichtbares Feld eine Dauer ist.

  **Ansichten und Auswertung:** Das Löschen einer Ansicht fragt nach. `CollectionBreakdown` zählt ohne den Filter auf dem eigenen Feld und nimmt im Server-Betrieb `counts`; ein Filterwert `@me` markiert die Zeile des angemeldeten Benutzers, ein Datums-Kürzel für einen Tag diesen Tag. Der Text-Filter schreibt auch, wenn das Feld den Fokus verliert oder der Editor schließt. `CollectionTable` schreibt Spaltenbreiten in den Zustand der Sammlung.

- ac2425c: Tabelle, Kartenraster, Werkzeugleiste und Liste mit Detail schließen die offenen Lücken aus dem Abgleich mit den Vorlagen.

  **Gruppenkopf:** `groupActions` gibt es jetzt auch an `DataTable` und `CollectionTable`. Die Aktionen stehen in der Aktionsspalte des Gruppenkopfs, die erste mit `primary: true` als Symbolknopf, der Rest im Menü; eine gruppierte Tabelle mit ihnen hat die Aktionsspalte auch ohne Zeilenaktionen. `groupLabel`, `groupDescription`, `groupSummary` und `groupActions` bekommen an Tabelle, Zeilenliste und Kartenraster zusätzlich `label`, die Standardbeschriftung der Gruppe; eine eigene Beschriftung setzt damit einen Wochentag oder ein Icon davor, ohne den Wert neu zu formatieren. `DataTableGroupLabelContext` und `RowListGroupLabelContext` haben dafür das neue Pflichtfeld `label`: Wer einen solchen Kontext selbst baut, etwa in einem Test, ergänzt es.

  **Neue Optionen am Feld:** `opensRow` macht jede Zelle zum Verweis auf ihre Zeile, wie den Titel, auch um eine eigene Zelle herum. `emphasis` hebt eine Spalte als getönte Spalte hervor, mit Kopf und Summen. `hideZero` an Zahlen-, Währungs-, Prozent- und Dauerfeldern zeigt eine 0 als leere Zelle, Summen behalten sie. `noValueGroup: 'first'` stellt die Gruppe ohne Wert an den Anfang, in Tabelle, Liste, Kartenraster und in `groupRows` und `orderRows`. `hideBesideDetail` lässt eine Spalte zurücktreten, solange in einer `ListDetailPage` ein Eintrag neben der Liste offen ist; ein Titelfeld bleibt.

  **Kartenraster:** `tileTone` gibt einer Karte einen Ton als Leiste an ihrer Vorderkante, `groupTileWidth` den Karten einer Gruppe eine eigene Mindestbreite.

  **Anzeige-Menü:** Ab zehn Feldern hat die Spaltenwahl eine Suche.

  **Werkzeugleiste und Fuß:** Wird die Werkzeugleiste schmal, weichen zuerst die Beschriftungen der Aktionen; erst dann rücken angeheftete Filter hinter den Filter-Knopf. `showCount` an `Toolbar` und `countIn="toolbar"` an `ListPage` stellen die Trefferzahl vor die Suche, der Fuß lässt sie dann weg. `ListFooter` hat dafür `showCount` und entfällt, wenn ihm nichts zu zeigen bleibt.

  **Liste mit Detail:** Ohne offenen Eintrag hat `ListDetailPage` keine Detailfläche mehr; die Liste nimmt die ganze Breite, der Hinweis „Einen Eintrag wählen" entfällt, und mit ihm das Label `nothingOpen` in `ListDetailPageLabels`.

- a9c941b: Fehlende Bausteine aus dem Abgleich mit der ersten Anwendung, Teil B (Lücken 147 bis 151 im Konzept): Zielauswahl in Gruppen, Zustände einer Route mit einzelner Karte, HTML in der Typografie des Renderers, Felder, die warten oder erst auf Wunsch erscheinen.

  **Zielauswahl in Gruppen (Lücke 147).** Ein `reference`-Feld nimmt `groups` (`FieldReferenceGroup`: `id`, `label`, `icon`); ein Kandidat (`FieldReference`) nennt seine Gruppe in `group` und eine zweite Zeile in `description`, die zur Suche gehört. Die Eingabe listet die Kandidaten unter den Köpfen ihrer Gruppen. Dafür nimmt `Combobox` `groups` (`ComboboxGroup`) und am Eintrag `group` und `icon`: Gruppen stehen als `role="group"` mit Kopf, die Pfeiltasten laufen über sie hinweg, eine Suche blendet Gruppen ohne Treffer aus. Neuer Organism `TargetPicker` zeigt dieselben Daten als Fläche: Suche (ab sieben Zielen), je Gruppe ein Kopf mit Icon und Zahl, jedes Ziel eine `SelectableTile` mit dem Icon seiner Gruppe, gesperrt mit Grund als zweiter Zeile. `selection="single"` führt `onChoose` beim Wählen aus und hält die Kachel beschäftigt, solange es läuft; `selection="multiple"` meldet die Kennungen über `onValueChange`. Eine Kachel steht in der Tab-Reihenfolge, die Pfeiltasten wandern nach Reihen, `loading` zeigt Platzhalter, `actions` stehen darunter. Neue Labels `targetPicker.*`.

  **Zustände einer Route und einzelne Karte (Lücke 148).** Neues Template `SingleCardPage`: eine Karte mitten im Fenster außerhalb des Rahmens für Anmelden, Kein Zugriff und Bestätigungen, mit Logo oder Icon eines Zustands, Titel, Beschreibung, Hinweis als `InfoBanner` (`notice`), eigenem Inhalt und Aktionen untereinander in der Breite der Karte; ohne Hook, rendert in einer Server-Komponente. Neue Organisms `NotFoundState` und `NoAccessState` in der Form von `RouteErrorState`, mit dem Weg zur Startseite (`homeHref`) oder eigenen `actions`, im Inhaltsbereich des Rahmens oder mit `standalone` als einzelne Karte; ihre Props gehen vom Server zum Client, sodass `not-found.tsx` sie direkt rendert. `RouteErrorState` nimmt `standalone` ebenso. Neue Labels `notFoundState.*` und `noAccessState.*`. Der Starter zeigt eine unbekannte Adresse mit 404 im Rahmen der App (`app/(app)/not-found.tsx` mit einer Sammelroute), `check:record` prüft es.

  **HTML in der Typografie des Renderers (Lücke 149).** `MarkdownRenderer` nimmt `format="html"`, etwa für den Inhalt einer Mail: Der Browser liest das HTML in ein inertes Dokument, danach bereinigt dasselbe Schema wie bei Markdown (keine Skripte, Styles, Ereignis-Attribute, Formulare, unsicheren Adressen), und es gilt die Typografie der Bibliothek statt der eigenen Styles. Auf dem Server und bis zur Hydration steht ein leerer Block. `typography` wählt `document` (Vorgabe, wie bisher) oder `damped`, die gedämpfte Typografie des lesenden Rich Texts. `RichTextField format="html"` liest HTML auf seiner Fläche und bearbeitet es nie.

  **Felder, die warten oder auf Wunsch erscheinen (Lücke 150).** Am Platz eines Felds (`FieldPlacement`, `RecordField`): `loading` lässt das Feld mit seiner Beschriftung als Platzhalter in der Form seiner Eingabe warten, im Chip als Platzhalter-Chip, mit `aria-busy` und Meldung; `collapsed` zeigt an seiner Stelle einen Knopf in Link-Form mit dem Text des Platzes (`true`: „{field} hinzufügen“), der das Feld zeigt und den Fokus hineinsetzt; ein Wert, ein Fehler oder `focusField` zeigen es ebenso. Neue Labels `recordField.reveal` und `recordField.loading`.

  **Kontext-Navigation (Lücke 151).** Kein neuer Baustein: Die Seitenleiste trägt die Navigation; ein doppelter Umschalter ist Sache der Anwendung, eine Kachelreihe als Navigation nimmt die Link-Kachel.

  **Umstellung:** Nichts ist Pflicht. Wer `RecordFieldLabels` oder ein eigenes vollständiges Sprachpaket setzt, ergänzt `recordField.reveal`, `recordField.loading`, `targetPicker`, `notFoundState` und `noAccessState`. Ein Kandidat eines `reference`-Felds, der schon eine eigene Eigenschaft `description` trägt, zeigt sie jetzt als zweite Zeile in der Liste der Eingabe.

- a36b7cc: Tokens für Bewegung und Dichte.

  **Bewegung:** vier Dauern (`--motion-duration-instant`, `-fast`, `-base`, `-slow`) und drei Kurven (`--motion-ease-out`, `-in`, `-in-out`), dazu die Rollen `motion-feedback`, `motion-overlay`, `motion-panel`, `motion-layout` und `motion-move` als Utilities. Die einfachen `transition-*`-Klassen folgen der Rolle für Rückmeldung.

  **Dichte:** zwei Stufen, bequem und dicht, gesetzt mit `data-density="compact"` an einem beliebigen Element. Feldhöhe, Zeilenhöhe, Kopfhöhe und Zellabstand folgen der Stufe; `field-shell` und die Tabellenzellen lesen sie. Bequem entspricht den bisherigen Maßen.

- ac2425c: Seiten, Verweise und Datensatz aus dem Abgleich der Beispiele mit ihren Vorlagen fertig (Lücken 58, 60, 80, 84, 85, 87).

  **Eine Verweis-Komponente für die App (Lücke 60):** `UiProviders linkComponent` setzt einmal, womit die Bibliothek Verweise rendert, etwa `next/link`. Es lesen sie `AppSidebar`, `SubNavLayout`, `Breadcrumbs`, `UserMenu`, `ActionButton` und `ActionMenu` (und damit die Aktionen mit `href` in Seitenkopf, Abschnitten, Werkzeugleiste, Auswahlleiste und Detail), Zurück und Blättern von `RecordPage`, Abbrechen von `FormPage` und Zeilen mit `rowHref` in `DataTable`, `CollectionTable`, `RowList`, `CollectionList` und `CollectionTiles`. `linkComponent` am einzelnen Baustein bleibt und geht vor. Neu: `UiLinkProvider`, `useLinkComponent` und der Typ `LinkComponent`; `ActionLinkComponent` ist derselbe Typ.

  **Zone über dem Seitenkopf (Lücke 58):** `Page` nimmt `aboveHeader`, etwa für einen Umschalter des Kontexts. Die Zone gehört zur Seite und steht über dem Kopf, auch über einem gerahmten. `RecordPage`, `FormPage` und `ListPage` reichen sie weiter.

  **Gerahmter Seitenkopf (Lücke 80):** `Page framedHeader` und `PageHeader framed` setzen Titel, Beschreibung, Meta und Aktionen in eine Karte.

  **Wert am passiven Platz (Lücke 84):** `RecordValue name="…"` zeigt den Wert eines Felds nur lesend und folgt dem Entwurf, mit `display` und `placeholder`; ohne umgebendes `Form` nimmt er `form`. `FormDialog` mit `form` stellt das Formular auch in `headerEnd` bereit, so folgt der Kopf eines Dialogs einem Feld.

  **Darstellung am Platz (Lücke 85):** `FieldPlacement` nimmt `renderOption`, `renderValue` und `suffix`; sie gewinnen am Platz gegen die der Definition. Die Felddefinitionen bleiben so ein Datenmodul, das auch der Server importiert. `extendFields(fields, {id: {renderOption, renderValue, suffix}})` erweitert die Definitionen einmal in einem Client-Modul, `fieldAtPlacement` liefert ein Feld, wie es an einem Platz steht. `resolveFieldEntries` gibt jedem Eintrag dieses Feld mit. Neuer Typ `FieldRendering`.

  **Kompakter Verlauf (Lücke 87):** `RecordHistory` nimmt `limit` (die neuesten Einträge), `filter` (`all`, `messages`, `changes`; die volle Form beginnt damit) und `variant: 'compact'`: nur die Einträge, ohne Filter, Tage, Eingabe und Nachladen, etwa die letzte Mitteilung in einem Abschnitt; mit `title` unter einer kleinen eigenen Überschrift. Neuer Typ `RecordHistoryFilter`.

  **Umstellung:** Nichts ist Pflicht. Wer `linkComponent` an jeden Baustein gibt, kann es einmal an `UiProviders` setzen und an den Bausteinen streichen. Ein Feld, das seine Darstellung mit JSX an der Definition trägt, kann sie an den Platz oder in `extendFields` ziehen.

- 38c6fc2: Feinschliff an Seiten, Abschnitten und Aktionen aus dem Abgleich der Beispiele mit ihren Vorlagen (Lücken 57, 63, 64, 65, 67, 68, 73, 74, 77).

  **Felder in der eigenen Zeile:** `CollectionList`, `CollectionTiles` und `RowList` nehmen `rowForm={{fields?, schema?, save: (row, change) => FormSaveResult}}`. Jede gerenderte Zeile bekommt ein eigenes Formular, das je Feld speichert; ein `RecordField` in `renderRow` oder `renderTile` zeigt und speichert das Feld dieser Zeile. `fields` ist an den Bausteinen der Sammlung deren Felder, an `RowList` Pflicht. Neuer Typ `RowFormSpec`.

  **`RecordPage`:** `form` ist optional. Ohne Formular liest die Seite aus `fields` und `record`, kein Feld wird bearbeitet, es gibt keine Speicherleiste und keine Fehlerübersicht; Aktionen arbeiten weiter. `width` eines Abschnitts kennt `twoThirds` und `threeQuarters` (auch an `FormPage`). Eine gerahmte `CollectionSection`, direkt als Inhalt eines Abschnitts gesetzt, ist dessen Rahmen. Neuer Typ `RecordPageBaseProps`.

  **`CollectionSection`:** `framed` setzt Kopf mit Unterzeile und Aktionen, Werkzeugleiste, Zeilen und Fuß in eine Karte; Zeilenliste und Tabelle reichen bis an deren Kanten.

  **`Action`:** `pressed` macht eine Aktion zum Umschalter (`aria-pressed` am Knopf, Eintrag mit Häkchen im Menü), `count` zeigt eine Zahl hinter Beschriftung oder Icon. `iconOnly` und `link` geben die Form als Daten vor: Symbolknopf mit der Beschriftung als Name und Tooltip, Textverweis für eine Aktion mit `href`.

  **Kürzel:** `arrowup`, `arrowdown`, `arrowleft` und `arrowright` stehen als ↑ ↓ ← → im Menü und als `ArrowUp` … in `aria-keyshortcuts`. Die Verschiebe-Aktionen von `RecordRows` nennen Alt+↑ und Alt+↓. Im Menü ist das gedruckte Kürzel nicht mehr Teil des Namens eines Eintrags; `aria-keyshortcuts` nennt es.

  **`ListDetailPage`:** `minListWidth` (Vorgabe 480 px) hält die Liste neben dem Detail mindestens so breit. Reicht die Breite der Seite für beides nicht, öffnet das Detail auch ab `lg` als Blatt.

  **Sammlung:** `CollectionStart.view` nimmt wie `CollectionSnapshot.view` auch `null`, so geht ein Snapshot aus `onSnapshotChange` als `defaultSnapshot` zurück.

  **Umstellung:** Wer `RecordPageProps` mit `extends` erweitert, nimmt `RecordPageBaseProps`; `RecordPageProps` ist jetzt ein Typ mit Formular oder ohne. Tests, die einen Menüeintrag mit Kürzel über seinen Namen samt Kürzel suchen, suchen nur noch die Beschriftung. Ein `Record<RecordSectionWidth, …>` der Anwendung ergänzt die zwei neuen Breiten.

  **`presentation` am Abschnitt (Lücke 75):** Ein Felder-Abschnitt von `RecordPage` und `FormPage` nimmt `presentation` (`quiet` oder `control`) für alle seine Felder; die eigene `presentation` am Platz eines Felds geht vor.

  **`Toolbar` nach eigener Breite:** Die Werkzeugleiste misst ihre eigene Breite statt der des Fensters. Passt die erste Zeile nicht, etwa neben einem offenen Detail, zeigen die Aktionsknöpfe zuerst nur ihr Icon mit der Beschriftung als Name und Tooltip, dann wandern sie von hinten ins Menü der Aktionen, zuletzt nimmt die Leiste die schmale Form mit Suche und Blatt an. Nichts ragt mehr über ihren Rand. Unter `md` bleibt es bei der schmalen Form.

  **Fokus eines Zeitpunkts:** Bekommt ein `datetime`-Feld den Fokus (über seine Referenz, `focusField` oder beim Öffnen eines ruhigen Felds), landet er auf dem Tag, nicht auf der Uhrzeit.

  **`IconUploadCropDialog`:** Der Zoom-Regler trägt die sichtbare Beschriftung als zugänglichen Namen.

- 59f6c57: Neue Particles `Text`, `Heading`, `Surface`, `Stack`, `Grid` und `Logo`: Grundelemente ohne Bedienung, die frei gesetzte Typografie-, Flächen- und Layoutklassen ersetzen. `Logo` nimmt die Marke der Anwendung auf und bringt keine eigene mit.

  `@meimberg/ui/themes/demo` ist ein erfundenes zweites Theme unter `.theme-demo` und dient als Vorlage für ein eigenes Theme.

  Die bestehenden Komponenten nutzen die Bewegungsrollen statt roher Zeiten. Die neue Lint-Regel `meimberg/no-raw-motion` meldet `duration-*`, `ease-*` und `transition-all`; `recommended` schaltet sie als Warnung.

- 2f19aa1: Datensatz und Formular: ein Formularzustand für beide Speicherweisen, Eingaben aus Felddefinitionen und die Seitentypen Datensatzseite, Formularseite und Liste mit Detail.

  **Formularzustand:** `useRecordForm` bindet react-hook-form an Felder, ein Standard Schema (zod 3.25 und zod 4) und eine Speicherweise: je Feld (`{mode: 'field', saveField, saveRow?}`) oder ausdrücklich (`{mode: 'explicit', submit}`). Speichern antwortet mit Daten (`FormSaveResult`: `{ok: true, record?}` oder `{ok: false, message?, formErrors?, fieldErrors?}`), damit eine Server-Aktion von Next ihre Meldungen auch im Produktivbetrieb liefert. Dazu die Typen `RecordForm`, `RecordSave`, `FieldSave`, `ExplicitSave`, `ExplicitSaveContext`, `FieldChange`, `FieldSaveStatus`, `RecordRowChange`, `RecordSaveMode`, `UseRecordFormOptions`, `UseRecordForm`.

  **Formular:** `Form` (das `<form>` mit Kontext, Abfrage beim Verlassen und Cmd+S), `FormField` mit `name` (Fehler aus Schema und Server, eine Funktion als Kind bekommt die Bindung `FormFieldBinding`), `FormErrorSummary`, `SaveBar`, `useLeaveGuard` und `requestLeave`.

  **Eingaben:** `FieldInput` wählt die Eingabe nach Feldtyp, auch als Chip (`appearance="chip"`); `FieldActions` rendert die Aktionen am Feldrand. Neu sind `FileField`, `TagInput` und `RichTextField`; `RichTextField` lädt TipTap und steht deshalb nur unter `@meimberg/ui/molecules/rich-text-field`, `FieldInput` lädt es nach. `markdown-editor` nimmt dafür `toolbar` (`full` oder `basic`), `minRows`, `autoFocus`, `id`, `aria-label`, `aria-labelledby`, `aria-describedby` und `invalid`.

  **Felder:** neue Feldtypen `richText` (Markdown) und `files` (`FieldFile[]`, Hochladen über `upload` an der Definition, dazu `accept`, `maxSize`, `multiple`). `multiSelect` nimmt `create` für neue Werte und `input: 'tags' | 'list'`. Abhängige Felder: `optionsFor(context)` an Auswahlen, `isValidFor` an jedem Feld, `loadOptions` bekommt den Wert des anderen Felds. In der Tabelle steht `richText` als Klartext, `files` als Anzahl und Name.

  **Felder am Datensatz:** `RecordField`, `RecordFields` (untereinander, Beschriftung daneben oder als Eigenschaftenzeile aus Chips), `RecordFieldScope`, die Platzierung `FieldPlacement` mit `actions` (höchstens zwei, mitgeliefert `'clear'` und `'now'`) und `menuActions`, `FieldAction`, `FieldEntry`.

  **Kind-Zeilen, Aktionen mit Eingabe, Verlauf:** `RecordRows` (Zeilen am Feld des Formulars mit Summen, in beiden Speicherweisen). `Action.input` mit `actionInput`; `ActionInputDialog`, `ActionInputForm` und `ActionInputHostProvider`, `Page` stellt den Ort für alle Aktionen darin. `RecordHistory` mit Tagen, Filter, Eingabe einer Mitteilung und Nachladen.

  **Seitentypen:** `RecordPage` (`ST-03`) mit allen Zonen, Tabs ab acht Abschnitten, Blättern mit J und K und beiden Speicherweisen. `FormPage` (`ST-04`). `FormDialog` nimmt `form` und `secondaryActions`. `ListDetailPage` (`ST-02`) mit `DetailPanel`, `useListDetail` und `ListDetailProvider`.

  **Reine Funktionen**, auch unter `@meimberg/ui/collection` für Server-Aktionen: `validateSchema`, `formErrorsFromIssues`, `formErrorsFor`, `nestFieldErrors`, `normalizeSaveResult`, `saveFailure`, `orderFormErrors`, `formValuesOf`, `emptyFieldValue`, `resolveDependentChange`, `isFieldLocked`, `fieldOptionsFor`, `fieldActionPresetValue`, `resolveFieldEntries`, `actionInput`, `recordSectionLayout`, `sectionOfField`, `recordPaging`, `idAfter`, `historyDays`, mit den Typen `StandardSchema`, `FormErrors`, `FormSaveResult`, `RecordSection`, `RecordPaging`, `RecordBack`, `RecordHistoryEntry` und weiteren.

  **Next.js:** `@meimberg/ui/next` exportiert `useGuardedRouter` (fragt vor `push`, `replace`, `back` und `forward`) und `useUrlDetail` (der geöffnete Eintrag einer `ListDetailPage` als `?open=`).

  **Geändertes Verhalten:**

  - `Button` hat ohne Angabe `type="button"` und sendet kein umgebendes Formular mehr ab. Ein `Button`, der ein Formular absendet, braucht `type="submit"`.
  - `FormDialog` gibt den Fokus beim Schließen dem Element zurück, das ihn beim Öffnen hatte, auch ohne Radix-Auslöser.
  - `ActionInputDialog` fragt beim Schließen nach, wenn er Eingaben hält.
  - Der Rahmen von `markdown-editor` zeigt einen Fokusring, solange der Schreibbereich den Fokus hat, und mit `invalid` den Fehlerzustand.
  - Jede Eingabe mit `invalid` zeigt Rahmen und Fokusring in der Fehlerfarbe.
  - Beim Verlassen ungespeicherter Änderungen fragen `beforeunload`, Klicks auf Verweise derselben Herkunft und `useGuardedRouter`. Die Zurück-Taste des Browsers innerhalb der Anwendung fragt nicht.

- 60bbcf2: Feinschliff an Datensatzseite, Kind-Zeilen und Kennzahlen, aus der Beispielseite „Auftrag".

  **`KpiTile`:** Mit `field` (und `row` oder `value`) kommen Beschriftung, Format (Dauer, Währung, Prozent, Zahl und jeder andere Typ, wie `formatFieldText` ihn schreibt) und Ton (`getFieldTone`) aus der Felddefinition; eine App braucht keinen eigenen Schalter mehr. `label` und `tone` überschreiben die Definition. Ein Ton färbt jetzt auch den Wert in der lesbaren Textfarbe (`text-<tone>-text`), nicht nur Chip und Leiste. Ein `sublabel`, das nicht neben den Wert passt, bricht unter ihn um, statt abgeschnitten zu werden.

  **`Grid`:** `fill` (`auto-fill`, Vorgabe, oder `auto-fit`) neben `minItemWidth`; mit `auto-fit` füllen wenige Elemente die Zeile, etwa fünf Kennzahlen.

  **`RecordRows`:** `numbered` setzt eine erste Spalte „Pos." mit der Stelle jeder Zeile. `reorderable` verschiebt Zeilen über „Nach oben" und „Nach unten" im Zeilenmenü und mit Alt+Pfeil hoch/runter; je Feld speichert eine Verschiebung als neue Änderung `{action: 'move', name, from, index, row}` an `saveRow` (`RecordRowChange`). Eine nummerierte oder verschiebbare Tabelle sortiert nicht über ihre Spaltenköpfe. Die Anzahl im Summenfuß schreiben die neuen Labels `rowCount` und `rowCountOne`, etwa „4 Positionen".

  **`RecordPage`:** Ein Abschnitt mit `placement: 'below'` steht unter Hauptbereich und Eigenschaftenspalte über die ganze Breite der Seite, damit eine breite Kind-Tabelle nicht neben der Eigenschaftenspalte gestaucht wird.

  **`FormDialog`:** `headerEnd` nimmt passiven Inhalt am Ende der Titelzeile vor dem Schließen-Knopf auf, etwa den Kontext mit Icon; im schmalen Dialog steht er unter dem Titel.

  **Umstellung:** Wer `RecordRowChange` vollständig unterscheidet, behandelt zusätzlich `move`. Eigene deutsche Label-Pakete für `recordRows` ergänzen `position`, `moveUp`, `moveDown`, `rowCount` und `rowCountOne`. Kacheln mit `tone` zeigen ihren Wert jetzt farbig.

- 60bbcf2: Datensatz und Formular auf dem Server und im Browser, aus dem Next-Starter heraus nachgeschärft.

  **Verlauf ohne Hydration-Fehler:** `RecordHistory` rendert auf dem Server und beim ersten Render im Browser, was beide gleich rechnen: Datum und Uhrzeit statt relativer Zeiten, Tage und Zeiten in UTC, wenn `timeZone` fehlt, „Heute" und „Gestern" nur mit `now`. Steht der Verlauf, folgen relative Zeiten und die Zeitzone des Browsers. `now` und `timeZone` bleiben Vorgaben; mit beiden rendert schon der Server relativ.

  **Antworten einer Server-Aktion:** `saveFailure(error, fallback)` gibt die Antwort zurück, die eine Server-Aktion so zurückgibt (`{ok: false, message}`, Typ `FormSaveFailure`), nicht mehr die normalisierte Form des Formulars. Der Typ `NormalizedSaveResult` ist nicht mehr öffentlich.

  **Reihenfolge auf dem Server:** `orderRows(rows, fields, state, {locale, today, weekStartsOn, me})` unter `@meimberg/ui/collection` gibt die Zeilen in der Reihenfolge, die die Liste zeigt: Filter mit `@me` und Datums-Kürzeln, Suche, Sortierung, Gruppe nach Gruppe in der Richtung der Sortierung, die Gruppe ohne Wert zuletzt. `useCollection` und `ListDetailPage` ordnen mit denselben Funktionen. Zusammen mit `recordPaging` blättert die Datensatzseite durch die Liste, aus der sie geöffnet wurde.

  **Zeilen als Verweise:** `rowHref` an `DataTable`, `CollectionTable`, `RowList`, `CollectionList`, `CollectionTiles`, `ListPage` und `ListDetailPage` macht die Hauptzelle einer Tabellenzeile oder den ganzen Eintrag einer Liste oder Kachel zu einem echten `<a>` über `linkComponent`. Ein Klick und Eingabe folgen dem Verweis, Cmd- oder Strg-Klick, Umschalt-Klick und die mittlere Taste öffnen ihn wie jeden Verweis. Ist zusätzlich `onRowOpen` gesetzt, nimmt es den einfachen Klick und Eingabe; so öffnet eine Liste mit Detail das Detail und ein neuer Tab den Datensatz.

  **Startwerte:** `formValuesOf` ist nach den Feldern typisiert (`FormValues<Row>`), `emptyFieldValue` nach dem Feldtyp (`EmptyFieldValue`); die Werte passen ohne Umwandlung zu den Werten eines Schemas. Mit `record` übernimmt `useRecordForm` auch beim Start jeden Namen aus `defaultValues` ohne Felddefinition aus dem Datensatz, etwa Kind-Zeilen mit `defaultValues: {positions: []}`, wie nach einem Speichern.

  **Heute im Formular:** `useRecordForm({today})` setzt den Tag, den Datums-, Monats- und Zeitraumauswahl als heute lesen und den `now` an einem Datum oder Monat setzt. `RecordField`, `FieldInput` (`today`), Datensatzseite, Formularseite, Dialog und Detail lesen ihn aus dem Formular.

  **Felder:**

  - Eine Auswahl mit abhängigem Feld meldet nach dem Leeren keinen Wert `''` mehr als Wahl des Benutzers: Der Hinweis „Geleert, weil …" erscheint, und das Formular hält `null`, im ausdrücklichen Formular, im Dialog und je Feld.
  - `layout: 'inline'` stellt die Beschriftung unter 28rem Feldbreite über die Eingabe (Container Query, `R-26`).
  - Eine leere Auswahl in `FieldInput` zeigt „Wählen…" (`recordField.choose`, englisch „Choose…"); eine Option mit `tone` einen Punkt in diesem Ton.
  - Mit `create` angelegte Schlagwörter behält das Formular je Feld; eine neu erscheinende Eingabe und der Wert als Text nennen sie weiter.
  - Im Chip-Format werden die Aktionen am Rand nicht mehr verworfen: `clear` ist das Leeren der Auswahl selbst (Datum, Monat, Zeitraum, Auswahl, Person, Verweis), die übrigen stehen im Fuß des Popovers, bei Auswahl und Schalter neben dem Chip. `DatePicker`, `MonthPicker`, `DateRangePicker` und `Combobox` nehmen dafür `footer`, `Combobox` dazu `onClear`.
  - `DatePicker`, `MonthPicker` und `DateRangePicker` haben als Feld die Fläche von `Select` und `TextField`; der gewählte Wert einer `Combobox` füllt den Auslöser, der Pfeil steht am rechten Rand. Ein `placeholder` an `Select` geht `clearLabel` vor.

  **Getting Started und CI:** Der Abschnitt Dependencies nennt `react-hook-form` als Pflicht-Peer und `zod` und `@hookform/resolvers` als optionale. CI prüft im Next-Starter nach `check:hydration` auch `check:record`.

### Patch Changes

- 13a411a: `AppShell` und `SubNavLayout` hydrieren auch dann, wenn der Inhalt aus einem Server-Layout während der Hydration nachkommt.

  Ist die RSC-Zeile eines Rahmens größer als etwa 3 KB (etwa durch Navigationsdaten oder Meldungen in seinen Props), schickt React die Seite darunter als eigene Zeile. Kam sie an, während React den Rahmen hydrierte, schlug die Hydration am `<main>` fehl („Hydration failed …", danach `Cannot read properties of null (reading 'parentNode') at $RS`), und React baute die ganze Seite auf dem Client neu. Die Slots (`sidebar`, `headerStart`, `headerEnd`, `children`) stehen jetzt nicht mehr direkt in einem HTML-Element der Bibliothek.

- 4b6c7a0: Tabelle und Werkzeugleiste stehen auf schmalen Bildschirmen gleich in ihrer schmalen Form, und nach einem gescheiterten Speichern liegt der Fokus auf der fehlerhaften Zelle von `RecordRows`.

  - `useIsMobile` kennt die Breite schon beim ersten Render im Client und fragt sie über dieselbe Media Query ab wie Tailwinds `max-md:` (`(width < 48rem)`). Auf dem Server und während der Hydration ist es `false`, danach hat es die Breite. Bisher renderte jede Komponente auf einem Telefon zuerst ihre breite Form und schaltete nach dem ersten Effekt um.
  - `DataTable` und `Toolbar` rendern auf dem Server beide Formen; CSS zeigt die, die zur Breite passt. Nach der Hydration bleibt nur die gezeigte Form stehen, sie wird nicht neu montiert. Das HTML des Servers zeigt auf einem Telefon also gleich die Karten und die schmale Leiste.
  - Fokussiert das Formular ein Feld in `RecordRows` (`positions.1.price`), etwa nach einem gescheiterten Speichern oder aus der Fehlerübersicht, gibt `RecordRows` den Fokus an die Zelle weiter, sonst an die Zeile. Bisher blieb er auf dem Rahmen der Tabelle. In der Kartenform schmaler Bildschirme bleibt er auf dem Rahmen.

## 4.0.0-next.4

### Major Changes

- 796d579: Chip-Familie der Kopfreihe eines Datensatzes und Feldformen (`S-07`, `E-08`): Die Reihe `RecordFields layout="chips"` gibt jedem Eintrag eine Höhe (26 px), einen Radius (`rounded-md`) und eine Schrift (`caption`, mittelfett), die der Pills der Werkzeugleiste.

  - **Bearbeitbarer Chip.** Eine Auswahl ist ein Chip mit dem Icon oder Punkt der gewählten Option und einem Pfeil; er öffnet ein Menü mit einer Wahl, Icon je Option und Haken am gewählten Wert, auch per Tastatur (`menuitemradio`). `clear` steht als „Leeren" im Menü. Bruch: Der Chip einer Auswahl ist kein `combobox` mit `option`s mehr, sondern ein Knopf mit Menü; der Chip eines Felds ist 26 statt 32 px hoch. Eine Auswahl mit Suche, Person und Verweis bleiben eine Combobox in Chip-Form (`Combobox size="xs"`), Datum, Monat und Zeitraum ein Picker in Chip-Form (`size="xs"` an `DatePicker`, `MonthPicker`, `DateRangePicker`, neu). Ein Zeitpunkt ist ein Chip, dessen Popover Tag und Uhrzeit hält, statt zweier Eingaben nebeneinander.
  - **Schalter.** Ja/Nein ist ein Schalt-Chip mit der Beschriftung des Feldes und einem Haken, solange er an ist.
  - **Nur lesbarer Chip.** Ein Feld, das am Platz nicht bearbeitet wird (`readOnly` am Platz oder nicht `editable` in der Definition), steht in der Reihe als Chip derselben Form ohne Pfeil und ohne Druckfläche, eine Auswahl mit dem Punkt ihres Tons, ein Ja/Nein-Feld mit `labels` als Beschriftung seines Werts. Damit ersetzt ein Feld den freien `Badge` neben der Reihe, etwa für die Herkunft oder den Status eines Datensatzes. Bruch: Ein nur lesbares Feld in der Reihe war bisher eine Zeile in Feldhöhe. Die Kopfzeile von `RecordPage` liest das Formular, sodass `status` und `meta` eine solche Reihe tragen.
  - **Eingabe der Anwendung.** `editor` am Platz rendert in der Reihe nicht mehr den Chip selbst: Der Chip bleibt der der Bibliothek und öffnet ein Popover mit dem Editor; `FieldEditorContext.appearance` (neu, `'field' | 'chip'`) sagt dem Editor, in welcher Form er steht, `onCommit` schließt das Popover. `display` ist, was der Chip liest. Neu an `FieldInput`: `editor` für die Chip-Form. Bruch: Ein Editor, der seinen eigenen Auslöser rendert, steht jetzt im Popover; der Auslöser entfällt.
  - **Mehrere Werte.** Eine Mehrfachauswahl, mit `create` die Schlagwörter, zeigt ihre Werte als Chips mit Kreuz zum Entfernen und daneben einen Chip mit Plus, der die Eingabe (`TagInput` oder die Liste der Optionen mit Icon) im Popover öffnet; keine Eingabe in Feldhöhe in der Reihe. Neues Label `recordField.removeValue`.
  - **Rich Text lesend.** `RichTextField` steht lesend (`mode="read"`, `readOnly`) auf einer eigenen Fläche mit dem Rahmen eines Felds, bearbeitbar auf der Kartenfläche mit „Bearbeiten" im Kopf der Fläche, nur lesbar gedämpft. Überschriften des Inhalts stehen in der Größe des Fließtexts (`body-sm`), nur fetter; ein langer Text steht in `maxHeight` (neu, Vorgabe 240 px, `false` ohne Grenze) mit „Mehr anzeigen", ein leerer zeigt seinen Leertext auf der Fläche. Neue Labels `richTextField.showMore` und `showLess`. Bruch: Die Fläche und die gedämpften Überschriften ändern das Bild jedes lesenden Rich-Text-Felds.
  - **Feldformen in einer Reihe.** Unter offenen Eingaben (`control`) steht ein nur lesbarer Wert im Rahmen eines Felds, eine Auswahl darin mit Icon oder Punkt wie die Auswahl daneben statt als Badge; ruhig gelesen bleibt er Text. `clear` steht bei Eingaben mit eigenem Leeren (Datum, Zeitpunkt, Monat, Zeitraum, Auswahl, Person, Verweis) im Feld statt als Knopf daneben, solange die Eingabe offen steht; neu `hasOwnClear(field)`, `onClear` und `clearButtonLabel` an `Select`, `allowClear` reicht `FieldInput` an Datum und Zeitpunkt durch. Bruch: Der Knopf „Leeren" neben solchen Feldern entfällt.
  - **Optional.** `optional` an Platz und `FormField` markiert ein Feld, das leer bleiben darf, in festen Worten (`recordField.optional`, „optional") statt eines freien `hint`.
  - **Beispiele.** Die Aufgabe im Dialog zeigt die Chip-Familie mit der Liste als nur lesbarem Chip und dem Ziel, das im Feld leert; Ticket und Auftrag zeigen ihren Status als nur lesbaren Chip im Kopf, das Vorhaben-Detail Status, Kategorie, Fokus und Meilenstein als Reihe nur lesbarer Chips statt Badges.

- 2e83323: Ebenen nach der Zusammensetzung (`E-07`): Tokens und Layout sind eigene Ebenen, dazu Particles, Atoms, Molecules, Organisms und Templates.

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

- a9c941b: Fehlende Bausteine nach `E-08`: Meta-Reihe, Zeichen im Gruppenkopf, Kacheln als Verweis, Dashlet, Aktionen am Banner.

  - **Meta-Reihe.** Neu `MetaRow` mit `MetaItem`: die Angaben eines Datensatzes als Beschreibungen, `text`, `value` (Wert eines Felds, formatiert und getönt wie in seiner Spalte), `badge`, `count`, `link` (über die Verweis-Komponente, `external`), `person`, `mark` und `field` (ein Feld des umgebenden Formulars als Chip, mit `presentation: 'control'` offen). Jeder Eintrag steht in der Höhe der Chip-Familie (26 px), mit einem Radius und einer Schrift; `width` und `align` geben einem Eintrag in der breiten Zeile einer Liste eine Spalte. Bruch: `meta` von `RowParts`, `TileParts` und `FlowEntryParts`, `meta` von `Page` und `PageHeader` und `status` von `RecordPage` und `DetailPanel` nehmen `MetaItem[]` statt eines freien Elements.
  - **Zeichen im Gruppenkopf.** Tabelle, Zeilenliste und Kartenraster zeigen vor der Beschriftung einer Gruppe von selbst das Zeichen ihres Werts: das Icon einer Option in ihrem Ton, sonst den Punkt ihres Tons, das Bild einer Person oder eines Verweises mit Bild; auch neben einem eigenen `groupLabel`. Neu `RowListGroup.mark` und der Typ `GroupMark`. Bruch im Bild: Gruppenköpfe nach einem Feld mit Tönen oder Icons zeigen ein Zeichen mehr.
  - **Kacheln als Verweis.** `KpiTile href` und `SelectableTile href` machen die ganze Kachel zu einem Verweis über die Verweis-Komponente der Provider, mit Zeiger, Hover und Fokusring einer Kachel der Liste; `SelectableTile` markiert die aktuelle Seite mit `aria-current="page"`. Eine `KpiTile` filtert oder verweist. Eine gebundene `KpiTile` und eine Kachel von `CollectionTiles` haben denselben Hover. Bruch: die Props von `SelectableTile` sind eine Vereinigung aus Schalter und Verweis.
  - **Dashlet.** Neu `Dashlet`, die Karte einer Übersichtsseite: Kopf mit `title`, `count`, `description`, `meta`, `actions` als Daten und `allHref` („Alle anzeigen"), darunter der Inhalt, mit `loading`, `empty` und `flush`. Neue Labels `dashlet.showAll` und `dashlet.loading`.
  - **Banner.** Bruch: `InfoBanner.actions` nimmt `Action[]` statt eines freien Elements, bis zu zwei als kleine Knöpfe mit Rahmen, der Rest im Menü; neu `linkComponent`.

- 796d579: Schnellfilter der Werkzeugleiste (`S-07`, `E-08`): Ein angehefteter Filter bietet nie eine Wahl des Operators; die Operatoren stehen im Filter-Menü. Die Leiste gibt jedem angehefteten Filter Form und Platz vor.

  - **Formen nach Feld.** `FilterControl` öffnet für ein Auswahl-, Personen- oder Verweisfeld mit `maxValues: 1` ein Menü mit „Alle", dem Icon jeder Option (`FieldOption.icon`), ihrer Zahl, wo die Sammlung sie kennt, und einem Haken am gewählten Wert; die Pill zeigt den gewählten Wert mit Icon, sonst die Beschriftung des Feldes. Mit mehreren Werten öffnet es eine Liste mit Kästchen, Icon und Zahl. Jedes andere Feld öffnet den Wert-Editor seines ersten Operators. Datumsfelder behalten ihre Chips (`filterChips`).
  - **Andere Bedingungen.** Eine Bedingung, die der Schnellfilter nicht ausdrückt („ist keines von", zwei Bedingungen auf dem Feld), steht als Pill mit ihrer Beschreibung und öffnet das Filter-Menü an ihrem Feld (`FilterPanel initialField`).
  - **Beschriftung.** Eine Pill heißt nach dem Feld, solange sie nichts trägt, und nach Feld und Werten, sobald sie etwas trägt, nie nach dem Operator („Fällig: Diese Woche").
  - **Ja/Nein als Schalter.** Ein Ja/Nein-Feld ohne `filterAs` ist angeheftet ein Chip mit der Beschriftung des Feldes, gedrückt `is true` (`filterAs: 'toggle'`, neuer Typ `BooleanFilterPresentation`); `filterAs: 'chips'` zeigt einen Ja- und einen Nein-Chip. Ein Ja/Nein-Feld, das über `filterValues` einen Wert bietet, ist ein Chip mit der Beschriftung des Feldes und seiner Zahl. Bruch: `filterAs: 'menu'` gibt es an Ja/Nein-Feldern nicht mehr.
  - **Eine Form.** Pills, Chips, Schalter und „Weitere Filter" einer Leiste haben eine Höhe, einen Radius und eine Schrift; ein Chip zeigt das Icon seiner Option. Bruch: Die Chips der Leiste sind nicht mehr rund, eine Pill mit Bedingung ist getönt wie ein gedrückter Chip.
  - **Eine Zeile.** Die angehefteten Filter bleiben in einer Zeile; was nicht passt, rückt von hinten in das Menü „Weitere Filter" am Ende der Zeile, das die Bedingungen darin zählt. Bruch: keine zweite Zeile mehr, `FilterMenu` verliert `hiddenPinned`, das Sprachpaket `filterMenu.hiddenCount`; neu sind `toolbar.moreFilters` und `filterMenu.all`.
  - **Vorgabe an der Sammlung.** `defaults.pinnedFilters` (neuer Typ `CollectionDefaults`) gilt für jede Ansicht ohne eigene `pinnedFilters`, Ansichten des Benutzers und eine Sammlung ohne Ansichten eingeschlossen; „Speichern als…" übernimmt die Liste der aktiven Ansicht. `useCollection`, `useUrlCollection`, `parseCollection` und `serializeCollection` nehmen dieselben `defaults`; die Liste gehört nicht zum Zustand und nicht in die Adresse. Neu: `collection.pinnedFilters`, `pinnedFiltersOf(view, defaults)`.
  - **Grenze der Werte.** Eine Wahl eines Werts im Filter-Menü steht bei `maxValues: 1` als Liste mit Haken statt Kästchen. `filterWriter.toggle`, das auch `KpiTile filter` schreibt, hält sich an `maxValues`: bei 1 ersetzt der Wert den gewählten.
  - **Beispiele.** Der Bereich der Beispiel-Anwendung ist ein Feld, einmal definiert (`contextField()`), mit Icon je Bereich und `maxValues: 1`; die Listen heften ihre Filter über `defaults.pinnedFilters` an, „Erledigt" ist ein Schalter.

- 796d579: Aktionszonen, Zeilen und Kacheln (`S-07`, `E-08`): Leisten, Köpfe, Füße, Zeilen und Kacheln nehmen Aktionen und Teile als Daten und geben jedem Eintrag Größe, Form und Abstand.

  **Kacheln:** `renderTile` gibt `TileParts` zurück (`title`, `leading`, `meta`, `body`, `footer`). Leading, Meta und das Zeilenmenü stehen in der ersten Zeile des Kopfs, der Titel darunter über die ganze Breite, höchstens zwei Zeilen, als Überschrift eine Ebene unter der Gruppe; ohne Leading und Meta steht er in der ersten Zeile. Ein langes Datum oder das Menü verdrängen den Titel nicht mehr. Im Fluss nimmt `renderTile` `title`, `leading` und `meta`. `minTileWidth` hat die Vorgabe `18rem`. Bruch.

  **Zeilen:** `renderRow` an `CollectionList` und `RowList` gibt `RowParts` zurück (`title`, `leading`, `description`, `meta`). Die Zeile richtet sich nach ihrer eigenen Breite: ab 28rem Titel und Meta in einer Zeile, schmaler Meta unter dem Titel und der Titel in bis zu zwei Zeilen. Bruch.

  **Aktionen an Zeile und Kachel:** Das Menü hält alle Aktionen, die direkte zuerst; ihr Knopf steht nur in einer breiten Zeile oder Kachel, eine schmale zeigt das Menü allein.

  **Rückfrage:** `Action.confirm` (`true` oder `{title, description, confirmLabel}`) fragt vor `run`, mit demselben Dialog in Seitenkopf, Menüs, Kontextmenü, Auswahlleiste, Detail, Dialogen, auf der Taste und in der Palette. `UiProviders` stellt ihn, `ActionConfirmHostProvider` ist für eigene Provider-Bäume exportiert. Neue Labels `actionConfirm`.

  **Seitenkopf:** `Page.actions` nimmt nur `Action[]`. `PageHeader` hat `actions` und `linkComponent` statt `children`, `actionLabel`, `actionIcon` und `onAction`. Bruch.

  **Dialog:** `FormDialog.footerActions` nimmt `Action[]`, `footerInfo` Text. Statt freier Werte nimmt der Dialog Stufen: `size` (`sm`, `md`, `lg`, `xl`) statt `maxWidth`, `purpose` (`create`, `save`) für Beschriftung und Icon des Speichern-Knopfs, `icon` mit `iconTone`. `submitIcon` entfällt, `submitTone` kennt nur `destructive`, `submitLabel` ist Text. Neues Label `formDialog.create`. Bruch.

  **Kopfleiste:** `AppShell` hat statt `headerEnd` die Zone `headerActions` (Icon-Knöpfe in der Größe der Leiste, in der Palette) und die Ausgänge `themeToggle` und `userMenu`. Neues Label `appShell.appActions`. `ThemeToggle` und `SegmentedControl` haben die Größe `sm`. Bruch.

  **Weitere Zonen:** `SectionCardHeader` nimmt `actions: Action[]` statt `action`, `CardActions` nimmt `actions: RowActions` statt freier Kinder, `EmptyState` nimmt `action: Action` statt `actionLabel`, `onAction` und eines freien Elements und nennt eine Aktion, die nichts tut, während der Entwicklung in der Konsole. `Badge` gibt `leading` die Größe vor. Der Gruppenkopf gibt einem eigenen `groupLabel` eine Zeile und Icons in Schriftgröße. Bruch.

  **Lint:** neue Regeln `meimberg/no-own-buttons-in-zones` (eigene Knöpfe in Zeilen, Kacheln und passiven Teilen von Köpfen) und `meimberg/no-badge-beside-chip-fields` (rohe Badges neben `RecordFields layout="chips"`), in `recommended` als `warn`, mit `zoneRules(files)` als `error`. `meimberg/no-server-icon-props` prüft nur noch `icon`.

### Minor Changes

- b71080d: Listen auf Sammlungen: Einträge lassen sich auf Ziele der Anwendung ziehen, Blättern mit Cursor lädt neu und nimmt Zeilen heraus, und Gruppen, Suche, Auswertung und Ansichten halten sich genauer an die Felder.

  - **Ziehen auf Ziele der Anwendung.** `rowDraggable` an `CollectionList`, `CollectionTiles` und `RowList` macht Einträge ziehbar, unabhängig von der Gruppierung (`true` oder eine Funktion je Zeile). `onRowDragStart({row, id, dataTransfer})` und `onRowDragEnd({row, id, dropped})` melden Beginn und Ende, das Ende auch, wenn der Eintrag beim Ablegen aus der Liste verschwindet. Das Ziehen trägt die Kennung als `text/plain` und als `ROW_DRAG_TYPE`. Das Verschieben zwischen Gruppen bleibt, wie es war; eine Gruppe ist nur für Einträge ein Ziel, die ihre Gruppe wechseln können. Neue Typen: `RowDrag`, `RowDragStart`, `RowDragEnd`, `RowDragProps`.
  - **`RowGroupChange`** ist aus dem Root-Barrel als Typ erreichbar; ein Test hält das fest.
  - **Blättern mit Cursor.** `collection.removeRows(ids)` nimmt Zeilen heraus, ohne neu zu laden; die geladenen Cursor bleiben, die Zeilen bleiben draußen, bis die Anwendung neue `rows` übergibt. `collection.loadFromStart()` lädt nach einer Änderung der Daten ab dem ersten Cursor neu und lässt die gehaltenen Zeilen stehen, bis die Antwort da ist: während `loading` und solange die Zeilen die des vorigen Cursors sind.
  - **Gruppenzähler bei Cursor.** Ohne `groups` der Antwort und solange ein Cursor folgt, zählt die Gruppe der letzten Zeile als Untergrenze („50+“, für Screenreader „Mindestens 50 Einträge“), in Liste, Kartenraster und Tabelle. Neue Beschriftungen `rowList.rowCountAtLeast` und `dataTable.rowCountAtLeast`, neue Eigenschaft `moreRows` an `DataTable`.
  - **`alwaysGroups`** nimmt Schlüssel je Gruppierungsfeld, etwa `{focus: ['true']}`; die bisherigen Formen bleiben. Im Server-Betrieb ohne `groups` steht eine fehlende Gruppe jetzt an ihrem Platz in der Reihenfolge des Felds wie im Client-Betrieb, statt hinten angehängt zu werden; mit `groups` bleibt sie hinten. Das gilt auch für `DataTable` und `CollectionTable`.
  - **Suche abschaltbar.** `ListPage` nimmt `search`. Ohne Angabe zeigt die Werkzeugleiste die Suche nur noch, solange ein Feld durchsuchbar ist (`searchable`); eine Liste ohne solches Feld verliert also ihr Suchfeld. Im Server-Betrieb markiert die Anwendung die Felder, in die der Server schaut, oder gibt `search` an.
  - **`CollectionBreakdown`** schaltet einen Wert mit dem ersten Operator, den das Feld erlaubt, etwa `all`, statt immer mit `in`; ohne passenden Operator ist kein Wert ein Schalter. `filterValues` und `maxValues` gelten wie an den Chips.
  - **`filterScope: 'page'`** am Feld: Die Bedingungen des Felds gehören der Seite, nicht der Ansicht. Sie machen die Ansicht nicht „geändert“, bleiben beim Zurücksetzen und beim Wechsel der Ansicht, zählen in den Zahlen der Ansichten mit und gehören nicht zu einer gespeicherten Ansicht. `isStateDirty` und `diffState` lassen sie mit `{fields}` aus.

- 5676e89: **Neue Lint-Regel `meimberg/no-raw-tone-text`:** Sie meldet die Füllfarbe eines Tons als Textfarbe (`text-primary`, `text-success`, `text-warning`, `text-info`, `text-destructive`, auch mit Varianten, Deckkraft und `!`) und stellt mit `eslint --fix` auf `text-<ton>-text` um. `recommended` setzt sie auf `warn`, der neue Block `colorRules(files, {ignores?})` auf `error`.

  **`meimberg/no-own-buttons-in-zones` prüft mehr passive Teile:** `title` an `Page`, `PageHeader`, `ListPage`, `ListDetailPage`, `RecordPage`, `FormPage`, `FormDialog` und `DetailPanel`, `identifier` an `RecordPage`, `title` und `description` an `CollectionSection`. Bei `FormPage` verweist die Meldung auf `footerActions`, weil die Seite keine `actions` hat.

  **`Select` als Pill ohne Wert** trägt den Platzhalter als zugänglichen Namen, wenn es kein `clearLabel` gibt. Ein Combobox-Knopf bekommt keinen Namen aus seinem Inhalt; bisher war eine leere Pill für Screenreader namenlos.

  **`RadioGroupItem`** färbt seinen Punkt über `fill-primary` und `stroke-primary` statt über die Textfarbe; das Aussehen ist gleich.

- b71080d: Formulare und Felder schließen weitere Lücken aus der Umstellung einer Anwendung auf die Bibliothek (Lücken 141 bis 146).

  **Titel als Feld im Seitenkopf (Lücke 141):** `PageHeader` und `Page` nehmen `titleField`: Der Titel ist dann dieses Feld des umgebenden `Form` und wird an Ort und Stelle bearbeitet wie an `RecordPage`, mit seinem Fehler unter dem Titel und seinem Speicherzustand daneben. Ob er bearbeitbar ist, sagt `editable` der Definition; außerhalb eines `Form` wirft der Kopf.

  **Geladene Optionen (Lücke 142):** `loadOptionsFor` lädt sofort, solange das Feld einen Wert hält, den keine bekannte Option nennt; ein gespeicherter Wert liest so schon vor dem Öffnen mit seiner Beschriftung, auch in der ruhigen Darstellung und in `RecordValue`. Formular, Eingabe und Chip teilen sich eine Ladung je Kontext. `form.optionsOf(name)` gibt die Optionen eines Felds für die aktuellen Werte als `{options, status}` mit allen eigenen Eigenschaften der Anwendung, `form.loadOptions(name)` lädt sie ohne geöffnete Eingabe. Neue Typen `FieldOptionsState` und `FieldOptionsStatus`.

  **Abhängigkeit von mehreren Feldern (Lücke 143):** `dependsOn` nimmt eine Liste von Feldern. Das Feld ist gesperrt, bis jedes einen Wert hat, und der Hinweis nennt die fehlenden („Zuerst Konto und Bereich wählen"). `optionsFor`, `loadOptionsFor`, `loadOptions` und `isValidFor` bekommen die Werte aller im Kontext, geladene Optionen gelten je Kombination, und ein Wechsel jedes dieser Felder prüft und leert den Wert. Im Filter wartet das Feld auf alle und entfällt, wenn sich eine ihrer Bedingungen ändert. Neu sind `dependencyIdsOf` und `lockingDependencies`.

  **Leertext eines Felds (Lücke 144):** `placeholder` an der Felddefinition, fest oder aus dem Datensatz abgeleitet, ist Platzhalter der Eingabe und das, was ein leerer Wert im Formular liest; ein leerer bearbeitbarer Titel zeigt ihn statt der Feldbeschriftung. Der `placeholder` eines Platzes gewinnt.

  **Grund gesperrter Chips (Lücke 145):** Ein gesperrter Chip zeigt seinen Grund als Tooltip, auch über die Tastatur. In einer Chip-Reihe steht jeder Grund einmal unter der Reihe, gleich wie viele Chips er sperrt, und beschreibt jeden dieser Chips (`aria-describedby`).

  **Avatar am Dateifeld (Lücke 146):** `removable: false` am Dateifeld und an `FileField` bietet kein Entfernen. `avatarName` zeigt mit `preview: 'avatar'` die Initialen eines Namens, solange es kein Bild gibt. Mit `preview` gilt eine Datei mit Adresse und ohne Typ als Bild.

- 13dcd9f: Tastatur und Command-Palette (`S-05`, `R-24`): Jeder Seitentyp bringt seine festen Kürzel mit, und `AppShell` bindet eine Command-Palette und eine Übersicht der Kürzel ein.

  - **Command-Palette.** `CommandPalette` auf `cmdk` öffnet mit Cmd+K oder Strg+K. Sie zeigt zuletzt geöffnete Datensätze (`recent`), die Aktionen vor dem Fokus (offener Eintrag oder Eintrag unter dem Fokus, Auswahl, Liste, Seite), die Navigation der `AppSidebar` und die Datensätze, die die Suche der Anwendung findet (`search: (query, {signal}) => Promise<CommandRecord[]>`, verzögert und abbrechbar, mit Laden, keinem Treffer und Fehler). Unteraktionen öffnen als eigene Seite. `AppShell commandPalette={{search, recent}}` reicht die Suche durch; `commandPalette={false}` lässt Palette und Übersicht weg.
  - **Feste Kürzel.** `/` fokussiert die Suche, `F` öffnet den Filter, `C` führt die Aktion im Seitenkopf mit dem neuen `Action.create` aus, `J` und `K` gehen zum nächsten und vorherigen Eintrag (mit offenem Detail öffnen sie ihn, auf der Datensatzseite blättern sie), `X` wählt aus, Escape schließt das Detail, `?` zeigt die Übersicht. Eingabe, Cmd+Eingabe, Escape auf der Datensatzseite und Cmd+S im Formular bleiben, wie sie waren, und laufen jetzt über dieselbe Ablage.
  - **Eigene Aktionen.** Eine Aktion mit `shortcut` im Seitenkopf, in `toolbarActions`, in `bulkActions` (solange etwas ausgewählt ist), als Zeilenaktion des Eintrags unter dem Fokus oder des offenen, im `DetailPanel` und im `FormDialog` läuft auf ihre Taste, über ihren Knopf, wo einer steht. Deaktivierte und versteckte Aktionen laufen nicht.
  - **Wann eine Taste gilt.** Eine Taste gehört der Seite vorne; ein Dialog oder Popover davor behält seine Tasten. Eine Taste ohne Cmd, Strg oder Alt gilt nicht, solange der Fokus in einem Textfeld, einer Auswahlliste oder einem Menü steht; ein eigenes Kürzel bestimmt das mit `whileTyping`.
  - **Seitenleiste.** Cmd+B oder Strg+B schaltet die Seitenleiste nicht mehr, solange der Fokus in einem Textfeld oder im Editor steht; dort setzt die Taste fett. `SidebarProvider` nimmt dafür `keyboardShortcut`, `AppShell` setzt es auf `false` und meldet die Taste selbst an.
  - **Neu exportiert:** `CommandPalette`, `ShortcutOverview`, `Kbd`, `useShortcuts`, `useActionShortcuts`, `matchesShortcut`, `parseShortcut`, `isPlainShortcut`, `isTypingTarget`, `shortcutKeys`, `formatShortcut`, `ariaKeyShortcuts`, `isMacPlatform` und die Typen dazu; Texte unter `commandPalette`, `shortcutOverview` und `shortcuts`, auf Deutsch im Sprachpaket.
  - **Sichtbar geändert:** Die Kürzel neben den Aktionen des `DetailPanel` stehen als Tastenkappen (`Kbd`). `ActionButton` trägt `data-action-id`.
  - **Neue Abhängigkeit:** `cmdk`.

- a9c941b: Fehlende Bausteine aus dem Abgleich mit der ersten Anwendung, Teil B (Lücken 147 bis 151 im Konzept): Zielauswahl in Gruppen, Zustände einer Route mit einzelner Karte, HTML in der Typografie des Renderers, Felder, die warten oder erst auf Wunsch erscheinen.

  **Zielauswahl in Gruppen (Lücke 147).** Ein `reference`-Feld nimmt `groups` (`FieldReferenceGroup`: `id`, `label`, `icon`); ein Kandidat (`FieldReference`) nennt seine Gruppe in `group` und eine zweite Zeile in `description`, die zur Suche gehört. Die Eingabe listet die Kandidaten unter den Köpfen ihrer Gruppen. Dafür nimmt `Combobox` `groups` (`ComboboxGroup`) und am Eintrag `group` und `icon`: Gruppen stehen als `role="group"` mit Kopf, die Pfeiltasten laufen über sie hinweg, eine Suche blendet Gruppen ohne Treffer aus. Neuer Organism `TargetPicker` zeigt dieselben Daten als Fläche: Suche (ab sieben Zielen), je Gruppe ein Kopf mit Icon und Zahl, jedes Ziel eine `SelectableTile` mit dem Icon seiner Gruppe, gesperrt mit Grund als zweiter Zeile. `selection="single"` führt `onChoose` beim Wählen aus und hält die Kachel beschäftigt, solange es läuft; `selection="multiple"` meldet die Kennungen über `onValueChange`. Eine Kachel steht in der Tab-Reihenfolge, die Pfeiltasten wandern nach Reihen, `loading` zeigt Platzhalter, `actions` stehen darunter. Neue Labels `targetPicker.*`.

  **Zustände einer Route und einzelne Karte (Lücke 148).** Neues Template `SingleCardPage`: eine Karte mitten im Fenster außerhalb des Rahmens für Anmelden, Kein Zugriff und Bestätigungen, mit Logo oder Icon eines Zustands, Titel, Beschreibung, Hinweis als `InfoBanner` (`notice`), eigenem Inhalt und Aktionen untereinander in der Breite der Karte; ohne Hook, rendert in einer Server-Komponente. Neue Organisms `NotFoundState` und `NoAccessState` in der Form von `RouteErrorState`, mit dem Weg zur Startseite (`homeHref`) oder eigenen `actions`, im Inhaltsbereich des Rahmens oder mit `standalone` als einzelne Karte; ihre Props gehen vom Server zum Client, sodass `not-found.tsx` sie direkt rendert. `RouteErrorState` nimmt `standalone` ebenso. Neue Labels `notFoundState.*` und `noAccessState.*`. Der Starter zeigt eine unbekannte Adresse mit 404 im Rahmen der App (`app/(app)/not-found.tsx` mit einer Sammelroute), `check:record` prüft es.

  **HTML in der Typografie des Renderers (Lücke 149).** `MarkdownRenderer` nimmt `format="html"`, etwa für den Inhalt einer Mail: Der Browser liest das HTML in ein inertes Dokument, danach bereinigt dasselbe Schema wie bei Markdown (keine Skripte, Styles, Ereignis-Attribute, Formulare, unsicheren Adressen), und es gilt die Typografie der Bibliothek statt der eigenen Styles. Auf dem Server und bis zur Hydration steht ein leerer Block. `typography` wählt `document` (Vorgabe, wie bisher) oder `damped`, die gedämpfte Typografie des lesenden Rich Texts. `RichTextField format="html"` liest HTML auf seiner Fläche und bearbeitet es nie.

  **Felder, die warten oder auf Wunsch erscheinen (Lücke 150).** Am Platz eines Felds (`FieldPlacement`, `RecordField`): `loading` lässt das Feld mit seiner Beschriftung als Platzhalter in der Form seiner Eingabe warten, im Chip als Platzhalter-Chip, mit `aria-busy` und Meldung; `collapsed` zeigt an seiner Stelle einen Knopf in Link-Form mit dem Text des Platzes (`true`: „{field} hinzufügen“), der das Feld zeigt und den Fokus hineinsetzt; ein Wert, ein Fehler oder `focusField` zeigen es ebenso. Neue Labels `recordField.reveal` und `recordField.loading`.

  **Kontext-Navigation (Lücke 151).** Kein neuer Baustein: Die Seitenleiste trägt die Navigation; ein doppelter Umschalter ist Sache der Anwendung, eine Kachelreihe als Navigation nimmt die Link-Kachel.

  **Umstellung:** Nichts ist Pflicht. Wer `RecordFieldLabels` oder ein eigenes vollständiges Sprachpaket setzt, ergänzt `recordField.reveal`, `recordField.loading`, `targetPicker`, `notFoundState` und `noAccessState`. Ein Kandidat eines `reference`-Felds, der schon eine eigene Eigenschaft `description` trägt, zeigt sie jetzt als zweite Zeile in der Liste der Eingabe.

### Patch Changes

- 4b6c7a0: Tabelle und Werkzeugleiste stehen auf schmalen Bildschirmen gleich in ihrer schmalen Form, und nach einem gescheiterten Speichern liegt der Fokus auf der fehlerhaften Zelle von `RecordRows`.

  - `useIsMobile` kennt die Breite schon beim ersten Render im Client und fragt sie über dieselbe Media Query ab wie Tailwinds `max-md:` (`(width < 48rem)`). Auf dem Server und während der Hydration ist es `false`, danach hat es die Breite. Bisher renderte jede Komponente auf einem Telefon zuerst ihre breite Form und schaltete nach dem ersten Effekt um.
  - `DataTable` und `Toolbar` rendern auf dem Server beide Formen; CSS zeigt die, die zur Breite passt. Nach der Hydration bleibt nur die gezeigte Form stehen, sie wird nicht neu montiert. Das HTML des Servers zeigt auf einem Telefon also gleich die Karten und die schmale Leiste.
  - Fokussiert das Formular ein Feld in `RecordRows` (`positions.1.price`), etwa nach einem gescheiterten Speichern oder aus der Fehlerübersicht, gibt `RecordRows` den Fokus an die Zelle weiter, sonst an die Zeile. Bisher blieb er auf dem Rahmen der Tabelle. In der Kartenform schmaler Bildschirme bleibt er auf dem Rahmen.

## 4.0.0-next.3

### Minor Changes

- ac2425c: Bausteine, Felder und Abschnitte aus dem Abgleich der Beispiele mit ihren Vorlagen fertig (Lücken 47, 51, 52 mit 92, 54, 55, 56, 79, 81, 82, 88, 89, 90).

  **Einklappbarer Abschnitt (Lücke 47):** Neues Molecule `CollapsibleSection`: ein Abschnitt mit Titel, der seinen Inhalt auf- und zuklappt, für den Banner-Platz und freie Seiten. Der Titel ist ein Knopf in der Überschrift mit `aria-expanded`; geschlossen bleibt der Inhalt eingehängt und behält seinen Zustand. `open` mit `onOpenChange` oder `defaultOpen`, dazu `description`, `meta`, `headingLevel` und `framed`.

  **Runde Checkbox mit Ton (Lücke 51):** `Checkbox` nimmt `shape` (`square` | `round`) und `tone`. Rand und Füllung stehen im Ton, ungewählt mit einer leichten Tönung, etwa der Erledigt-Schalter einer Aufgabe in der Farbe ihrer Priorität.

  **Fortschritt (Lücken 52 und 92):** `PercentBar` steht mit `label` oder `aria-label` allein als Fortschrittsanzeige (`role="progressbar"`, Wert von 0 bis 100); `label` steht sichtbar über dem Balken, der Wert am Ende der Zeile. `size="sm"` zeichnet eine Linie von 2 px. In Zelle, Feld und Kachel bleibt der Balken passiv. Apps brauchen `@meimberg/ui/ui/progress` dafür nicht mehr.

  **Kachel „Alle" (Lücke 54):** `KpiTile filter={{field}}` ohne `value` ist gedrückt, solange das Feld keinen Filter trägt, und entfernt beim Klick jede Bedingung auf dem Feld. `KpiTileFilter.value` ist dafür optional.

  **Fünf Spalten (Lücke 55):** `Grid columns` nimmt 1 bis 6 (und 12), auch je Breakpoint, etwa `{base: 2, md: 3, xl: 5}`.

  **Zweite Zeile an der Kachel (Lücke 56):** `SelectableTile description` ist eine gedämpfte zweite Zeile unter der Beschriftung; `TileGrid` reicht sie je Kachel weiter.

  **Unsichtbare Beschriftung (Lücke 79):** `labelHidden` am Platz eines Felds (`FieldPlacement`, `RecordField`) blendet die Beschriftung aus; sie bleibt der zugängliche Name der Eingabe.

  **Aktionen bleiben oben rechts (Lücke 81):** Im schmalen Abschnitt von `CollectionSection` brechen nur Titel und Unterzeile um, die Aktionen bleiben stehen.

  **Wertung als Chip (Lücke 82):** Eine Punkte-Wertung zeigt im Chip ihre Punkte klein statt der Zahl; der Chip heißt etwa „Gewichtung: 3 von 5". `WeightDots` nimmt `size` (`sm` | `md`).

  **Eine Schriftstufe für Feld-Auslöser (Lücke 88):** `DatePicker`, `MonthPicker`, `DateRangePicker` und `DateTimePicker` stehen in der Schriftstufe von `Select` und `TextField` (`body-sm`), auch mit `size="lg"`.

  **Ein Label fürs Leeren (Lücke 89):** Das X einer Auswahl an einem Feld heißt wie die Aktion `clear` (`recordField.clear`, „Leeren"), im Chip wie im Feld, an Datum, Zeitpunkt, Monat und Zeitraum. `DateTimePickerLabels` hat dafür `clear`.

  **Begleitwert bricht mit (Lücke 90):** Lesend sind Wert und `suffix` eine Zeile Text und brechen gemeinsam um; neben einem Balken steht der Begleitwert weiter daneben.

  **Umstellung:** Nichts ist Pflicht. Wer `ui/progress` nutzt, kann auf `PercentBar` mit `label` oder `size="sm"` umstellen. Tests, die das X eines Datums im Chip als „Datum löschen" suchen, suchen es als „Leeren". Wer `DateTimePickerLabels` vollständig setzt, ergänzt `clear`.

- 32ff829: Sammlung, Filter und Ansichten aus der Umstellung einer App auf die Bibliothek (Lücken 94 bis 99 und 105).

  **Filter eines Felds einschränken (Lücke 94):** Eine Felddefinition nimmt `operators` (die Operatoren ihres Filters als Teilmenge der Operatoren ihres Typs, der erste ist die Vorgabe), `filterValues` (die Werte, die eine Bedingung nennen darf, an Auswahl-, Mehrfachauswahl-, Verweis-, Personen- und Ja/Nein-Feldern; `['true']` macht ein Ja/Nein-Feld, das nur „Ja" filtert) und `maxValues` (höchstens so viele Werte je Bedingung). Filter-Menü und Chips bieten nur das an; mit `maxValues: 1` ersetzt eine Wahl die vorige, mit mehr sind die übrigen Werte an der Grenze gesperrt. `isFilterValid`, `applyFilters` und `parseCollection` halten sich daran, eine Adresse kann also keine Bedingung einschleusen, die der Server ablehnt.

  **Grundbedingungen einer Ansicht (Lücke 95):** `CollectionView.baseFilters` gelten, solange die Ansicht aktiv ist, stehen in keinem Chip, zählen nicht als Abweichung und bleiben bei „Alle entfernen". Das Filter-Menü listet sie unter den Feldern als Teil der Ansicht. Die Sammlung wendet sie im Client-Betrieb an (Zeilen, Zähler der Tabs und Chips, `rowsIgnoringFilter`), `collection.baseFilters` trägt sie; ein Server nimmt `appliedFilters(snapshot, views)`. „Speichern als…" übernimmt sie, eine eigene Ansicht trägt sie in der Adresse unter ihren Filtern.

  **Standardansicht je Benutzer (Lücke 96):** `useCollection` nimmt `userDefaultView` und `onUserDefaultViewChange`; die Ansicht des Benutzers gewinnt gegen `defaultView`. `ViewTabs` bietet dann am aktiven Tab jeder Ansicht „Als Standard". `useUrlCollection`, `parseCollection` und `serializeCollection` nehmen `userDefaultView`: Eine Adresse ohne Parameter der Sammlung öffnet sie, die Standardansicht der Anwendung steht dann mit ihrer Kennung in der Adresse, damit ein Link bei jedem dieselbe Ansicht öffnet. Neu an der Sammlung: `defaultView`, `userDefaultView`, `setUserDefaultView`.

  **Blättern mit Cursor (Lücke 97):** Im Server-Betrieb ohne Gesamtzahl nimmt `useCollection` `nextCursor`. Der Fuß bietet „Weitere laden" und „Von vorn zeigen", der Cursor steht als `snapshot.after` im Zustand und als `after=` in der Adresse. Die Sammlung behält die schon geladenen Zeilen und fügt die des nächsten Cursors an; Filter, Suche, Sortierung, Gruppierung und Ansicht beginnen wieder von vorn. Neu an der Sammlung: `nextCursor`, `startsAfter`, `loadMore`, `loadFromStart`.

  **Gruppierung nach Alter (Lücke 98):** `groupBy: 'age'` an einem Datums- oder Zeitpunktfeld bildet die Gruppen Älter, Diese Woche, Gestern, Heute und Ohne Datum (`AGE_GROUP_KEYS`), gegen `today` der Sammlung und den Wochenanfang der Datums-Locale. Die Beschriftungen stehen unter `dataTable` (`ageToday`, `ageYesterday`, `ageThisWeek`, `ageOlder`).

  **Filter nur bei passenden Zeilen (Lücke 99):** `filterWhen` am Feld entscheidet, ob sein angehefteter Filter in der Werkzeugleiste steht: `'matches'` nur, solange einer seiner Werte eine Zeile behält (im Server-Betrieb aus `filterCounts`), oder eine Funktion `({rows, filters}) => boolean`. Ein Chip ohne Treffer entfällt dann, statt „0" zu zeigen; ein Feld mit Bedingung zeigt seinen Filter immer.

  **Enthält alle (Lücke 105):** Neuer Operator `all` („enthält alle von") für Mehrfachauswahlen, im Filter des Clients, in der Adresse (`f.tags=all:a,b`) und im Filter-Menü. `FilterOperatorLabels` hat dafür `all`.

  **Dazu:** `collection.unfilteredTotal` ist die Zahl der Zeilen der Ansicht ohne Filter und Suche (im Server-Betrieb die Option `unfilteredTotal`), damit ein Inhalt „nichts da" von „nichts passt" unterscheidet.

  **Umstellung:** Nichts ist Pflicht. Wer `FilterOperatorLabels`, `ViewTabsLabels`, `FilterMenuLabels`, `ListFooterLabels`, `DataTableLabels` oder `GroupRowsLabels` vollständig setzt, ergänzt die neuen Schlüssel. Eine Mehrfachauswahl bietet im Filter-Menü jetzt „enthält alle von"; wer das nicht beantworten kann, setzt `operators` am Feld.

- 32ff829: Inhalt-Bausteine, Abschnitt und Ladezustand der Listenseite aus der Umstellung einer App auf die Bibliothek (Lücken 93, 100 bis 104 und 106).

  **Ladezustand der Listenseite (Lücke 93):** Neues Template `ListPageSkeleton` für die Zeit, bevor es die Sammlung gibt, etwa als `loading.tsx` im App Router: Seitenkopf wie `Page`, darunter Ansichtenleiste (`views`), Werkzeugleiste (`filters`), Inhalt im Ladezustand der Ansichtsart (`viewType`: `table`, `list`, `tiles`, `flow`; `rows`, `columns`, `minTileWidth`) und Fuß (`footer`) als Platzhalter an den Stellen und in den Höhen von `ListPage`, dazu `density` und `layout`. Die Platzhalter sind für Hilfstechnik ausgeblendet, eine Statusmeldung sagt „Liste lädt" (neues Label `listPage.loading`). Ohne Zustand und Hook rendert die Komponente in einer Server-Komponente. Der Next-Starter zeigt sie unter `/requests`.

  **Nichts da oder nichts passt (Lücke 100):** `CollectionTable`, `CollectionList` und `CollectionTiles` nehmen `emptyAll` für eine Sammlung ohne jede Zeile; `empty` gilt, wenn Filter oder Suche alle Zeilen ausschließen. Ohne `empty` zeigen sie dann „Keine Treffer" statt „Noch nichts da" (neue Labels `noMatchesTitle` und `noMatchesDescription` in `rowList` und `dataTable`). Im Server-Betrieb liest die Unterscheidung `unfilteredTotal` der Sammlung; ohne diese Zahl gilt eine leere Antwort ohne Filter und Suche als „nichts da".

  **Zeile in eine andere Gruppe ziehen (Lücke 101):** `CollectionList` und `CollectionTiles` nehmen `onRowGroupChange({row, field, value, from, to})`. Solange die Sammlung nach einem Feld gruppiert ist, das für die Zeile `editable` ist und dessen Gruppen Werte sind (Auswahl, Ja/Nein, Verweis, Person, Text, Zahl, Datum je Tag), lässt sich ein Eintrag auf eine andere Gruppe ziehen; die Bibliothek hebt die Zielgruppe hervor. Ohne Maus führt „Verschieben nach" im Zeilen- und Kontextmenü zu denselben Gruppen, der Fokus geht mit. Ein Promise markiert den Eintrag als beschäftigt. Neues Label `rowList.moveToGroup`.

  **`CollectionSection` mit Auswahlleiste und Inhalt je Ansichtsart (Lücke 102):** `bulkActions(rows)` bietet die Auswahl an und zeigt die Auswahlleiste unter den Zeilen, bei `framed` in der Karte. `content` nimmt wie an `ListPage` einen Inhalt-Baustein je Ansichtsart, `viewTypes` beschriftet sie im Anzeige-Menü; `children` ist damit optional.

  **Hervorgehobene Karte (Lücke 103):** `tileEmphasis(row)` an `CollectionTiles` hebt eine Karte als Ganzes hervor: getönte Fläche und Rahmen in der Primärfarbe, unterscheidbar von der Auswahl. `tileTone` aus Lücke 53 bleibt für den Ton als Leiste.

  **Fluss als Form des Kartenrasters (Lücke 104):** `CollectionTiles layout="flow"` stellt die Einträge umbrechend wie Wörter, etwa als Wolke von Schlagwörtern; `weight(row)` setzt die Schriftgröße in fünf Stufen vom leichtesten bis zum schwersten Eintrag. Tastatur, Auswahl, Aktionen, Verweise, Gruppen, Laden, Leer und Fehler gelten wie im Raster; hoch und runter führen zum nächsten Eintrag der Zeile darüber oder darunter.

  **Gruppen ohne Zeilen (Lücke 106):** `alwaysGroups` (Schlüssel oder `true` für jede Gruppe, die das Feld ohne Zeilen bilden kann) an `DataTable`, `CollectionTable`, `CollectionList` und `CollectionTiles`, im Client- wie im Server-Betrieb; eine fehlende Gruppe steht an ihrem Platz in der Reihenfolge des Felds. `groupEmpty(context)` gibt einer aufgeklappten Gruppe ohne Zeile einen Hinweis unter ihrem Kopf, auch an `RowList` und in der Kartenliste schmaler Bildschirme; die Pfeiltasten gehen an ihm vorbei.

  Das Beispiel „Vorhaben" zeigt die Gruppe im Fokus auch ohne Vorhaben mit Hinweis und hebt in jeder anderen Gruppierung die Vorhaben im Fokus hervor.

- 32ff829: Formulare und Felder schließen die Lücken, die die Umstellung einer Anwendung auf die Bibliothek gezeigt hat.

  **Optionen:** `FieldOption` hat `icon` (eine Komponente wie an `Action`) und `description`. Das Icon steht in Liste, Eingabe, Chip, Segment und im Badge der Zelle, die Beschreibung als zweite Zeile in der Liste. Eine Auswahl mit mehr als sieben Optionen ist eine durchsuchbare `Combobox`. `loadOptionsFor(context, {signal})` an `select` und `multiSelect` lädt die Optionen für den Wert des Felds aus `dependsOn`, mit Laden, leerer Antwort und Fehler mit „Erneut versuchen"; der Wert bleibt die Kennung der Option. `input: 'segmented'` zeigt eine Auswahl als Segmente, `SegmentedControl` nimmt dafür `value: null` ohne gewähltes Segment. `selectOnlyOption` wählt nach dem Leeren durch `dependsOn` die einzige verbleibende Option; `resolveDependentChange` meldet sie unter `chosen`.

  **Neue Eingaben:** `secret` an einem Textfeld maskiert die Eingabe (`autoComplete="new-password"`, Knopf „Anzeigen"), liest überall als `SECRET_MASK` und wird nie durchsucht. Der Feldtyp `color` speichert `#rrggbb`, mit Farbfläche, Hex-Text (`parseHexColor`) und `fallback`, auf den „Standard verwenden" zurückführt. `multiline: {min, max}` lässt die Textfläche mitwachsen, `TextField` nimmt dafür `maxRows`. `showValue` an einer Wertung zeigt „3 / 5" neben den Punkten. `deferred` an einem Dateifeld hält gewählte Dateien als `File` im Wert, bis das Formular speichert; `preview: 'image'` zeigt Vorschaubilder, `'avatar'` ein rundes Bild mit „Ändern" (`fileField.change`).

  **Plätze:** `disabled` sperrt ein Feld mit Grund unter dem Feld, `trailing` setzt ein Element ans Ende der Eingabe. `editor` und `display` gelten auch im Chip. `visibleWhen` an der Felddefinition zeigt ein Feld nur unter einer Bedingung; das Schema sieht verborgene Felder nicht, `submit` schickt sie nicht, `visibleFormValues` rechnet dasselbe auf dem Server. Der Hinweis eines gesperrten abhängigen Felds und die Fehlerübersicht nennen ein Feld mit dem `label` seines Platzes. `placeholder` ist auch der Leertext von `richText`, wo es nur liest. `RecordFields` nimmt `title` und `description`. `DetailField` steht in den Spalten eines `RecordField` mit `layout="inline"`.

  **Speichern:** `saveField` bekommt `parsed`, den Wert, wie das Schema ihn zurückgibt. Ein nachgeladener `record` mit gleicher Kennung übernimmt die unberührten Felder, auch wenn andere schon geändert sind. `commitPending()` speichert je Feld alles noch nicht Gespeicherte; `discard()` setzt je Feld fehlgeschlagene Werte zurück. `Form` und `FormDialog` nehmen `submitShortcut` für Cmd+Eingabe oder Strg+Eingabe.

  **Dialoge:** `FormDialog` mit einem Formular, das je Feld speichert, zeigt nur „Schließen" und speichert beim Schließen, was noch offen ist. Ein `{ok: false}` ohne Meldung hält den Dialog offen. `titleField` an `FormDialog` und `DetailDialogWrapper` bearbeitet den Titel als Feld, mit Fehler und Speicherzustand; `DetailDialogWrapper` nimmt dafür `form`. `headerActions` stehen im Kopf von `FormDialog`. `external` an `Action` öffnet einen Verweis in neuem Tab, auch über die Link-Komponente der Anwendung, und sagt es (`actionMenu.opensInNewTab`).

- 9a92999: **Überlagerung im Inhalt der Listenseite (Lücke 131):** `ListPage overlay` stellt ein Element der Anwendung mittig über den unteren Rand des Inhalts, etwa eine Ablage während des Ziehens. Es scrollt nicht mit, nimmt keinen Platz und fängt nur selbst Zeiger ab. Der Inhalt steht dafür in einem neuen Rahmen (`data-slot="content-frame"`), damit Inhalt und Scrollstand erhalten bleiben, wenn die Überlagerung erscheint.

  **Avatar neben einem Namen:** `Avatar decorative` ist für Hilfstechnik ausgeblendet und zeichnet seine Initialen, statt sie als Text zu schreiben. Personen in Zellen, Feldern und Auswahlen nutzen das; ihr Text ist damit nur noch der Name, und der Name eines Knopfs, der die Person zeigt, enthält seinen sichtbaren Text (WCAG 2.5.3).

- ac2425c: Tabelle, Kartenraster, Werkzeugleiste und Liste mit Detail schließen die offenen Lücken aus dem Abgleich mit den Vorlagen.

  **Gruppenkopf:** `groupActions` gibt es jetzt auch an `DataTable` und `CollectionTable`. Die Aktionen stehen in der Aktionsspalte des Gruppenkopfs, die erste mit `primary: true` als Symbolknopf, der Rest im Menü; eine gruppierte Tabelle mit ihnen hat die Aktionsspalte auch ohne Zeilenaktionen. `groupLabel`, `groupDescription`, `groupSummary` und `groupActions` bekommen an Tabelle, Zeilenliste und Kartenraster zusätzlich `label`, die Standardbeschriftung der Gruppe; eine eigene Beschriftung setzt damit einen Wochentag oder ein Icon davor, ohne den Wert neu zu formatieren. `DataTableGroupLabelContext` und `RowListGroupLabelContext` haben dafür das neue Pflichtfeld `label`: Wer einen solchen Kontext selbst baut, etwa in einem Test, ergänzt es.

  **Neue Optionen am Feld:** `opensRow` macht jede Zelle zum Verweis auf ihre Zeile, wie den Titel, auch um eine eigene Zelle herum. `emphasis` hebt eine Spalte als getönte Spalte hervor, mit Kopf und Summen. `hideZero` an Zahlen-, Währungs-, Prozent- und Dauerfeldern zeigt eine 0 als leere Zelle, Summen behalten sie. `noValueGroup: 'first'` stellt die Gruppe ohne Wert an den Anfang, in Tabelle, Liste, Kartenraster und in `groupRows` und `orderRows`. `hideBesideDetail` lässt eine Spalte zurücktreten, solange in einer `ListDetailPage` ein Eintrag neben der Liste offen ist; ein Titelfeld bleibt.

  **Kartenraster:** `tileTone` gibt einer Karte einen Ton als Leiste an ihrer Vorderkante, `groupTileWidth` den Karten einer Gruppe eine eigene Mindestbreite.

  **Anzeige-Menü:** Ab zehn Feldern hat die Spaltenwahl eine Suche.

  **Werkzeugleiste und Fuß:** Wird die Werkzeugleiste schmal, weichen zuerst die Beschriftungen der Aktionen; erst dann rücken angeheftete Filter hinter den Filter-Knopf. `showCount` an `Toolbar` und `countIn="toolbar"` an `ListPage` stellen die Trefferzahl vor die Suche, der Fuß lässt sie dann weg. `ListFooter` hat dafür `showCount` und entfällt, wenn ihm nichts zu zeigen bleibt.

  **Liste mit Detail:** Ohne offenen Eintrag hat `ListDetailPage` keine Detailfläche mehr; die Liste nimmt die ganze Breite, der Hinweis „Einen Eintrag wählen" entfällt, und mit ihm das Label `nothingOpen` in `ListDetailPageLabels`.

- ac2425c: Seiten, Verweise und Datensatz aus dem Abgleich der Beispiele mit ihren Vorlagen fertig (Lücken 58, 60, 80, 84, 85, 87).

  **Eine Verweis-Komponente für die App (Lücke 60):** `UiProviders linkComponent` setzt einmal, womit die Bibliothek Verweise rendert, etwa `next/link`. Es lesen sie `AppSidebar`, `SubNavLayout`, `Breadcrumbs`, `UserMenu`, `ActionButton` und `ActionMenu` (und damit die Aktionen mit `href` in Seitenkopf, Abschnitten, Werkzeugleiste, Auswahlleiste und Detail), Zurück und Blättern von `RecordPage`, Abbrechen von `FormPage` und Zeilen mit `rowHref` in `DataTable`, `CollectionTable`, `RowList`, `CollectionList` und `CollectionTiles`. `linkComponent` am einzelnen Baustein bleibt und geht vor. Neu: `UiLinkProvider`, `useLinkComponent` und der Typ `LinkComponent`; `ActionLinkComponent` ist derselbe Typ.

  **Zone über dem Seitenkopf (Lücke 58):** `Page` nimmt `aboveHeader`, etwa für einen Umschalter des Kontexts. Die Zone gehört zur Seite und steht über dem Kopf, auch über einem gerahmten. `RecordPage`, `FormPage` und `ListPage` reichen sie weiter.

  **Gerahmter Seitenkopf (Lücke 80):** `Page framedHeader` und `PageHeader framed` setzen Titel, Beschreibung, Meta und Aktionen in eine Karte.

  **Wert am passiven Platz (Lücke 84):** `RecordValue name="…"` zeigt den Wert eines Felds nur lesend und folgt dem Entwurf, mit `display` und `placeholder`; ohne umgebendes `Form` nimmt er `form`. `FormDialog` mit `form` stellt das Formular auch in `headerEnd` bereit, so folgt der Kopf eines Dialogs einem Feld.

  **Darstellung am Platz (Lücke 85):** `FieldPlacement` nimmt `renderOption`, `renderValue` und `suffix`; sie gewinnen am Platz gegen die der Definition. Die Felddefinitionen bleiben so ein Datenmodul, das auch der Server importiert. `extendFields(fields, {id: {renderOption, renderValue, suffix}})` erweitert die Definitionen einmal in einem Client-Modul, `fieldAtPlacement` liefert ein Feld, wie es an einem Platz steht. `resolveFieldEntries` gibt jedem Eintrag dieses Feld mit. Neuer Typ `FieldRendering`.

  **Kompakter Verlauf (Lücke 87):** `RecordHistory` nimmt `limit` (die neuesten Einträge), `filter` (`all`, `messages`, `changes`; die volle Form beginnt damit) und `variant: 'compact'`: nur die Einträge, ohne Filter, Tage, Eingabe und Nachladen, etwa die letzte Mitteilung in einem Abschnitt; mit `title` unter einer kleinen eigenen Überschrift. Neuer Typ `RecordHistoryFilter`.

  **Umstellung:** Nichts ist Pflicht. Wer `linkComponent` an jeden Baustein gibt, kann es einmal an `UiProviders` setzen und an den Bausteinen streichen. Ein Feld, das seine Darstellung mit JSX an der Definition trägt, kann sie an den Platz oder in `extendFields` ziehen.

## 4.0.0-next.2

### Minor Changes

- 38c6fc2: Datum mit Uhrzeit, relative Zeitangaben und ein leeres Dauerfeld, das sich von null unterscheidet.

  **Feldtyp `datetime`:** Der Wert ist ein Zeitpunkt in ISO 8601 (`2026-05-20T14:30:00Z`, auch mit Versatz). Er steht in der Anzeigezone: `timeZone` am Feld, sonst die Zeitzone des Benutzers aus `UiProviders timeZone`, sonst die der Laufzeit. Zelle, Chip und Suche zeigen Datum und Uhrzeit der Sprache („20.05.2026, 16:30"). Gefiltert wird mit den Operatoren eines Datums, mit Tagen und Voreinstellungen wie `@today` als ganzem Tag in der Anzeigezone; die Adresse trägt diese Bedingungen wie bei einem Datum. Sortiert wird nach dem Zeitpunkt selbst, gruppiert nach Tag, Woche, Monat oder Fälligkeit in der Anzeigezone (`groupBy`). `tone` und die Aktion `now` (der Zeitpunkt der laufenden Minute) gelten auch hier. Die Aufschlüsselung (`CollectionBreakdown`) zählt nach Tagen.

  **`DateTimePicker`:** neues Atom aus Tagesauswahl und Uhrzeit nebeneinander, mit `timeZone`, `referenceDate`, `allowClear`, `footer`, `defaultTime` und `size`. Ein neuer Tag behält die Uhrzeit, eine neue Uhrzeit den Tag; jede Änderung meldet den ganzen Zeitpunkt in UTC. `FieldInput` nutzt es als Feld und als Chip, die Tabelle als Editor der Zelle, in dem Tab vom Tag zur Uhrzeit wechselt.

  **Zeitzone des Benutzers:** `UiProviders` und `UiI18nProvider` nehmen `timeZone`, `useUiTimeZone()` liest sie. Die reinen Funktionen (`applyFilters`, `applySearch`, `groupRows`, `orderRows`, `formatFieldText`) nehmen sie als Option `timeZone`. Neu sind dazu `formatDateTimeValue`, `zonedDayOf`, `zonedTimeOf`, `zonedInstantOf` und `dayStartInstant`, mit denen ein Server die Tage einer Bedingung in Zeitpunkte umrechnet.

  **`formatRelativeTime(date, {locale, now})`:** schreibt eine Zeit relativ zu `now` („vor 12 Minuten", „in 3 Tagen") mit `Intl.RelativeTimeFormat` in der größten Einheit, die die Spanne ganz füllt. Unter einer Minute heißt es „jetzt", ab 30 Tagen zählen Monate, ab 365 Tagen Jahre. `RecordHistory` nutzt dieselbe Funktion; bis der Verlauf im Browser steht, zeigt er wie bisher Datum und Uhrzeit.

  **Leeres Dauerfeld:** `DurationField` zeigt ohne Wert den Platzhalter „h:mm" (bisher „0:00") gedämpft und linksbündig wie andere Eingaben, `TimeField` ebenso „hh:mm". Ein leeres Feld und der Wert `0:00` sehen damit verschieden aus.

- 38c6fc2: Neue Eingaben und Anzeigen an der Felddefinition.

  **Schieberegler:** `input: 'slider'` an einem `number`- oder `percent`-Feld gibt einen Schieberegler zwischen `min` und `max` in Schritten von `step`, Vorgabe 0 bis 100 in Schritten von 1; ein Prozentfeld zählt dabei in Prozent, wie sie dastehen. Der Wert steht daneben und wird als `aria-valuetext` angesagt. Pfeiltasten, Bild auf und ab, Pos1 und Ende bewegen den Griff. Übernommen wird, wenn der Zeiger loslässt, nach Tasten mit Eingabe oder beim Verlassen; im Chip steht der Regler im Popover, in der Tabellenzelle ist er der Editor. Neuer Baustein `SliderField`. Das Zahlenfeld hält einen getippten Wert in gesetzten `min` und `max`.

  **Punkte-Wertung:** `input: 'rating'` an einem `number`-Feld gibt Punkte von 1 bis `max` (Vorgabe 5). `WeightDots` ist dafür eine echte Optionsgruppe: ein Tab-Halt, Pfeiltasten wählen, Pos1 und Ende die Enden, ein Klick wählt und übernimmt. `onChange(value, via)` sagt, ob Zeiger oder Tastatur gewählt haben, und `value` darf `null` sein. Lesend ist `WeightDots` ein Bild mit dem Namen „3 von 5" statt einer Gruppe deaktivierter Optionen; das neue Label `weightDots.value` schreibt ihn. Ein Feld mit Wertung liest sich in Feld und Zelle als seine Punkte und steht auch in der ruhigen Darstellung offen.

  **Eigene Option und eigener Wert:** `renderOption` und `renderValue` an einem `reference`- oder `person`-Feld setzen, wie eine Option in der Liste und der gewählte Datensatz in der Eingabe aussehen, etwa mit dem Statuspunkt. Sie bekommen den Datensatz mit allen Eigenschaften der Anwendung und gelten im Feld, im Chip und im Editor der Zelle. Der Editor der Zelle bietet dazu jetzt die `options` des Felds an und zeigt bei Personen den Avatar.

  **Mehrzeiliger Text:** `multiline` an einem `text`-Feld gibt eine Textfläche, `true` mit drei Zeilen, eine Zahl mit so vielen. Eingabe bricht die Zeile um, Cmd+Eingabe oder Strg+Eingabe und das Verlassen übernehmen, im Feld, im Chip und in der Zelle. Der Wert behält seine Zeilenumbrüche, lesend am Datensatz und in einer Zelle mit `wrap`.

  **Begleitwert:** `suffix: (value, row) => ReactNode` am Feld steht passiv hinter Wert und Eingabe eines `RecordField`, etwa der Anteil einer Dauer an der Summe, und folgt dem Entwurf.

  **Darstellung je Feld:** `presentation` steht jetzt auch am Platz eines Felds (`FieldPlacement`, neuer Typ `FieldPresentation`) und geht der von `RecordFields` vor. So liest ein langer Text in einem ausdrücklichen Formular ruhig mit Stift.

  **Prozent als Balken:** `display: 'bar'` an einem `percent`-Feld zeigt den Wert als Balken mit dem Wert daneben, im Ton des Werts, in Feld, Zelle und `KpiTile` mit `field`. Neuer Baustein `PercentBar`.

  **Hilfsfunktionen:** `numericInputOf`, `numericBoundsOf`, `multilineRowsOf` und `percentDisplayOf` lesen die neuen Angaben ohne React.

  **Barrierefreiheit:** Der Schieberegler aus `ui/slider` trägt Name, Beschreibung, `id` und `aria-invalid` am Griff mit der Rolle `slider` statt an der Wurzel; `getValueText` setzt `aria-valuetext`.

- 38c6fc2: Feinschliff an Seiten, Abschnitten und Aktionen aus dem Abgleich der Beispiele mit ihren Vorlagen (Lücken 57, 63, 64, 65, 67, 68, 73, 74, 77).

  **Felder in der eigenen Zeile:** `CollectionList`, `CollectionTiles` und `RowList` nehmen `rowForm={{fields?, schema?, save: (row, change) => FormSaveResult}}`. Jede gerenderte Zeile bekommt ein eigenes Formular, das je Feld speichert; ein `RecordField` in `renderRow` oder `renderTile` zeigt und speichert das Feld dieser Zeile. `fields` ist an den Bausteinen der Sammlung deren Felder, an `RowList` Pflicht. Neuer Typ `RowFormSpec`.

  **`RecordPage`:** `form` ist optional. Ohne Formular liest die Seite aus `fields` und `record`, kein Feld wird bearbeitet, es gibt keine Speicherleiste und keine Fehlerübersicht; Aktionen arbeiten weiter. `width` eines Abschnitts kennt `twoThirds` und `threeQuarters` (auch an `FormPage`). Eine gerahmte `CollectionSection`, direkt als Inhalt eines Abschnitts gesetzt, ist dessen Rahmen. Neuer Typ `RecordPageBaseProps`.

  **`CollectionSection`:** `framed` setzt Kopf mit Unterzeile und Aktionen, Werkzeugleiste, Zeilen und Fuß in eine Karte; Zeilenliste und Tabelle reichen bis an deren Kanten.

  **`Action`:** `pressed` macht eine Aktion zum Umschalter (`aria-pressed` am Knopf, Eintrag mit Häkchen im Menü), `count` zeigt eine Zahl hinter Beschriftung oder Icon. `iconOnly` und `link` geben die Form als Daten vor: Symbolknopf mit der Beschriftung als Name und Tooltip, Textverweis für eine Aktion mit `href`.

  **Kürzel:** `arrowup`, `arrowdown`, `arrowleft` und `arrowright` stehen als ↑ ↓ ← → im Menü und als `ArrowUp` … in `aria-keyshortcuts`. Die Verschiebe-Aktionen von `RecordRows` nennen Alt+↑ und Alt+↓. Im Menü ist das gedruckte Kürzel nicht mehr Teil des Namens eines Eintrags; `aria-keyshortcuts` nennt es.

  **`ListDetailPage`:** `minListWidth` (Vorgabe 480 px) hält die Liste neben dem Detail mindestens so breit. Reicht die Breite der Seite für beides nicht, öffnet das Detail auch ab `lg` als Blatt.

  **Sammlung:** `CollectionStart.view` nimmt wie `CollectionSnapshot.view` auch `null`, so geht ein Snapshot aus `onSnapshotChange` als `defaultSnapshot` zurück.

  **Umstellung:** Wer `RecordPageProps` mit `extends` erweitert, nimmt `RecordPageBaseProps`; `RecordPageProps` ist jetzt ein Typ mit Formular oder ohne. Tests, die einen Menüeintrag mit Kürzel über seinen Namen samt Kürzel suchen, suchen nur noch die Beschriftung. Ein `Record<RecordSectionWidth, …>` der Anwendung ergänzt die zwei neuen Breiten.

  **`presentation` am Abschnitt (Lücke 75):** Ein Felder-Abschnitt von `RecordPage` und `FormPage` nimmt `presentation` (`quiet` oder `control`) für alle seine Felder; die eigene `presentation` am Platz eines Felds geht vor.

  **`Toolbar` nach eigener Breite:** Die Werkzeugleiste misst ihre eigene Breite statt der des Fensters. Passt die erste Zeile nicht, etwa neben einem offenen Detail, zeigen die Aktionsknöpfe zuerst nur ihr Icon mit der Beschriftung als Name und Tooltip, dann wandern sie von hinten ins Menü der Aktionen, zuletzt nimmt die Leiste die schmale Form mit Suche und Blatt an. Nichts ragt mehr über ihren Rand. Unter `md` bleibt es bei der schmalen Form.

  **Fokus eines Zeitpunkts:** Bekommt ein `datetime`-Feld den Fokus (über seine Referenz, `focusField` oder beim Öffnen eines ruhigen Felds), landet er auf dem Tag, nicht auf der Uhrzeit.

  **`IconUploadCropDialog`:** Der Zoom-Regler trägt die sichtbare Beschriftung als zugänglichen Namen.

- 2f19aa1: Datensatz und Formular: ein Formularzustand für beide Speicherweisen, Eingaben aus Felddefinitionen und die Seitentypen Datensatzseite, Formularseite und Liste mit Detail.

  **Formularzustand:** `useRecordForm` bindet react-hook-form an Felder, ein Standard Schema (zod 3.25 und zod 4) und eine Speicherweise: je Feld (`{mode: 'field', saveField, saveRow?}`) oder ausdrücklich (`{mode: 'explicit', submit}`). Speichern antwortet mit Daten (`FormSaveResult`: `{ok: true, record?}` oder `{ok: false, message?, formErrors?, fieldErrors?}`), damit eine Server-Aktion von Next ihre Meldungen auch im Produktivbetrieb liefert. Dazu die Typen `RecordForm`, `RecordSave`, `FieldSave`, `ExplicitSave`, `ExplicitSaveContext`, `FieldChange`, `FieldSaveStatus`, `RecordRowChange`, `RecordSaveMode`, `UseRecordFormOptions`, `UseRecordForm`.

  **Formular:** `Form` (das `<form>` mit Kontext, Abfrage beim Verlassen und Cmd+S), `FormField` mit `name` (Fehler aus Schema und Server, eine Funktion als Kind bekommt die Bindung `FormFieldBinding`), `FormErrorSummary`, `SaveBar`, `useLeaveGuard` und `requestLeave`.

  **Eingaben:** `FieldInput` wählt die Eingabe nach Feldtyp, auch als Chip (`appearance="chip"`); `FieldActions` rendert die Aktionen am Feldrand. Neu sind `FileField`, `TagInput` und `RichTextField`; `RichTextField` lädt TipTap und steht deshalb nur unter `@meimberg/ui/molecules/rich-text-field`, `FieldInput` lädt es nach. `markdown-editor` nimmt dafür `toolbar` (`full` oder `basic`), `minRows`, `autoFocus`, `id`, `aria-label`, `aria-labelledby`, `aria-describedby` und `invalid`.

  **Felder:** neue Feldtypen `richText` (Markdown) und `files` (`FieldFile[]`, Hochladen über `upload` an der Definition, dazu `accept`, `maxSize`, `multiple`). `multiSelect` nimmt `create` für neue Werte und `input: 'tags' | 'list'`. Abhängige Felder: `optionsFor(context)` an Auswahlen, `isValidFor` an jedem Feld, `loadOptions` bekommt den Wert des anderen Felds. In der Tabelle steht `richText` als Klartext, `files` als Anzahl und Name.

  **Felder am Datensatz:** `RecordField`, `RecordFields` (untereinander, Beschriftung daneben oder als Eigenschaftenzeile aus Chips), `RecordFieldScope`, die Platzierung `FieldPlacement` mit `actions` (höchstens zwei, mitgeliefert `'clear'` und `'now'`) und `menuActions`, `FieldAction`, `FieldEntry`.

  **Kind-Zeilen, Aktionen mit Eingabe, Verlauf:** `RecordRows` (Zeilen am Feld des Formulars mit Summen, in beiden Speicherweisen). `Action.input` mit `actionInput`; `ActionInputDialog`, `ActionInputForm` und `ActionInputHostProvider`, `Page` stellt den Ort für alle Aktionen darin. `RecordHistory` mit Tagen, Filter, Eingabe einer Mitteilung und Nachladen.

  **Seitentypen:** `RecordPage` (`ST-03`) mit allen Zonen, Tabs ab acht Abschnitten, Blättern mit J und K und beiden Speicherweisen. `FormPage` (`ST-04`). `FormDialog` nimmt `form` und `secondaryActions`. `ListDetailPage` (`ST-02`) mit `DetailPanel`, `useListDetail` und `ListDetailProvider`.

  **Reine Funktionen**, auch unter `@meimberg/ui/collection` für Server-Aktionen: `validateSchema`, `formErrorsFromIssues`, `formErrorsFor`, `nestFieldErrors`, `normalizeSaveResult`, `saveFailure`, `orderFormErrors`, `formValuesOf`, `emptyFieldValue`, `resolveDependentChange`, `isFieldLocked`, `fieldOptionsFor`, `fieldActionPresetValue`, `resolveFieldEntries`, `actionInput`, `recordSectionLayout`, `sectionOfField`, `recordPaging`, `idAfter`, `historyDays`, mit den Typen `StandardSchema`, `FormErrors`, `FormSaveResult`, `RecordSection`, `RecordPaging`, `RecordBack`, `RecordHistoryEntry` und weiteren.

  **Next.js:** `@meimberg/ui/next` exportiert `useGuardedRouter` (fragt vor `push`, `replace`, `back` und `forward`) und `useUrlDetail` (der geöffnete Eintrag einer `ListDetailPage` als `?open=`).

  **Geändertes Verhalten:**

  - `Button` hat ohne Angabe `type="button"` und sendet kein umgebendes Formular mehr ab. Ein `Button`, der ein Formular absendet, braucht `type="submit"`.
  - `FormDialog` gibt den Fokus beim Schließen dem Element zurück, das ihn beim Öffnen hatte, auch ohne Radix-Auslöser.
  - `ActionInputDialog` fragt beim Schließen nach, wenn er Eingaben hält.
  - Der Rahmen von `markdown-editor` zeigt einen Fokusring, solange der Schreibbereich den Fokus hat, und mit `invalid` den Fehlerzustand.
  - Jede Eingabe mit `invalid` zeigt Rahmen und Fokusring in der Fehlerfarbe.
  - Beim Verlassen ungespeicherter Änderungen fragen `beforeunload`, Klicks auf Verweise derselben Herkunft und `useGuardedRouter`. Die Zurück-Taste des Browsers innerhalb der Anwendung fragt nicht.

- 60bbcf2: Feinschliff an Datensatzseite, Kind-Zeilen und Kennzahlen, aus der Beispielseite „Auftrag".

  **`KpiTile`:** Mit `field` (und `row` oder `value`) kommen Beschriftung, Format (Dauer, Währung, Prozent, Zahl und jeder andere Typ, wie `formatFieldText` ihn schreibt) und Ton (`getFieldTone`) aus der Felddefinition; eine App braucht keinen eigenen Schalter mehr. `label` und `tone` überschreiben die Definition. Ein Ton färbt jetzt auch den Wert in der lesbaren Textfarbe (`text-<tone>-text`), nicht nur Chip und Leiste. Ein `sublabel`, das nicht neben den Wert passt, bricht unter ihn um, statt abgeschnitten zu werden.

  **`Grid`:** `fill` (`auto-fill`, Vorgabe, oder `auto-fit`) neben `minItemWidth`; mit `auto-fit` füllen wenige Elemente die Zeile, etwa fünf Kennzahlen.

  **`RecordRows`:** `numbered` setzt eine erste Spalte „Pos." mit der Stelle jeder Zeile. `reorderable` verschiebt Zeilen über „Nach oben" und „Nach unten" im Zeilenmenü und mit Alt+Pfeil hoch/runter; je Feld speichert eine Verschiebung als neue Änderung `{action: 'move', name, from, index, row}` an `saveRow` (`RecordRowChange`). Eine nummerierte oder verschiebbare Tabelle sortiert nicht über ihre Spaltenköpfe. Die Anzahl im Summenfuß schreiben die neuen Labels `rowCount` und `rowCountOne`, etwa „4 Positionen".

  **`RecordPage`:** Ein Abschnitt mit `placement: 'below'` steht unter Hauptbereich und Eigenschaftenspalte über die ganze Breite der Seite, damit eine breite Kind-Tabelle nicht neben der Eigenschaftenspalte gestaucht wird.

  **`FormDialog`:** `headerEnd` nimmt passiven Inhalt am Ende der Titelzeile vor dem Schließen-Knopf auf, etwa den Kontext mit Icon; im schmalen Dialog steht er unter dem Titel.

  **Umstellung:** Wer `RecordRowChange` vollständig unterscheidet, behandelt zusätzlich `move`. Eigene deutsche Label-Pakete für `recordRows` ergänzen `position`, `moveUp`, `moveDown`, `rowCount` und `rowCountOne`. Kacheln mit `tone` zeigen ihren Wert jetzt farbig.

- 60bbcf2: Datensatz und Formular auf dem Server und im Browser, aus dem Next-Starter heraus nachgeschärft.

  **Verlauf ohne Hydration-Fehler:** `RecordHistory` rendert auf dem Server und beim ersten Render im Browser, was beide gleich rechnen: Datum und Uhrzeit statt relativer Zeiten, Tage und Zeiten in UTC, wenn `timeZone` fehlt, „Heute" und „Gestern" nur mit `now`. Steht der Verlauf, folgen relative Zeiten und die Zeitzone des Browsers. `now` und `timeZone` bleiben Vorgaben; mit beiden rendert schon der Server relativ.

  **Antworten einer Server-Aktion:** `saveFailure(error, fallback)` gibt die Antwort zurück, die eine Server-Aktion so zurückgibt (`{ok: false, message}`, Typ `FormSaveFailure`), nicht mehr die normalisierte Form des Formulars. Der Typ `NormalizedSaveResult` ist nicht mehr öffentlich.

  **Reihenfolge auf dem Server:** `orderRows(rows, fields, state, {locale, today, weekStartsOn, me})` unter `@meimberg/ui/collection` gibt die Zeilen in der Reihenfolge, die die Liste zeigt: Filter mit `@me` und Datums-Kürzeln, Suche, Sortierung, Gruppe nach Gruppe in der Richtung der Sortierung, die Gruppe ohne Wert zuletzt. `useCollection` und `ListDetailPage` ordnen mit denselben Funktionen. Zusammen mit `recordPaging` blättert die Datensatzseite durch die Liste, aus der sie geöffnet wurde.

  **Zeilen als Verweise:** `rowHref` an `DataTable`, `CollectionTable`, `RowList`, `CollectionList`, `CollectionTiles`, `ListPage` und `ListDetailPage` macht die Hauptzelle einer Tabellenzeile oder den ganzen Eintrag einer Liste oder Kachel zu einem echten `<a>` über `linkComponent`. Ein Klick und Eingabe folgen dem Verweis, Cmd- oder Strg-Klick, Umschalt-Klick und die mittlere Taste öffnen ihn wie jeden Verweis. Ist zusätzlich `onRowOpen` gesetzt, nimmt es den einfachen Klick und Eingabe; so öffnet eine Liste mit Detail das Detail und ein neuer Tab den Datensatz.

  **Startwerte:** `formValuesOf` ist nach den Feldern typisiert (`FormValues<Row>`), `emptyFieldValue` nach dem Feldtyp (`EmptyFieldValue`); die Werte passen ohne Umwandlung zu den Werten eines Schemas. Mit `record` übernimmt `useRecordForm` auch beim Start jeden Namen aus `defaultValues` ohne Felddefinition aus dem Datensatz, etwa Kind-Zeilen mit `defaultValues: {positions: []}`, wie nach einem Speichern.

  **Heute im Formular:** `useRecordForm({today})` setzt den Tag, den Datums-, Monats- und Zeitraumauswahl als heute lesen und den `now` an einem Datum oder Monat setzt. `RecordField`, `FieldInput` (`today`), Datensatzseite, Formularseite, Dialog und Detail lesen ihn aus dem Formular.

  **Felder:**

  - Eine Auswahl mit abhängigem Feld meldet nach dem Leeren keinen Wert `''` mehr als Wahl des Benutzers: Der Hinweis „Geleert, weil …" erscheint, und das Formular hält `null`, im ausdrücklichen Formular, im Dialog und je Feld.
  - `layout: 'inline'` stellt die Beschriftung unter 28rem Feldbreite über die Eingabe (Container Query, `R-26`).
  - Eine leere Auswahl in `FieldInput` zeigt „Wählen…" (`recordField.choose`, englisch „Choose…"); eine Option mit `tone` einen Punkt in diesem Ton.
  - Mit `create` angelegte Schlagwörter behält das Formular je Feld; eine neu erscheinende Eingabe und der Wert als Text nennen sie weiter.
  - Im Chip-Format werden die Aktionen am Rand nicht mehr verworfen: `clear` ist das Leeren der Auswahl selbst (Datum, Monat, Zeitraum, Auswahl, Person, Verweis), die übrigen stehen im Fuß des Popovers, bei Auswahl und Schalter neben dem Chip. `DatePicker`, `MonthPicker`, `DateRangePicker` und `Combobox` nehmen dafür `footer`, `Combobox` dazu `onClear`.
  - `DatePicker`, `MonthPicker` und `DateRangePicker` haben als Feld die Fläche von `Select` und `TextField`; der gewählte Wert einer `Combobox` füllt den Auslöser, der Pfeil steht am rechten Rand. Ein `placeholder` an `Select` geht `clearLabel` vor.

  **Getting Started und CI:** Der Abschnitt Dependencies nennt `react-hook-form` als Pflicht-Peer und `zod` und `@hookform/resolvers` als optionale. CI prüft im Next-Starter nach `check:hydration` auch `check:record`.

## 4.0.0-next.1

### Patch Changes

- 13a411a: `AppShell` und `SubNavLayout` hydrieren auch dann, wenn der Inhalt aus einem Server-Layout während der Hydration nachkommt.

  Ist die RSC-Zeile eines Rahmens größer als etwa 3 KB (etwa durch Navigationsdaten oder Meldungen in seinen Props), schickt React die Seite darunter als eigene Zeile. Kam sie an, während React den Rahmen hydrierte, schlug die Hydration am `<main>` fehl („Hydration failed …", danach `Cannot read properties of null (reading 'parentNode') at $RS`), und React baute die ganze Seite auf dem Client neu. Die Slots (`sidebar`, `headerStart`, `headerEnd`, `children`) stehen jetzt nicht mehr direkt in einem HTML-Element der Bibliothek.

## 4.0.0-next.0

### Major Changes

- 8777d37: Farb-Tokens sind vollständige Farbwerte. Bisher war ein Token ein HSL-Kanal-Tripel ohne Funktion (`--primary: 221 83% 53%`, verwendet als `hsl(var(--primary))`); jetzt ist es ein CSS-Farbwert in beliebiger Schreibweise (`--primary: hsl(221 83% 53%)`, verwendet als `var(--primary)`). Ein Theme kann damit auch Transparenz und andere Schreibweisen als HSL festlegen.

  **Umstellung einer Anwendung:** `pnpm exec meimberg-ui-codemod-colors src` schreibt Token-Deklarationen und Verwendungen um; Transparenz wird zu `color-mix(in srgb, var(--token) 40%, transparent)`. Stellen, an denen `hsl()` aus einem Laufzeitwert zusammengesetzt wird, meldet das Skript.

  **Geänderte Prop:** `FormDialog.heroTint` erwartet einen vollständigen Farbwert statt eines Kanal-Tripels.

- 27289f6: `DataTable` ist auf TanStack Table neu umgesetzt und rendert Zeilen aus Felddefinitionen. Die bisherige Spalten-API (`DataTableColumn` mit `header`, `cell`, `cardLabel`, `hideOnCard`) entfällt.

  **Neu:** Sortierung mit mehreren Spalten, Auswahl mit Bereich und je Gruppe, Gruppierung mit Summen, feste Spalten, Spaltenbreite, Virtualisierung, Server-Betrieb, Zustände für Laden, Fehler und Leer, Bedienung mit der Tastatur.

  **Umstellung:** Die Spalten werden zu Feldern (`defineFields`), `columns={…}` zu `fields={…}`, `getRowKey` zu `getRowId`. Eine eigene Zelldarstellung wandert aus `cell` in die Prop `cells` unter der Kennung des Feldes.

- 5734c5e: `ListPage` ist der Seitentyp `ST-01` mit festen Zonen und liest eine Sammlung. Die freien Slots `filters`, `view`, `search`, `filterActions`, `filterTint`, `filterBelow` und `children` entfallen, ebenso `FilterBar` mit `FilterBarProps`.

  **Neu an `ListPage`:** `collection` (aus `useCollection`), `content` mit einem Inhalt-Baustein je Ansichtsart, `intro`, `toolbarActions`, `viewTypes`, `displayOptions`, `rowActions`, `onRowOpen`, `bulkActions`, `aside`, `asideTitle`, `pageSize`, `totals`, `searchPlaceholder`. Die Seite zeigt Ansichtenleiste, Werkzeugleiste, Filterzeile, Inhalt, Auswahlleiste, Fuß und Seitenleiste in fester Reihenfolge; eine Zone ohne Inhalt blendet sich aus.

  **Neue Inhalt-Bausteine an der Sammlung:** `CollectionTable` (`DataTable`), `CollectionList` (Zeilenliste mit `renderRow`), `CollectionTiles` (Kartenraster mit `renderTile`). Sortierung, Gruppierung mit Summen, Auswahl, Zeilenaktionen, Dichte und die Zustände Laden, Leer und Fehler verhalten sich in allen drei gleich. `RowList` ist die Zeilenliste ohne Sammlung. `CollectionSection` ist eine Sammlung innerhalb einer anderen Seite, mit Werkzeugleiste nur auf Wunsch.

  **Neu an `Page`:** `actions` nimmt neben `ReactNode` auch `Action[]` (erste Aktion als Hauptknopf, bis zu zwei weitere als Knöpfe, der Rest im Menü), dazu `linkComponent` für Aktionen mit `href` und der Slot `banner` unter dem Seitenkopf. Die bisherige Nutzung von `Page` bleibt gültig.

  **Umstellung:** Die Felder der Liste einmal mit `defineFields` beschreiben, den Zustand mit `useCollection` halten und an `ListPage` geben. Filter, Sortierung, Suche und Ansichtsumschalter aus den alten Slots entfallen ersatzlos, sie entstehen aus Feldern und Sammlung. Die bisherigen `children` werden zu `content`: eine Tabelle zu `CollectionTable`, eigene Zeilen zu `CollectionList` mit `renderRow`, eigene Karten zu `CollectionTiles` mit `renderTile`. Eine `FilterBar` über einer Liste innerhalb einer Seite wird eine `CollectionSection` mit `toolbar`.

### Minor Changes

- 8f1f7d4: Die Sammlung: der eine Zustand einer Liste, den jede Zone liest und schreibt.

  **Zustand und Ansichten:** `CollectionState` hält Filter, Suche, Sortierung, Gruppierung, sichtbare Spalten, Spaltenbreiten, Dichte, Ansichtsart und Anzeigeoptionen. `CollectionView` ist ein gespeicherter Zustand, mitgelieferte Ansichten sind `readonly`. `useCollection` hält den Zustand und liefert die Zeilen, die zu Filter und Suche passen (`collection.rows`); sortiert und gruppiert werden sie im Inhalt-Baustein. Mit `pageSize` ist `collection.rows` die aktuelle Seite, geschnitten aus den sortierten und gruppierten Zeilen. Im Server-Betrieb bleiben die Zeilen, wie die Anwendung sie übergibt. Eine Seite hinter der letzten wird zur letzten, im Snapshot und in der Adresse. `fields`, `rows`, `views`, `userViews`, `viewTypes` und `selection` sind `readonly`-Listen; `DEFAULT_COLLECTION_STATE` ist eingefroren. Eine gespeicherte Ansicht wird ohne Bedingungen auf Felder aufgelöst, die es nicht mehr gibt. `CollectionProvider` und `useCollectionContext` reichen die Sammlung an die Zonen, `useLocalStorageViews` speichert eigene Ansichten im Browser.

  **Filter:** `FilterCondition` aus Feld, Operator und Werten; die Operatoren je Feldart stehen in `FILTER_OPERATORS`. Ein Datumswert darf ein Zeitraum-Kürzel sein (`@thisWeek`), ein Personen- oder Verweiswert `@me` für den angemeldeten Benutzer. Beide werden beim Anwenden aufgelöst, eine gespeicherte Ansicht bleibt also am nächsten Tag und für jeden Benutzer richtig. Ein Datums-Kürzel gilt nur, wenn es eine der Voreinstellungen ist (`DATE_RANGE_PRESET_IDS`). Der Wert eines Personen- oder Verweisfelds ist genau ein Datensatz; Filter, Suche, Sortierung und Gruppierung lesen ihn gleich. Ein Datum mit Zeitanteil zählt überall zu seinem Tag. `applyFilters`, `applySearch`, `sortRows`, `groupRows` und `pageRows` rechnen ohne React.

  **Adresse:** `serializeCollection` und `parseCollection` schreiben und lesen den Zustand als Parameter (`view`, `q`, `f.<feld>`, `sort`, `group`, `cols`, `w.<feld>`, `density`, `as`, `d.<option>`, `page`). Von einer mitgelieferten Ansicht (`readonly: true`) steht nur die Abweichung in der Adresse. Eine Ansicht eines Benutzers steht mit ihrer Kennung und dem ganzen Zustand darin, damit ein Link auch bei jemandem dieselbe Liste öffnet, der die Ansicht nicht hat. `parseCollection` nimmt `viewTypes` und liest dann nur angebotene Ansichtsarten; `sort` und `group` nehmen nur sortierbare und gruppierbare Felder. `serializeCollection` nimmt `fields` und lässt dann eine Spaltenliste mit allen Feldern weg, wie die Sammlung sie nicht als Abweichung zählt. Die Präfixe `f`, `d` und `w` werden mit einem Fehler abgelehnt.

  **Neue Einstiege:**

  - `@meimberg/ui/collection`: Felder, Zustand, Adresse, Filter und Formate ohne React und ohne Client-Module. Eine Server-Komponente liest die Adresse mit demselben Code wie der Client.
  - `@meimberg/ui/next`: `useUrlCollection` hält den Zustand einer Sammlung in der Adresse einer Next.js-App. Der einzige Einstieg, der `next/*` importiert.

  **Suche:** `applySearch` und die Suche der Sammlung finden Zahlen und Daten auch so, wie die Tabelle sie in der Sprache zeigt (`06.05.2026`, `1.234,50`). Ein Feld sagt mit `searchable`, ob die Suche hineinschaut; die Vorgabe folgt `filterable`.

  **Woche und Tag:** Die Sammlung liest den Wochenanfang aus der Datums-Locale, die reinen Funktionen beginnen ohne Angabe am Montag. `weekStartOf(dateLocale)` liefert den Wert für einen Server. Eine Anwendung, die auf dem Server rendert, übergibt `today`.

  **Next.js:** `useUrlCollection` nimmt `userViews` als eigene Option. Beide Hooks lesen eine gemeinsame Konfiguration: `const config = {fields, views, userViews, defaults, defaultView, viewTypes}`, dann `useUrlCollection(config)` und `useCollection({...config, id, rows, getRowId, ...address})`. Zwei Sammlungen in einer Adresse bauen ihre Änderungen aufeinander auf, auch wenn eine Navigation noch unterwegs ist.

  **Gesteuerter Zustand:** Übernimmt der Besitzer eines gesteuerten Snapshots eine Änderung nicht, baut die nächste Änderung auf seinem Snapshot auf und nicht auf der abgelehnten.

  **Öffentliche Namen:** `@meimberg/ui` und `@meimberg/ui/collection` exportieren aus dem Zustand der Sammlung eine feste Liste von Namen. Für den Datensatz eines Verweises gibt es `getFieldReference(value)`.

- c058b34: Jede Schrift erreicht in beiden Themes, hell und dunkel, den Kontrast von WCAG AA (4,5 zu 1). axe meldet in keiner Story mehr einen Befund der Regel `color-contrast`.

  **Neue Tokens:** `--primary-text`, `--success-text`, `--warning-text`, `--info-text` und `--destructive-text`, als Klassen `text-primary-text` bis `text-destructive-text`. Sie sind der Ton als Schrift oder Icon auf neutralen Flächen und auf der getönten Fläche desselben Tons (`bg-success/10 text-success-text`). `--<ton>` bleibt die Füllfarbe für Flächen, Tönungen, Rahmen, Punkte und Balken, `--<ton>-foreground` die Schrift auf der gefüllten Fläche. Die Komponenten setzen die Füllfarbe nicht mehr als Schrift.

  **Geänderte Werte im neutralen Theme:** `--muted-foreground` ist dunkler (hell) beziehungsweise heller (dunkel). `--primary`, `--destructive` und `--success` sind in Hell dunkler, damit weiße Schrift auf der gefüllten Fläche auch im Hover hält; in Dunkel ist `--primary` heller und `--destructive` dunkler. `--info-foreground` ist in Hell dunkel statt weiß. Das Demo-Theme ist entsprechend angepasst.

  **Was ein App-Theme festlegen muss:** Ein Theme, das die Füllfarbe eines Tons überschreibt, setzt `--<ton>-foreground` und `--<ton>-text` mit, in `:root` und in `.dark`. `--<ton>-text` braucht 4,5 zu 1 auf jeder neutralen Fläche und auf deren Tönung mit bis zu 20 % der Füllfarbe, `--<ton>-foreground` 4,5 zu 1 auf der Füllfarbe und auf `bg-<ton>/90`, `--muted-foreground` 4,5 zu 1 auf jeder neutralen Fläche. Ohne eigene Werte gelten die blauen, grünen, gelben und roten Vorgaben des neutralen Themes.

  **Umstellung einer Anwendung:** `text-primary`, `text-success`, `text-warning`, `text-info` und `text-destructive` an Schrift und Icons durch `text-<ton>-text` ersetzen. Abgeschwächte Schrift über Deckkraft (`text-muted-foreground/60`, `opacity-60` an Text) entfällt; die Stufe unter `--foreground` ist `--muted-foreground`.

  **Geändertes Aussehen:** Die Initialen-Fläche von `Avatar` mit `tone="auto"` ist bei gelben und grünen Farbtönen dunkler, damit die weiße Schrift lesbar bleibt. Hinweis und Beschreibung in `FormField`, der Zusatz in `FormSection`, Gruppen-Labels der Seitenleiste, Tastenkürzel in Menüs, der Zähler in `Chip` und der Griff von `DragHandle` stehen in `--muted-foreground` beziehungsweise in voller Deckkraft. Punkte, Icons und Sparklines in einem Ton nutzen `--<ton>-text` und sind damit in Hell dunkler als die Füllfarbe. Codeblöcke in `MarkdownRenderer` und `MarkdownEditor` stehen in `--foreground`; in Hell war die Schrift dort hellgrau auf hellem Grund.

  **Laden mit vorhandenen Zeilen:** `DataTable`, `RowList` und die Kartenansichten blenden die Zeilen beim Nachladen nicht mehr auf 60 % ab, weil die Schrift darin unter AA fiel. Die Zeilen behalten den vollen Kontrast und zeigen den Warte-Mauszeiger; `aria-busy` und die Statusmeldung für Screenreader sind unverändert.

- 27289f6: Felddefinition, Formate und Aktionen als gemeinsame Verträge: `defineFields` mit den Feldtypen Text, Zahl, Währung, Prozent, Dauer, Datum, Uhrzeit, Monat, Zeitraum, Auswahl, Mehrfachauswahl, Verweis, Person und Ja/Nein; `formatNumber`, `formatCurrency`, `formatPercent`, `formatDuration`, `parseNumber`, `parseDuration`; `Action` und `RowActions` mit `ActionButton` und `ActionMenu`.

  Neue Felder: `NumberField`, `CurrencyField`, `PercentField`, `DurationField`, `TimeField`, `MonthPicker`, `DateRangePicker` mit Voreinstellungen und `MultiSelect`. `Combobox` sucht mit `loadItems` gegen den Server, mit Zuständen für Laden, Leer und Fehler.

- 0519812: Fünf Ebenen: `particles` und `templates` kommen zu `atoms`, `molecules` und `organisms` dazu. `Icon`, `IconByName`, `icons`, `PageContainer` und `ScrollableContent` liegen in `particles`, `EditableInlineHeading` und `EditableSection` in `molecules`, `AppShell`, `SubNavLayout`, `Page` und `ListPage` in `templates`. Die Tokens liegen unter `src/particles/tokens`.

  Kein Import bricht: Das Root-Barrel exportiert alle Namen wie bisher, `@meimberg/ui/tokens` bleibt. Die Icons haben den neuen Pfad `@meimberg/ui/icons`; `@meimberg/ui/atoms/icons` bleibt als Alias. `meimberg-ui-check-stories` prüft ohne `--layers` jetzt alle fünf Ordner.

- 8f1f7d4: Lücken aus den Beispielen: Rahmen, Banner und Formular-Atoms.

  **Neu:** `Checkbox` und `Switch` im Root-Barrel (`checked` + `onChange(next)`, `label`, `description`, `invalid`, `indeterminate` bzw. `size`). `InfoBanner` mit `tone`, `icon`, `title`, `actions` und `onDismiss`. `UserMenu` mit `placement="header"` für die Kopfzeile. `KpiTile` mit `children` für eigenen Inhalt, `accentBar` und allen Tönen. `Grid` mit `columns` je Breakpoint. `DatePicker` mit `referenceDate`. `Breadcrumbs` zeigen unter `md` einen Zurück-Link und die aktuelle Seite. `SearchInput size="xs"` behält unter `md` eine Inhaltsbreite von 9rem.

  **Geändertes Verhalten:**

  - `UserMenu`: Der Auslöser hat kein `aria-label` mehr. Sein Name ist der sichtbare Text, gefolgt vom Label `trigger`, zum Beispiel „Ada Lovelace ada@example.com Benutzermenü". Tests, die den Knopf mit dem genauen Namen „Benutzermenü" suchen, suchen jetzt mit `/Benutzermenü$/`.
  - `InfoBanner` hat die Rolle `status` und ist eine Client-Komponente.
  - `DatePickerLabels` hat den neuen Schlüssel `dialog`, den Namen des Popovers.
  - `Breadcrumbs` rendern ihre Einträge direkt in der Liste, ohne umschließendes `span`.

- c058b34: Die Bausteine der Liste schließen ihre Lücken aus den Beispielen.

  **Zahlen an den Tabs:** `useCollection({viewCounts})` zählt im Client-Betrieb die Zeilen jeder Ansicht mit deren eigenen Filtern und deren eigener Suche; im Server-Betrieb übergibt die Anwendung die Zahlen als Objekt. `collection.viewCounts` trägt sie, `ViewTabs` zeigt sie am Tab und im Menü „Mehr"; die Zahl gehört zum zugänglichen Namen.

  **Angeheftete Filter als Chips:** Ein Feld mit `filterAs: 'chips'` (Auswahl, Person, Verweis, Ja/Nein, Datum) steht in der Werkzeugleiste als Reihe von Schalt-Chips. Neu sind der Baustein `FilterChips`, `filterChips` am Datumsfeld, `options` am Personen- und Verweisfeld und `useCollection({filterCounts})` für die Zahl der Zeilen je Chip. Ein Chip schreibt eine gewöhnliche Bedingung; Zustand und Adresse bleiben, wie sie sind.

  **Tabelle:** `wrap` am Textfeld lässt eine Zelle auf bis zu N Zeilen umbrechen; die virtualisierte Tabelle misst jede Zeile. `<FieldValue wrap />` macht dasselbe in einer eigenen Zelle. Die Auswahlspalte ist 40 statt 48 px breit, die Aktionsspalte 80 statt 104 px, bei grobem Zeiger 44 und 104 px; die ganze Zelle der Auswahlspalte schaltet. Die Kartenliste auf schmalen Bildschirmen hält ab 60 Karten nur die sichtbaren im DOM.

  **Gruppenkopf:** `groupDescription` und `groupSummary` an `DataTable`, `CollectionTable`, `RowList`, `CollectionList` und `CollectionTiles`. `renderRow` und `renderTile` bekommen im Kontext die Gruppe des Eintrags (`group`). Im Kartenraster ist die Beschriftung einer Gruppe eine Überschrift.

  **Behoben:** Die Beschriftung von Gruppenkopf und Summenzeile der Tabelle bleibt beim seitlichen Scrollen stehen; bisher scrollte sie mit den Spalten weg. Eine Werkzeugleiste, deren Zeile keinen Platz mehr hat, blendet alle angehefteten Filter aus, statt sie übereinander zu zeichnen.

  **Dichte:** Ansichtenleiste, Werkzeugleiste, Filterzeile, Auswahlleiste, Fuß, Seitenleiste und die Abstände der `ListPage` folgen der Dichte der Sammlung, nicht nur der Inhalt.

  **Werkzeugleiste auf dem Handy:** Der Knopf für Filter und Anzeige zeigt unter `sm` nur Icon und Zähler, die Suche behält ihre Breite. Der zugängliche Name des Knopfes trennt die Zahl der Filter jetzt mit einem Komma ab.

  **Werkzeugleiste in zwei Zeilen:** Angeheftete Filter fließen in eine zweite Zeile, bevor einer hinter das Filter-Menü rückt; Anzeige, Suche und Aktionen bleiben in der ersten Zeile.

  **Datumsfilter:** Datums-, Monats- und Zeitfelder haben die Operatoren `lte` („bis einschließlich") und `gte` („ab einschließlich"); mit einem Zeitraum-Kürzel meint `lte` das Ende und `gte` den Anfang des Zeitraums. Neu ist das Kürzel `@nextWeek` („Nächste Woche"), auch in `DateRangePicker`. Der Datums-Chip „Überfällig" lässt sich mit einem Zeitraum zusammen drücken, der heute enthält (`today`, `thisWeek`, `thisMonth`, `thisQuarter`, `thisYear`, `last30Days`), und schreibt dann `lte @<Zeitraum>`; „Heute und überfällig" ist damit eine gewöhnliche Bedingung. Mit jedem anderen Zeitraum schließen sich die beiden Chips aus.

  **Chips und Ansicht:** Ein Chip, der eingeschaltet wird, nimmt „ist leer" und „ist nicht leer" vom selben Feld weg. Lässt ein Chip sein Feld ohne Wert zurück, fällt das Feld auf die Bedingung der aktiven Ansicht zurück, statt den Filter ganz zu entfernen. Bedingungen, die denen der Ansicht gleichen, schreibt jede Filter-Zone in der Reihenfolge der Ansicht; Zustand und Adresse weichen dann nicht ab.

  **Neuladen:** Tabelle, Zeilenliste, Kartenraster und Kartenliste zeigen beim Neuladen mit vorhandenen Zeilen eine dünne laufende Linie.

  **Umbruch:** Eine einzeilige Zeile einer Spalte mit `wrap` hat die Zeilenhöhe der Dichte, auch mit einem Titel, der die Zeile öffnet.

  **Geändert:** Das Sprachpaket hat weitere neue Texte: `filterOperators.onOrBefore`, `filterOperators.onOrAfter` und `dateRangePicker.nextWeek`. `RowListItemContext` hat das neue Feld `group` und einen Typparameter für die Zeile (Vorgabe `unknown`). Das Sprachpaket hat neue Texte unter `viewTabs` (`rowCount`, `rowCountOne`) und `filterMenu` (`chipCount`, `chipCountOne`, `chipOverdue`, `chipNoDate`); ein eigenes vollständiges Sprachpaket ergänzt sie. Das Anzeige-Menü zählt ein Feld mit `column: false` nicht mehr als sichtbare Spalte, auch wenn eine gespeicherte Ansicht es nennt.

- b8e7051: Die Liste schließt die Befunde ihrer Durchsicht: Darstellung, Layout, Bedienung und Zugänglichkeit.

  **Behoben, Absturz:** Die Auswahlleiste und jede andere Leiste, die Einträge hinter ein Menü schiebt, konnte bei bestimmten Breiten in eine Endlosschleife geraten („Maximum update depth exceeded"), etwa die `ListPage` mit Sammelaktionen bei 426 bis 432 px nach dem Ankreuzen einer Zeile. Der Abstand zwischen den Einträgen wird jetzt von einem Element gelesen, das immer da ist (`data-overflow-list`).

  **Werkzeugleiste:** Eine Chip-Gruppe, die breiter als eine Zeile ist, bricht zwischen ihren Chips um und nimmt ganze Zeilen ein; die Einträge danach beginnen in der Zeile darunter und werden weiter gemessen. Bisher verschwanden dann alle angehefteten Filter. Der Knopf des Filter-Menüs steht mit Anzeige, Suche und Aktionen in der ersten Zeile. Der Schalter der Seitenleiste einer `ListPage` steht am Ende der Aktionen der Werkzeugleiste (Symbolknopf mit dem Titel als Namen und `aria-pressed`); die geschlossene Seitenleiste nimmt ab `md` keine eigene Spalte mehr ein.

  **Ja/Nein als Chips:** Ein Ja/Nein-Feld mit `filterAs: 'chips'` zeigt zwei Chips, die einander ausschließen, beschriftet mit `labels.true`/`labels.false` des Feldes oder „Ja"/„Nein" der Sprache, mit der Beschriftung des Feldes davor und als Name der Gruppe. Eine Bedingung `is false` zeigt den Nein-Chip gedrückt; jeder Chip hat seine Zahl.

  **Filterzeile:** Sie wiederholt keine Bedingung, die ein sichtbarer angehefteter Filter der Werkzeugleiste schon zeigt; was hinter den Filter-Knopf gerückt ist oder von Chips nicht dargestellt werden kann, bleibt. Die Sortierung erscheint nur, wenn sie von der der Ansicht abweicht, und ihr Kreuz führt zur Sortierung der Ansicht zurück.

  **Höhe:** Der Inhalt einer füllenden `ListPage` ist mindestens 320 px hoch. In einem niedrigeren Fenster behält er diese Höhe, die Seite wächst und der Hauptbereich scrollt (`data-too-low`).

  **Tabelle:** Die fokussierte Zeile bleibt im DOM, wenn das Mausrad sie aus dem Fenster scrollt, und behält den Fokus; ebenso der fokussierte Eintrag der Zeilenliste. Zahlen, Summen und Gruppensummen schneiden mit Auslassungspunkten ab statt mitten in der Zahl, und eine Spalte mit Summen ist nie schmaler als ihre breiteste Summe der Seite (gemessen in der Schrift der Summe). Der Fokusring einer Zeile läuft über angeheftete Spalten. Der Pfeil der Sortierung steht neben der Beschriftung im Innenabstand der Zelle, die Beschriftung behält ihre Breite. Eine Spalte, die nicht sortiert, aber eine Beschreibung oder Kurzbeschriftung hat, ist per Tastatur und Tippen erreichbar und zeigt ihren Tooltip. Bei grobem Zeiger klappt ein Tipp auf den ganzen Gruppenkopf die Gruppe auf und zu. Die Knöpfe der Zeilenaktionen folgen der Dichte (32 oder 26 px, neues Token `--density-row-control`); eine kompakte Zeile mit Aktionen ist 32 px hoch.

  **Auswahlleiste:** `returnFocus` an `BulkActionBar` gibt den Fokus weiter, wenn die Leiste mit dem Fokus darin verschwindet; die `ListPage` gibt ihn der aktiven Zeile, sonst dem Inhalt.

  **KPI-Kachel:** Die Beschriftung bricht in eine zweite Zeile um, bevor sie abschneidet; die Sparkline gibt zuerst Breite ab (bis 40 px) und entfällt in einer Kachel, deren Inhalt schmaler als 8rem ist.

  **Geändert:** `ListAside` hat `open`, `onOpenChange` und `toggle` (`always` oder `narrow`). Der Inhaltsbereich der `ListPage` ist ein Fokusziel (`tabIndex={-1}`), kein Tab-Stopp. Ein Ja/Nein-Feld mit Chips zählt unter den Schlüsseln `true` und `false`.

- 8f1f7d4: Listenseite und ihre Zonen: Lücken aus den Beispielen geschlossen.

  **Höhe:** `ListPage` hat `layout` (`'fill'` als Vorgabe, `'flow'`). Mit `fill` nimmt die Seite die Höhe ihres Containers, der Inhalt nimmt den Rest und scrollt in sich; Tabelle und Zeilenliste virtualisieren gegen diese Höhe. `CollectionTable`, `CollectionList` und `RowList` nehmen dafür `maxHeight="fill"`. Der Rahmen von `AppShell` hat die Höhe des Viewports, es scrollt der Hauptbereich und nicht mehr das Dokument. Unter `md` fließt die Seite.

  **Summen:** In der Tabelle stehen die Summen unter ihren Spalten in der Summenzeile, der Fuß der Seite zeigt dann nur Anzahl und Blättern. Bei Zeilenliste und Kartenraster zeigt der Fuß die Summen. `CollectionSection` zeigt unter einer Tabelle keinen eigenen Fuß mehr.

  **Blättern:** Der Fuß blättert nach `pageSize` der Sammlung, die im Client-Betrieb auch die Zeilen schneidet. `pageSize` an `ListPage` und `ListFooter` gilt nur noch im Server-Betrieb für eine Sammlung ohne eigene Seitengröße.

  **Aktionen:** `Action` hat `children` für Unteraktionen (Untermenü im Menü und Kontextmenü, Menü am Knopf) und `primary` für die eine Aktion, die im Gruppenkopf als Knopf steht.

  **Gruppenkopf:** `RowList`, `CollectionList` und `CollectionTiles` nehmen `groupLabel` und `groupActions`.

  **Filter und Anzeige:** Der Filter-Knopf zählt angeheftete Filter, die keinen Platz haben. Der Editor eines Personenfelds bietet „Ich" und schreibt `@me`, sobald die Sammlung den Benutzer kennt. Chips und angeheftete Filter fragen `collection.referenceLabel`. Das Anzeige-Menü zeigt „Spalten" nur bei Ansichtsarten mit Spalten (`columns` an `DisplayViewType`) und bietet „Zeitformat" von selbst, sobald ein sichtbares Feld eine Dauer ist.

  **Ansichten und Auswertung:** Das Löschen einer Ansicht fragt nach. `CollectionBreakdown` zählt ohne den Filter auf dem eigenen Feld und nimmt im Server-Betrieb `counts`; ein Filterwert `@me` markiert die Zeile des angemeldeten Benutzers, ein Datums-Kürzel für einen Tag diesen Tag. Der Text-Filter schreibt auch, wenn das Feld den Fokus verliert oder der Editor schließt. `CollectionTable` schreibt Spaltenbreiten in den Zustand der Sammlung.

- a36b7cc: Tokens für Bewegung und Dichte.

  **Bewegung:** vier Dauern (`--motion-duration-instant`, `-fast`, `-base`, `-slow`) und drei Kurven (`--motion-ease-out`, `-in`, `-in-out`), dazu die Rollen `motion-feedback`, `motion-overlay`, `motion-panel`, `motion-layout` und `motion-move` als Utilities. Die einfachen `transition-*`-Klassen folgen der Rolle für Rückmeldung.

  **Dichte:** zwei Stufen, bequem und dicht, gesetzt mit `data-density="compact"` an einem beliebigen Element. Feldhöhe, Zeilenhöhe, Kopfhöhe und Zellabstand folgen der Stufe; `field-shell` und die Tabellenzellen lesen sie. Bequem entspricht den bisherigen Maßen.

- 59f6c57: Neue Particles `Text`, `Heading`, `Surface`, `Stack`, `Grid` und `Logo`: Grundelemente ohne Bedienung, die frei gesetzte Typografie-, Flächen- und Layoutklassen ersetzen. `Logo` nimmt die Marke der Anwendung auf und bringt keine eigene mit.

  `@meimberg/ui/themes/demo` ist ein erfundenes zweites Theme unter `.theme-demo` und dient als Vorlage für ein eigenes Theme.

  Die bestehenden Komponenten nutzen die Bewegungsrollen statt roher Zeiten. Die neue Lint-Regel `meimberg/no-raw-motion` meldet `duration-*`, `ease-*` und `transition-all`; `recommended` schaltet sie als Warnung.

## 3.2.0

### Minor Changes

- 7f4d47f: ESLint: neue Regel `meimberg/no-server-icon-props` (Plugin-Export `plugin`, Block-Helfer `serverComponentRules(files, {ignores, props})`). Sie meldet Icon-Komponenten (`icon`, `actionIcon`, `submitIcon`), die aus Dateien ohne `'use client'` übergeben werden — Next.js scheitert daran erst zur Laufzeit.

## 3.1.0

### Minor Changes

- b3a8c2d: IconButton erweitert, neues Atom `DragHandle`.

  **`IconButton`:**

  - Neue Varianten `outline` (1px-Rahmen `border-border`, `bg-card`, Icon gedämpft; bei Hover nehmen Text, Rahmen und Hintergrund `/10` den Ton an, neutral: `text-foreground`, `border-foreground/30`, `bg-surface-2`) und `solid` (mit dem Ton gefüllt, `bg-<tone> text-<tone>-foreground`; neutral: `bg-secondary`). `quiet` (Default) und `ghost` bleiben.
  - Neuer Ton `warning`; Typ `IconButtonTone` (`neutral | primary | success | warning | destructive`) statt `ButtonTone`.
  - `pressed?: boolean` für Toggle-Buttons (Stern, Flagge …): setzt `aria-pressed` und `data-state="on|off"`; „an" hält den Ton auch in Ruhe (quiet/ghost: Ton-Text + `bg-<tone>/10`, outline: Ton-Rahmen + Text + `/10`, solid: Füllung plus dezenter Inset-Ring). Hover-Reveal-Wrapper sollten einen gedrückten Button nicht verstecken — das entscheidet die Aufrufstelle.
  - `asChild` (Radix Slot) wie beim `Button`, z. B. für `next/link`; `type="button"` nur ohne `asChild`.
  - `shape?: 'rounded' | 'circle'` (Default `rounded` = `rounded-md`).
  - Größen bleiben auf der Control-Skala (xs 26 · sm 32 · md 36 · lg 40) mit fester Icon-Zuordnung — bewusst keine Zwischengrößen und kein Icon-Override.

  **Neu: `DragHandle`** (Atom, Bereich core) — Griff für Drag-and-drop-Sortierung, 24×32 px, `GripVertical` 14 px, `cursor-grab`/`active:cursor-grabbing`, `touch-none`, Tap-Fläche auf Touch. Reicht alle Button-Props und die Ref durch, sodass dnd-kit `attributes`/`listeners` per Spread anhängen kann. Label über `labels` (Schlüssel `dragHandle`, Default „Drag to reorder", deutsch „Zum Sortieren ziehen").

## 3.0.0

### Major Changes

- 3ae0208: Seiten-Komposition: Apps können das Seiten-Skelett nicht mehr falsch zusammensetzen.

  **`FilterBar` mit festen Slots (breaking).** Freie `children` entfallen. Neue Props `filters` (links: Select-Pills, Chips), `view` (Ansichts-Umschalter, `SegmentedControl size="xs"`), `search` (Beginn der rechtsbündigen Gruppe, `ml-auto`) und `actions` (rechts nach der Suche: sekundäre Aktionen). Die Reihenfolge filters → view → [search → actions] legt die Komponente fest; jede Gruppe trägt `data-slot` (`filters`, `view`, `end`, `search`, `actions`). `tint`, `below`, `contentClassName` und HTML-Attribute bleiben. Unter `md` bricht alles um, die Suche nimmt die volle Breite.

  **Migration `FilterBar`:**

  - Select-Pills und Chips aus `children` → `filters={<>…</>}`.
  - `SegmentedControl size="xs"` (Ansicht) → `view`.
  - `SearchInput size="xs"` → `search`; eigene Positionsklassen (`md:ml-auto`, `lg:ml-auto`, `lg:w-[200px]`) entfallen, die Gruppe ist rechtsbündig.
  - Sekundäre Buttons nach der Suche → `actions`.
  - Die primäre Anlegen-Aktion gehört nicht in die Leiste, sondern in `Page`/`ListPage` `actions` (Header).

  **Neu: `Page`** (Organism) — `PageContainer` > `PageHeader` > `children`. Props `title`, `description`, `leading`, `meta`, `actions` (Header-Action-Bereich), `contained` (Default `true`; `false`, wenn ein Layout den Container stellt), `className` und HTML-Attribute.

  **Neu: `ListPage`** (Organism) — alles aus `Page`, dazu `intro` (zwischen Header und Filterleiste), `filters`, `view`, `search`, `filterActions`, `filterTint`, `filterBelow` (an die `FilterBar`; die Leiste erscheint nur mit mindestens einem der vier Slots) und `children` (Liste).

  **Migration Seiten:** `<PageContainer><PageHeader title … onAction …>{buttons}</PageHeader>…</PageContainer>` → `<Page title … actions={…}>…</Page>`; mit Filterleiste → `<ListPage … filters search …>`. `actionLabel`/`onAction` des `PageHeader` → `actions={<Button icon={AddIcon} onClick={…}>…</Button>}`.

  **`PageHeader`:** der Action-Bereich trägt `data-slot="actions"`.

  **Neu in `@meimberg/ui/eslint`:** `pageCompositionPaths` (Einträge für `no-restricted-imports` → `paths`, sperren `PageHeader` und `PageContainer` aus `@meimberg/ui` per `importNames`) und `pageComposition(files, {ignores?})` (Flat-Config-Block inkl. der Basis-Listen, nach `recommended` einhängen). Opt-in für die Routen-Dateien der App; Hero-Komponenten, die bewusst einen `PageHeader` in einem bestehenden Container rendern, über `ignores` ausnehmen. `FilterBar` bleibt erlaubt. Die Meldungen der `heading-1`- und `max-w-[1440px]`-Selektoren verweisen jetzt auf `Page`/`ListPage`. Der Next-Starter nutzt `Page` und `pageComposition`.

## 2.1.0

### Minor Changes

- 3d5dce1: Neuer Export `@meimberg/ui/eslint`: die DS-Nutzungsregeln für Apps als Bausteine (`restrictedImportPaths`, `restrictedImportPatterns`, `restrictedSyntax`) plus fertiges Flat-Config-Array `recommended` (auch Default-Export). Deckt `lucide-react` nur über `atoms/icons`, rohe `<input>`/`<textarea>`/`<select>`, `heading-1`-Titel, `max-w-[1440px]`, Inline-Card-Frames, `hover-lift`, `setTheme`, Vendor-Primitives mit DS-Wrapper (`ui/avatar`, `ui/calendar`, `ui/sonner`, `react-day-picker`), direkte Radix-Importe und pfadbasierte `KpiTile`-Importe ab. Apps mit eigenen Restriktionslisten spreaden die Bausteine in jeden Block (Flat Config merged Rule-Optionen nicht), siehe README § ESLint-Regeln für Apps. Der Next-Starter lintet mit `recommended` (`pnpm lint`).
- 3d5dce1: Test-Tooling für Apps (Konsolidierung Phase 4, Schritt 2).

  - `@meimberg/ui/testing/setup`: Vitest-Setup mit jest-dom-Matchern und jsdom-Polyfills (`matchMedia`, `ResizeObserver`, Pointer-Capture, `scrollIntoView`, Range-Rects); polyfillt nur, was fehlt.
  - `@meimberg/ui/testing`: `renderWithUi(ui, options?)` rendert in `UiProviders` (Optionen `providers`, `messages`/`locale`/`dateLocale`, `withToaster`, `wrapper` für App-Provider) und liefert eine `userEvent`-Instanz `user` mit.
  - Bin `meimberg-ui-check-stories`: Story-Coverage-Check für Apps (`--root`, `--src`, `--layers`, `--ignore`, `--ignore-dirs`, `--allowlist`), nimmt Server-Components aus.
  - Neue optionale Peers für die Test-Exporte: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`.

## 2.0.0

### Major Changes

- 96a4b67: Neutral und anpassbar (Konsolidierung Phase 2).

  **Sprache**

  - Alle Komponenten-Texte sind englisch und über einen Label-Mechanismus überschreibbar: App-weit per `<UiProviders messages={…}>`, pro Instanz per `labels`-Prop. Label-Typen `<Komponente>Labels`, Gesamt-Typ `UiMessages`, Hooks `useLabels`/`useUiLocale`/`useDateLocale`.
  - Deutsches Paket: `import {de} from '@meimberg/ui/i18n/de'` → `<UiProviders {...de}>` (Labels, `de-DE`, date-fns-Locale).
  - **Migration:** Apps, die bisher die deutschen Defaults genutzt haben, übergeben `{...de}` an `UiProviders`.
  - `formatAbsoluteDate(date, mode, locale)`: `locale` ist jetzt Pflicht.
  - DatePicker: Kalender-Locale und Datumsformat kommen aus dem Provider (Default `en-US`/`enUS`); bisher war `de` fest, das Trigger-Label ignorierte die `locale`-Prop.

  **Theme**

  - Neutrale Default-Palette (Slate + blaues Primary), `--info` eigenständig. **Migration:** Eine App, die das bisherige Aussehen behalten will, überschreibt die Farb-Tokens nach dem Tokens-Import (siehe README § Eigene Marke).
  - Neue Tokens `--warning-foreground`, `--info-foreground`; Typografie über `--type-<rolle>-size/-leading`; `rounded-xl/2xl`, Form-Felder und Dialoge leiten sich von `--radius` ab.
  - `heading-*`, `body`, `body-sm`, `caption`, `pill`, `pill-hover`, `hover-card`, `skeleton-shimmer` sind `@utility` statt plain Klassen: Varianten wie `max-sm:body-sm` funktionieren jetzt.
  - `UiProviders`: Default-Theme `system` mit `enableSystem`; die Option `attribute: 'data-theme'` entfällt (Dark Mode hängt an `.dark`).

  **Produkt-Neutralität**

  - `ComingSoon` (Atom): `label` → `title`, `dashlet`/`data-dashlet` entfallen.
  - `ui/coming-soon`: `dashlet` entfällt, `title` optional.
  - `WeightDots`: `value`/`onChange` als `number`, neue Prop `max` (Default 5), Typ `WeightValue` und fest verdrahtetes `data-testid` entfallen (dafür `data-testid`-Prop).
  - `KpiTile`: Vergleichstext als Label `comparison` (Default „vs. previous period").
  - `EmptyState`: Action-Button-`data-testid` `page-header-action` → `empty-state-action`.
  - `MarkdownRenderer`: Sonderfall für eine Pulse-Route entfernt (relative URLs sind unverändert erlaubt).
  - `MarkdownEditor`: `window.prompt` für Links/Bilder durch ein Inline-Popover ersetzt.
  - `SubNavLayout`, `IconUploadCropDialog`: Text-Defaults kommen aus den Labels.
  - Stories, Kommentare und Foundations ohne Pulse-Bezug; Storybook mit Sprach-Umschalter und Demo-Marke.

- 89c4d48: Konsolidiert (Konsolidierung Phase 3). Einheitliches Vokabular: `size` `xs|sm|md|lg` (26/32/36/40 px), `tone` `neutral|primary|success|warning|info|destructive`, `variant` beschreibt nur die Form. `icon`-Props sind Komponenten-Referenzen (`IconComponent`), keine fest verdrahteten `data-testid` mehr.

  **Buttons** — `Button`/`IconButton` sind Atoms im Root (`@meimberg/ui/ui/button`, `ui/icon-button` entfallen). Button: `variant` `solid|outline|ghost|link` + `tone`, `size` Default `md` (36 px, bisher 40 → `size="lg"`), neu `icon`, `busy`. Mapping: `variant="default"` → weglassen, `secondary` → `tone="neutral"`, `success`/`destructive` → `tone`, `size="sm"` → `md`, `size="icon"` → `<IconButton size="lg">`. IconButton: `variant="muted|primary|success|destructive"` → `tone`, `variant` `quiet|ghost`, `size="default"` → `sm`. `AlertDialogAction variant="destructive"` → `tone="destructive"`. `SaveButton`/`CancelButton` aus dem Root, `loading` → `busy`.

  **Selects** — `Select` (Radix Select, `variant` `field|pill`, Compound `Select.Root/Trigger/TriggerIcon/IconTrigger/Content/Item/ClearItem/Separator/GroupLabel`) ersetzt `Dropdown` und `SelectField`; `Combobox` (Radix Popover, Tastatur-Navigation, eindeutige IDs) ersetzt `RichSelect`. Mapping: `Dropdown` → `Select variant="pill"` (`size` `sm` → `xs`, `chip` → `sm`; `allLabel` → `clearLabel` bzw. `placeholder` bei `allowClear={false}`; Option-`icon` → `leading`), `Dropdown.Pill` → `Select.Trigger variant="pill"`, `.Avatar` → `.IconTrigger`, `.Row` → `.Item`, `.AllRow` → `.ClearItem`, `DROPDOWN_SIZE[…].iconBox` → `Select.TriggerIcon`; `SelectField` → `Select` (`size="md"` → Default `lg`); `RichSelect` → `Combobox` (`selected` → `value` = ID, `onSelect(item)` → `onChange(id, item)`, `leadingIcon` → `leading`), i18n-Key `richSelect` → `combobox`.

  **Badges** — `Badge` (`tone`, `variant` `solid|soft|outline|plain`, `shape`, `compact`, `leading`/`trailing`, `iconOnly`, `href`) + `BadgeDot` ersetzen `Pill`, `CounterPill`, `MetaPill`, `IconBadge`, `IconBadgeDot`, `ui/badge`. `Chip` vereint Toggle- und entfernbare Chips (ersetzt `FilterChip`; `label` → `prefix`, `size` `sm` → `xs`, `md` → `sm`, `activeClassName` → `tone`), neu `compactBelow`; i18n-Key `filterChip` → `chip`. `SegmentedControl` (`size` `xs|lg`, Thumb-Optik) ersetzt `SegControl`/`SegmentedSwitch`.

  **Formulare** — `ui/field` → `FormField` (injiziert die ID auch per cloneElement), `ui/coming-soon` → `ComingSoon` (i18n `comingSoonCard` → `comingSoon`), `Avatar` mit `shape`/`tone`/`2xl`. `FormDialog`: `submitVariant` → `submitTone`, `submitPending` → `submitBusy`, `submitIcon` als Komponente. `TextField` `leadingIcon/trailingIcon` → `leading/trailing`. `DatePicker` `size="default"` → `lg`.

  **Layout** — `FilterBar` (neu als Molecule; die config-getriebene Organism-Variante entfällt), `SearchInput size="xs"` (Filterleisten-Optik), `Card interactive`, `PageHeader` `leading`/`meta`, `EmptyState`/`InfoBanner` `tone` → `variant`, `KpiTile` `tone` `warn` → `warning`, `danger` → `destructive`, `icon` als Komponente, `ItemActionsMenu` `testId` → `data-testid`, `size` → `ControlSize`. `AppSidebar` `header`/`footer` bekommen `({collapsed, isMobile, closeMobile})`. `UserMenu`-Items mit `onSelect` und `tone`.

  **Entfernt** — `IconByKey`, `ui/lucide-icon` (→ `IconByName`), `ui/action-icons` (→ Aliase in `@meimberg/ui/atoms/icons`), `ui/icon-picker` (→ Subpath `@meimberg/ui/molecules/icon-picker`), `ui/card-actions`/`ui/form-actions` (→ Root), Radix-Toast (`ui/toast`, `use-toast`), `formatAbsoluteDate` und `usePopoverPosition` aus dem Public API.

### Patch Changes

- e1de300: Deutsches Paket: Der Schließen-Button oben rechts im Dialog heißt „Dialog schließen", damit er sich von einem „Schließen" im Footer unterscheidet.

## 2.0.0-next.2

### Major Changes

- 89c4d48: Konsolidiert (Konsolidierung Phase 3). Einheitliches Vokabular: `size` `xs|sm|md|lg` (26/32/36/40 px), `tone` `neutral|primary|success|warning|info|destructive`, `variant` beschreibt nur die Form. `icon`-Props sind Komponenten-Referenzen (`IconComponent`), keine fest verdrahteten `data-testid` mehr.

  **Buttons** — `Button`/`IconButton` sind Atoms im Root (`@meimberg/ui/ui/button`, `ui/icon-button` entfallen). Button: `variant` `solid|outline|ghost|link` + `tone`, `size` Default `md` (36 px, bisher 40 → `size="lg"`), neu `icon`, `busy`. Mapping: `variant="default"` → weglassen, `secondary` → `tone="neutral"`, `success`/`destructive` → `tone`, `size="sm"` → `md`, `size="icon"` → `<IconButton size="lg">`. IconButton: `variant="muted|primary|success|destructive"` → `tone`, `variant` `quiet|ghost`, `size="default"` → `sm`. `AlertDialogAction variant="destructive"` → `tone="destructive"`. `SaveButton`/`CancelButton` aus dem Root, `loading` → `busy`.

  **Selects** — `Select` (Radix Select, `variant` `field|pill`, Compound `Select.Root/Trigger/TriggerIcon/IconTrigger/Content/Item/ClearItem/Separator/GroupLabel`) ersetzt `Dropdown` und `SelectField`; `Combobox` (Radix Popover, Tastatur-Navigation, eindeutige IDs) ersetzt `RichSelect`. Mapping: `Dropdown` → `Select variant="pill"` (`size` `sm` → `xs`, `chip` → `sm`; `allLabel` → `clearLabel` bzw. `placeholder` bei `allowClear={false}`; Option-`icon` → `leading`), `Dropdown.Pill` → `Select.Trigger variant="pill"`, `.Avatar` → `.IconTrigger`, `.Row` → `.Item`, `.AllRow` → `.ClearItem`, `DROPDOWN_SIZE[…].iconBox` → `Select.TriggerIcon`; `SelectField` → `Select` (`size="md"` → Default `lg`); `RichSelect` → `Combobox` (`selected` → `value` = ID, `onSelect(item)` → `onChange(id, item)`, `leadingIcon` → `leading`), i18n-Key `richSelect` → `combobox`.

  **Badges** — `Badge` (`tone`, `variant` `solid|soft|outline|plain`, `shape`, `compact`, `leading`/`trailing`, `iconOnly`, `href`) + `BadgeDot` ersetzen `Pill`, `CounterPill`, `MetaPill`, `IconBadge`, `IconBadgeDot`, `ui/badge`. `Chip` vereint Toggle- und entfernbare Chips (ersetzt `FilterChip`; `label` → `prefix`, `size` `sm` → `xs`, `md` → `sm`, `activeClassName` → `tone`), neu `compactBelow`; i18n-Key `filterChip` → `chip`. `SegmentedControl` (`size` `xs|lg`, Thumb-Optik) ersetzt `SegControl`/`SegmentedSwitch`.

  **Formulare** — `ui/field` → `FormField` (injiziert die ID auch per cloneElement), `ui/coming-soon` → `ComingSoon` (i18n `comingSoonCard` → `comingSoon`), `Avatar` mit `shape`/`tone`/`2xl`. `FormDialog`: `submitVariant` → `submitTone`, `submitPending` → `submitBusy`, `submitIcon` als Komponente. `TextField` `leadingIcon/trailingIcon` → `leading/trailing`. `DatePicker` `size="default"` → `lg`.

  **Layout** — `FilterBar` (neu als Molecule; die config-getriebene Organism-Variante entfällt), `SearchInput size="xs"` (Filterleisten-Optik), `Card interactive`, `PageHeader` `leading`/`meta`, `EmptyState`/`InfoBanner` `tone` → `variant`, `KpiTile` `tone` `warn` → `warning`, `danger` → `destructive`, `icon` als Komponente, `ItemActionsMenu` `testId` → `data-testid`, `size` → `ControlSize`. `AppSidebar` `header`/`footer` bekommen `({collapsed, isMobile, closeMobile})`. `UserMenu`-Items mit `onSelect` und `tone`.

  **Entfernt** — `IconByKey`, `ui/lucide-icon` (→ `IconByName`), `ui/action-icons` (→ Aliase in `@meimberg/ui/atoms/icons`), `ui/icon-picker` (→ Subpath `@meimberg/ui/molecules/icon-picker`), `ui/card-actions`/`ui/form-actions` (→ Root), Radix-Toast (`ui/toast`, `use-toast`), `formatAbsoluteDate` und `usePopoverPosition` aus dem Public API.

## 2.0.0-next.1

### Patch Changes

- e1de300: Deutsches Paket: Der Schließen-Button oben rechts im Dialog heißt „Dialog schließen", damit er sich von einem „Schließen" im Footer unterscheidet.

## 2.0.0-next.0

### Major Changes

- Neutral und anpassbar (Konsolidierung Phase 2).

  **Sprache**

  - Alle Komponenten-Texte sind englisch und über einen Label-Mechanismus überschreibbar: App-weit per `<UiProviders messages={…}>`, pro Instanz per `labels`-Prop. Label-Typen `<Komponente>Labels`, Gesamt-Typ `UiMessages`, Hooks `useLabels`/`useUiLocale`/`useDateLocale`.
  - Deutsches Paket: `import {de} from '@meimberg/ui/i18n/de'` → `<UiProviders {...de}>` (Labels, `de-DE`, date-fns-Locale).
  - **Migration:** Apps, die bisher die deutschen Defaults genutzt haben, übergeben `{...de}` an `UiProviders`.
  - `formatAbsoluteDate(date, mode, locale)`: `locale` ist jetzt Pflicht.
  - DatePicker: Kalender-Locale und Datumsformat kommen aus dem Provider (Default `en-US`/`enUS`); bisher war `de` fest, das Trigger-Label ignorierte die `locale`-Prop.

  **Theme**

  - Neutrale Default-Palette (Slate + blaues Primary), `--info` eigenständig. **Migration:** Eine App, die das bisherige Aussehen behalten will, überschreibt die Farb-Tokens nach dem Tokens-Import (siehe README § Eigene Marke).
  - Neue Tokens `--warning-foreground`, `--info-foreground`; Typografie über `--type-<rolle>-size/-leading`; `rounded-xl/2xl`, Form-Felder und Dialoge leiten sich von `--radius` ab.
  - `heading-*`, `body`, `body-sm`, `caption`, `pill`, `pill-hover`, `hover-card`, `skeleton-shimmer` sind `@utility` statt plain Klassen: Varianten wie `max-sm:body-sm` funktionieren jetzt.
  - `UiProviders`: Default-Theme `system` mit `enableSystem`; die Option `attribute: 'data-theme'` entfällt (Dark Mode hängt an `.dark`).

  **Produkt-Neutralität**

  - `ComingSoon` (Atom): `label` → `title`, `dashlet`/`data-dashlet` entfallen.
  - `ui/coming-soon`: `dashlet` entfällt, `title` optional.
  - `WeightDots`: `value`/`onChange` als `number`, neue Prop `max` (Default 5), Typ `WeightValue` und fest verdrahtetes `data-testid` entfallen (dafür `data-testid`-Prop).
  - `KpiTile`: Vergleichstext als Label `comparison` (Default „vs. previous period").
  - `EmptyState`: Action-Button-`data-testid` `page-header-action` → `empty-state-action`.
  - `MarkdownRenderer`: Sonderfall für eine Pulse-Route entfernt (relative URLs sind unverändert erlaubt).
  - `MarkdownEditor`: `window.prompt` für Links/Bilder durch ein Inline-Popover ersetzt.
  - `SubNavLayout`, `IconUploadCropDialog`: Text-Defaults kommen aus den Labels.
  - Stories, Kommentare und Foundations ohne Pulse-Bezug; Storybook mit Sprach-Umschalter und Demo-Marke.

## 1.3.0

### Minor Changes

- b9c538a: Einbaubar in neue Apps (Konsolidierung Phase 1).

  - `@meimberg/ui/tokens` bringt `@source` auf die Package-Quelle mit. Consumer brauchen keinen eigenen `@source`-Pfad in ihre `node_modules` mehr (bisher fehlten ohne ihn alle Utility-Klassen, die nur im DS vorkommen).
  - Neue Utility `hover-reveal` in `@meimberg/ui/tokens`: blendet Aktionen per Hover/Fokus im `group`-Container ein, auf Geräten ohne Hover dauerhaft sichtbar.
  - Fix `CardActions`: nutzt `hover-reveal` statt eines Viewport-Gates (`md:opacity-0`). Auf dem iPad (breiter als `md`, kein Hover) waren die Aktionen bisher unsichtbar.
  - Peer-Dependencies: `next-themes`, `sonner`, `tailwindcss@^4`, `tw-animate-css` sowie optional `@tailwindcss/typography` (MarkdownRenderer/-Editor). **Migration:** Die App installiert `next-themes` und `sonner` selbst, falls noch nicht vorhanden. So gibt es genau eine Instanz von Theme-Context und Toast-Store.
  - README-Setup neu geschrieben, lauffähige Vorlage unter `examples/next-starter/`, CI baut Checks, Storybook und die Vorlage.

## 1.2.5

### Patch Changes

- EditableInlineHeading: Klick auf den Titel startet den Edit-Mode — nicht mehr nur das Stift-Icon.

## 1.2.4

### Patch Changes

- cdfff09: EditableInlineHeading: Fokus-Verlust speichert den Entwurf, statt ihn zu
  verwerfen. Bisher wurde nur bei Enter oder Klick auf den ✓-Button gespeichert —
  wer einen neuen Titel tippte und dann direkt eine andere Aktion im selben Dialog
  anklickte, verlor die Eingabe kommentarlos. Der Save läuft jetzt auch bei
  `focusout` der Edit-Zeile; wandert der Fokus innerhalb der Zeile (Save-/Cancel-
  Button), bleibt das Verhalten unverändert.

## 1.2.3

### Patch Changes

- Calendar/DatePicker: Die Monats-Navigations-Chevrons (‹ ›) liegen jetzt vertikal
  auf einer Linie mit dem Monats-Label. Zuvor saßen sie durch `top-0` am
  Padding-Rand des rdp-root und wirkten gegenüber dem Label (im gepaddeten
  Content) nach oben verrutscht; `top-3` kompensiert das `p-3`.

## 1.2.2

### Patch Changes

- Calendar/DatePicker: Die Monats-Navigations-Chevrons (‹ ›) überlappen nicht
  mehr die Shortcut-Liste oben im Popover. react-day-picker v9 rendert die Nav
  als Sibling des Monats (nicht mehr in der `relative` Caption wie v8); die
  `absolute` Buttons hängten sich mangels positioniertem Vorfahren an das Radix
  `PopoverContent` und landeten am oberen Rand über „Heute/Morgen/…". Fix:
  `position: relative` auf den DayPicker-Root, analog zur Anforderung aus der
  react-day-picker `style.css`.

## 1.2.1

### Patch Changes

- DetailDialogWrapper: `description` darf jetzt beliebigen Block-Inhalt tragen
  (z. B. eine Meta-Pill-Reihe). Zuvor rendert Radix die Description als `<p>`;
  ein `<div>` darin war ungültiges HTML und löste einen Hydration-Error aus
  (real aufgetreten in Pulse' InboxItemDetailDialog). Fix: Description via
  `asChild` in einen `<div>` rendern — id/aria-Verdrahtung und Styling bleiben
  erhalten. String-Descriptions funktionieren unverändert.

## 1.2.0

### Minor Changes

- DetailField: Definition-Zeile für Detail-Dialoge (feste Label-Spalte + freier
  Wert-Slot). Read-Display-Pendant zu `FormField`. Ersetzt das bisher je
  Detail-Dialog einkopierte lokale `FieldRow` und behebt damit dessen
  Duplizierung (no-half-generalization). `align`-Prop (`start` default für
  mehrzeilige Werte, `center` für einzeilige Zeilen).

## 1.1.1

### Patch Changes

- 76d629b: Dark-Mode: invertierten Glow an Dialogen/Cards entfernt. Die `--elev-*`-Schatten
  waren im Dark-Mode `foreground`-basiert (= nahezu weiß) und ergaben einen hellen
  Halo statt eines Schattens. Jetzt schwarz-basiert; Elevation trägt die hellere
  Surface (`bg-card`/`bg-popover`) + Border. Basis-`DialogContent`/`AlertDialogContent`
  sitzen auf `bg-popover` statt `bg-background`, damit auch schlichte Dialoge abheben.

## 1.1.0

### Minor Changes

- 613732f: ThemeToggle: System-Mode ergänzt. Der Binary-Toggle (Light ↔ Dark) wird zum
  Segmented Control mit drei Zuständen Light / Dark / System. "System" folgt der
  OS-Preference und setzt beim Consumer `enableSystem` am `ThemeProvider` voraus.

  SegmentedSwitch: `label` ist jetzt optional (icon-only-Segmente via `ariaLabel`).
