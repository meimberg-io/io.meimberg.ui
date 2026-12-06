---
'@meimberg/ui': patch
---

Gruppierte Zeilenlisten (`CollectionList`, `RowList`) stellen jede Gruppe auf eine eigene Karte mit getöntem Kopf und 16 px Abstand zur nächsten, statt alle Gruppen in einem Rahmen mit einem hellen Streifen dazwischen. Ungruppierte Listen behalten den einen Rahmen; die Virtualisierung rechnet Abstand und Kartenkante mit dem Gruppenkopf.
