---
'@meimberg/ui': patch
---

Klickbare Karten und Kacheln reagieren beim Überfahren mit einem hauchdünnen Schleier im Ton des Seitengrunds (10 %, sofort, ohne Übergang) statt mit kräftigerem Rand, Schatten oder Anheben. Die Rolle `hover-card` (neues Token `--role-hover-veil`, im dunklen Thema ein Hauch Aufhellung) gilt für `Card interactive`, `KpiTile` mit `href` oder `filter`, die Kacheln und Fließ-Einträge von `CollectionTiles` und `SelectableTile`. Rand und Schatten bleiben ruhig; gewählte und getönte Flächen behalten ihren Ton unter dem Schleier.
