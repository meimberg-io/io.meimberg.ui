---
validity: living
---

# Migration von v3 auf v4

## Was die Lint-Regeln in Pulse melden

Stand 28.11.2026, gelaufen gegen Pulse im Commit `69719b45` mit `@meimberg/ui` 3.2.0. Die Regeln liefen lesend über alle 644 `.ts`- und `.tsx`-Dateien unter `io.meimberg.pulse/app/src`, mit einer ESLint-Konfiguration außerhalb beider Repositories. Pfade in den Tabellen sind relativ zu `app/src/app/(app)/`, sofern sie nicht mit `components/` beginnen; dann sind sie relativ zu `app/src/`. Die Zahl in Klammern ist die Zahl der Befunde in der Datei.

| Regel | Befunde | Dateien |
| --- | --- | --- |
| `meimberg/no-free-list-slots` | 17 in 8 Dateien | `garden/clusters/[id]/components/MembersToolbar.tsx` (5), `tags/tags-view.tsx` (4), `inbox/inbox-view.tsx` (2), `buckets/[id]/_components/BucketInboxView.tsx` (2), `todo/components/FilterBar.tsx` (1), `garden/components/GardenFilterBar.tsx` (1), `missions/components/MissionsFiltersBar.tsx` (1), `signals/components/FilterBar.tsx` (1) |
| `meimberg/intro-is-passive` | 9 in 4 Dateien | `todo/todo-view.tsx` (5), `inbox/inbox-view.tsx` (2), `buckets/[id]/_components/BucketTaskView.tsx` (1), `buckets/[id]/_components/BucketInboxView.tsx` (1) |
| `meimberg/collection-needs-list` | 1 in 1 Datei | `settings/routing-jobs/routing-jobs-view.tsx` (1) |
| `meimberg/toolbar-only-in-list` | 0 | keine |
| `meimberg/no-raw-number-format` | 2 in 1 Datei | `components/molecules/AttachmentsSection.tsx` (2) |
| `meimberg/no-raw-motion` | 10 in 7 Dateien | `garden/components/UnifiedItemCard.tsx` (2), `todo/components/ShortcutTabs.tsx` (2), `components/atoms/PrioCheck.tsx` (2), `inbox/components/InboxStatsBar.tsx` (1), `missions/components/MissionCard.tsx` (1), `todo/components/ContextCardsStrip.tsx` (1), `components/atoms/TagSelector.tsx` (1) |

`toolbar-only-in-list` hat keinen Befund: Die sechs Zonen des Listen-Templates (`Toolbar`, `FilterMenu`, `FilterControl`, `DisplayMenu`, `ViewTabs`, `FilterRow`) gibt es in v3 noch nicht. `Select variant="pill"` meldet die Regel nicht, weil die Pill auch ein Feld ist, das in Dialogen und im Kopf eines Datensatzes einen Wert bearbeitet.

Der Befund von `collection-needs-list` steht nicht im Abgleich: Die Routing-Jobs zeigen eine `DataTable` in einer `Page`. Von den fünf Bausteinen, die die Regel kennt, gibt es in v3 nur `DataTable`.

Die beiden Befunde von `no-raw-number-format` formatieren eine Dateigröße in KB und MB.

Die folgende Tabelle geht die Abweichungen aus dem [Abgleich](patterns/2026-11-27_abgleich-pulse-linear-twenty-attio.md) durch. Der Befund zu `R-02` nennt drei Seiten und steht deshalb in drei Zeilen.

| Befund aus dem Abgleich | Gemeldet durch | Anmerkung |
| --- | --- | --- |
| `R-06`: Die Kontext-Kacheln über der Todo-Liste setzen denselben Filter wie das Dropdown in der Leiste (`todo/todo-view.tsx`, `ContextCardsStrip`). | `intro-is-passive` | `todo/todo-view.tsx`, Zeile 362: `ContextCardsStrip` mit `onChange` im `intro`. Dieselbe Regel meldet dort zwei `Chip` mit `onRemove` (Zeilen 336 und 347), die den Filter nach Mission und Objective im Einstieg zeigen. |
| `R-06`: Die Kacheln der Inbox filtern nach Medientyp (`inbox/components/InboxStatsBar.tsx`). | `intro-is-passive` | Gemeldet an der Verwendung, `inbox/inbox-view.tsx`, Zeile 225: `InboxStatsBar` mit `onSelect`. In der Datei des Bausteins meldet nur `no-raw-motion`; das betrifft den Befund nicht. |
| `R-06`: Die Kennzahlen über der Missions-Liste filtern mit eigenem Zustand (am Screenshot gesehen). | Nicht gemeldet | Im Quelltext gibt es nichts zu melden: Die vier `KpiTile` im `intro` von `missions/missions-view.tsx` haben keine Prop mit `on` und keinen Klick. Die Kachel „Aktiv" ist über `variant` hervorgehoben, nicht gewählt. |
| `R-04`: Der Status-Filter erscheint erst, wenn eine Stage gewählt ist (`garden/components/GardenFilterBar.tsx`). | `no-free-list-slots` | Zeile 49: Rückgabetyp des Helfers, ein `Pick` über `ListPageProps` mit den Slots `filters` und `search`. Gemeldet ist die Bauweise, nicht die Bedingung vor dem zweiten Filter. |
| `R-08`: Die Tabs „Aktuell, Heute, Warten, Alle" sind eine eigene Komponente (`todo/components/ShortcutTabs.tsx`). | `intro-is-passive` | Gemeldet an der Verwendung, `todo/todo-view.tsx`, Zeile 370: `ShortcutTabs` mit `onChange`. In der Datei des Bausteins meldet nur `no-raw-motion`. |
| `R-09`: Der Gruppierungs-Umschalter ist zweimal von Hand entwickelt und steht im Einstieg (`todo/components/GroupingToolbar.tsx`, `inbox/components/InboxGroupingToolbar.tsx`). | `intro-is-passive` | Gemeldet an der Verwendung: `todo/todo-view.tsx`, Zeile 376, und `inbox/inbox-view.tsx`, Zeile 233. Dazu zwei Stellen, die der Abgleich nicht nennt: `buckets/[id]/_components/BucketTaskView.tsx`, Zeile 129, und `BucketInboxView.tsx`, Zeile 137. Dass es zwei Bausteine für dieselbe Aufgabe sind, sieht keine Regel. |
| `R-09`: Die Sortierung steht im Filter-Slot (`garden/clusters/[id]/components/MembersToolbar.tsx`, `tags/tags-view.tsx`). | `no-free-list-slots` | `MembersToolbar.tsx`: Import von `FilterBar` (Zeile 7) und die Slots `filters`, `view`, `search`, `actions` (Zeilen 48, 65, 77, 80). `tags-view.tsx`: die Slots `filters`, `view`, `search`, `filterActions` (Zeilen 92 bis 95). Gemeldet ist der Slot, nicht dass sein Inhalt eine Sortierung ist. |
| `R-03`: Die Todo-Leiste hat drei Gruppen mit Trennlinien; Beschriftungen fallen weg, Chips schrumpfen zu Icons (`todo/components/FilterBar.tsx`). | `no-free-list-slots` | Zeile 95: Rückgabetyp des Helfers, ein `Pick` über `ListPageProps` mit den Slots `filters`, `search`, `filterTint`, `filterBelow`. Gemeldet ist die Datei, nicht der Überlauf. |
| `R-02`: Eigene Filterzeile ohne `ListPage` bei den Mails (`inbox/mails/mails-view.tsx`). | Nicht gemeldet | Siehe unten. |
| `R-02`: Eigene Filterzeile ohne `ListPage` in den Bucket-Einstellungen (`settings/buckets/buckets-view.tsx`). | Nicht gemeldet | Siehe unten. |
| `R-02`: Eigene Filterzeile ohne `ListPage` in den Evolution-Einstellungen (`settings/evolution/evolution-view.tsx`). | Nicht gemeldet | Siehe unten. |
| `R-30`: Ein eigener Filter-Chip mit Zähler steht neben dem `Chip` der Bibliothek (`todo/components/PrioFilterChip.tsx`). | Nicht gemeldet | Siehe unten. Die Datei, die ihn verwendet, ist über `no-free-list-slots` gemeldet. |

## Was keine Regel erkennt

- **Filterzeile der Mails** (`inbox/mails/mails-view.tsx`, `R-02`): Die Zeile besteht aus einem `div` und der eigenen Hülle `FilterSelect` um ein `Select` in der Feld-Variante. Die Zeilen darunter sind ein eigener Baustein der Anwendung. Es kommt weder ein Filter-Bauteil der Bibliothek noch ein Sammlungs-Baustein vor, an dem eine Regel ansetzen könnte.
- **Filterzeile der Bucket-Einstellungen** (`settings/buckets/buckets-view.tsx`, `R-02`): Ein `TextField` als Suche, das eigene `ContextDropdown` und ein `Select variant="pill"` für den Bucket-Typ in einem `div`. Die Pill ist ein erlaubter Baustein, die übrigen Teile sind Formularfelder oder eigene Bausteine. Die Zeilen darunter sind eigene Bausteine der Anwendung.
- **Filterzeile der Evolution-Einstellungen** (`settings/evolution/evolution-view.tsx`, `R-02`): Zwei `Select` in der Feld-Variante und ein `Input` aus `@meimberg/ui/ui/input` in einem `div`. Der Inhalt darunter ist kein Sammlungs-Baustein der Bibliothek.
- **Von Hand gebaute Filterzeilen allgemein:** Eine Filterzeile aus `Select` in der Feld-Variante oder als Pill ist für den Linter unsichtbar; sie wird bei der Migration im Review gefunden.
- **`PrioFilterChip`** (`todo/components/PrioFilterChip.tsx`, `R-30`): Ein `button` mit eigener CSS-Klasse, ohne Baustein der Bibliothek. Die Regeln kennen nur Bausteine, die aus `@meimberg/ui` importiert sind.
- **Missions-Kennzahlen** (`R-06`): Die Kacheln haben im Quelltext keinen Klick. Der Befund aus dem Screenshot ist im Code nicht bestätigt, es gibt nichts zu erkennen.
- **Verwendung der Slot-Helfer:** Fünf Seiten reichen die Slots als Spread eines importierten Helfers an `ListPage`: `todo/todo-view.tsx` (Zeile 398), `buckets/[id]/_components/BucketTaskView.tsx` (140), `missions/missions-view.tsx` (185), `garden/garden-view.tsx` (230), `signals/signals-view.tsx` (324). Die Regel liest eine Datei und sieht die Schlüssel des Helfers dort nicht. Gemeldet ist jeweils der Rückgabetyp in der Datei des Helfers. `missions-view.tsx`, `garden-view.tsx` und `signals-view.tsx` haben deshalb selbst keinen Befund.
- **Dateien der Bausteine:** `intro-is-passive` meldet die Stelle, an der ein Baustein mit Handler im `intro` steht. In `ContextCardsStrip.tsx`, `InboxStatsBar.tsx`, `ShortcutTabs.tsx`, `GroupingToolbar.tsx` und `InboxGroupingToolbar.tsx` selbst meldet sie nichts.
- **Inhalt eines Befunds:** Die abhängige Sichtbarkeit (`R-04`), der Überlauf der Leiste (`R-03`) und die Sortierung im Filter-Slot (`R-09`) sind nur als Bauweise gemeldet. Was im Slot steht, wertet keine Regel aus.
- **Zahlen über `toLocaleString`:** `no-raw-number-format` meldet `toLocaleString` nie, weil sich eine Zahl ohne Typinformation nicht von einem Datum unterscheiden lässt. In Pulse entgeht ihr dadurch nichts: Die drei Aufrufe in `.tsx`-Dateien formatieren ein Datum.

## Datensatz und Formular ab `v4.0.0-next.2`

Was `S-04` für Pulse ändert. Die Bausteine beschreibt das README im Abschnitt „Datensatz und Formular", die Entscheidungen dazu stehen im Konzept unter „S-04 Vertrag". Die gesteuerte Nutzung von `FormDialog` und `FormField` bleibt gültig; jede Maske kann einzeln umziehen.

### Geändertes Verhalten

| Änderung | Betrifft in Pulse | Umstellung |
| --- | --- | --- |
| `Button` hat ohne Angabe `type="button"` und sendet ein umgebendes Formular nicht mehr ab. | Jeden `Button` ohne `type`, der in einem `<form>` absendet. | `type="submit"` setzen; `SaveButton` setzt es selbst. Keine Lint-Regel meldet die Stellen, sie werden über die Suche nach `<form>` gefunden. |
| `FormDialog` gibt den Fokus beim Schließen dem Element zurück, das ihn beim Öffnen hatte, auch ohne Radix-Auslöser. | Dialoge, die nach dem Schließen selbst einen Fokus setzen. | Eigenes Zurücksetzen auf den Auslöser streichen. Soll der Fokus woanders hin, etwa auf einen neuen Eintrag, prüft ein Test, dass er dort ankommt. |
| `ActionInputDialog` fragt beim Schließen nach, wenn er Eingaben hält. | Noch nichts; der Dialog kommt erst mit Aktionen mit Eingabe (`R-18`). | Ein Test, der den Dialog mit Eingaben schließt, bestätigt die Abfrage. |
| Jede Eingabe mit `invalid` zeigt Rahmen und Fokusring in der Fehlerfarbe; `markdown-editor` zeigt einen Fokusring. | Masken mit Feldfehlern und mit dem Editor. | Sichtprüfung. |
| Ein Menüeintrag mit Kürzel trägt das Kürzel nicht mehr im Namen, `aria-keyshortcuts` nennt es. | Tests, die einen Eintrag über Beschriftung samt Kürzel suchen. | Nur die Beschriftung suchen. |
| `KpiTile` mit `tone` färbt auch den Wert. | Kacheln mit `tone`. | Sichtprüfung. |

### Peers

`react-hook-form` ist Pflicht-Peer, `zod` (3.25 oder 4) und `@hookform/resolvers` sind optional. Die Bibliothek prüft über Standard Schema und importiert zod nicht; `@hookform/resolvers` braucht nur, wer `resolver` statt `schema` übergibt. Pulse hat alle drei in passenden Versionen, siehe „Brüche" im Konzept.

### Formulare umstellen

Ein Formular in v3 hält Werte, Fehler und den Zustand des Speicherns selbst und reicht sie gesteuert an `FormField`. In v4 hält `useRecordForm` all das; Dialog, Formularseite und Datensatzseite lesen es aus `form`. Das gilt für die Dialoge von Pulse ebenso wie für die Seiten zum Bearbeiten.

1. **Felder.** Die Felder einer Maske kommen aus den Felddefinitionen der Sammlung, die die Listen schon brauchen. Felder, die nur das Formular kennt, kommen als weitere Definitionen dazu. Die Definitionen bleiben ein Datenmodul, das auch der Server importiert.
2. **Schema.** Ein vorhandenes zod-Schema geht direkt an `schema`. `zodResolver` entfällt; wer eigene Optionen braucht, übergibt `resolver`.
3. **Speichern.** Dialog und Formularseite speichern ausdrücklich (`save: {mode: 'explicit', submit}`). `submit` antwortet mit `FormSaveResult` statt zu werfen; Prüffehler stehen am Feld und in der Fehlerübersicht, nicht mehr in einem Toast.
4. **Dialog.** `FormDialog` bekommt `form` statt `onSubmit`, `submitBusy` und `submitDisabled`. Er ruft `form.submit`, schließt nach dem Erfolg, zeigt die Fehlerübersicht und fragt bei Abbrechen, Escape und Klick daneben, wenn Änderungen da sind. Der Inhalt sind `RecordFields` statt `FormSection`, `FormRow` und `FormField` mit eigener Eingabe. Eine Eigenschaftenzeile ist `layout="chips"`, eine Nebenaktion wie Löschen steht in `secondaryActions`, passiver Inhalt neben dem Titel in `headerEnd`.
5. **Seite zum Bearbeiten.** Eine Seite, die nur ein Formular ist, wird `FormPage` mit `sections` und `cancel`. Eine Seite, die einen Datensatz zeigt und bearbeitet, wird `RecordPage`. Ihre Speicherweise folgt `R-17`: ausdrücklich, wenn der Server je Speichern eine Version oder einen Historieneintrag schreibt oder mehrere Felder gemeinsam prüft, sonst je Feld.
6. **Verlassen.** Eigene Abfragen vor dem Verlassen entfallen; `Form` fragt bei `beforeunload` und bei Klicks auf eigene Verweise. Navigation aus dem Code nimmt `useGuardedRouter` aus `@meimberg/ui/next` statt `useRouter`. Die Zurück-Taste des Browsers fragt nicht.

Vorher und nachher an einem erfundenen Dialog. Vorher, v3:

```tsx
'use client'

export function ProjectDialog({project, open, onOpenChange}: ProjectDialogProps) {
  const [name, setName] = useState(project.name)
  const [due, setDue] = useState<string | null>(project.due)
  const [errors, setErrors] = useState<{name?: string}>({})
  const [busy, setBusy] = useState(false)

  async function save() {
    const parsed = projectSchema.safeParse({name, due})
    if (!parsed.success) {
      setErrors({name: parsed.error.flatten().fieldErrors.name?.[0]})
      return
    }
    setBusy(true)
    try {
      await updateProject(project.id, parsed.data)
      onOpenChange(false)
    } catch {
      toast.error('Das Projekt ließ sich nicht speichern.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Projekt bearbeiten" submitLabel="Speichern" submitBusy={busy} onSubmit={save}>
      <FormSection title="Allgemein">
        <FormRow cols={2}>
          <FormField label="Name" required error={errors.name}>
            <TextField value={name} onChange={event => setName(event.target.value)} />
          </FormField>
          <FormField label="Fällig">
            <DatePicker value={due} onChange={setDue} />
          </FormField>
        </FormRow>
      </FormSection>
    </FormDialog>
  )
}
```

Nachher, v4:

```tsx
// fields.ts, auch auf dem Server
export const projectFields = defineFields<Project>([
  {id: 'name', label: 'Name', type: 'text', editable: true},
  {id: 'due', label: 'Fällig', type: 'date', editable: true},
])
export const projectSchema = z.object({name: z.string().min(1, 'Der Name fehlt.'), due: z.string().nullable()})

// actions.ts
'use server'

export async function saveProject(id: string, input: unknown): Promise<FormSaveResult> {
  try {
    const parsed = await validateSchema(projectSchema, input)
    if (!parsed.ok) return {ok: false, ...formErrorsFromIssues(parsed.issues)}
    return {ok: true, record: await updateProject(id, parsed.value)}
  } catch (error) {
    return saveFailure(error, 'Das Projekt ließ sich nicht speichern.')
  }
}

// project-dialog.tsx
'use client'

export function ProjectDialog({project, open, onOpenChange}: ProjectDialogProps) {
  const form = useRecordForm({
    fields: projectFields,
    record: project,
    recordKey: project.id,
    schema: projectSchema,
    save: {mode: 'explicit', submit: values => saveProject(project.id, values)},
  })

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Projekt bearbeiten" form={form}>
      <RecordFields fields={[{field: 'name', required: true}, {field: 'due', actions: ['now', 'clear']}]} columns={2} />
    </FormDialog>
  )
}
```

Werte, Fehler, der Zustand des Speicherns, das Schließen nach dem Erfolg und die Abfrage bei Änderungen kommen aus `useRecordForm` und `FormDialog`. `required` am Platz ist nur die Markierung; ob ein Wert Pflicht ist, entscheidet das Schema.

### Speichern je Feld mit einer Server-Aktion

Eine Datensatzseite oder ein Detail, das je Feld speichert, ruft für jedes geänderte Feld eine Server-Aktion. Sie prüft mit denselben reinen Funktionen wie das Formular im Client und importiert sie aus `@meimberg/ui/collection`; der Einstieg enthält keine Komponenten und läuft auf dem Server.

```ts
'use server'

import {formErrorsFor, formErrorsFromIssues, formValuesOf, saveFailure, validateSchema, type FormSaveResult} from '@meimberg/ui/collection'

export async function saveProjectField(id: string, name: string, value: unknown): Promise<FormSaveResult> {
  try {
    const current = await loadProject(id)
    const parsed = await validateSchema(projectSchema, {...formValuesOf(projectFields, current), [name]: value})
    if (!parsed.ok) return {ok: false, ...formErrorsFor(formErrorsFromIssues(parsed.issues), name)}
    return {ok: true, record: await updateProject(id, {[name]: value})}
  } catch (error) {
    return saveFailure(error, 'Das Feld ließ sich nicht speichern.')
  }
}
```

```tsx
// project-record.tsx, Client
const form = useRecordForm({
  fields: projectFields,
  record: project,
  recordKey: project.id,
  schema: projectSchema,
  save: {mode: 'field', saveField: ({name, value}) => saveProjectField(project.id, name, value)},
})

<RecordPage form={form} identifier={project.key} title={project.name} titleField="name" sections={sections} properties={{fields: ['due']}} />
```

- **Ganzes Schema, ein Feld gemeldet.** Die Aktion prüft den Datensatz mit dem neuen Wert gegen das ganze Schema; `formErrorsFor` gibt nur die Fehler zurück, die das eine Feld betreffen.
- **Antwort als Daten.** Eine Server-Aktion von Next verliert die Meldung eines Wurfs im Produktivbetrieb. `saveFailure(error, fallback)` macht daraus `{ok: false, message}`.
- **Gespeicherter Datensatz zurück.** Mit `record` in der Antwort folgt das Formular dem Stand des Servers, etwa einem neu berechneten Feld.
- **Was bearbeitet wird.** Datensatzseite und Detail bearbeiten nur Felder, deren Definition `editable` trägt.
- **Kind-Zeilen.** Je Feld geht jede Änderung an `RecordRows` an `saveRow` und antwortet ebenso mit `FormSaveResult`.

## Schnellfilter der Werkzeugleiste (`S-07`)

Ein angehefteter Filter ist ein Schnellfilter ohne Wahl des Operators; die Operatoren stehen nur noch im Filter-Menü (`E-08`). Die Brüche:

| Bruch | Umstellung |
| --- | --- |
| `FilterControl` öffnet keinen Operator mehr, sondern die Werte des ersten Operators des Feldes; eine Bedingung mit einem anderen Operator steht als Pill mit ihrer Beschreibung und öffnet das Filter-Menü am Feld. | Nichts zu tun. Wer einen anderen Operator anheften will, setzt `operators` am Feld so, dass er der erste ist. |
| Ein Auswahl-, Personen- oder Verweisfeld mit `maxValues: 1` ist ein Menü mit „Alle", Icon je Option und Haken; die Pill zeigt den gewählten Wert mit Icon. Im Filter-Menü ist es eine Wahl eines Werts statt Kästchen. Auch `filterWriter.toggle`, etwa über `KpiTile filter`, ersetzt bei `maxValues: 1` den Wert, statt einen zweiten anzufügen. | Ein Feld wie der Kontext bekommt `maxValues: 1` und Icons an seinen Optionen, einmal definiert und in jeder Liste verwendet (Beispiel: `contextField()` in `src/examples/contexts.ts`). |
| Ein Ja/Nein-Feld ohne `filterAs` steht angeheftet als ein Schalter mit der Beschriftung des Feldes (`filterAs: 'toggle'`, gedrückt `is true`) statt als Pill. `filterAs: 'menu'` gibt es an Ja/Nein-Feldern nicht mehr. Ein Ja/Nein-Feld mit nur einem Wert in `filterValues` ist auch mit `filterAs: 'chips'` ein Chip mit der Beschriftung des Feldes. | `filterAs: 'chips'` an Ja/Nein-Feldern nur dort lassen, wo ein Ja- und ein Nein-Chip gewollt sind, etwa für „Erledigt zeigen" entfernen. |
| Die Pills nennen keinen Operator mehr: „Fällig: Diese Woche" statt „Fällig: ist Diese Woche". | Tests, die die Pill über ihren Namen finden, anpassen. |
| Die angehefteten Filter bleiben in einer Zeile; was nicht passt, steht im Menü „Weitere Filter" am Ende der Zeile statt in einer zweiten Zeile und hinter dem Filter-Knopf. `FilterMenu` hat kein `hiddenPinned` mehr, das Sprachpaket kein `filterMenu.hiddenCount`, dafür `toolbar.moreFilters` und `filterMenu.all`. | `hiddenPinned` und eigene Texte für `hiddenCount` entfernen. Weniger und wichtigere Filter anheften, den Kontext zuerst. |
| `defaults` von `useCollection`, `useUrlCollection`, `parseCollection` und `serializeCollection` ist `CollectionDefaults` und nimmt `pinnedFilters`: jede Ansicht ohne eigene Liste erbt sie, auch die Ansichten des Benutzers wie „Letzte Auswahl". `collection.pinnedFilters` ist die Liste der aktiven Ansicht; `Toolbar` liest sie statt `activeView.pinnedFilters`. | `PINNED` aus jeder Ansicht in `defaults.pinnedFilters` ziehen; Ansichten behalten nur eine abweichende eigene Liste. |
| Pills, Chips und Schalter einer Leiste haben eine Höhe, einen Radius (`rounded-md`) und eine Schrift; Chips der Leiste sind nicht mehr rund. | Nichts zu tun. |

## Chip-Reihe eines Datensatzes und Feldformen (`S-07`)

Die Kopfreihe eines Datensatzes (`RecordFields layout="chips"`) gibt jedem Eintrag dieselbe Form; eine Angabe neben der Reihe ist ein Feld der Reihe, kein freies Element (`E-08`). Die Brüche:

| Bruch | Umstellung |
| --- | --- |
| Jeder Chip der Reihe ist 26 px hoch, `rounded-md`, in `caption`, wie die Pills der Werkzeugleiste. | Nichts zu tun. |
| Der Chip einer Auswahl öffnet ein Menü (`menu`, `menuitemradio`) statt einer Radix-Auswahl (`combobox`, `option`); „Leeren" ist ein Eintrag des Menüs. | Tests: `getByRole('button', {name: 'Status: Offen'})` und `menuitemradio` statt `combobox` und `option`. |
| `editor` am Platz eines Chips rendert den Inhalt des Popovers, nicht den Chip; den Chip rendert die Bibliothek und liest `display`. Der Editor bekommt `appearance: 'chip'` und schließt mit `onCommit`. | Eine eigene Auswahl wie ein Kontext-Dropdown entfällt: das Feld bekommt Icons an seinen Optionen und steht ohne `editor` in der Reihe. Ein Editor, der bleibt, rendert nur noch seine Liste, ohne eigenen Auslöser. |
| Eine Mehrfachauswahl zeigt ihre Werte als Chips mit Kreuz und daneben einen Chip mit Plus, der die Eingabe öffnet. | Eine eigene Tag-Auswahl in der Reihe durch ein `multiSelect`-Feld mit `create` ersetzen. |
| Ein Feld, das am Platz nicht bearbeitet wird, ist in der Reihe ein nur lesbarer Chip derselben Form. Die Kopfzeile von `RecordPage` liest das Formular. | Badges neben der Reihe, etwa Herkunft oder Status, als Felder in die Reihe nehmen, mit `readOnly` am Platz; ein Wert, der nicht gespeichert wird, als Feld mit `value: row => …`. Im Kopf einer Datensatzseite `status={<RecordFields layout="chips" fields={[{field: 'status', readOnly: true}]} />}` statt eines Badges. |
| Ein Zeitpunkt ist als Chip ein Chip mit Popover für Tag und Uhrzeit. | Nichts zu tun. |
| `RichTextField` liest auf einer Fläche mit Rahmen, Überschriften in der Größe des Fließtexts, lange Texte bis 240 px mit „Mehr anzeigen". | Eigene Rahmen oder Trennlinien um lesenden Rich Text entfernen; `maxHeight` für eine andere Grenze. Neue Labels `richTextField.showMore` und `showLess` in eigenen Sprachpaketen ergänzen. |
| Unter offenen Eingaben steht ein nur lesbares Feld im Rahmen eines Felds; `clear` steht bei Datum, Zeitpunkt, Monat, Zeitraum, Auswahl, Person und Verweis im Feld statt als Knopf daneben. | Eigene graue Kästen für lesende Werte durch `readOnly` am Platz ersetzen. Tests, die „Leeren" neben dem Feld suchen, im Feld suchen. |
| `recordField` hat neue Labels `removeValue` und `optional`; `optional` am Platz markiert ein Feld, das leer bleiben darf. | Eigene Sprachpakete ergänzen; „(optional)" in `hint` durch `optional: true` ersetzen. |

## Aktionszonen, Zeilen und Kacheln (`S-07`)

Leisten, Köpfe, Füße, Zeilen und Kacheln nehmen Aktionen und Teile als Daten statt freier Elemente und geben jedem Eintrag Größe, Form und Abstand (`E-08`). Die Brüche:

| Bruch | Umstellung |
| --- | --- |
| `renderTile` an `CollectionTiles` gibt die Teile einer Kachel zurück (`TileParts`: `title`, `leading`, `meta`, `body`, `footer`), keine freie Karte. Leading, Meta und das Zeilenmenü stehen in der ersten Zeile des Kopfs, der Titel darunter über die ganze Breite, höchstens zwei Zeilen, als `h3` (gruppiert `h4`). Im Fluss nimmt `renderTile` nur `title`, `leading`, `meta`. | Den Inhalt aufteilen: Titel nach `title`, Icon-Fläche nach `leading`, Art, Quelle und ein kurzes Datum nach `meta`, Fachinhalt nach `body`, Zähler nach `footer`. Eigene Überschriften, `titleAs`, Abstände und den Trick, das Datum beim Hover auszublenden, entfernen. Mit Hooks im Inhalt: kleine Komponenten als Teile (`meta: <ShortDate value={…} />`). |
| `minTileWidth` hat die Vorgabe `18rem` statt `16rem`. | Eigene `16rem` entfernen; die Kachel braucht die Breite für Kopf und Menü. |
| `renderRow` an `CollectionList` und `RowList` gibt die Teile einer Zeile zurück (`RowParts`: `title`, `leading`, `description`, `meta`). Die Zeile richtet sich nach ihrer eigenen Breite: ab 28rem eine Zeile mit `meta` am Ende, schmaler `meta` unter dem Titel. | Die eigene Zeilenkomponente in eine Funktion `xRow(row): RowParts` umbauen; eigene `@container`, feste Breiten für schmale Zeilen und die mobile Form der Zeile entfernen. Feste Spaltenbreiten nur für die breite Zeile setzen (`@md/entry:w-24`). |
| Das Menü einer Zeile oder Kachel hält alle Aktionen, die direkte zuerst; der Knopf der direkten Aktion steht nur in einer breiten Zeile (ab 28rem) oder Kachel (ab 18rem). | Tests, die die Einträge des Menüs zählen, um die direkte Aktion ergänzen. |
| `Page.actions` und `ListPage.actions` nehmen nur `Action[]`, kein `ReactNode`. `PageHeader` hat `actions` und `linkComponent` statt `children`, `actionLabel`, `actionIcon` und `onAction`. | Knöpfe im Seitenkopf als Aktionen beschreiben: `{id, label, icon, run}` oder `href`, die Anlegen-Aktion mit `create: true`. |
| `FormDialog.footerActions` nimmt `Action[]` (Knöpfe mit Rahmen vor Abbrechen, ab dem dritten im Menü), `footerInfo` nur noch Text. | Knöpfe im Fuß als Aktionen; Löschen und andere Nebenaktionen nach `secondaryActions`. |
| `FormDialog` nimmt `size` (`sm`, `md`, `lg`, `xl`) statt `maxWidth`, `purpose` (`create`, `save`) für Beschriftung und Icon des Speichern-Knopfs, `icon` und `iconTone` für das Quadrat im Kopf. `submitIcon` entfällt, `submitTone` kennt nur `destructive`, `submitLabel` ist Text. Der Speichern-Knopf trägt Haken (`save`) oder Plus (`create`). | `maxWidth={480}` → `size="sm"`, über 620 px → `lg` oder `xl`. `submitTone="success"` und `submitIcon` entfernen, `purpose="create"` an Anlege-Dialogen, sonst `save`. Eigene Icon-Kacheln im Titel durch `icon` mit `iconTone` ersetzen. Neues Label `formDialog.create` in eigenen Sprachpaketen ergänzen. |
| `AppShell` hat statt `headerEnd` die Zone `headerActions` (`Action[]`, Icon-Knöpfe in der Größe der Leiste, mit `count`) und die Ausgänge `themeToggle` und `userMenu` (Props von `UserMenu`). | Glocke, Erfassen und Synchronisieren als Aktionen mit `icon` und `count`; `<ThemeToggle />` → `themeToggle`; `<UserMenu placement="header" …/>` → `userMenu={{…}}`. Neues Label `appShell.appActions` ergänzen. |
| `SectionCardHeader` hat `actions: Action[]` statt `action`. | „Alle anzeigen →" als `{id, label, href, link: true}`, „Neu" als Aktion mit `icon` und `iconOnly`. |
| `CardActions` nimmt `actions: RowActions` statt freier Kinder. | Icon-Knöpfe einer Karte als `primary` und `menu`. |
| `EmptyState` nimmt `action: Action` statt `actionLabel`, `onAction` und eines freien `action`. Mit `create` ist sie der Hauptknopf, sonst ein Knopf mit Rahmen oder mit `link` ein Verweis. Eine Aktion, die nichts tut, nennt die Konsole während der Entwicklung. | `actionLabel` und `onAction` zu `action={{id, label, create: true, run}}`; einen Verweis zu `{id, label, href, link: true}`. |
| `Action.confirm` fragt vor `run`, überall mit demselben Dialog aus `UiProviders`. | Eigene `AlertDialog`s vor dem Löschen entfernen und die Aktion mit `confirm: {title: '<Typ> löschen?', description}` und `tone: 'destructive'` beschreiben. Wer die Provider selbst zusammensetzt, bindet `ActionConfirmHostProvider` ein. Neue Labels `actionConfirm.question` und `cancel` ergänzen. |
| `Badge` gibt `leading` die Größe vor (Icon in Schrifthöhe, Bild rund in Zeilenhöhe), außer mit `iconOnly`. | Eigene Größen an Icons in `leading` entfernen. |
| `ThemeToggle` und `SegmentedControl` haben die Größe `sm`. | Nichts zu tun. |
| Die Regel `meimberg/no-server-icon-props` prüft nur noch `icon`. | Nichts zu tun. |

Die neuen Lint-Regeln `meimberg/no-own-buttons-in-zones` und `meimberg/no-badge-beside-chip-fields` melden, was die Typen nicht abfangen: eigene Knöpfe in Zeilen, Kacheln und passiven Teilen eines Kopfs (`meta`, `description`, `headerEnd`, `status`, Gruppenkopf, Abschnittstitel) und rohe Badges neben der Chip-Reihe. `recommended` setzt sie auf `warn`, `zoneRules(files)` auf `error`.

## Meta-Reihe, Gruppenzeichen, Verweis-Kacheln, Dashlet (`S-07`, fehlende Bausteine)

Die Angaben eines Datensatzes in Zeile, Kachel und Kopf sind Beschreibungen statt Elemente; Gruppenköpfe zeigen das Zeichen ihres Werts selbst (`E-08`). Die Brüche:

| Bruch | Umstellung |
| --- | --- |
| `meta` von `RowParts`, `TileParts` und `FlowEntryParts` nimmt Einträge einer `MetaRow` (`MetaItem[]`), kein `ReactNode`. Jeder Eintrag steht 26 px hoch; ein Badge darin hat den Radius der Chip-Familie (`rounded-md`). | Je Angabe ein Eintrag: Status als `{kind: 'badge', label, tone, dot: true}`, Art und Schlagwort als `badge`, Herkunft als `{kind: 'link', label, href, external}`, Zähler als `{kind: 'count', count, label, icon}`, Kontext als `{kind: 'mark', label, icon, tone}`, Person als `{kind: 'person', person}`, ein Datum oder Betrag als `{kind: 'value', field, row}` statt eigener Formatierung, ein gebundenes Feld als `{kind: 'field', name}` statt `RecordField appearance="chip"`. Feste Spaltenbreiten `@md/entry:w-24` durch `width: 'sm'` (und `align: 'end'`) ersetzen. Eigene Badge-, Pill- und Link-Klassen entfallen. |
| `meta` von `Page` und `PageHeader`, `status` von `RecordPage` und `DetailPanel` nehmen ebenfalls `MetaItem[]`. | `status={<RecordFields layout="chips" fields={[{field: 'status', readOnly: true}]} />}` → `status={[{kind: 'field', name: 'status', readOnly: true}]}`; ein Status-Badge → `{kind: 'badge', …, dot: true}`. |
| Ein Gruppenkopf in Tabelle, Zeilenliste und Kartenraster zeigt vor der Beschriftung das Zeichen des Werts: das Icon einer Option in ihrem Ton, sonst den Punkt ihres Tons, das Bild einer Person, das Bild eines Verweises, der eines hat. `RowListGroup` hat dafür `mark`. | Eigene `groupLabel`, die nur Icon oder Punkt vor die Beschriftung setzen, entfernen; die Optionen tragen `icon` und `tone`. Ein `groupLabel` mit eigenem Zeichen davor zeigte es jetzt doppelt. |
| `InfoBanner.actions` nimmt `Action[]` statt eines freien Elements; bis zu zwei stehen als kleine Knöpfe mit Rahmen, der Rest im Menü. | `actions={<Button size="xs">Neu laden</Button>}` → `actions={[{id: 'reload', label: 'Neu laden', run: reload}]}`. |
| `SelectableTile` hat als Props eine Vereinigung: mit `onClick` ein Schalter, mit `href` ein Verweis (`aria-current="page"` für `active`). Story-Typen mit `StoryObj<typeof meta>` brauchen bei einer solchen Komponente `StoryObj` ohne Typ. | Nichts zu tun für Kacheln mit `onClick`. Eigene Umschalter aus Pills durch `SelectableTile href` ersetzen. |

Neu ohne Bruch: `KpiTile href` (die ganze Kachel ist ein Verweis, eine Kachel filtert oder verweist), `Dashlet` als Behälter für die Karten einer Übersichtsseite mit Kopf aus `title`, `count`, `description`, `meta`, `actions`, `allHref`, mit `loading`, `empty` und `flush`, neue Labels `dashlet.showAll` und `dashlet.loading`. Pulse stellt seine Dashlets von Vendor-`Card`, `DashboardCard` mit `SectionCardHeader` und eigenen Köpfen darauf um.

## Ebenen (`S-08`)

Die Bausteine liegen nach der Regel aus `E-07` in sieben Ebenen, siehe [Konzept](v4-konzept.md#ebenen). Das Root-Barrel `@meimberg/ui` exportiert dieselben Namen wie vorher, bis auf die vier entfallenen Bausteine; `@meimberg/ui/ui/*`, `@meimberg/ui/icons`, `@meimberg/ui/tokens` und `@meimberg/ui/themes/demo` bleiben. Eine Anwendung, die nur aus diesen Pfaden importiert, stellt nur die Zeilen unten um.

### Unterpfade

| Bisher | Künftig | Anmerkung |
| --- | --- | --- |
| `@meimberg/ui/atoms/icons` | `@meimberg/ui/icons` | Entfällt ohne Weiterleitung. Pulse importiert die Icons heute über diesen Pfad. |
| `@meimberg/ui/molecules/rich-text-field` | `@meimberg/ui/organisms/rich-text-field` | Entfällt ohne Weiterleitung; `RichTextField` ist ein Organism. |
| `@meimberg/ui/molecules/markdown-renderer` | `@meimberg/ui/atoms/markdown-renderer` | Der alte Pfad entfällt. |
| `@meimberg/ui/molecules/icon-picker` | `@meimberg/ui/organisms/icon-picker` | Der alte Pfad entfällt. |
| `@meimberg/ui/tokens` | `@meimberg/ui/tokens` | Unverändert; zeigt auf `src/tokens/index.css`. |

### Entfallene Bausteine

| Baustein | Ersatz | Umstellung |
| --- | --- | --- |
| `ItemActionsMenu` (Labels `itemActionsMenu`) | `ActionMenu` | Die Einträge als `Action[]` an `actions`; in einer Zeile oder Kachel gehören sie in `rowActions`. |
| `DetailField` | `RecordField` mit `readOnly` | `<DetailField label="Erstellt">…</DetailField>` → ein Feld mit `readOnly` in `RecordFields layout="inline"`, ein nicht gespeicherter Wert als Feld mit `value: row => …`. Beide stehen in denselben Spalten. |
| `DetailDialogWrapper` (`detail-dialog-wrapper`) | `DetailPanel` neben der Liste, `FormDialog` als Dialog | `FormDialog` nimmt `form` und `titleField` wie bisher der Wrapper; die Breite steht in `size` (`sm` bis `xl`), das Icon in `icon` mit `iconTone`, die Zeile über dem Titel in `caption`, ein passiver Teil am Ende der Titelzeile in `headerEnd`. |
| `DashboardCard` | `Dashlet` | `<DashboardCard><SectionCardHeader title="Heute" actions={…} />…</DashboardCard>` → `<Dashlet title="Heute" actions={…}>…</Dashlet>`; eine Fläche ohne Kopf bleibt `Card` aus `@meimberg/ui/ui/card`. Die Lint-Meldung zum Inline-Card-Frame nennt jetzt `Dashlet` und `Card`. |

### Themes und Tokens

| Bruch | Umstellung |
| --- | --- |
| Ein Theme setzt nur noch die Tokens aus `brand.css`: Farben in Hell und Dunkel, `--radius`, `--elev-*` und die Schriftfamilie. Die Typo-Skala (`--type-*`) gehört zum System. | Ein eigenes Theme, das `--type-*` überschreibt, nimmt diese Zeilen heraus. Das Demo-Theme setzt seine Überschriften nicht mehr eigen. |

### Weiteres

- `BadgeDot` hat eine eigene Datei; der Export aus `@meimberg/ui` bleibt.
- `Spinner` ist neu als Particle. `Button` und `IconButton` zeigen bei `busy` den Spinner an Stelle des Icons, statt das eigene Icon zu drehen.
- Die Lint-Regel `no-own-buttons-in-zones` prüft `meta` an den Seitenköpfen und `status` an `DetailPanel` nicht mehr: Beide nehmen seit `S-07` Einträge einer `MetaRow` und keine Elemente.
- Story-Titel im Storybook der Bibliothek beginnen jetzt mit „01 Tokens“ bis „08 Beispiele“; ein Verweis auf eine Story der Bibliothek ändert seine Kennung, etwa `06-beispiele-ticket--ticket` zu `08-beispiele-ticket--ticket`.
- `meimberg-ui-check-stories` prüft ohne `--layers` jetzt auch den Ordner `layout/`.
