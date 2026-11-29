---
"@meimberg/ui": minor
---

Formulare und Felder schließen weitere Lücken aus der Umstellung einer Anwendung auf die Bibliothek (Lücken 141 bis 146).

**Titel als Feld im Seitenkopf (Lücke 141):** `PageHeader` und `Page` nehmen `titleField`: Der Titel ist dann dieses Feld des umgebenden `Form` und wird an Ort und Stelle bearbeitet wie an `RecordPage`, mit seinem Fehler unter dem Titel und seinem Speicherzustand daneben. Ob er bearbeitbar ist, sagt `editable` der Definition; außerhalb eines `Form` wirft der Kopf.

**Geladene Optionen (Lücke 142):** `loadOptionsFor` lädt sofort, solange das Feld einen Wert hält, den keine bekannte Option nennt; ein gespeicherter Wert liest so schon vor dem Öffnen mit seiner Beschriftung, auch in der ruhigen Darstellung und in `RecordValue`. Formular, Eingabe und Chip teilen sich eine Ladung je Kontext. `form.optionsOf(name)` gibt die Optionen eines Felds für die aktuellen Werte als `{options, status}` mit allen eigenen Eigenschaften der Anwendung, `form.loadOptions(name)` lädt sie ohne geöffnete Eingabe. Neue Typen `FieldOptionsState` und `FieldOptionsStatus`.

**Abhängigkeit von mehreren Feldern (Lücke 143):** `dependsOn` nimmt eine Liste von Feldern. Das Feld ist gesperrt, bis jedes einen Wert hat, und der Hinweis nennt die fehlenden („Zuerst Konto und Bereich wählen"). `optionsFor`, `loadOptionsFor`, `loadOptions` und `isValidFor` bekommen die Werte aller im Kontext, geladene Optionen gelten je Kombination, und ein Wechsel jedes dieser Felder prüft und leert den Wert. Im Filter wartet das Feld auf alle und entfällt, wenn sich eine ihrer Bedingungen ändert. Neu sind `dependencyIdsOf` und `lockingDependencies`.

**Leertext eines Felds (Lücke 144):** `placeholder` an der Felddefinition, fest oder aus dem Datensatz abgeleitet, ist Platzhalter der Eingabe und das, was ein leerer Wert im Formular liest; ein leerer bearbeitbarer Titel zeigt ihn statt der Feldbeschriftung. Der `placeholder` eines Platzes gewinnt.

**Grund gesperrter Chips (Lücke 145):** Ein gesperrter Chip zeigt seinen Grund als Tooltip, auch über die Tastatur. In einer Chip-Reihe steht jeder Grund einmal unter der Reihe, gleich wie viele Chips er sperrt, und beschreibt jeden dieser Chips (`aria-describedby`).

**Avatar am Dateifeld (Lücke 146):** `removable: false` am Dateifeld und an `FileField` bietet kein Entfernen. `avatarName` zeigt mit `preview: 'avatar'` die Initialen eines Namens, solange es kein Bild gibt. Mit `preview` gilt eine Datei mit Adresse und ohne Typ als Bild.
