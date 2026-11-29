---
"@meimberg/ui": minor
---

Bausteine, Felder und Abschnitte aus dem Abgleich der Beispiele mit ihren Vorlagen fertig (Lücken 47, 51, 52 mit 92, 54, 55, 56, 79, 81, 82, 88, 89, 90).

**Einklappbarer Abschnitt (Lücke 47):** Neues Molecule `CollapsibleSection`: ein Abschnitt mit Titel, der seinen Inhalt auf- und zuklappt, für den Banner-Platz und freie Seiten. Der Titel ist ein Knopf in der Überschrift mit `aria-expanded`; geschlossen bleibt der Inhalt eingehängt und behält seinen Zustand. `open` mit `onOpenChange` oder `defaultOpen`, dazu `description`, `meta`, `headingLevel` und `framed`.

**Runde Checkbox mit Ton (Lücke 51):** `Checkbox` nimmt `shape` (`square` | `round`) und `tone`. Rand und Füllung stehen im Ton, ungewählt mit einer leichten Tönung, etwa der Erledigt-Schalter einer Aufgabe in der Farbe ihrer Priorität.

**Fortschritt (Lücken 52 und 92):** `PercentBar` steht mit `label` oder `aria-label` allein als Fortschrittsanzeige (`role="progressbar"`, Wert von 0 bis 100); `label` steht sichtbar über dem Balken, der Wert am Ende der Zeile. `size="sm"` zeichnet eine Linie von 2 px. In Zelle, Feld und Kachel bleibt der Balken passiv. Apps brauchen `@meimberg/ui/ui/progress` dafür nicht mehr.

**Kachel „Alle" (Lücke 54):** `KpiTile filter={{field}}` ohne `value` ist gedrückt, solange das Feld keinen Filter trägt, und entfernt beim Klick jede Bedingung auf dem Feld. `KpiTileFilter.value` ist dafür optional.

**Fünf Spalten (Lücke 55):** `Grid columns` nimmt 1 bis 6 (und 12), auch je Breakpoint, etwa `{base: 2, md: 3, xl: 5}`.

**Zweite Zeile an der Kachel (Lücke 56):** `SelectableTile description` ist eine gedämpfte zweite Zeile unter der Beschriftung; `TileGrid` reicht sie je Kachel weiter.

**Unsichtbare Beschriftung (Lücke 79):** `labelHidden` am Platz eines Felds (`FieldPlacement`, `RecordField`) blendet die Beschriftung aus; sie bleibt der zugängliche Name der Eingabe.

**Aktionen bleiben oben rechts (Lücke 81):** Im schmalen Abschnitt von `CollectionSection` brechen nur Titel und Unterzeile um, die Aktionen bleiben stehen.

**Wertung als Chip (Lücke 82):** Eine Punkte-Wertung zeigt im Chip ihre Punkte klein statt der Zahl; der Chip heißt etwa „Gewichtung: 3 von 5". `WeightDots` nimmt `size` (`sm` | `md`).

**Eine Schriftstufe für Feld-Auslöser (Lücke 88):** `DatePicker`, `MonthPicker`, `DateRangePicker` und `DateTimePicker` stehen in der Schriftstufe von `Select` und `TextField` (`body-sm`), auch mit `size="lg"`.

**Ein Label fürs Leeren (Lücke 89):** Das X einer Auswahl an einem Feld heißt wie die Aktion `clear` (`recordField.clear`, „Leeren"), im Chip wie im Feld, an Datum, Zeitpunkt, Monat und Zeitraum. `DateTimePickerLabels` hat dafür `clear`.

**Begleitwert bricht mit (Lücke 90):** Lesend sind Wert und `suffix` eine Zeile Text und brechen gemeinsam um; neben einem Balken steht der Begleitwert weiter daneben.

**Umstellung:** Nichts ist Pflicht. Wer `ui/progress` nutzt, kann auf `PercentBar` mit `label` oder `size="sm"` umstellen. Tests, die das X eines Datums im Chip als „Datum löschen" suchen, suchen es als „Leeren". Wer `DateTimePickerLabels` vollständig setzt, ergänzt `clear`.
