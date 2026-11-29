---
"@meimberg/ui": minor
---

Datensatz und Formular: ein Formularzustand für beide Speicherweisen, Eingaben aus Felddefinitionen und die Seitentypen Datensatzseite, Formularseite und Liste mit Detail.

**Formularzustand:** `useRecordForm` bindet react-hook-form an Felder, ein Standard Schema (zod 3.25 und zod 4) und eine Speicherweise: je Feld (`{mode: 'field', saveField, saveRow?}`) oder ausdrücklich (`{mode: 'explicit', submit}`). Speichern antwortet mit Daten (`FormSaveResult`: `{ok: true, record?}` oder `{ok: false, message?, formErrors?, fieldErrors?}`), damit eine Server-Aktion von Next ihre Meldungen auch im Produktivbetrieb liefert. Dazu die Typen `RecordForm`, `RecordSave`, `FieldSave`, `ExplicitSave`, `ExplicitSaveContext`, `FieldChange`, `FieldSaveStatus`, `RecordRowChange`, `RecordSaveMode`, `UseRecordFormOptions`, `UseRecordForm`.

**Formular:** `Form` (das `<form>` mit Kontext, Abfrage beim Verlassen und Cmd+S), `FormField` mit `name` (Fehler aus Schema und Server, eine Funktion als Kind bekommt die Bindung `FormFieldBinding`), `FormErrorSummary`, `SaveBar`, `useLeaveGuard` und `requestLeave`.

**Eingaben:** `FieldInput` wählt die Eingabe nach Feldtyp, auch als Chip (`appearance="chip"`); `FieldActions` rendert die Aktionen am Feldrand. Neu sind `FileField`, `TagInput` und `RichTextField`; `RichTextField` lädt TipTap und steht deshalb nur unter `@meimberg/ui/molecules/rich-text-field`, `FieldInput` lädt es nach. `markdown-editor` nimmt dafür `toolbar` (`full` oder `basic`), `minRows`, `autoFocus`, `id`, `aria-label`, `aria-labelledby`, `aria-describedby` und `invalid`.

**Felder:** neue Feldtypen `richText` (Markdown) und `files` (`FieldFile[]`, Hochladen über `upload` an der Definition, dazu `accept`, `maxSize`, `multiple`). `multiSelect` nimmt `create` für neue Werte und `input: 'tags' | 'list'`. Abhängige Felder: `optionsFor(context)` an Auswahlen, `isValidFor` an jedem Feld, `loadOptions` bekommt den Wert des anderen Felds. In der Tabelle steht `richText` als Klartext, `files` als Anzahl und Name.

**Felder am Datensatz:** `RecordField`, `RecordFields` (untereinander, Beschriftung daneben oder als Eigenschaftenzeile aus Chips), `RecordFieldScope`, die Platzierung `FieldPlacement` mit `actions` (höchstens zwei, mitgeliefert `'clear'` und `'now'`) und `menuActions`, `FieldAction`, `FieldEntry`.

**Kind-Zeilen, Aktionen mit Eingabe, Verlauf:** `RecordRows` (Zeilen am Feld des Formulars mit Summen, in beiden Speicherweisen). `Action.input` mit `actionInput`; `ActionInputDialog`, `ActionInputForm` und `ActionInputHostProvider`, `Page` stellt den Ort für alle Aktionen darin. `RecordHistory` mit Tagen, Filter, Eingabe einer Mitteilung und Nachladen.

**Seitentypen:** `RecordPage` (`ST-03`) mit allen Zonen, Tabs ab acht Abschnitten, Blättern mit J und K und beiden Speicherweisen. `FormPage` (`ST-04`). `FormDialog` nimmt `form` und `secondaryActions`. `ListDetailPage` (`ST-02`) mit `DetailPanel`, `useListDetail` und `ListDetailProvider`.

**Reine Funktionen**, auch unter `@meimberg/ui/collection` für Server-Aktionen: `validateSchema`, `formErrorsFromIssues`, `formErrorsFor`, `nestFieldErrors`, `normalizeSaveResult`, `saveFailure`, `orderFormErrors`, `formValuesOf`, `emptyFieldValue`, `resolveDependentChange`, `isFieldLocked`, `fieldOptionsFor`, `fieldActionPresetValue`, `resolveFieldEntries`, `actionInput`, `recordSectionLayout`, `sectionOfField`, `recordPaging`, `idAfter`, `historyDays`, mit den Typen `StandardSchema`, `FormErrors`, `FormSaveResult`, `RecordSection`, `RecordPaging`, `RecordBack`, `RecordHistoryEntry` und weiteren.

**Next.js:** `@meimberg/ui/next` exportiert `useGuardedRouter` (fragt vor `push`, `replace`, `back` und `forward`) und `useUrlDetail` (der geöffnete Eintrag einer `ListDetailPage` als `?open=`).

**Geändertes Verhalten:**

- `Button` hat ohne Angabe `type="button"` und sendet kein umgebendes Formular mehr ab. Ein `Button`, der ein Formular absendet, braucht `type="submit"`.
- `FormDialog` gibt den Fokus beim Schließen dem Element zurück, das ihn beim Öffnen hatte, auch ohne Radix-Auslöser.
- `ActionInputDialog` fragt beim Schließen nach, wenn er Eingaben hält.
- Der Rahmen von `markdown-editor` zeigt einen Fokusring, solange der Schreibbereich den Fokus hat, und mit `invalid` den Fehlerzustand.
- Jede Eingabe mit `invalid` zeigt Rahmen und Fokusring in der Fehlerfarbe.
- Beim Verlassen ungespeicherter Änderungen fragen `beforeunload`, Klicks auf Verweise derselben Herkunft und `useGuardedRouter`. Die Zurück-Taste des Browsers innerhalb der Anwendung fragt nicht.
