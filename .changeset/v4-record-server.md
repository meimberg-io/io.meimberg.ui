---
"@meimberg/ui": minor
---

Datensatz und Formular auf dem Server und im Browser, aus dem Next-Starter heraus nachgeschärft.

**Verlauf ohne Hydration-Fehler:** `RecordHistory` rendert auf dem Server und beim ersten Render im Browser, was beide gleich rechnen: Datum und Uhrzeit statt relativer Zeiten, Tage und Zeiten in UTC, wenn `timeZone` fehlt, „Heute" und „Gestern" nur mit `now`. Steht der Verlauf, folgen relative Zeiten und die Zeitzone des Browsers. `now` und `timeZone` bleiben Vorgaben; mit beiden rendert schon der Server relativ.

**Antworten einer Server-Aktion:** `saveFailure(error, fallback)` gibt die Antwort zurück, die eine Server-Aktion so zurückgibt (`{ok: false, message}`, Typ `FormSaveFailure`), nicht mehr die normalisierte Form des Formulars. Der Typ `NormalizedSaveResult` ist nicht mehr öffentlich.

**Reihenfolge auf dem Server:** `orderRows(rows, fields, state, {locale, today, weekStartsOn, me})` unter `@meimberg/ui/collection` gibt die Zeilen in der Reihenfolge, die die Liste zeigt: Filter mit `@me` und Datums-Kürzeln, Suche, Sortierung, Gruppe nach Gruppe in der Richtung der Sortierung, die Gruppe ohne Wert zuletzt. `useCollection` und `ListDetailPage` ordnen mit denselben Funktionen. Zusammen mit `recordPaging` blättert die Datensatzseite durch die Liste, aus der sie geöffnet wurde.

**Zeilen als Verweise:** `rowHref` an `DataTable`, `CollectionTable`, `RowList`, `CollectionList`, `CollectionTiles`, `ListPage` und `ListDetailPage` macht die Hauptzelle einer Tabellenzeile oder den ganzen Eintrag einer Liste oder Kachel zu einem echten `<a>` über `linkComponent`. Ein Klick und Eingabe folgen dem Verweis, Cmd- oder Strg-Klick, Umschalt-Klick und die mittlere Taste öffnen ihn wie jeden Verweis. Ist zusätzlich `onRowOpen` gesetzt, nimmt es den einfachen Klick und Eingabe; so öffnet eine Liste mit Detail das Detail und ein neuer Tab den Datensatz.

**Startwerte:** `formValuesOf` ist nach den Feldern typisiert (`FormValues<Row>`), `emptyFieldValue` nach dem Feldtyp (`EmptyFieldValue`); die Werte passen ohne Umwandlung zu den Werten eines Schemas. Mit `record` übernimmt `useRecordForm` auch beim Start jeden Namen aus `defaultValues` ohne Felddefinition aus dem Datensatz, etwa Kind-Zeilen mit `defaultValues: {positions: []}`, wie nach einem Speichern.

**Heute im Formular:** `useRecordForm({today})` setzt den Tag, den Datums-, Monats- und Zeitraumauswahl als heute lesen und den `now` an einem Datum oder Monat setzt. `RecordField`, `FieldInput` (`today`), Datensatzseite, Formularseite, Dialog und Detail lesen ihn aus dem Formular.

**Felder:**

- Eine Auswahl mit abhängigem Feld meldet nach dem Leeren keinen Wert `''` mehr als Wahl des Benutzers: Der Hinweis „Geleert, weil …" erscheint, und das Formular hält `null`, im ausdrücklichen Formular, im Dialog und je Feld.
- `layout: 'inline'` stellt die Beschriftung unter 28rem Feldbreite über die Eingabe (Container Query, `R-26`).
- Eine leere Auswahl in `FieldInput` zeigt „Wählen…" (`recordField.choose`, englisch „Choose…"); eine Option mit `tone` einen Punkt in diesem Ton.
- Mit `create` angelegte Schlagwörter behält das Formular je Feld; eine neu erscheinende Eingabe und der Wert als Text nennen sie weiter.
- Im Chip-Format werden die Aktionen am Rand nicht mehr verworfen: `clear` ist das Leeren der Auswahl selbst (Datum, Monat, Zeitraum, Auswahl, Person, Verweis), die übrigen stehen im Fuß des Popovers, bei Auswahl und Schalter neben dem Chip. `DatePicker`, `MonthPicker`, `DateRangePicker` und `Combobox` nehmen dafür `footer`, `Combobox` dazu `onClear`.
- `DatePicker`, `MonthPicker` und `DateRangePicker` haben als Feld die Fläche von `Select` und `TextField`; der gewählte Wert einer `Combobox` füllt den Auslöser, der Pfeil steht am rechten Rand. Ein `placeholder` an `Select` geht `clearLabel` vor.

**Getting Started und CI:** Der Abschnitt Dependencies nennt `react-hook-form` als Pflicht-Peer und `zod` und `@hookform/resolvers` als optionale. CI prüft im Next-Starter nach `check:hydration` auch `check:record`.
