---
"@meimberg/ui": minor
---

Die Liste schließt die Befunde ihrer Durchsicht: Darstellung, Layout, Bedienung und Zugänglichkeit.

**Behoben, Absturz:** Die Auswahlleiste und jede andere Leiste, die Einträge hinter ein Menü schiebt, konnte bei bestimmten Breiten in eine Endlosschleife geraten („Maximum update depth exceeded"), etwa die `ListPage` mit Sammelaktionen bei 426 bis 432 px nach dem Ankreuzen einer Zeile. Der Abstand zwischen den Einträgen wird jetzt von einem Element gelesen, das immer da ist (`data-overflow-list`).

**Werkzeugleiste:** Eine Chip-Gruppe, die breiter als eine Zeile ist, bricht zwischen ihren Chips um und nimmt ganze Zeilen ein; die Einträge danach beginnen in der Zeile darunter und werden weiter gemessen. Bisher verschwanden dann alle angehefteten Filter. Der Knopf des Filter-Menüs steht mit Anzeige, Suche und Aktionen in der ersten Zeile. Der Schalter der Seitenleiste einer `ListPage` steht am Ende der Aktionen der Werkzeugleiste (Symbolknopf mit dem Titel als Namen und `aria-pressed`); die geschlossene Seitenleiste nimmt ab `md` keine eigene Spalte mehr ein.

**Ja/Nein als Chips:** Ein Ja/Nein-Feld mit `filterAs: 'chips'` zeigt zwei Chips, die einander ausschließen, beschriftet mit `labels.true`/`labels.false` des Feldes oder „Ja"/„Nein" der Sprache, mit der Beschriftung des Feldes davor und als Name der Gruppe. Eine Bedingung `is false` zeigt den Nein-Chip gedrückt; jeder Chip hat seine Zahl.

**Filterzeile:** Sie wiederholt keine Bedingung, die ein sichtbarer angehefteter Filter der Werkzeugleiste schon zeigt; was hinter den Filter-Knopf gerückt ist oder von Chips nicht dargestellt werden kann, bleibt. Die Sortierung erscheint nur, wenn sie von der der Ansicht abweicht, und ihr Kreuz führt zur Sortierung der Ansicht zurück.

**Höhe:** Der Inhalt einer füllenden `ListPage` ist mindestens 320 px hoch. In einem niedrigeren Fenster behält er diese Höhe, die Seite wächst und der Hauptbereich scrollt (`data-too-low`).

**Tabelle:** Die fokussierte Zeile bleibt im DOM, wenn das Mausrad sie aus dem Fenster scrollt, und behält den Fokus; ebenso der fokussierte Eintrag der Zeilenliste. Zahlen, Summen und Gruppensummen schneiden mit Auslassungspunkten ab statt mitten in der Zahl, und eine Spalte mit Summen ist nie schmaler als ihre breiteste Summe der Seite (gemessen in der Schrift der Summe). Der Fokusring einer Zeile läuft über angeheftete Spalten. Der Pfeil der Sortierung steht neben der Beschriftung im Innenabstand der Zelle, die Beschriftung behält ihre Breite. Eine Spalte, die nicht sortiert, aber eine Beschreibung oder Kurzbeschriftung hat, ist per Tastatur und Tippen erreichbar und zeigt ihren Tooltip. Bei grobem Zeiger klappt ein Tipp auf den ganzen Gruppenkopf die Gruppe auf und zu. Die Knöpfe der Zeilenaktionen folgen der Dichte (32 oder 26 px, neues Token `--density-row-control`); eine kompakte Zeile mit Aktionen ist 32 px hoch.

**Auswahlleiste:** `returnFocus` an `BulkActionBar` gibt den Fokus weiter, wenn die Leiste mit dem Fokus darin verschwindet; die `ListPage` gibt ihn der aktiven Zeile, sonst dem Inhalt.

**KPI-Kachel:** Die Beschriftung bricht in eine zweite Zeile um, bevor sie abschneidet; die Sparkline gibt zuerst Breite ab (bis 40 px) und entfällt in einer Kachel, deren Inhalt schmaler als 8rem ist.

**Geändert:** `ListAside` hat `open`, `onOpenChange` und `toggle` (`always` oder `narrow`). Der Inhaltsbereich der `ListPage` ist ein Fokusziel (`tabIndex={-1}`), kein Tab-Stopp. Ein Ja/Nein-Feld mit Chips zählt unter den Schlüsseln `true` und `false`.
