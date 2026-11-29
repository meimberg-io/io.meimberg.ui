---
"@meimberg/ui": minor
---

Datum mit Uhrzeit, relative Zeitangaben und ein leeres Dauerfeld, das sich von null unterscheidet.

**Feldtyp `datetime`:** Der Wert ist ein Zeitpunkt in ISO 8601 (`2026-05-20T14:30:00Z`, auch mit Versatz). Er steht in der Anzeigezone: `timeZone` am Feld, sonst die Zeitzone des Benutzers aus `UiProviders timeZone`, sonst die der Laufzeit. Zelle, Chip und Suche zeigen Datum und Uhrzeit der Sprache („20.05.2026, 16:30"). Gefiltert wird mit den Operatoren eines Datums, mit Tagen und Voreinstellungen wie `@today` als ganzem Tag in der Anzeigezone; die Adresse trägt diese Bedingungen wie bei einem Datum. Sortiert wird nach dem Zeitpunkt selbst, gruppiert nach Tag, Woche, Monat oder Fälligkeit in der Anzeigezone (`groupBy`). `tone` und die Aktion `now` (der Zeitpunkt der laufenden Minute) gelten auch hier. Die Aufschlüsselung (`CollectionBreakdown`) zählt nach Tagen.

**`DateTimePicker`:** neues Atom aus Tagesauswahl und Uhrzeit nebeneinander, mit `timeZone`, `referenceDate`, `allowClear`, `footer`, `defaultTime` und `size`. Ein neuer Tag behält die Uhrzeit, eine neue Uhrzeit den Tag; jede Änderung meldet den ganzen Zeitpunkt in UTC. `FieldInput` nutzt es als Feld und als Chip, die Tabelle als Editor der Zelle, in dem Tab vom Tag zur Uhrzeit wechselt.

**Zeitzone des Benutzers:** `UiProviders` und `UiI18nProvider` nehmen `timeZone`, `useUiTimeZone()` liest sie. Die reinen Funktionen (`applyFilters`, `applySearch`, `groupRows`, `orderRows`, `formatFieldText`) nehmen sie als Option `timeZone`. Neu sind dazu `formatDateTimeValue`, `zonedDayOf`, `zonedTimeOf`, `zonedInstantOf` und `dayStartInstant`, mit denen ein Server die Tage einer Bedingung in Zeitpunkte umrechnet.

**`formatRelativeTime(date, {locale, now})`:** schreibt eine Zeit relativ zu `now` („vor 12 Minuten", „in 3 Tagen") mit `Intl.RelativeTimeFormat` in der größten Einheit, die die Spanne ganz füllt. Unter einer Minute heißt es „jetzt", ab 30 Tagen zählen Monate, ab 365 Tagen Jahre. `RecordHistory` nutzt dieselbe Funktion; bis der Verlauf im Browser steht, zeigt er wie bisher Datum und Uhrzeit.

**Leeres Dauerfeld:** `DurationField` zeigt ohne Wert den Platzhalter „h:mm" (bisher „0:00") gedämpft und linksbündig wie andere Eingaben, `TimeField` ebenso „hh:mm". Ein leeres Feld und der Wert `0:00` sehen damit verschieden aus.
