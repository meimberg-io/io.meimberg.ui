---
"@meimberg/ui": minor
---

Tabelle, Kartenraster, Werkzeugleiste und Liste mit Detail schließen die offenen Lücken aus dem Abgleich mit den Vorlagen.

**Gruppenkopf:** `groupActions` gibt es jetzt auch an `DataTable` und `CollectionTable`. Die Aktionen stehen in der Aktionsspalte des Gruppenkopfs, die erste mit `primary: true` als Symbolknopf, der Rest im Menü; eine gruppierte Tabelle mit ihnen hat die Aktionsspalte auch ohne Zeilenaktionen. `groupLabel`, `groupDescription`, `groupSummary` und `groupActions` bekommen an Tabelle, Zeilenliste und Kartenraster zusätzlich `label`, die Standardbeschriftung der Gruppe; eine eigene Beschriftung setzt damit einen Wochentag oder ein Icon davor, ohne den Wert neu zu formatieren. `DataTableGroupLabelContext` und `RowListGroupLabelContext` haben dafür das neue Pflichtfeld `label`: Wer einen solchen Kontext selbst baut, etwa in einem Test, ergänzt es.

**Neue Optionen am Feld:** `opensRow` macht jede Zelle zum Verweis auf ihre Zeile, wie den Titel, auch um eine eigene Zelle herum. `emphasis` hebt eine Spalte als getönte Spalte hervor, mit Kopf und Summen. `hideZero` an Zahlen-, Währungs-, Prozent- und Dauerfeldern zeigt eine 0 als leere Zelle, Summen behalten sie. `noValueGroup: 'first'` stellt die Gruppe ohne Wert an den Anfang, in Tabelle, Liste, Kartenraster und in `groupRows` und `orderRows`. `hideBesideDetail` lässt eine Spalte zurücktreten, solange in einer `ListDetailPage` ein Eintrag neben der Liste offen ist; ein Titelfeld bleibt.

**Kartenraster:** `tileTone` gibt einer Karte einen Ton als Leiste an ihrer Vorderkante, `groupTileWidth` den Karten einer Gruppe eine eigene Mindestbreite.

**Anzeige-Menü:** Ab zehn Feldern hat die Spaltenwahl eine Suche.

**Werkzeugleiste und Fuß:** Wird die Werkzeugleiste schmal, weichen zuerst die Beschriftungen der Aktionen; erst dann rücken angeheftete Filter hinter den Filter-Knopf. `showCount` an `Toolbar` und `countIn="toolbar"` an `ListPage` stellen die Trefferzahl vor die Suche, der Fuß lässt sie dann weg. `ListFooter` hat dafür `showCount` und entfällt, wenn ihm nichts zu zeigen bleibt.

**Liste mit Detail:** Ohne offenen Eintrag hat `ListDetailPage` keine Detailfläche mehr; die Liste nimmt die ganze Breite, der Hinweis „Einen Eintrag wählen" entfällt, und mit ihm das Label `nothingOpen` in `ListDetailPageLabels`.
