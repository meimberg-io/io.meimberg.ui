---
"@meimberg/ui": minor
---

Flächen und Schatten nach einem Konzept statt einzelner Grauwerte.

- Flächenleiter: Die Rollen zeigen auf vier Stufen (`--surface-0` Grund, `--surface-1` Karte, `--surface-2` eingelassen, `--surface-3` kräftig). `--background`, `--muted`, `--secondary`, `--accent` und die Seitenleiste haben keinen eigenen Grauwert mehr.
- Die Flächen sind warm-neutral (hell Farbton 36, dunkel 30), Text bleibt kühl. Der Seitengrund ist dunkler (93,5 %), Karten bleiben weiß.
- Kartenkopf: Neue Rolle `surface-card-head`, Stufe `--surface-2` mit Haarlinie, gleich wie der Kartenfuß (`surface-secondary`). Sektionen, Formularseiten, Historie und Sammlungen tragen sie.
- Neues Token `--elev-section` für Karten auf dem Grund: ein kurzer, weicher Schatten. Die Kante ist ein Haarstrich von 6 % (dunkel 7 %), der auf dem Grund liegt, damit am Kopf kein heller Saum entsteht. `--elev-card` bleibt für kleine erhabene Elemente.
- Der Kopf eines `FormDialog` ist flach (`surface-hero`); die Tönung (`surface-hero-tinted`) liegt als Fläche darüber statt als Verlauf. `--role-secondary-fill` entfällt.
- Listen, Tabellen, Kacheln und die Werkzeugleiste in einer gerahmten `CollectionSection` und Listen und Tabellen in einem `Dashlet` tragen keinen eigenen Schatten mehr, damit keine Karte in einer Karte schwebt.
