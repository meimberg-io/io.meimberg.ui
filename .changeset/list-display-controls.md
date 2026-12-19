---
'@meimberg/ui': minor
---

ListPage und ListDetailPage: `viewTypeControl` zeigt die Ansichtsarten als Segmentgruppe über der Liste, mit Icons und Namen aus `viewTypes` (ab zwei). `sortOptions` bietet benannte Sortierungen wie „Neueste zuerst“ als Menü daneben, Feld und Richtung zusammen; solange es steht, setzt die Filterleiste für eine abweichende Sortierung keinen Chip. `displayMenu={false}` lässt das Anzeige-Menü weg, wenn diese Bedienelemente schon alles tragen, was die Liste an Anzeige bietet. FilterRow: Jeder Filter-Chip trägt das Feld seiner Bedingung als `data-field`, damit eine App ihre Chips nach Feld kennzeichnen kann, etwa in einer eigenen Farbe.

MetaRow und MetaItems: Ein Eintrag mit `id` trägt sie als `data-id`, damit eine App ihn kennzeichnen kann, etwa den Dokumenttyp einer Kachel in seiner Farbe.

Toolbar: Eine Liste ohne Ansichten und ohne Ort zum Speichern zeigt kein „Änderungen verwerfen“ mehr; es wiederholte nur „Alle entfernen“.

Toolbar, ListPage und ListDetailPage: Mit `searchOpen` steht die Suche von Anfang an als Feld statt hinter der Lupe, etwa wo die Suche der Haupteinstieg in eine Liste ist.
