---
'@meimberg/ui': minor
---

`ListPage`: Der Einstieg (`intro`) steht jetzt über der Ansichtenleiste. Ansichten und Gruppierung stehen damit direkt über der Werkzeugleiste, zu der sie gehören.

`ContextTile` zeigt mit `imageUrl` das Logo eines Kontexts statt Farbe und Kürzel. `FieldOption.imageUrl` und `FieldReference.imageUrl` reichen es auf einem Feld mit `role: 'context'` überall durch, wo die Kachel steht: Zelle, Chip, Eigenschaft, Menü, Zeile, Gruppenkopf und das Fach des Auswahl-Knopfs.
