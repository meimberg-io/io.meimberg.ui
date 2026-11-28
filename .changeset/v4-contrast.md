---
"@meimberg/ui": minor
---

Jede Schrift erreicht in beiden Themes, hell und dunkel, den Kontrast von WCAG AA (4,5 zu 1). axe meldet in keiner Story mehr einen Befund der Regel `color-contrast`.

**Neue Tokens:** `--primary-text`, `--success-text`, `--warning-text`, `--info-text` und `--destructive-text`, als Klassen `text-primary-text` bis `text-destructive-text`. Sie sind der Ton als Schrift oder Icon auf neutralen Flächen und auf der getönten Fläche desselben Tons (`bg-success/10 text-success-text`). `--<ton>` bleibt die Füllfarbe für Flächen, Tönungen, Rahmen, Punkte und Balken, `--<ton>-foreground` die Schrift auf der gefüllten Fläche. Die Komponenten setzen die Füllfarbe nicht mehr als Schrift.

**Geänderte Werte im neutralen Theme:** `--muted-foreground` ist dunkler (hell) beziehungsweise heller (dunkel). `--primary`, `--destructive` und `--success` sind in Hell dunkler, damit weiße Schrift auf der gefüllten Fläche auch im Hover hält; in Dunkel ist `--primary` heller und `--destructive` dunkler. `--info-foreground` ist in Hell dunkel statt weiß. Das Demo-Theme ist entsprechend angepasst.

**Was ein App-Theme festlegen muss:** Ein Theme, das die Füllfarbe eines Tons überschreibt, setzt `--<ton>-foreground` und `--<ton>-text` mit, in `:root` und in `.dark`. `--<ton>-text` braucht 4,5 zu 1 auf jeder neutralen Fläche und auf deren Tönung mit bis zu 20 % der Füllfarbe, `--<ton>-foreground` 4,5 zu 1 auf der Füllfarbe und auf `bg-<ton>/90`, `--muted-foreground` 4,5 zu 1 auf jeder neutralen Fläche. Ohne eigene Werte gelten die blauen, grünen, gelben und roten Vorgaben des neutralen Themes.

**Umstellung einer Anwendung:** `text-primary`, `text-success`, `text-warning`, `text-info` und `text-destructive` an Schrift und Icons durch `text-<ton>-text` ersetzen. Abgeschwächte Schrift über Deckkraft (`text-muted-foreground/60`, `opacity-60` an Text) entfällt; die Stufe unter `--foreground` ist `--muted-foreground`.

**Geändertes Aussehen:** Die Initialen-Fläche von `Avatar` mit `tone="auto"` ist bei gelben und grünen Farbtönen dunkler, damit die weiße Schrift lesbar bleibt. Hinweis und Beschreibung in `FormField`, der Zusatz in `FormSection`, Gruppen-Labels der Seitenleiste, Tastenkürzel in Menüs, der Zähler in `Chip` und der Griff von `DragHandle` stehen in `--muted-foreground` beziehungsweise in voller Deckkraft. Punkte, Icons und Sparklines in einem Ton nutzen `--<ton>-text` und sind damit in Hell dunkler als die Füllfarbe. Codeblöcke in `MarkdownRenderer` und `MarkdownEditor` stehen in `--foreground`; in Hell war die Schrift dort hellgrau auf hellem Grund.

**Laden mit vorhandenen Zeilen:** `DataTable`, `RowList` und die Kartenansichten blenden die Zeilen beim Nachladen nicht mehr auf 60 % ab, weil die Schrift darin unter AA fiel. Die Zeilen behalten den vollen Kontrast und zeigen den Warte-Mauszeiger; `aria-busy` und die Statusmeldung für Screenreader sind unverändert.
