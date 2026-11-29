---
"@meimberg/ui": minor
---

Feinschliff an Seiten, Abschnitten und Aktionen aus dem Abgleich der Beispiele mit ihren Vorlagen (Lücken 57, 63, 64, 65, 67, 68, 73, 74, 77).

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
