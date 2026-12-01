---
validity: living
---

# Migration von v3 auf v4

Dieses Dokument führt eine Anwendung von `@meimberg/ui` 3.2.0 auf 4.0.0. Es ist nach dem geordnet, was eine Anwendung der Reihe nach anfasst: Abhängigkeiten, Provider, Tokens und Theme, Importe, entfallene Bausteine, dann die Seitentypen von Rahmen bis Übersicht, Tastatur und Tests. Jeder Bruch nennt die alte und die neue Form. Wie ein Baustein gebraucht wird, steht im [README](../README.md); warum er so ist, im [Konzept](v4-konzept.md).

Eine Anwendung, die schon auf einem Vorab-Tag steht, liest zuerst „Von einem Vorab-Tag auf 4.0.0“ am Ende: Dort steht, was sich nach `v4.0.0-next.3` noch geändert hat. Für Pulse folgt danach die Abdeckung je Maske.

## Reihenfolge

1. Auf einem Zweig `@meimberg/ui` und die neuen Peers heben, das Farb-Skript laufen lassen, die Unterpfade umstellen. Danach baut die Anwendung wieder bis auf Listen, Seitenköpfe und Dialoge.
1. Die Lint-Regeln der Bibliothek einhängen, zunächst als Warnung (README, Abschnitt „ESLint-Regeln für Apps“). Sie finden freie Slots, Handler im Einstieg, eigene Knöpfe in Zeilen, Kacheln und passiven Teilen eines Kopfs, rohe Badges neben der Chip-Reihe, rohe Zeiten und Tonfarben als Schrift.
1. Die Felder jeder Sammlung einmal mit `defineFields` beschreiben, als Datenmodul, das auch der Server importiert.
1. Die Listen umstellen, eine nach der anderen, die mit eigener Filtermechanik zuerst.
1. Seitenköpfe, Abschnitte, Leerzustände und Dialoge auf Aktionen als Daten umstellen; Formulare auf `useRecordForm`, sobald eine Maske ohnehin angefasst wird.
1. Command-Palette mit der Suche der Anwendung einschalten, Lint-Regeln als Fehler schalten.

## Abhängigkeiten und Peers

```jsonc
// package.json der App
"dependencies": {
  "@meimberg/ui": "github:meimberg-io/io.meimberg.ui#v4.0.0",
  "react-hook-form": "^7.61"
}
```

| Paket | v3.2.0 | v4.0.0 | Umstellung |
| --- | --- | --- | --- |
| `react-hook-form` | kein Peer | Pflicht-Peer `^7.61` | Installieren. Daran binden `useRecordForm` und alle Bausteine von Datensatz und Formular; eine Instanz in der App hält den Formularzustand. |
| `zod` | kein Peer | optionaler Peer `^3.25` oder `^4` | Nur für Schemas. Die Bibliothek prüft über Standard Schema und importiert zod nicht. |
| `@hookform/resolvers` | kein Peer | optionaler Peer `^3.10` oder `^5` | Nur, wer `resolver` statt `schema` übergibt, etwa `zodResolver` mit eigenen Optionen. |
| `next` | kein Peer | optionaler Peer `>=15` | Nur für `@meimberg/ui/next`; jeder andere Einstieg importiert nichts aus Next. |
| `next-themes`, `sonner`, `react`, `react-dom`, `tailwindcss`, `tw-animate-css` | Peers | unverändert | Nichts zu tun. |
| `@tailwindcss/typography` und die Test-Peers | optional | unverändert | Nichts zu tun. |

Neu als eigene Abhängigkeiten der Bibliothek sind `@tanstack/react-table`, `@tanstack/react-virtual`, `cmdk` und `@radix-ui/react-context-menu`; die Anwendung installiert sie nicht selbst.

## Provider

`UiProviders` bleibt der eine Einstieg und nimmt zwei neue Angaben, die eine Anwendung mit Server-Rendering setzt:

```tsx
// app/providers.tsx
'use client'

import Link from 'next/link'
import {Toaster, UiProviders} from '@meimberg/ui'
import {de} from '@meimberg/ui/i18n/de'

export function Providers({children}: {children: React.ReactNode}) {
  return (
    <UiProviders {...de} linkComponent={Link} timeZone="Europe/Berlin">
      {children}
      <Toaster />
    </UiProviders>
  )
}
```

- **`linkComponent`** setzt einmal, womit die Bibliothek Verweise rendert: Navigation, Pfad, Benutzermenü, Aktionen mit `href`, Zeilen mit `rowHref`, Zurück und Blättern der Datensatzseite. `linkComponent` an jedem einzelnen Baustein kann danach entfallen; am Baustein geht es weiter vor.
- **`timeZone`** ist die Zeitzone des Benutzers für Felder vom Typ `datetime`. Ohne sie gilt auf dem Server die Zeitzone des Servers, und Server und Browser zeigen verschiedene Uhrzeiten.
- **Rückfrage vor Aktionen.** `UiProviders` stellt den Dialog für `Action.confirm`. Wer die Provider selbst zusammensetzt, bindet `ActionConfirmHostProvider` ein.
- **Eigene Sprachpakete.** Wer ein Sprachpaket vollständig selbst setzt statt `de` zu erweitern, ergänzt die neuen Schlüssel; der Typ `UiMessages` meldet jeden fehlenden. Der Schlüssel `itemActionsMenu` entfällt mit seinem Baustein.

## Tokens und Theme

### Farb-Tokens als vollständige Farbwerte (`E-03`)

Bis v3 war ein Farb-Token ein HSL-Kanal-Tripel (`--primary: 221 83% 53%`, verwendet als `hsl(var(--primary))`). In v4 ist er ein vollständiger Farbwert (`--primary: hsl(221 83% 53%)`, verwendet als `var(--primary)`), auch mit Transparenz oder in anderer Schreibweise als HSL.

```bash
pnpm exec meimberg-ui-codemod-colors --dry src   # zeigt, was sich ändert
pnpm exec meimberg-ui-codemod-colors src         # schreibt
```

Das Skript schreibt Deklarationen und Verwendungen um, Transparenz zu `color-mix(in srgb, var(--token) 40%, transparent)`, und meldet jede Stelle, an der `hsl()` aus einem Laufzeitwert zusammengesetzt wird; dort übergibt die Anwendung einen vollständigen Farbwert. `FormDialog.heroTint` erwartet einen vollständigen Farbwert statt eines Tripels. Die Tabelle aller Umschreibungen steht im README unter den Farb-Tokens.

### Ton als Schrift

| Bruch | Umstellung |
| --- | --- |
| Jeder Ton (`primary`, `success`, `warning`, `info`, `destructive`) hat neben der Füllfarbe `--<ton>` und `--<ton>-foreground` den Token `--<ton>-text` für Schrift und Icons auf neutralen und getönten Flächen. Die Füllfarbe steht nie als Schrift. | `text-success` und Verwandte an Schrift und Icons durch `text-success-text` ersetzen; das Farb-Skript tut es mit. Die Lint-Regel `meimberg/no-raw-tone-text` meldet jede verbliebene Stelle in einer Klasse, `eslint --fix` stellt sie ebenso um. Ein eigenes Theme, das die Füllfarbe eines Tons setzt, setzt `--<ton>-text` und `--<ton>-foreground` mit, in `:root` und `.dark`. |
| Abgeschwächte Schrift über Deckkraft (`text-muted-foreground/60`, `opacity-60` an Text) hält den Kontrast nicht. | Durch `text-muted-foreground` ersetzen; das ist die Stufe unter `--foreground`. |
| `--muted-foreground`, `--primary`, `--destructive`, `--success` und `--info-foreground` haben im neutralen Theme neue Werte, damit jede Schrift 4,5 zu 1 erreicht. | Sichtprüfung eigener Flächen, die mit diesen Tokens mischen. |

### Theme, Dichte, Bewegung

- **Was ein Theme setzt.** Ein Theme setzt nur noch die Tokens aus `src/tokens/brand.css`: Farben in Hell und Dunkel, `--radius`, die Schatten `--elev-*` und die Schriftfamilie. Typo-Skala (`--type-*`), Abstände, Dichte und Bewegung gehören zum System und sind in jeder Marke gleich. Ein eigenes Theme, das `--type-*` überschreibt, nimmt diese Zeilen heraus.
- **Vorlage.** `@meimberg/ui/themes/demo` ist ein erfundenes zweites Theme unter `.theme-demo`, das jeden Farb-Token setzt; es dient als Vorlage für eine eigene Marke.
- **Dichte.** `data-density="compact"` an einem Element schaltet alles darin auf die dichte Stufe; bequem entspricht den Maßen von v3. Die Liste setzt die Dichte selbst aus der Ansicht.
- **Bewegung.** Rohe Zeiten (`duration-*`, `ease-*`, `transition-all`) weichen den Rollen `motion-feedback`, `motion-overlay`, `motion-panel`, `motion-layout` und `motion-move`; die Lint-Regel `meimberg/no-raw-motion` findet sie.
- **Import.** `@meimberg/ui/tokens` bleibt der Import im Stylesheet der App und zeigt jetzt auf `src/tokens/index.css`.

## Importe und Unterpfade

Das Root-Barrel `@meimberg/ui` exportiert jeden Namen von v3.2.0 weiter, bis auf die Bausteine unter „Entfallene Bausteine“. Die Unterpfade:

| v3.2.0 | v4.0.0 | Anmerkung |
| --- | --- | --- |
| `@meimberg/ui/atoms/icons` | `@meimberg/ui/icons` | Entfällt ohne Weiterleitung. |
| `@meimberg/ui/molecules/markdown-renderer` | `@meimberg/ui/atoms/markdown-renderer` | Entfällt ohne Weiterleitung. |
| `@meimberg/ui/molecules/icon-picker` | `@meimberg/ui/organisms/icon-picker` | Entfällt ohne Weiterleitung. |
| `@meimberg/ui/organisms/markdown-editor` | unverändert | |
| `@meimberg/ui/tokens`, `@meimberg/ui/i18n/de`, `@meimberg/ui/providers`, `@meimberg/ui/ui/*`, `@meimberg/ui/cn`, `@meimberg/ui/hooks/use-mobile`, `@meimberg/ui/eslint`, `@meimberg/ui/testing`, `@meimberg/ui/testing/setup`, `@meimberg/ui/styles.css` | unverändert | `@meimberg/ui/ui/context-menu` kommt dazu. |
| – | `@meimberg/ui/organisms/rich-text-field` | `RichTextField` mit TipTap; `FieldInput` lädt es selbst nach, sobald ein Feld `richText` erscheint. |
| – | `@meimberg/ui/collection` | Der reine Teil ohne React: Felder, Zustand und Adresse einer Sammlung, Filter, Formate, Prüfen und Antworten des Formulars. Für Server-Komponenten, Server-Aktionen und Route-Handler. |
| – | `@meimberg/ui/next` | `useUrlCollection`, `useUrlDetail`, `useGuardedRouter`; der einzige Einstieg mit Next-Importen. |
| – | `@meimberg/ui/themes/demo` | Das Demo-Theme als CSS-Import. |

Die Bausteine liegen in sieben Ebenen (`E-07`); der Ordner eines Bausteins ist kein Importpfad. Wer nur aus den Pfaden oben importiert, merkt die Umsortierung nicht.

## Entfallene Bausteine

| v3.2.0 | v4.0.0 | Umstellung |
| --- | --- | --- |
| `FilterBar`, `FilterBarProps` | Werkzeugleiste der `ListPage`, `CollectionSection` | Filter, Suche, Sortierung und Ansichtsumschalter entstehen aus Feldern und Sammlung, siehe „Listen“. Eine `FilterBar` über einer Liste in einer Seite wird eine `CollectionSection` mit `toolbar`. |
| `DataTableColumn` (`header`, `cell`, `cardLabel`, `hideOnCard`) | Felddefinitionen | `columns` zu `fields`, `getRowKey` zu `getRowId`, eine eigene Zelle aus `cell` in `cells` unter der Kennung des Felds. |
| `ItemActionsMenu` mit `ItemActionsMenuProps`, `ItemActionsMenuLabels` und den Labels `itemActionsMenu` | `ActionMenu` | Die Einträge als `Action[]` an `actions`; in einer Zeile oder Kachel gehören sie in `rowActions`. |
| `DetailField` | `RecordField` mit `readOnly` | `<DetailField label="Erstellt">…</DetailField>` wird ein Feld mit `readOnly` in `RecordFields layout="inline"`; ein Wert, der nicht gespeichert wird, ein Feld mit `value: row => …`. Beide stehen in denselben Spalten wie die übrigen Felder. |
| `DetailDialogWrapper` | `DetailPanel` neben der Liste, `FormDialog` als Dialog | `FormDialog` nimmt `form` und `titleField` wie der Wrapper; die Breite steht in `size` (`sm` bis `xl`), das Icon in `icon` mit `iconTone`, die Zeile über dem Titel in `caption`, ein passiver Teil am Ende der Titelzeile in `headerEnd`, Verweise und Aktionen im Kopf in `headerActions`. |
| `DashboardCard` mit `DashboardCardProps` | `Dashlet` | `<DashboardCard><SectionCardHeader title="Heute" actions={…} />…</DashboardCard>` wird `<Dashlet title="Heute" actions={…}>…</Dashlet>`; eine Fläche ohne Kopf bleibt `Card` aus `@meimberg/ui/ui/card`. |

## Rahmen der Anwendung

| Bruch | Umstellung |
| --- | --- |
| `AppShell` hat statt `headerEnd` die Zone `headerActions` (`Action[]`, Icon-Knöpfe in der Größe der Leiste, `count` neben dem Icon) und die Ausgänge `themeToggle` und `userMenu` (die Props von `UserMenu`). Freie Elemente nimmt die Kopfleiste nicht mehr. | Erfassen, Meldungen und Synchronisieren als Aktionen mit `icon` und `count`; `<ThemeToggle />` wird `themeToggle`; `<UserMenu placement="header" …/>` wird `userMenu={{…}}`. Die Aktionen der Kopfleiste stehen damit auch in der Command-Palette. |
| Der Rahmen hat die Höhe des Fensters (`h-svh`); es scrollt der Hauptbereich `<main>`, nicht das Dokument. | Code prüfen, der die Scrollposition des Dokuments liest oder setzt: Sprungmarken, „nach oben“, wiederhergestellte Scrollposition. |
| `AppShell` bringt die Command-Palette (Cmd+K oder Strg+K) und die Übersicht der Kürzel mit. | Die Suche über Datensätze als `commandPalette={{search, recent}}` übergeben; `commandPalette={false}` lässt beide weg. |
| Cmd+B oder Strg+B schaltet die Seitenleiste nicht, solange der Fokus in einem Textfeld oder im Editor steht. | Nichts zu tun. |
| Der Auslöser von `UserMenu` hat kein `aria-label` mehr; sein Name ist der sichtbare Text, gefolgt vom Label `trigger`. | Tests suchen den Knopf mit `/Benutzermenü$/` statt mit dem genauen Namen. |
| `Breadcrumbs` zeigen unter `md` einen Zurück-Link und die aktuelle Seite und rendern ihre Einträge ohne umschließendes `span`. | Tests und eigene Stile, die das `span` erwarten, anpassen. |
| `ThemeToggle` und `SegmentedControl` haben die Größe `sm`. | Nichts zu tun. |

Neu für die Zustände einer Route: `NotFoundState` und `NoAccessState` in der Form von `RouteErrorState`, im Inhaltsbereich des Rahmens oder mit `standalone` als einzelne Karte. Eine unbekannte Adresse landet im Rahmen, wenn `app/(app)/not-found.tsx` `<NotFoundState />` rendert und eine Sammelroute `app/(app)/[...missing]/page.tsx` nur `notFound()` aufruft; der Starter unter `examples/next-starter/` zeigt es. Anmelden, Kein Zugriff und Bestätigungen außerhalb des Rahmens sind eine `SingleCardPage` mit Logo oder Icon, Titel, Beschreibung, Hinweis (`notice`), eigenem Inhalt und Aktionen; sie rendert ohne Hook in einer Server-Komponente.

## Seitenkopf, Aktionen und kleine Zonen

Leisten, Köpfe, Füße, Zeilen und Kacheln nehmen Aktionen und Teile als Daten statt freier Elemente und geben jedem Eintrag Größe, Form und Abstand (`E-08`). Das gilt für jeden Seitentyp.

| v3.2.0 | v4.0.0 | Umstellung |
| --- | --- | --- |
| `Page.actions` und `ListPage.actions` nehmen ein `ReactNode`. | Nur `Action[]`: die erste als Hauptknopf, bis zu zwei weitere als Knöpfe, der Rest im Menü. | Knöpfe als `{id, label, icon, run}` oder mit `href` beschreiben, die Anlegen-Aktion mit `create: true`. |
| `Page.meta` und `PageHeader.meta` nehmen ein `ReactNode`. | `MetaItem[]` einer `MetaRow`. | Je Angabe ein Eintrag, siehe „Zeilen und Kacheln“. |
| `PageHeader` hat `children`, `actionLabel`, `actionIcon` und `onAction`. | `actions` und `linkComponent`. | Wie `Page.actions`. |
| `title`, `description` und `leading` eines Seitenkopfs nehmen jedes Element, auch Knöpfe. | Sie bleiben `ReactNode`, sind aber passive Teile des Kopfs. `meimberg/no-own-buttons-in-zones` meldet Knöpfe und Menüs darin, ebenso in `identifier` von `RecordPage` und `DetailPanel`, in `title`, `headerEnd` und `caption` von `FormDialog`, in den Köpfen von `SectionCardHeader` und `CollectionSection` und im Gruppenkopf der Listen. | Knöpfe als Aktionen in die Zone des Kopfs: `actions`, im Dialog `headerActions`, auf der Formularseite `footerActions`, im Gruppenkopf `groupActions`. |
| `EmptyState` nimmt `actionLabel` mit `onAction` oder ein freies `action`. | `action: Action`; mit `create` der Hauptknopf, sonst ein Knopf mit Rahmen, mit `link` ein Verweis. Eine Aktion, die nichts tut, nennt die Konsole während der Entwicklung. | `action={{id, label, create: true, run}}` oder `{id, label, href, link: true}`. |
| `SectionCardHeader` nimmt `action` als `ReactNode`. | `actions: Action[]`. | „Alle anzeigen“ als `{id, label, href, link: true}`, „Neu“ als Aktion mit `icon` und `iconOnly`. |
| `CardActions` nimmt freie Kinder. | `actions: RowActions` (`primary` und `menu`). | Icon-Knöpfe einer Karte als Aktionen. |
| `InfoBanner` nimmt nur `variant`, `italic` und den Inhalt. | Dazu `tone`, `icon`, `title`, `actions: Action[]` (bis zu zwei als kleine Knöpfe, der Rest im Menü) und `onDismiss`; der Banner hat die Rolle `status` und ist eine Client-Komponente. | Tests, die den Banner über seine Rolle finden, auf `status` umstellen. |
| `Badge.leading` übernimmt die Größe des Elements. | `Badge` gibt `leading` die Größe vor (Icon in Schrifthöhe, Bild rund in Zeilenhöhe), außer mit `iconOnly`. | Eigene Größen an Icons in `leading` entfernen. |
| Löschen fragt über einen eigenen `AlertDialog`. | `Action.confirm` (`true` oder `{title, description, confirmLabel}`) fragt vor `run`, überall mit demselben Dialog. | Eigene Dialoge vor dem Löschen streichen, die Aktion mit `tone: 'destructive'` und `confirm` beschreiben. |

Weitere Angaben an `Action`, alle ohne Bruch: `create` (die Anlegen-Aktion, gefüllt, auf der Taste C), `shortcut`, `children` für Unteraktionen, `primary` für den Knopf im Gruppenkopf, `pressed` als Umschalter, `count`, `iconOnly`, `link`, `external` für einen Verweis in neuem Tab und `input` für eine Aktion mit Eingabe (`actionInput`, `ActionInputDialog`). Neu am Seitenkopf: `titleField` (der Titel als Feld des umgebenden `Form`), `aboveHeader`, `framedHeader` an `Page` und `framed` an `PageHeader`, `banner` unter dem Kopf.

## Listen (`ST-01`)

### Von den Slots zur Sammlung

`ListPage` ist der Seitentyp mit festen Zonen und liest eine Sammlung. Die freien Slots `filters`, `view`, `search`, `filterActions`, `filterTint`, `filterBelow` und `children` entfallen, ebenso `FilterBar`.

1. **Felder.** Die Felder der Liste mit `defineFields` beschreiben; aus derselben Definition entstehen Spalte, Filter, Gruppierung, Suche und Formularfeld.
1. **Zustand.** `useCollection({id, fields, rows, getRowId, views, defaults, …})` hält Filter, Suche, Sortierung, Gruppierung, Spalten, Dichte und Ansicht. Mitgelieferte Ansichten sind `readonly`, eigene Ansichten speichert `onUserViewsChange` oder `useLocalStorageViews`.
1. **Adresse.** In Next hält `useUrlCollection(config)` aus `@meimberg/ui/next` den Zustand in der Adresse; die Server-Komponente liest dieselbe Adresse mit `parseCollection` aus `@meimberg/ui/collection`. Beide teilen eine Konfiguration `{fields, views, userViews, defaults, defaultView, viewTypes}`.
1. **Server-Betrieb.** Beantwortet der Server Filter und Sortierung, läuft die Sammlung mit `mode: 'server'`; `applyFilters`, `applySearch`, `orderRows` und `appliedFilters` rechnen auf dem Server mit denselben Feldern. Ohne Gesamtzahl blättert `nextCursor` mit „Weitere laden“.
1. **Inhalt.** Die bisherigen `children` werden zu `content` mit einem Baustein je Ansichtsart: eine Tabelle `CollectionTable`, eigene Zeilen `CollectionList` mit `renderRow`, eigene Karten `CollectionTiles` mit `renderTile`.
1. **Laden.** `loading.tsx` rendert `ListPageSkeleton` mit Ansichtenleiste, Werkzeugleiste, Inhalt und Fuß als Platzhalter an den Stellen von `ListPage`.

Filter, Sortierung, Suche und Ansichtsumschalter aus den alten Slots entfallen ersatzlos. Eigene Kacheln über der Liste, die filtern, werden `KpiTile filter` im `intro`; der Einstieg ist passiv.

### Schnellfilter der Werkzeugleiste

Ein angehefteter Filter ist ein Schnellfilter ohne Wahl des Operators; die Operatoren stehen nur im Filter-Menü.

| Verhalten | Umstellung |
| --- | --- |
| Die Werkzeugleiste heftet die Felder an, die `pinnedFilters` der aktiven Ansicht nennt; `defaults.pinnedFilters` an der Sammlung gilt für jede Ansicht ohne eigene Liste, auch für die Ansichten des Benutzers. | Die Liste einmal in `defaults.pinnedFilters` setzen; eine Ansicht trägt nur eine abweichende eigene Liste. |
| Ein Auswahl-, Personen- oder Verweisfeld mit `maxValues: 1` ist ein Menü mit „Alle“, Icon je Option und Haken; die Pill zeigt den gewählten Wert mit Icon. `filterWriter.toggle`, das auch `KpiTile filter` schreibt, ersetzt dann den Wert. | Ein Feld wie der Kontext einmal definieren, mit `maxValues: 1` und Icons an den Optionen, und in jeder Liste verwenden (Beispiel: `contextField()` in `src/examples/contexts.ts`). |
| Mit mehreren Werten öffnet die Pill eine Liste mit Kästchen, Icon und Zahl; jedes andere Feld den Wert-Editor seines ersten Operators. Eine Bedingung mit anderem Operator steht als Pill mit ihrer Beschreibung und öffnet das Filter-Menü am Feld. | Wer einen anderen Operator anheften will, setzt `operators` am Feld so, dass er der erste ist. |
| Ein Ja/Nein-Feld ohne `filterAs` ist angeheftet ein Schalter mit der Beschriftung des Felds, gedrückt `is true` (`filterAs: 'toggle'`). `filterAs: 'chips'` zeigt einen Ja- und einen Nein-Chip; mit einem Wert in `filterValues` ist es ein Chip mit der Beschriftung des Felds. `filterAs: 'menu'` gibt es an Ja/Nein-Feldern nicht. | Schalter wie „Erledigt zeigen“ ohne `filterAs` lassen. |
| Die Pills nennen keinen Operator: „Fällig: Diese Woche“. | Tests, die eine Pill über ihren Namen finden, anpassen. |
| Die angehefteten Filter bleiben in einer Zeile; was nicht passt, steht im Menü „Weitere Filter“ am Ende der Zeile. | Weniger und wichtigere Filter anheften, den Kontext zuerst. |
| Pills, Chips und Schalter einer Leiste haben eine Höhe, einen Radius (`rounded-md`) und eine Schrift. | Nichts zu tun. |
| Die Suche steht nur, solange ein Feld `searchable` ist; `search` an `ListPage` schaltet sie ausdrücklich. | Im Server-Betrieb die Felder markieren, in die der Server schaut, oder `search` setzen. |

Die Felder sagen, was ihr Filter darf: `operators` als Teilmenge der Operatoren des Typs, `filterValues`, `maxValues`, `filterWhen` (der Filter steht nur, solange er Zeilen trifft) und `filterScope: 'page'` für eine Bedingung, die der Seite und nicht der Ansicht gehört. Eine Adresse kann damit keine Bedingung einschleusen, die der Server ablehnt. Grundbedingungen einer Ansicht stehen in `baseFilters`, nicht in den Pills.

### Zeilen und Kacheln

| Bruch | Umstellung |
| --- | --- |
| `renderRow` an `CollectionList` und `RowList` gibt die Teile einer Zeile zurück (`RowParts`: `title`, `leading`, `description`, `meta`). Die Zeile richtet sich nach ihrer eigenen Breite: ab 28rem eine Zeile mit `meta` am Ende, schmaler `meta` unter dem Titel. | Die eigene Zeilenkomponente in eine Funktion `xRow(row): RowParts` umbauen; eigene `@container`, feste Breiten und die mobile Form der Zeile entfernen. |
| `renderTile` an `CollectionTiles` gibt die Teile einer Kachel zurück (`TileParts`: `title`, `leading`, `meta`, `body`, `footer`). Leading, Meta und das Menü stehen in der ersten Zeile, der Titel darunter über die ganze Breite, höchstens zwei Zeilen, als Überschrift. Im Fluss (`layout="flow"`) nimmt `renderTile` nur `title`, `leading`, `meta`. | Titel nach `title`, Icon-Fläche nach `leading`, Art, Quelle und ein kurzes Datum nach `meta`, Fachinhalt nach `body`, Zähler nach `footer`. Eigene Überschriften, Abstände und Tricks gegen ein überdecktes Menü entfernen. Mit Hooks im Inhalt kleine Komponenten als Teile übergeben. |
| `meta` von Zeile, Kachel und Fluss nimmt Einträge einer `MetaRow` (`MetaItem[]`), kein `ReactNode`. Jeder Eintrag steht 28 px hoch, ein Badge darin `rounded-control`. | Status als `{kind: 'badge', label, tone, dot: true}`, Herkunft als `{kind: 'link', label, href, external}`, Zähler als `{kind: 'count', count, label, icon}`, Kontext als `{kind: 'mark', label, icon, tone}`, Person als `{kind: 'person', person}`, ein Datum oder Betrag als `{kind: 'value', field, row}`, ein Feld des Formulars als `{kind: 'field', name}`. Feste Spaltenbreiten durch `width: 'sm'` und `align: 'end'` ersetzen. |
| `minTileWidth` hat die Vorgabe `18rem`. | Eigene `16rem` entfernen; die Kachel braucht die Breite für Kopf und Menü. |
| Die Teile einer Zeile oder Kachel sind passiv: Ein Knopf oder Menü in `renderRow` oder `renderTile` ist ein eigenes Bedienelement neben dem Menü der Zeile. `meimberg/no-own-buttons-in-zones` meldet `button`, `Button`, `IconButton`, `ActionButton` und `ActionMenu` darin. | Diese Knöpfe als `rowActions` beschreiben: `primary` für die direkte Aktion, `menu` für den Rest. |
| Das Menü einer Zeile oder Kachel hält alle Aktionen, die direkte zuerst; ihr Knopf steht nur in einer breiten Zeile oder Kachel. | Tests, die die Einträge des Menüs zählen, um die direkte Aktion ergänzen. |
| Ein Gruppenkopf zeigt vor der Beschriftung das Zeichen des Werts: Icon oder Punkt der Option, Bild einer Person oder eines Verweises. | Eigene `groupLabel`, die nur ein Zeichen davorsetzen, entfernen; die Optionen tragen `icon` und `tone`. Ein eigenes `groupLabel` bekommt `label`, die Standardbeschriftung der Gruppe. |

Ohne Bruch neu an den Inhalt-Bausteinen: `rowHref` als echter Verweis neben `onRowOpen`, `rowDraggable` mit `onRowDragStart` und `onRowDragEnd` für Ziele der Anwendung, `onRowGroupChange` zum Ziehen in eine andere Gruppe, `rowForm` für Felder, die in der eigenen Zeile speichern, `tileTone` und `tileEmphasis`, `emptyAll` neben `empty`, `alwaysGroups` mit `groupEmpty`, `groupDescription`, `groupSummary` und `groupActions`. `ListPage overlay` stellt ein Element der Anwendung über den unteren Rand des Inhalts, etwa eine Ablage während des Ziehens.

### Tabelle

`DataTable` ist auf TanStack Table neu und rendert aus Felddefinitionen: `columns` wird `fields`, `getRowKey` wird `getRowId`, eine eigene Zelle steht in `cells` unter der Kennung des Felds. Neu sind Sortierung über mehrere Spalten, Auswahl, Gruppierung mit Summen, feste Spalten, Spaltenbreiten, Virtualisierung, Server-Betrieb und die Zustände Laden, Fehler und Leer. In einer Liste steht sie als `CollectionTable`; die Summen stehen dann unter ihren Spalten, der Fuß zeigt nur Anzahl und Blättern.

### Liste innerhalb einer Seite

Eine Liste als Abschnitt einer anderen Seite ist eine `CollectionSection` mit derselben Sammlung: Werkzeugleiste mit `toolbar`, Inhalt je Ansichtsart in `content`, Auswahl mit `bulkActions`, Karte mit `framed`. Unter einer Tabelle zeigt sie keinen eigenen Fuß.

## Liste mit Detail (`ST-02`)

`ListDetailPage` ist neu: die Liste mit einem `DetailPanel` daneben, ab `lg` neben der Liste, schmaler als Blatt. `useUrlDetail` aus `@meimberg/ui/next` hält den geöffneten Eintrag als `?open=` in der Adresse. `status` des Panels nimmt `MetaItem[]`, die Felder stehen in `entries`. Ohne offenen Eintrag nimmt die Liste die ganze Breite; `minListWidth` hält sie neben dem Detail breit genug, `hideBesideDetail` am Feld lässt eine Spalte solange zurücktreten. Ein eigenes Detail als Schublade oder Dialog neben einer `ListPage` zieht hierher um.

## Datensatz und Formular (`ST-03`, `ST-04`)

Die gesteuerte Nutzung von `FormDialog` (`onSubmit`, `submitBusy`) und `FormField` (`label`, `error`, eigene Eingabe als Kind) bleibt gültig; jede Maske kann einzeln umziehen. Die Bausteine beschreibt das README im Abschnitt „Datensatz und Formular“, die Entscheidungen das Konzept unter „S-04 Vertrag“.

### Geändertes Verhalten

| Änderung | Umstellung |
| --- | --- |
| `Button` hat ohne Angabe `type="button"` und sendet ein umgebendes Formular nicht mehr ab. | `type="submit"` an jeden `Button`, der ein `<form>` absendet; `SaveButton` setzt es selbst. Keine Lint-Regel meldet die Stellen; die Suche nach `<form>` findet sie. |
| `FormDialog` gibt den Fokus beim Schließen dem Element zurück, das ihn beim Öffnen hatte, auch ohne Radix-Auslöser. | Eigenes Zurücksetzen auf den Auslöser streichen. |
| Jede Eingabe mit `invalid` zeigt Rahmen und Fokusring in der Fehlerfarbe; `markdown-editor` zeigt einen Fokusring. | Sichtprüfung. |
| Ein Menüeintrag mit Kürzel trägt das Kürzel nicht im Namen; `aria-keyshortcuts` nennt es. | Tests suchen nur die Beschriftung. |
| `KpiTile` mit `tone` färbt auch den Wert. | Sichtprüfung. |
| `DurationField` zeigt leer den Platzhalter „h:mm“ statt „0:00“, `TimeField` „hh:mm“. | Tests, die „0:00“ für ein leeres Feld erwarten, anpassen. |
| Das X einer Auswahl an Datum, Zeitpunkt, Monat und Zeitraum heißt „Leeren“ (`recordField.clear`) und steht im Feld statt als Knopf daneben. | Tests suchen „Leeren“ im Feld statt „Datum löschen“ daneben. |

### Formulare umstellen

Ein Formular in v3 hält Werte, Fehler und den Zustand des Speicherns selbst und reicht sie gesteuert an `FormField`. In v4 hält `useRecordForm` all das; Dialog, Formularseite und Datensatzseite lesen es aus `form`.

1. **Felder.** Die Felder kommen aus den Felddefinitionen der Sammlung, die die Listen schon brauchen; Felder, die nur das Formular kennt, kommen als weitere Definitionen dazu. Was nur im Client steht, etwa `renderOption` mit JSX, kommt an den Platz oder über `extendFields` in ein Client-Modul.
1. **Schema.** Ein vorhandenes zod-Schema geht direkt an `schema`; `zodResolver` entfällt.
1. **Speichern.** Dialog und Formularseite speichern ausdrücklich (`save: {mode: 'explicit', submit}`). `submit` antwortet mit `FormSaveResult` statt zu werfen; Prüffehler stehen am Feld und in der Fehlerübersicht, nicht in einem Toast.
1. **Dialog.** `FormDialog` bekommt `form` statt `onSubmit`, `submitBusy` und `submitDisabled`. Er ruft `form.submit`, schließt nach dem Erfolg, zeigt die Fehlerübersicht und fragt bei Abbrechen, Escape und Klick daneben, wenn Änderungen da sind. Der Inhalt sind `RecordFields` statt `FormSection`, `FormRow` und `FormField` mit eigener Eingabe.
1. **Seite.** Eine Seite, die nur ein Formular ist, wird `FormPage` mit `sections` und `cancel`. Eine Seite, die einen Datensatz zeigt und bearbeitet, wird `RecordPage`; ihre Speicherweise folgt `R-17`: ausdrücklich, wenn der Server je Speichern eine Version schreibt oder mehrere Felder gemeinsam prüft, sonst je Feld. Ohne `form` liest `RecordPage` nur.
1. **Verlassen.** Eigene Abfragen vor dem Verlassen entfallen; `Form` fragt bei `beforeunload` und bei Klicks auf eigene Verweise. Navigation aus dem Code nimmt `useGuardedRouter` aus `@meimberg/ui/next` statt `useRouter`. Die Zurück-Taste des Browsers fragt nicht.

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
    <FormDialog open={open} onOpenChange={onOpenChange} title="Projekt bearbeiten" purpose="save" form={form}>
      <RecordFields fields={[{field: 'name', required: true}, {field: 'due', actions: ['now', 'clear']}]} columns={2} />
    </FormDialog>
  )
}
```

Werte, Fehler, der Zustand des Speicherns, das Schließen nach dem Erfolg und die Abfrage bei Änderungen kommen aus `useRecordForm` und `FormDialog`. `required` am Platz ist nur die Markierung; ob ein Wert Pflicht ist, entscheidet das Schema. Ein Feld, das leer bleiben darf, trägt `optional` statt eines „(optional)“ im `hint`.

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

### Kopfreihe eines Datensatzes

Die Kopfreihe (`RecordFields layout="chips"`) gibt jedem Eintrag dieselbe Form: 28 px hoch, `rounded-control`, in `caption`, wie die Pills der Werkzeugleiste. Eine Angabe neben der Reihe ist ein Feld der Reihe, kein freies Element.

| Verhalten | Umstellung |
| --- | --- |
| Der Chip einer Auswahl öffnet ein Menü (`menu`, `menuitemradio`); „Leeren“ ist ein Eintrag des Menüs. | Tests: `getByRole('button', {name: 'Status: Offen'})` und `menuitemradio`. |
| `editor` am Platz eines Chips rendert den Inhalt des Popovers, nicht den Chip; den Chip rendert die Bibliothek und liest `display`. Der Editor bekommt `appearance: 'chip'` und schließt mit `onCommit`. | Eine eigene Auswahl wie ein Kontext-Dropdown entfällt: das Feld bekommt Icons an seinen Optionen und steht ohne `editor` in der Reihe. Ein Editor, der bleibt, rendert nur seine Liste, ohne eigenen Auslöser. |
| Eine Mehrfachauswahl zeigt ihre Werte als Chips mit Kreuz und daneben einen Chip mit Plus, der die Eingabe öffnet. | Eine eigene Tag-Auswahl durch ein `multiSelect`-Feld mit `create` ersetzen. |
| Ein Feld, das am Platz nicht bearbeitet wird, ist ein nur lesbarer Chip derselben Form; `status` von `RecordPage` und `DetailPanel` nimmt `MetaItem[]`. | Badges neben der Reihe, etwa Herkunft oder Status, als Felder mit `readOnly` in die Reihe nehmen; `meimberg/no-badge-beside-chip-fields` meldet `Badge` und `Chip` neben `RecordFields layout="chips"`; im Kopf `status={[{kind: 'field', name: 'status', readOnly: true}]}`. |
| `RichTextField` liest auf einer Fläche mit Rahmen, Überschriften in der Größe des Fließtexts, lange Texte bis 240 px mit „Mehr anzeigen“. HTML liest es mit `format="html"`. | Eigene Rahmen oder Trennlinien um lesenden Rich Text entfernen; `maxHeight` für eine andere Grenze. Eigene Typografie für Mail-Inhalte durch `MarkdownRenderer format="html"` oder `RichTextField format="html"` ersetzen. |
| Unter offenen Eingaben steht ein nur lesbares Feld im Rahmen eines Felds. | Eigene graue Kästen für lesende Werte durch `readOnly` am Platz ersetzen. |

Am Platz eines Felds gibt es dazu `disabled` mit Grund, `trailing`, `labelHidden`, `loading` und `collapsed`; an der Definition `placeholder`, `visibleWhen`, `dependsOn` mit mehreren Feldern, `loadOptionsFor`, `secret`, `multiline` und den Typ `color`.

### Dialoge

| v3.2.0 | v4.0.0 | Umstellung |
| --- | --- | --- |
| `maxWidth` in Pixeln | `size` (`sm` 480, `md` 620, `lg` 800, `xl` 1024 px) | `maxWidth={480}` wird `size="sm"`, über 620 px `lg` oder `xl`. |
| `submitIcon`, `submitTone` mit jedem Ton, `submitLabel` als `ReactNode` | `purpose` (`create` mit Plus, `save` mit Haken) für Beschriftung und Icon des Speichern-Knopfs; `submitTone` kennt nur `destructive`, `submitLabel` ist Text. | `purpose="create"` an Anlege-Dialogen, sonst `save`; `submitIcon` und `submitTone="success"` entfernen. |
| `footerActions` als `ReactNode`, `footerInfo` als `ReactNode` | `footerActions: Action[]` (Knöpfe mit Rahmen vor Abbrechen, ab dem dritten im Menü), `secondaryActions: Action[]` für Nebenaktionen wie Löschen, `footerInfo` als Text | Knöpfe im Fuß als Aktionen beschreiben. |
| Icon-Kachel im Titel von Hand | `icon` mit `iconTone` | Eigene Kacheln ersetzen. |
| – | `titleField`, `headerActions` (etwa ein Verweis mit `external`), `headerEnd` für passiven Inhalt, `submitShortcut` für Cmd+Eingabe | Nach Bedarf. Mit einem Formular, das je Feld speichert, zeigt der Dialog nur „Schließen“ und speichert beim Schließen, was offen ist. |

## Übersicht (`ST-06`)

Die Karten einer Übersichtsseite stehen in `Dashlet`: Kopf aus `title`, `count`, `description`, `meta`, `actions` als Daten und `allHref` („Alle anzeigen“), darunter der Inhalt, mit `loading`, `empty` und `flush`. Zeilen in einem Dashlet sind eine `RowList` mit `renderRow`. Eine Kachel, die woandershin führt, ist eine `KpiTile href` oder `SelectableTile href`; eine `KpiTile` filtert oder verweist, nicht beides. `KpiTile field` liest Beschriftung, Format und Ton aus der Felddefinition. Bruch: `DashboardCard` entfällt; die Props von `SelectableTile` sind eine Vereinigung aus Schalter (`onClick`) und Verweis (`href`).

## Tastatur und Command-Palette

Jeder Seitentyp bringt seine festen Kürzel mit: `/` fokussiert die Suche, `F` öffnet den Filter, `C` führt die Aktion mit `create: true` im Seitenkopf aus, `J` und `K` gehen zum nächsten und vorherigen Eintrag, `X` wählt aus, Escape schließt das Detail, `?` zeigt die Übersicht. Eine Aktion mit `shortcut` im Seitenkopf, in `toolbarActions`, in `bulkActions`, als Zeilenaktion, im `DetailPanel` und im `FormDialog` läuft auf ihre Taste. Eine Taste ohne Cmd, Strg oder Alt gilt nicht, solange der Fokus in einem Textfeld steht; ein eigenes Kürzel bestimmt das mit `whileTyping`.

Umstellung: `shortcut: 'c'` an Anlege-Aktionen durch `create: true` ersetzen, eigene Listener für dieselben Tasten entfernen, die Suche der Anwendung als `commandPalette={{search}}` an `AppShell` geben. Eigene Bausteine binden Tasten über `useShortcuts` oder `useActionShortcuts`.

## Tests

| Änderung | Umstellung |
| --- | --- |
| `meimberg-ui-check-stories` prüft ohne `--layers` die Ordner `layout`, `particles`, `atoms`, `molecules`, `organisms` und `templates` statt nur `atoms`, `molecules`, `organisms`. | Eine Anwendung mit solchen Ordnern ergänzt Stories oder setzt `--layers`. |
| Listen mit `layout="fill"` oder `maxHeight="fill"` rendern in jsdom alle Zeilen, weil jsdom kein Layout rechnet. | Tests, die ein Fenster der Virtualisierung erwarten, setzen eine feste `maxHeight`. |
| Namen in der Oberfläche: `UserMenu` endet auf „Benutzermenü“, Menüeinträge ohne Kürzel, Pills ohne Operator, der Chip einer Auswahl mit `menuitemradio`, „Leeren“ statt „Datum löschen“. | Abfragen nach Rolle und Namen anpassen. |
| Story-Typen mit `StoryObj<typeof meta>` brauchen bei einer Komponente mit Vereinigung als Props, etwa `SelectableTile`, `StoryObj` ohne Typ. | Typ der Story anpassen. |
| Story-Titel im Storybook der Bibliothek beginnen mit „01 Tokens“ bis „08 Beispiele“. | Verweise auf Stories der Bibliothek anpassen, etwa `08-beispiele-ticket--ticket`. |

`renderWithUi` und `@meimberg/ui/testing/setup` bleiben, wie sie waren.

## Lint-Regeln

Die Regeln, ihre Schalter und die Gruppen für Apps beschreibt das README im Abschnitt „ESLint-Regeln für Apps“. Für die Migration zählt: Die Regeln zur Liste melden freie Slots, Handler im Einstieg und Sammlungen ohne Listen-Baustein; die Regeln zu Zonen melden eigene Knöpfe in Zeilen, Kacheln und passiven Teilen eines Kopfs und rohe Badges neben der Chip-Reihe; die Regeln zu Zahl, Bewegung und Ton melden rohe Formate, Zeiten und Tonfarben als Schrift. `recommended` setzt sie auf `warn`; mit der Migration werden sie zu `error`, über `listRules`, `zoneRules`, `motionRules` und `colorRules`. `no-server-icon-props` ist nicht in `recommended` und gilt mit `serverComponentRules` für die Routen-Dateien. Der Lauf über Pulse vor der Umstellung steht am Ende dieses Dokuments, der Lauf aller Regeln über Pulse auf v4 im Konzept unter „Durchsetzung“.

## Von einem Vorab-Tag auf 4.0.0

Nach `v4.0.0-next.3` haben sich noch die folgenden Teile geändert. Wer auf `next.3` steht, stellt nur diese Zeilen um; die Einzelheiten stehen in den Abschnitten oben.

| Bereich | Bruch nach `next.3` | Abschnitt |
| --- | --- | --- |
| Unterpfade | `@meimberg/ui/atoms/icons` und `@meimberg/ui/molecules/rich-text-field` entfallen ohne Weiterleitung, ebenso `molecules/markdown-renderer` und `molecules/icon-picker`. | Importe und Unterpfade |
| Bausteine | `ItemActionsMenu`, `DetailField`, `DetailDialogWrapper` und `DashboardCard` entfallen. | Entfallene Bausteine |
| Theme | Ein Theme setzt keine Typo-Skala mehr. | Tokens und Theme |
| Kopfleiste | `AppShell.headerEnd` wird `headerActions`, `themeToggle`, `userMenu`. | Rahmen der Anwendung |
| Zonen | `Page.actions` nur `Action[]`; `PageHeader`, `SectionCardHeader`, `CardActions`, `EmptyState`, `InfoBanner` nehmen Aktionen; `meta` und `status` nehmen `MetaItem[]`. | Seitenkopf, Aktionen und kleine Zonen |
| Werkzeugleiste | Schnellfilter ohne Operator, „Weitere Filter“ statt zweiter Zeile, `defaults.pinnedFilters`; `FilterMenu.hiddenPinned` und `filterMenu.hiddenCount` entfallen, `filterAs: 'menu'` an Ja/Nein-Feldern entfällt. Die Suche steht nur mit einem durchsuchbaren Feld. | Schnellfilter der Werkzeugleiste |
| Zeilen und Kacheln | `renderRow` gibt `RowParts`, `renderTile` gibt `TileParts`; `minTileWidth` 18rem; Zeichen im Gruppenkopf. | Zeilen und Kacheln |
| Kopfreihe | Chip-Familie, Editor im Popover, Rich Text lesend auf eigener Fläche. | Kopfreihe eines Datensatzes |
| Dialog | `size`, `purpose`, `icon`, `iconTone`; `submitIcon` entfällt, `footerActions` nimmt `Action[]`. | Dialoge |
| Busy | `Button` und `IconButton` zeigen bei `busy` den `Spinner` an Stelle des Icons. | – |
| Überschriften | Seit `next.4`: Gruppen und Kacheln einer `ListPage` stehen als `h2` und `h3` unter der Seitenüberschrift statt als `h3` und `h4`; in einer `CollectionSection` folgen sie ihrem `headingLevel`. Tests einer Anwendung, die nach der Ebene fragen, ziehen nach. | Zeilen und Kacheln |

Ohne Bruch kamen nach `next.3`: Command-Palette und feste Kürzel, `rowDraggable`, `removeRows` und `loadFromStart`, `alwaysGroups` je Feld, `filterScope: 'page'`, `titleField` an `Page` und `PageHeader`, `form.optionsOf`, `dependsOn` mit mehreren Feldern, `placeholder` an der Definition, `removable` und `avatarName` am Dateifeld, `MetaRow`, `Dashlet`, `TargetPicker`, `SingleCardPage`, `NotFoundState`, `NoAccessState`, `MarkdownRenderer format="html"`, `loading` und `collapsed` am Platz, und `useIsMobile` mit der Breite schon im ersten Render. Seit `next.4` ohne Bruch: Enter in Befehlspalette und Feldsuche wählt den ersten Treffer, `ScrollableContent label`, scrollende Rahmen per Tastatur erreichbar.

## Von 4.1 auf 5.0 (`E-12`, Teil C)

Die Filterleiste steht in einer Karte, die Ansichten und die Gruppierung über ihr sind Segmentgruppen, und der Hauptknopf ist fast schwarz. Kein Export entfällt; was sich in der Bedeutung ändert, steht hier und im Changeset. Eine Anwendung, die ihre Listen mit `ListPage` und `CollectionSection` baut, ändert nur Tests und Selektoren.

| Bereich | Bruch | Umstellung |
| --- | --- | --- |
| `quickFilterGroups` | `label` ist nicht mehr eine sichtbare Überschrift über der Gruppe, sondern ihr zugänglicher Name; im Menü „Weitere Filter“ steht er weiter als Überschrift. Eine Gruppe bricht nie mehr in eine zweite Zeile um (`data-slot="filters"` trägt kein `flex-wrap`); was nicht passt, rückt als Ganzes in „Weitere Filter“. | Ein Name, der nur über der Gruppe stehen sollte, entfällt; die Gruppen so ordnen, dass die wichtigste vorn steht. Reihenfolge der angehefteten Filter: Auswahl, Priorität, Fälligkeit, Umfangsschalter. |
| Suche | Die Suche der breiten Werkzeugleiste ist eine Lupe (`data-slot="search-toggle"`, Name „Suche“ / `labels.search`), die das Feld erst öffnet; vorher steht kein `role="search"` und kein Textfeld im Dokument. Unter `md` steht das Feld wie bisher. Die Taste `/` öffnet und fokussiert. | Tests öffnen die Suche vor dem Tippen (`user.click(getByRole('button', {name: 'Suche'}))`) oder drücken `/`. Kein Selektor auf das Feld ohne Öffnen. |
| `FilterRow` | Neben einer `Toolbar` derselben Sammlung rendert sie nichts mehr: die Leiste zeigt die gesetzten Bedingungen selbst, im Sekundärbereich ihrer Karte, die Werte eines angehefteten Felds mit `input: 'tags'` als entfernbare Schlagwörter, den Suchbegriff in ihrem Feld statt als Chip. | `<FilterRow />` aus der eigenen Seite entfernen, wo daneben eine `Toolbar` steht; `ListPage` und `CollectionSection` tun es selbst. Ohne `Toolbar` bleibt sie die Reihe von Chips. |
| Karte | `data-slot="toolbar"` ist die Karte (`Card`); die Zeile darin trägt `data-slot="toolbar-row"`, darunter `data-slot="card-secondary"`. `className` an `Toolbar` landet auf der Karte. | Selektoren und Tests, die Abstände der Leiste lesen, auf die Zeile umstellen. |
| Gruppierung | Auf einer `ListPage` steht die Gruppierung als Segmentgruppe rechts über der Karte (Flach und ein Segment je gruppierbares Feld, höchstens vier Felder); das Anzeige-Menü hat dort keine Gruppierung mehr. Mit mehr gruppierbaren Feldern, ohne `ListPage` und in `CollectionSection` bleibt sie im Anzeige-Menü. | Felder, die keine Gruppierung sein sollen, mit `groupable: false` ausnehmen. |
| Ansichten | `ViewTabs` ist eine Segmentgruppe in 28 px statt unterstrichener Tabs; die Dichte ändert nur noch Abstände. | Nichts zu tun, Tests nach Tab-Höhe anpassen. |
| Anzeige | `DisplayMenu` ist ein Icon-Knopf; sein Name „Anzeige“ ist `aria-label` und Tooltip. | Tests finden ihn weiter über den Namen. |
| Chips | Die Chips einer Priorität (`role: 'priority'`) zeigen in der Leiste Punkt und Zahl ohne Wort; das Wort ist Tooltip und Name („Hoch, 12 Zeilen“). Die Chips einer Fälligkeit (`role: 'due'`) zeigen keine Zahl mehr. | Tests, die nach dem Text eines Priorität-Chips suchen, suchen nach dem Namen. |
| Umfangsschalter | Ein angeheftetes Ja/Nein-Feld mit `role: 'done'` ist der Schalter „Erledigte“ (Beschriftung `labels.true` des Feldes, sonst `filterMenu.chipDone`, neuer Text) und sagt seine Bedingung durch seinen Zustand: aus ist `is false`, an ist keine Bedingung. Die Bedingung `done is false` einer Ansicht steht nicht mehr als Chip da. Bedingungen von Filtern in „Weitere Filter“ stehen nicht mehr als Chips im Sekundärbereich; die Zahl am Menü zählt die Bedienelemente darin, die an sind (eine Pill mit Wert, ein gedrückter Schalter oder Chip). Der Auslöser eines angehefteten Tag-Felds nennt die Werte nicht mehr, er zählt sie; sie stehen als Schlagwörter im Sekundärbereich. Ja/Nein-Schalter sind neutral getönt, solange sie an sind. | Tests, die einen Chip „Erledigt ist Nein“ erwarten, fragen den Schalter ab. |
| Texte | Neue Pflichtschlüssel in den Sprachpaketen: `ToolbarLabels.search`, `grouping`, `groupFlat`, `groupBy`; `FilterMenuLabels.chipDone` („Erledigte“); die Gruppe `tag` (`TagLabels`: `remove`, `add`) in `BadgesMessages` seit Teil A. Das deutsche Paket bringt sie mit. | Wer ein eigenes, vollständiges Sprachpaket pflegt, ergänzt sie. |
| Schliff | `Button` und `IconButton` mit `variant="solid"` und `tone="primary"` sind fast schwarz (Rolle `state-ink`) statt blau. `eyebrow` und die Seitenleiste setzen Satzschrift in 12 px und Gewicht 500 statt Versalien; `ContextTile` und andere Stellen sind höchstens 600 stark. `KpiTile icon` steht ohne Kasten. | Ein Theme, das den Hauptknopf blau halten will, überschreibt `state-ink` in seinem Stylesheet. Eigene Klassen mit `uppercase tracking-*` für Beschriftungen entfallen. |

Das Beispiel [`src/examples/aufgabenliste`](../src/examples/aufgabenliste/README.md) zeigt die Seite nach dem Entwurf: die Ansichten mit Zahlen links, die Gruppierung rechts, die Filterkarte mit Kontext, Bucket, Schlagwörtern, der Priorität als Chips, der Fälligkeit und den Schaltern „Erledigt“ und „Nur aktuell“ (ein abgeleitetes Feld über `value`).

## Von 5.0 auf 5.1 (`E-12`, Teil D)

Fünf Lücken, die eine Anwendung beim Umstieg auf 5.0.0 fand. Kein Export entfällt und nichts bricht; eine Anwendung kann ihren eigenen Code für die folgenden Stellen durch die Muster ersetzen.

| Stelle | Was neu ist | Was eine Anwendung ändert |
| --- | --- | --- |
| Schlagwörter in Zeile und Kachel | `MetaItem` `{kind: 'value'}` mit einem Feld, das `input: 'tags'` hat, zeigt `Tag`s in der Farbe der Optionen; `{kind: 'tags', tags: [{label, tint?}], max?}` für Daten ohne Feld. Mehr als `max` (Vorgabe 3) steht als „+n“. | Eigene `Badge`-Reihen für Schlagwörter in `meta` entfallen; ein `{kind: 'badge'}` mit Schlagwort-Text wird ein `tags`-Eintrag. |
| Prioritätszähler auf Kacheln | `PressureChips` (`labels`, `counts`, `pressed`, `onPressedChange`, `extra`, `size="compact"`, `label`): dieselben Chips wie der Schnellfilter der Priorität, gesteuert und ohne Sammlung. | Eigene Kreise mit Zahl und Farbe durch `PressureChips` ersetzen; die Wörter der Stufen als `labels` geben. `Count` bekommt keinen Knopfmodus. |
| Eigene Farbtöne | Der Vertrag steht in `src/tokens/README.md`: `@utility tint-<name>` mit `--role-c`, `--role-text`, `--role-on`, hell und dunkel, 4,5:1, kein Rot und kein Amber. | Eigene Töne als Utility nach dem Vertrag schreiben und mit `state-tinted`, `state-soft` oder `state-solid` nehmen statt mit Deckkraft auf Farbklassen. |
| `FieldOption.tint` | Gilt an jeder Option einer Auswahl als Punkt: Zelle, Wert, Chip, Filter-Menü, Auslöser, Liste, Gruppenkopf. Mit `tone` an derselben Option gewinnt `tint`. | Eigene Punkte in Zellen und Filtern entfallen. Ein bisher folgenlos gesetztes `tint` an einer Auswahl ohne Rolle zeigt jetzt einen Punkt. |
| Erledigt-Schalter | Setzt die aktive Ansicht ein Ja/Nein-Feld mit `baseFilters`, steht kein Schalter und kein Ja/Nein-Chip dafür da (nicht in der Zeile, nicht in „Weitere Filter“); sonst wie bisher. Die Bedingung `state.filters` einer Ansicht ist davon nicht berührt. | Ansichten, die ein Feld festlegen („Aktuell“, „Erledigt“), tragen es in `baseFilters`, nicht in `state.filters`. |

## Abdeckung je Maske in Pulse

Stand 29.11.2026. Grundlage sind die Notizen der Sitzung, die Pulse auf dem Zweig `ui-v4` gegen `v4.0.0-next.3` umstellt, und die Durchsicht von Pulse `main` gegen `next.3`; geprüft gegen den heutigen Stand der Bibliothek. Alle Lücken, die Pulse gemeldet hat, sind in der Bibliothek geschlossen (Konzept, Lücken 93 bis 156). „Bleibt in Pulse“ ist deshalb Umstellung in Pulse, keine fehlende Mechanik; eigen bleiben darf nach `R-30` nur Fachinhalt. Die Kürzel `A-nn` verweisen auf die Durchsicht von Pulse.

### Seiten

| Maske | Seitentyp | Bausteine in v4 | Bleibt in Pulse | Offen in der Bibliothek |
| --- | --- | --- | --- | --- |
| Rahmen, jede Seite | Rahmen | `AppShell` mit `headerActions`, `themeToggle`, `userMenu`, `commandPalette`; `AppSidebar`, `Breadcrumbs` | Kopfleiste aus freien Elementen in Aktionen mit `count` umbauen (A-30); Suche für die Palette anschließen; Glieder ohne Seite ohne `href`, deutsche Labels (A-58) | nichts |
| Start (`/`) | `ST-06` | `Page`, `KpiTile href`, `Dashlet` | Eigene Einstiegskarten durch `KpiTile href` ersetzen (A-22); eine Zählung je Bereich für Seitenleiste, Start und Liste (A-53) | Töne der Anwendung an `KpiTile` (A-22) |
| Todo (`/todo`) | `ST-01` | `ListPage` im Server-Betrieb, `CollectionList`, `KpiTile filter` im Einstieg, `viewCounts`, `filterCounts`, `baseFilters`, `userDefaultView`, `groupSummary`, `groupActions` | Zeile in `RowParts` mit `MetaRow` aufteilen; `defaults.pinnedFilters` statt Liste je Ansicht (P-02); gemeinsames Kontext-Feld mit Icons und `maxValues: 1` (P-03); „Erledigt“ und „Nur aktuell“ als Schalter; Zahlen für „Überfällig“ und „Heute“ (A-02); eigene `groupLabel` streichen; `create: true` statt `shortcut: 'c'` | nichts |
| Bucket mit Tasks (`/buckets/[id]`) | `ST-01` | wie Todo | wie Todo; Erfassen und Synchronisieren als `Action[]` statt freier Knöpfe (A-31); Kennzahlen im Kopf unabhängig vom Filter (A-53) | nichts |
| Bucket mit Inbox (`/buckets/[id]`) | `ST-01` | wie Inbox | Synchronisieren im Seitenkopf als Aktion statt `ReactNode`; sonst wie Inbox | nichts |
| Inbox (`/inbox`) | `ST-01` | `ListPage` im Server-Betrieb, `CollectionList` mit `groupBy: 'age'`, `filterWhen`, `filterValues: ['true']`, `emptyAll`, `KpiTile filter` | Zeile in `RowParts` mit `MetaRow` (A-13); Triage-Knöpfe als `rowActions`; Ja/Nein-Filter als ein Chip mit Zahl; eigenen Dialog „Kontext setzen“ streichen (A-10) | nichts |
| Mails (`/inbox/mails`) | `ST-01` | `ListPage` mit `nextCursor`, `groupBy: 'age'`, `emptyAll`, `removeRows`, `loadFromStart`, Untergrenze „50+“ im Gruppenkopf | Nach Archivieren `removeRows` oder `loadFromStart` statt Neuladen; Suche über `search` abschalten, wo der Server nicht sucht; Schublade des Details auf `ListDetailPage` oder denselben Dialog wie die Inbox festlegen (A-36) | nichts |
| Signals (`/signals`) | `ST-01` | `ListPage`, `CollectionTiles` mit `rowActions`, `onRowOpen`, `rowDraggable`, `onRowDragStart`, `onRowDragEnd`, `overlay` | Karte in `TileParts` mit kurzem Datum in `meta` (P-01); Ablage im `overlay` über `rowDraggable` statt nur bei Gruppierung nach Kontext; „Aktuell“ als `baseFilters` (A-01); Löschen mit `confirm` (A-33); deutsche Einträge im Zeilenmenü (A-55) | nichts |
| Garden (`/garden`) | `ST-01` | `ListPage`, `CollectionTiles`, `dependsOn` mit `optionsFor`, `orderRows` | Kachel in `TileParts` mit `MetaRow` statt fünf Badge-Arten (A-13, A-18); Ansichten über `baseFilters`; Löschen mit `confirm`; `create: true` an „Neu“ (A-34) | nichts |
| Cluster (`/garden/clusters/[id]`) | `ST-03` | `RecordPage` mit `titleField`, `status` als `MetaItem[]`, `properties`; `CollectionSection` mit `content` je Ansichtsart und `bulkActions`; `TargetPicker` | Kopf, Zurück-Zeile und Eigenschaftenkarte auf `RecordPage` umstellen (A-45); eigene Weiche Karten/Liste und die `BulkActionBar` als Kind durch `content` und `bulkActions` ersetzen; Verschieben und Hinzufügen über `TargetPicker` (A-47); Lösen mit `confirm` | nichts |
| Missions (`/missions`) | `ST-01` | `ListPage`, `CollectionTiles` mit `tileEmphasis`, `rowHref`, `alwaysGroups` je Feld, `groupEmpty` | Karte in `TileParts`; `alwaysGroups: {top: ['true']}` statt Umschalten nach Gruppierung; Hinweis für leere „Top Missions“ über `groupEmpty`; Kennzahl-Kacheln streichen, die die Tabs wiederholen (A-23) | nichts |
| Mission (`/missions/[id]`) | `ST-03` | `RecordPage`, `CollectionSection` oder `RowList` mit `rowForm`, `SectionCardHeader` mit `actions` | Eigenen Kopf auf `RecordPage` umstellen (A-45); Objective-Zeilen über `rowForm` statt eigenem Inline-Feld (A-28); Links „Alle anzeigen“ als Aktionen (A-35); Aufgabe öffnet das Todo-Detail (A-36) | nichts |
| Kontext (`/contexts/[id]`) | `ST-06` | `Page`, `Dashlet`, `RowList`, `KpiTile href`, `SelectableTile href` | Karten von `DashboardCard` und Vendor-`Card` auf `Dashlet` (A-48); Backlog, Bucket-Zustand und Posteingang als `RowList` (A-20); Knöpfe, die nur einen Toast zeigen, entfernen (A-62); `loading.tsx` an die echte Seite angleichen (A-51); doppelten Kontext-Umschalter klären (A-11) | nichts |
| Tags (`/tags`) | `ST-01` | zwei `ListPage`, `CollectionList`, `CollectionTiles layout="flow"` mit `weight`, Operator `all`, `CollectionBreakdown`, `filterScope: 'page'` | Wolke über `CollectionTiles layout="flow"` statt eigener Knöpfe; Seitenleiste „Eingrenzen“ über `CollectionBreakdown`; Auswahl der Tags mit `filterScope: 'page'`; eine Tag-Darstellung (A-16) | nichts |
| Einstellungen (`/settings`) | `ST-06` | `Page`, `KpiTile href` oder `SelectableTile href` | Eigene Karten der Übersicht durch Link-Kacheln ersetzen (A-22) | nichts |
| Profil (`/settings/profile`) | `ST-04` | `FormPage`, Dateifeld mit `deferred`, `preview: 'avatar'`, `removable: false`, `avatarName` | Avatar ohne eigene Eingabe; Zeitzone als Feld des Formulars statt eigener Speicherung (A-43); Breite wie die übrigen Einstellungen | nichts |
| Konten (`/settings/accounts`) | `ST-01` | `ListPage`, `CollectionTiles`, `rowActions`; Dialoge siehe unten | Eigenes Kartenraster mit vier Icon-Knöpfen auf `ListPage` mit `rowActions` umstellen, Zähler als `meta` (A-21, A-46) | nichts |
| Buckets eines Kontos (`/settings/accounts/[accountId]/buckets`) | `ST-01` | `ListPage` oder `CollectionSection`, `RowList` mit `rowForm` | Handgebautes Formular je Zeile durch `rowForm` mit denselben Feldern und Schema wie der Bucket-Dialog ersetzen (A-44); eigene Filterleiste auf die Werkzeugleiste | Zurück an `Page` (A-46) |
| Buckets (`/settings/buckets`) | `ST-01` | `ListPage` mit `layout="flow"`, `CollectionTiles`, Gruppenzeichen | Kachel in `TileParts`; Optionen mit Icon (A-05); Unterzeile mit richtigem Nomen (A-54) | nichts |
| Routing-Ziele (`/settings/routing-targets`) | `ST-01` | `ListPage`, `CollectionTiles`, `rowActions` | Eigenes Kartenraster auf `ListPage` umstellen, Knöpfe der Karte als `rowActions` (A-21, A-46) | nichts |
| Routing-Jobs (`/settings/routing-jobs`) | `ST-01` als Abschnitt | `Page` mit `CollectionSection`, `CollectionTable`, `rowActions.primary` | Deutsche Spalten und Aktion (A-55); Leerzustand mit `EmptyState action` | nichts |
| Evolution (`/settings/evolution`) | `ST-01` | `ListPage` mit `contained={false}` und `layout="flow"`, `CollectionList` | Stufen-Optionen mit Icon (A-05) | nichts |
| Taxonomien und Tag-Verwaltung (`/settings/taxonomies`) | `ST-01` | `ListPage`, `CollectionList`; Farbfeld im Dialog | Eigene Kästen auf eine Liste umstellen; Text der Tag-Verwaltung an die Maske angleichen (A-46) | Liste mit eigener Reihenfolge, per Tastatur verschiebbar (A-46); `RecordRows reorderable` deckt nur Kind-Zeilen eines Formulars ab |
| Anmelden, Kein Zugriff, unbekannte Adresse | Zustand einer Route | `SingleCardPage` mit `notice`, `NoAccessState`, `NotFoundState` im Rahmen mit Sammelroute | Beide Karten und die 404-Seite umstellen, Fehler beim Anmelden als `notice` (A-49) | nichts |

### Dialoge und Formulare

Ausdrücklich speichern heißt `useRecordForm` mit `mode: 'explicit'` und `FormDialog` oder `FormPage` mit `form`; je Feld heißt `mode: 'field'`. Mit `next.3` sind alle Übergänge der Formulare in Pulse zurückgebaut, bis auf das Konto-Detail.

| Maske | Bausteine in v4 | Speichern | Bleibt in Pulse |
| --- | --- | --- | --- |
| Seed anlegen, Cluster anlegen und bearbeiten, Cluster zu Mission | `FormDialog` mit `RecordFields`, `purpose="create"`, `icon` mit `iconTone` | ausdrücklich | Tags als `multiSelect` mit `create` statt eigener Auswahl (P-06); eigene Icon-Kachel im Titel durch `icon` (A-26) |
| Seed-Arbeitsfläche, Signal-Detail, Inbox-Detail | `FormDialog` mit `form`, `titleField`, `headerActions`, `secondaryActions`, Kopfreihe `RecordFields layout="chips"` | je Feld | Von `DetailDialogWrapper` auf `FormDialog` (A-24); Kontext als Feld mit Icons statt eigener Eingabe, Herkunft als nur lesbares Feld in der Reihe statt `Badge` (P-04); Fuß aus `secondaryActions` (A-25); Mail-Inhalt über `format="html"` (A-41); Seed-Ziel über `TargetPicker` |
| Mission anlegen und bearbeiten, Objective anlegen, Signal an Mission | `FormDialog` mit `RecordFields`, Löschen als Nebenaktion mit `confirm` | ausdrücklich | Breite als `size`, `purpose` statt eigener Knopftexte (A-27) |
| Signal anlegen | `FormDialog` mit `RecordFields`, Auswahl mit Icon und Beschreibung | ausdrücklich | Eine Felddefinition für Dialog, Mission und Capture (A-37) |
| Capture | `FormDialog` mit `submitShortcut`, `multiline: {min, max}`, `disabled` mit Grund, `collapsed` | ausdrücklich | Eigener Knopf „Titel überschreiben“ wird `collapsed` am Platz (A-42) |
| Todo anlegen | `FormDialog` mit `RecordFields`, `dependsOn`, `selectOnlyOption` | ausdrücklich | eine Prioritätsskala für Anlegen und Detail (A-17) |
| Todo-Detail | `FormDialog` mit `form`, Kopfreihe aus Chips, `headerActions` mit `external`, `loading` am Platz | ausdrücklich | Tags in der Reihe als `multiSelect` mit `create` (P-06); Laden der Objectives über `loading` statt eigenem Text (A-42); Titel nur einmal über `titleField` (A-28) |
| Konto anlegen und neu verbinden | `FormDialog`, Felder mit `visibleWhen`, `secret` | ausdrücklich | nichts |
| Konto-Detail | `FormDialog` mit `form`, `titleField` und `placeholder` an der Definition | je Feld | `EditableInlineHeading` durch `titleField` ersetzen, der letzte Übergang; lesende Angaben als `readOnly` statt eigener Spans (A-38) |
| Routing-Ziel anlegen | `FormDialog` mit `RecordFields`, `secret` | ausdrücklich | nichts |
| Routing-Ziel-Detail | `FormDialog` mit `form` im Feldmodus | je Feld | `DetailField` durch `readOnly` ersetzen |
| Kontext-Darstellung | `FormDialog` mit Feldtyp `color` | ausdrücklich | nichts |
| Bucket anlegen und bearbeiten | `FormDialog` mit `dependsOn` über mehrere Felder, `loadOptionsFor`, `input: 'segmented'`, `trailing`, `optional` | ausdrücklich | Vorab-Laden der Kandidaten und Neumontieren per `key` entfernen; `DetailField` und graue Kästen durch `readOnly` (A-38); „(optional)“ durch `optional` (A-39) |
| Triage, Verschieben, Inhalte hinzufügen | `TargetPicker` mit `selection="single"` oder `multiple` | – | Drei eigene Zielauswahlen ersetzen (A-47) |

### Offen in der Bibliothek

Die Durchsicht von Pulse schlägt einige Bausteine vor, die das Konzept nicht als Lücke führt. Sie sind weder gebaut noch abgelehnt:

- **Zurück an `Page`** (A-46): Nur `RecordPage` hat `back`; eine Liste unter einem Datensatz, etwa die Buckets eines Kontos, baut den Weg zurück über `Breadcrumbs`.
- **Liste mit eigener Reihenfolge** (A-46): eine Sammlung, deren Einträge der Benutzer per Ziehen und Tastatur ordnet.
- **Feste Farbe am `Avatar`** (A-08): `Avatar` färbt nur aus `colorSeed`.
- **Kennzahlen im Seitenkopf** (A-54): `meta` mit Einträgen `count` und `value` trägt Zahlen, ein eigenes Format für Kennzahlen mit Ton gibt es nicht.
- **Beschriftung der `KpiTile`** (A-23): Sie stand in Großbuchstaben (seit `E-12` Satzschrift) und bricht in zwei Zeilen um, auch mitten in einem Wort ohne Trennstelle.
- **Platzhalter der Suche** (A-07): Die Vorgabe ist „Suchen…“, nicht der Titel der Sammlung.
- **Platzhalter des Ladezustands** (A-51): `ListPageSkeleton` rendert Unterzeile und Aktionen so, wie die Anwendung sie übergibt, nicht als Platzhalter.
- **Töne der Anwendung an `KpiTile`** (A-22): `tone` kennt nur die Töne der Bibliothek.

## Lint-Lauf über Pulse vom 28.11.2026

Momentaufnahme: gelaufen gegen Pulse im Commit `69719b45` mit `@meimberg/ui` 3.2.0, vor der Umstellung. Die Regeln liefen lesend über alle 644 `.ts`- und `.tsx`-Dateien unter `io.meimberg.pulse/app/src`, mit einer ESLint-Konfiguration außerhalb beider Repositories. Die Regeln zu Zonen und zum Ton gab es damals noch nicht. Pfade in den Tabellen sind relativ zu `app/src/app/(app)/`, sofern sie nicht mit `components/` beginnen; dann sind sie relativ zu `app/src/`. Die Zahl in Klammern ist die Zahl der Befunde in der Datei.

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

Die folgende Tabelle geht die Abweichungen aus dem Abgleich vom 27.11.2026 durch (siehe [Patterns](patterns/README.md)). Der Befund zu `R-02` nennt drei Seiten und steht deshalb in drei Zeilen.

| Befund aus dem Abgleich | Gemeldet durch | Anmerkung |
| --- | --- | --- |
| `R-06`: Die Kontext-Kacheln über der Todo-Liste setzen denselben Filter wie das Dropdown in der Leiste (`todo/todo-view.tsx`, `ContextCardsStrip`). | `intro-is-passive` | `todo/todo-view.tsx`, Zeile 362: `ContextCardsStrip` mit `onChange` im `intro`. Dieselbe Regel meldet dort zwei `Chip` mit `onRemove` (Zeilen 336 und 347), die den Filter nach Mission und Objective im Einstieg zeigen. |
| `R-06`: Die Kacheln der Inbox filtern nach Medientyp (`inbox/components/InboxStatsBar.tsx`). | `intro-is-passive` | Gemeldet an der Verwendung, `inbox/inbox-view.tsx`, Zeile 225: `InboxStatsBar` mit `onSelect`. In der Datei des Bausteins meldet nur `no-raw-motion`; das betrifft den Befund nicht. |
| `R-06`: Die Kennzahlen über der Missions-Liste filtern mit eigenem Zustand (am Screenshot gesehen). | Nicht gemeldet | Im Quelltext gibt es nichts zu melden: Die vier `KpiTile` im `intro` von `missions/missions-view.tsx` haben keine Prop mit `on` und keinen Klick. Die Kachel „Aktiv“ ist über `variant` hervorgehoben, nicht gewählt. |
| `R-04`: Der Status-Filter erscheint erst, wenn eine Stage gewählt ist (`garden/components/GardenFilterBar.tsx`). | `no-free-list-slots` | Zeile 49: Rückgabetyp des Helfers, ein `Pick` über `ListPageProps` mit den Slots `filters` und `search`. Gemeldet ist die Bauweise, nicht die Bedingung vor dem zweiten Filter. |
| `R-08`: Die Tabs „Aktuell, Heute, Warten, Alle“ sind eine eigene Komponente (`todo/components/ShortcutTabs.tsx`). | `intro-is-passive` | Gemeldet an der Verwendung, `todo/todo-view.tsx`, Zeile 370: `ShortcutTabs` mit `onChange`. In der Datei des Bausteins meldet nur `no-raw-motion`. |
| `R-09`: Der Gruppierungs-Umschalter ist zweimal von Hand entwickelt und steht im Einstieg (`todo/components/GroupingToolbar.tsx`, `inbox/components/InboxGroupingToolbar.tsx`). | `intro-is-passive` | Gemeldet an der Verwendung: `todo/todo-view.tsx`, Zeile 376, und `inbox/inbox-view.tsx`, Zeile 233. Dazu zwei Stellen, die der Abgleich nicht nennt: `buckets/[id]/_components/BucketTaskView.tsx`, Zeile 129, und `BucketInboxView.tsx`, Zeile 137. Dass es zwei Bausteine für dieselbe Aufgabe sind, sieht keine Regel. |
| `R-09`: Die Sortierung steht im Filter-Slot (`garden/clusters/[id]/components/MembersToolbar.tsx`, `tags/tags-view.tsx`). | `no-free-list-slots` | `MembersToolbar.tsx`: Import von `FilterBar` (Zeile 7) und die Slots `filters`, `view`, `search`, `actions` (Zeilen 48, 65, 77, 80). `tags-view.tsx`: die Slots `filters`, `view`, `search`, `filterActions` (Zeilen 92 bis 95). Gemeldet ist der Slot, nicht dass sein Inhalt eine Sortierung ist. |
| `R-03`: Die Todo-Leiste hat drei Gruppen mit Trennlinien; Beschriftungen fallen weg, Chips schrumpfen zu Icons (`todo/components/FilterBar.tsx`). | `no-free-list-slots` | Zeile 95: Rückgabetyp des Helfers, ein `Pick` über `ListPageProps` mit den Slots `filters`, `search`, `filterTint`, `filterBelow`. Gemeldet ist die Datei, nicht der Überlauf. |
| `R-02`: Eigene Filterzeile ohne `ListPage` bei den Mails (`inbox/mails/mails-view.tsx`). | Nicht gemeldet | Siehe unten. |
| `R-02`: Eigene Filterzeile ohne `ListPage` in den Bucket-Einstellungen (`settings/buckets/buckets-view.tsx`). | Nicht gemeldet | Siehe unten. |
| `R-02`: Eigene Filterzeile ohne `ListPage` in den Evolution-Einstellungen (`settings/evolution/evolution-view.tsx`). | Nicht gemeldet | Siehe unten. |
| `R-30`: Ein eigener Filter-Chip mit Zähler steht neben dem `Chip` der Bibliothek (`todo/components/PrioFilterChip.tsx`). | Nicht gemeldet | Siehe unten. Die Datei, die ihn verwendet, ist über `no-free-list-slots` gemeldet. |

Was keine Regel erkennt:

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
