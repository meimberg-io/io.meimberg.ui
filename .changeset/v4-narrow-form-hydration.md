---
"@meimberg/ui": patch
---

Tabelle und Werkzeugleiste stehen auf schmalen Bildschirmen gleich in ihrer schmalen Form, und nach einem gescheiterten Speichern liegt der Fokus auf der fehlerhaften Zelle von `RecordRows`.

- `useIsMobile` kennt die Breite schon beim ersten Render im Client und fragt sie über dieselbe Media Query ab wie Tailwinds `max-md:` (`(width < 48rem)`). Auf dem Server und während der Hydration ist es `false`, danach hat es die Breite. Bisher renderte jede Komponente auf einem Telefon zuerst ihre breite Form und schaltete nach dem ersten Effekt um.
- `DataTable` und `Toolbar` rendern auf dem Server beide Formen; CSS zeigt die, die zur Breite passt. Nach der Hydration bleibt nur die gezeigte Form stehen, sie wird nicht neu montiert. Das HTML des Servers zeigt auf einem Telefon also gleich die Karten und die schmale Leiste.
- Fokussiert das Formular ein Feld in `RecordRows` (`positions.1.price`), etwa nach einem gescheiterten Speichern oder aus der Fehlerübersicht, gibt `RecordRows` den Fokus an die Zelle weiter, sonst an die Zeile. Bisher blieb er auf dem Rahmen der Tabelle. In der Kartenform schmaler Bildschirme bleibt er auf dem Rahmen.
