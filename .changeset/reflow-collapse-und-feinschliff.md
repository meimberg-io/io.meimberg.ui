---
'@meimberg/ui': minor
---

Bewegung, Teil 2:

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
