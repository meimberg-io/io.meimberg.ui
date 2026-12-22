---
'@meimberg/ui': minor
---

Das Detail neben der Liste öffnet ohne Ruckeln und ohne Wartezeit:

- **Nur das Detail bewegt sich:** Der Detailbereich von `ListDetailPage` animiert nicht mehr seine Breite; dabei wurde in jedem Bild das Layout der ganzen Seite neu berechnet. Das Layout ändert sich jetzt einmal, das Detail fährt per Transform herein, die Liste nimmt ihre Spalten sofort ein. Beim Schließen fährt das Detail hinaus, erst dann ändert sich das Layout; bis dahin gilt die Liste als „neben dem Detail“ (`besideOpen`). Das Gleiten der Kacheln an neue Plätze entfällt.
- **Kein Server-Durchlauf beim Öffnen:** `useUrlDetail` schreibt die Adresse über die History des Browsers, die Next in seinen Router übernimmt. Bisher war jedes Öffnen eine Navigation, bei der die Seite auf dem Server neu gerendert und an den Client geschickt wurde. Nur solange eine Änderung der Sammlung noch unterwegs ist, geht es weiter über den Router.
- **Kacheln halten ihre Breite ohne eigene Mechanik:** Die Liste meldet, wie breit ihre Kacheln ohne Detail sind, und zwar nur, wenn sich ihre Breite ändert. Der Detailbereich nimmt die Breite, die der Liste ganze Spalten lässt, damit behalten die Kacheln ihre Breite von selbst. Entfallen ist `CollectionTiles tileWidth`, das erst seit 9.4.0 bestand.
- **`Grid stretch={false}`** verteilt die Spalten nicht mehr über die Zeile, sie stehen am Zeilenanfang. So rückt keine Kachel, solange sich die Breite ändert.
