# @meimberg/ui

Produktneutrales Design-System (Komponenten) auf Basis von `@meimberg/ui/tokens` (Foundations). Aus der Pulse-App extrahiert, damit weitere Apps dasselbe Look-and-Feel — inklusive App-Gerüst — ohne Copy-Paste konsumieren können. Wird von der App via Next `transpilePackages` aus der Quelle gebaut (kein separater Build-Step).

**Domain-frei:** kein Import aus einem App-Baum (`@/*`), keine Fachlichkeit — erzwungen per `eslint.config.mjs` + `tsc`. Produktspezifische Semantik (bei Pulse: Prio-/Stage-/Vokabular-Farb-Tokens, Auth, Queries) bleibt in der jeweiligen App.

## Struktur

Sieben Ebenen, geschnitten nach der **Rolle** eines Bausteins nach Atomic Design, nicht nach seiner Bindung an Daten (Entscheidung `E-07` im [Konzept](docs/v4-konzept.md#e-07-ebenen)). Was eine Maske daraus macht, legt der [Pattern-Katalog](docs/patterns/katalog.md) fest.

| Ebene | Ordner | Regel | Inhalt |
| --- | --- | --- | --- |
| Tokens | `src/tokens/` | Nur CSS, keine Bausteine; als einzige Ebene je Marke austauschbar | `brand.css` (Farben, Radius, Schatten, Schriftfamilie: nur das setzt ein Theme), `system.css` (Typo-Skala, benannte Abstände, die festen Maße von Feld, Zeile und Zelle, Brücke zu Tailwind, Varianten, Animationen, Base und Utilities), `motion.css`, `themes/demo.css`; Einstieg `index.css` (`@meimberg/ui/tokens`) |
| Layout | `src/layout/` | Anordnung ohne Bedienung | `Stack`, `Grid`, `Surface`, `PageContainer`, `ScrollableContent`, `FormRow` |
| Particles | `src/particles/` | Material der Atoms, ohne Bedienung und ohne eigenen Textzusammenhang | `Icon`, `IconByName`, `icons`, `Text`, `Heading`, `Logo`, `BadgeDot`, `Spinner`, `Kbd`, `Sparkline`, `PercentBar`, `FormHelpText`, `Count`, `ContextTile`, `EventMarker` |
| Atoms | `src/atoms/` | Das kleinste Element mit eigener Funktion, aus Particles und Vendor-Bausteinen; ein Atom darf ein anderes spezialisieren | Controls (`Button`, `IconButton`, `ActionButton`, `ActionMenu`, `Select`, `Combobox`, `TextField`, `NumberField`, `DatePicker`, `SearchInput`, `SegmentedControl`, `Checkbox`, `Switch`, `Chip`, `SelectableTile`, …) und Anzeige (`Badge`, `Avatar`, `Donut`, `WeightDots`, `FieldValue`, `RecordValue`, `MarkdownRenderer`, …) |
| Molecules | `src/molecules/` | Eine einfache Gruppe mit einer Aufgabe, etwa ein Formularfeld | `FormField`, `EditableInlineHeading`, `MultiSelect`, `FieldInput`, `RecordField`, `DateTimePicker`, `FileField`, `TagInput`, `FormActions`, `FormErrorSummary`, `SaveBar`, `InfoBanner`, `EmptyState`, `KpiTile`, `CollapsibleSection`, `EditableSection`, `SectionCardHeader`, `CardActions`, `SelectedItemsBar`, `Breadcrumbs`, `UserMenu`, `ViewTabs`, `FilterMenu`, `FilterChips`, `PressureChips`, `TagList`, `FilterRow`, `ListFooter`, `TargetPicker` |
| Organisms | `src/organisms/` | Ein eigenständiger Bereich aus Atoms, Molecules und Organisms, etwa das ganze Formular | `Form`, `TileGrid`, `FormSection`, `RecordFields`, `RichTextField`, `IconPicker`, `MetaRow`, `PageHeader`, `FormDialog`, `ActionInputDialog`, `ActionInputForm`, `DataTable`, `RowList`, `CollectionTable`, `CollectionList`, `CollectionTiles`, `CollectionSection`, `Toolbar`, `DisplayMenu`, `BulkActionBar`, `ListAside`, `RecordRows`, `RecordHistory`, `DetailPanel`, `Dashlet`, `AppSidebar`, `CommandPalette`, `ShortcutOverview`, `IconUploadCropDialog`, `markdown-editor`, … |
| Templates | `src/templates/` | Rahmen, Seitentypen und die Zustände einer Route | `AppShell`, `SubNavLayout`, `Page`, `ListPage`, `ListPageSkeleton`, `ListDetailPage`, `RecordPage`, `FormPage`, `SingleCardPage`, `NotFoundState`, `NoAccessState`, `RouteErrorState` |

Im Storybook stehen die Ebenen in dieser Reihenfolge von „01 Tokens" bis „07 Templates", die Beispiele unter „08 Beispiele". Wohin ein Baustein aus v3 umgezogen ist, steht im Konzept unter „Zuordnung alt nach neu".

`src/ui/` ist keine Ebene. Dort liegen nur die unveränderten shadcn- und Radix-Primitives (Dialog, Popover, Sheet, Sidebar, Card, …). Eigenbauten liegen nie dort; Abweichungen von Upstream stehen unter „Vendor-Änderungen".

## Import-Pfade

| Import | Inhalt |
| --- | --- |
| `@meimberg/ui` | Root-Barrel: alle Atoms, Molecules und Organisms außer den schweren Subpaths unten, dazu `cn`, `useIsMobile`, `UiProviders`, die i18n-Hooks, `Toaster`/`toast` und die Vokabular-Typen (`ControlSize`, `Tone`, `Breakpoint`, `IconComponent`). |
| `@meimberg/ui/icons` | Lucide-Icons plus semantische Aliase (`SaveIcon`, `DeleteIcon`, `EditIcon`, `AddIcon`, `CloseIcon`, `CancelIcon`, `OpenExternalIcon`); separates Barrel wegen Namens-Kollisionen. Der frühere Pfad `@meimberg/ui/atoms/icons` entfällt mit v4. |
| `@meimberg/ui/organisms/markdown-editor` · `@meimberg/ui/organisms/rich-text-field` · `@meimberg/ui/atoms/markdown-renderer` · `@meimberg/ui/organisms/icon-picker` | Schwere Bundles (TipTap, react-markdown, komplette Lucide-Registry) — bewusst nur per Subpath. `FieldInput` und `RecordField` laden `RichTextField` erst, wenn ein Feld `richText` erscheint. Den Renderer bringen `RecordHistory` und damit `RecordPage` für Mitteilungen mit. `MarkdownRenderer` rendert Markdown oder mit `format="html"` bereinigtes HTML, etwa einen Mail-Inhalt, in derselben Typografie: `typography="document"` (Vorgabe) wie eine Inhaltsseite, `damped` in Feld, Dialog oder Panel mit Überschriften in der Größe des Fließtexts. HTML wird im Browser mit `DOMParser` in ein inertes Dokument gelesen und mit demselben Schema wie Markdown bereinigt (keine Skripte, Styles, Ereignis-Attribute, Formulare und unsicheren Adressen); auf dem Server und bis zur Hydration steht ein leerer Block. |
| `@meimberg/ui/ui/*` | Einzelne Vendor-Primitives (`dialog`, `popover`, `card`, `alert-dialog`, …) für Fälle ohne eigene Komponente. |
| `@meimberg/ui/providers` | Provider-Contract (`UiProviders`). |
| `@meimberg/ui/i18n/de` | Deutsches Sprachpaket (`de` für `<UiProviders {...de}>`). |
| `@meimberg/ui/tokens` | Foundations/Preset (Tailwind-v4-Tokens, Custom-Variants, Base-Resets, Utilities) — als CSS `@import`. |
| `@meimberg/ui/themes/demo` | Erfundenes Demo-Theme als Vorlage für ein eigenes Theme (siehe „Themes, Maße, Bewegung"). |
| `@meimberg/ui/collection` | Der reine Teil ohne React und ohne Client-Code: Felddefinitionen, Zustand einer Sammlung, Adresse (`parseCollection`, `serializeCollection`), `applyFilters`, `applySearch`, die Formate und die Daten des Formulars und der Datensatzseite (`validateSchema`, `formErrorsFromIssues`, `formErrorsFor`, `FormSaveResult`, `recordPaging`, …). Für Server-Komponenten, Server-Aktionen, Route-Handler und Skripte; dieselben Namen exportiert auch das Root-Barrel. |
| `@meimberg/ui/next` | Next.js-Adapter: `useUrlCollection` hält den Zustand einer Sammlung in der Adresse (`next/navigation`), `useUrlDetail` den geöffneten Eintrag einer `ListDetailPage` (`?open=`), `useGuardedRouter` ist der Router, der vor dem Verlassen ungespeicherter Änderungen fragt. Der einzige Pfad mit Next-Importen; `next` ist dafür optionaler Peer (`>=15`). |
| `@meimberg/ui/eslint` | ESLint-Regeln für Apps (siehe § ESLint-Regeln für Apps). |
| `@meimberg/ui/styles.css` | Stylesheet des DS-Storybooks (Tailwind + Tokens + Radix-Animationen). |
| `@meimberg/ui/testing` · `@meimberg/ui/testing/setup` | Test-Helper (`renderWithUi`) und Vitest-Setup (jest-dom + jsdom-Polyfills), siehe „Testen in Apps". |

## Getting Started — neue App aufsetzen

Voraussetzungen: Next.js (App Router), React 19, Tailwind CSS v4. Eine lauffähige Vorlage mit allen Schritten liegt unter [`examples/next-starter/`](examples/next-starter/); CI baut sie bei jedem Push und Tag.

### 1. Dependencies

```jsonc
// package.json der App
"dependencies": {
  "@meimberg/ui": "npm:@meimberg-io/ui@X.Y.Z", // Version eines Release
  "next-themes": "^0.4.6",
  "sonner": "^1.7.4",
  "react-hook-form": "^7.61",
  "zod": "^4",                       // optional: Schemas für Formulare
  "@hookform/resolvers": "^5"        // optional: eigener Resolver wie zodResolver
},
"devDependencies": {
  "tailwindcss": "^4",
  "@tailwindcss/postcss": "^4",
  "tw-animate-css": "^1.4.0",
  "@tailwindcss/typography": "^0.5"   // nur für MarkdownRenderer/-Editor
}
```

`next-themes`, `sonner` und `react-hook-form` sind Peers: Die App installiert sie selbst, damit es genau eine Instanz von Theme-Context, Toast-Store und Formularzustand gibt. Alle drei sind Pflicht; an `react-hook-form` binden `useRecordForm` und die Bausteine aus „Datensatz und Formular". Optional sind `zod` (3.25 oder 4) für Schemas, die die Bibliothek über Standard Schema prüft, und `@hookform/resolvers`, wenn die App einen eigenen Resolver wie `zodResolver` übergibt. Die Version immer fest auf ein Release setzen, siehe [CHANGELOG](CHANGELOG.md).

Das Paket heißt auf GitHub Packages `@meimberg-io/ui`, weil GitHub das Konto als Scope verlangt; der Alias `npm:` hält im Code den Namen `@meimberg/ui`. Die `.npmrc` der App nennt die Registry:

```ini
@meimberg-io:registry=https://npm.pkg.github.com
```

GitHub verlangt zum Installieren immer eine Anmeldung, auch bei öffentlichen Paketen. In GitHub Actions genügt das `GITHUB_TOKEN` des Laufs mit `packages: read`; lokal steht ein Token mit `read:packages` in der eigenen `~/.npmrc`, nie im Repository.

**Bibliothek und App zugleich ändern.** `pnpm dev:app ../<app>` in diesem Repository lässt eine installierte App mit dem Arbeitsstand der Bibliothek laufen: Jede Änderung erscheint sofort in ihrem Dev-Server, ohne neue Version. Strg+C stellt das installierte Release wieder her. Gewinnt die Bibliothek eine Abhängigkeit, braucht die App sie bis zum Release selbst.

### 2. Next- und PostCSS-Konfiguration

Das Package wird als TypeScript-Quelle ausgeliefert, die App baut es mit:

```ts
// next.config.ts
const nextConfig = { transpilePackages: ['@meimberg/ui'] }
export default nextConfig
```

```js
// postcss.config.mjs
export default { plugins: { '@tailwindcss/postcss': {} } }
```

### 3. Stylesheet

```css
/* app/globals.css */
@import "tailwindcss";
@import "@meimberg/ui/tokens";
@import "./brand.css";          /* optional: eigene Marke, siehe unten */
@import "tw-animate-css";
@plugin "@tailwindcss/typography";   /* nur mit MarkdownRenderer/-Editor */
```

`@meimberg/ui/tokens` bringt ein `@source` auf die Package-Quelle mit. Tailwind generiert dadurch auch die Utility-Klassen, die nur in DS-Komponenten vorkommen; ein eigenes `@source` in der App ist nicht nötig.

`@meimberg/ui/styles.css` ist das Stylesheet des DS-Storybooks und bringt ein eigenes `@import "tailwindcss"` mit. Nicht zusätzlich zur eigenen `globals.css` importieren.

### 4. Eigene Marke und Produkt-Tokens

Die mitgelieferte Palette ist neutral: warme Grautöne für die Flächen im Hellen, im Dunkeln fast farblose (ein warmer Stich wirkt auf dunklem Grund braun), kühle für Text, und ein blaues Primary. Die Flächen folgen einer Leiter aus vier Stufen: `--surface-0` ist der Seitengrund, `--surface-1` die Karte, `--surface-2` die eingelassene Stufe (Kartenkopf und Kartenfuß, `--muted`, `--secondary`), `--surface-3` die kräftige (aktiver Eintrag der Navigation). Die Rollen zeigen auf diese Stufen statt auf eigene Grauwerte; den Abstand zwischen Karte und Grund trägt im Hellen der Schatten, im Dunkeln die Stufe selbst und die Kante der Karte. Die Stufen liegen in gleichen Schritten wahrgenommener Helligkeit (`docs/gestaltung.md`): im Hellen 2 Punkte L\*, im Dunkeln 4 (Grund 6 %, Karte 11,5 %, Hover 15 %, eingelassene Stufe 18 %, Linie `--border` 28 % Helligkeit), weil kleine Schritte nahe Schwarz kaum zu sehen sind; `--surface-hover` ist die leiseste Stufe über der Karte, `--surface-selected` die Auswahl in der Akzentfarbe; dort gilt auch `line-subtle` mit 85 % statt 60 % der Linienfarbe. Ein Eingabefeld ist eine Linie mit einem Hauch Tönung: eine Haarlinie in `--input` (warmes Grau, beim Überfahren `--input-hover`) auf `--field`, einer Fläche kaum dunkler als Weiß, im Dunkeln eine Stufe über der Karte; ein Feld bleibt so heller und ruhiger als ein Kartenkopf. Knöpfe behalten ihr Weiß. Eine App setzt ihre Marke, indem sie Tokens nach dem Tokens-Import überschreibt. Ein Farb-Token ist ein vollständiger CSS-Farbwert in beliebiger Schreibweise (`--primary: hsl(262 70% 50%)`), jeweils in `:root` (hell) und `.dark`, verwendet als `var(--primary)`. Transparenz entsteht mit `color-mix(in srgb, var(--primary) 15%, transparent)` oder in Klassen mit `bg-primary/15`.

| Was | Tokens |
| --- | --- |
| Markenfarbe | `--primary`, `--primary-foreground`, `--primary-text`, `--ring`, `--sidebar-primary`, `--sidebar-primary-foreground`, `--sidebar-ring` |
| Grautöne und Flächen | `--background`, `--foreground`, `--card`, `--popover`, `--secondary`, `--muted`, `--surface-hover`, `--border`, `--input`, `--input-hover`, `--field`, `--control-line`, `--control-line-hover`, `--control-checked` (mit `-foreground`), `--surface-0` … `--surface-3`, `--sidebar-*` (jeweils mit `-foreground`) |
| Status | `--success`, `--warning`, `--info`, `--destructive` (jeweils mit `-foreground` und `-text`) |
| KI | `--ai`, `--ai-foreground`, `--ai-text`: was ein Modell für den Nutzer tut (Vorschlagen, Ausformulieren, Zusammenfassen); das Violett der Kontextpalette, abgesetzt vom Primary |
| Bildsprache | `--pressure-1` … `--pressure-5` (jeweils mit `-text` und `-soft`), `--context-teal`, `--context-sky`, `--context-indigo`, `--context-violet`, `--context-plum`, `--context-green`, `--context-slate`, `--context-olive`, `--context-sand` (siehe „Bildsprache“) |
| Radius | `--radius` (Basis; `rounded-sm/md/lg/xl/2xl`, Form-Felder und Dialoge leiten sich davon ab) |
| Schatten | `--elev-section` (eine Karte auf dem Seitengrund, Rolle `surface-card`), `--elev-card` (kleine erhabene Elemente wie Schalter- und Segmentknopf), `--elev-floating`, `--elev-modal` (Klassen `shadow-card`, `shadow-floating`, `shadow-modal`) |
| Schrift | `--font-inter` (per `next/font`, siehe Schritt 5) oder direkt `--font-sans` in einem eigenen `@theme` |

Diese Tokens stehen in `src/tokens/brand.css` und sind alles, was eine Marke setzt. Die Typo-Skala (`--type-<rolle>-size` und `--type-<rolle>-leading`), die Abstände, die Maße von Feld, Zeile und Zelle und die Bewegung gehören zum System (`system.css`, `motion.css`) und sind in jeder Marke gleich.

```css
/* app/brand.css */
:root { --primary: hsl(262 70% 50%); --primary-text: hsl(262 70% 47%); --ring: hsl(262 70% 50%); --sidebar-primary: hsl(262 70% 50%); --sidebar-ring: hsl(262 70% 50%); --radius: 0.375rem; }
.dark { --primary: hsl(262 80% 68%); --primary-text: hsl(262 80% 78%); --ring: hsl(262 80% 68%); --sidebar-primary: hsl(262 80% 68%); --sidebar-ring: hsl(262 80% 68%); }
```

Jeder Ton (`primary`, `success`, `warning`, `info`, `destructive`, `ai`) hat drei Tokens. Wer die Füllfarbe eines Tons überschreibt, setzt die beiden anderen mit, in Hell und in Dunkel:

| Token | Klasse | Wofür | Kontrast, den das Theme einhalten muss |
| --- | --- | --- | --- |
| `--<ton>` | `bg-success`, `bg-success/10`, `border-success/30` | Füllfarbe: gefüllte Flächen, getönte Flächen, Rahmen, Punkte, Balken | keiner als Text; die Füllfarbe steht nie als Schrift |
| `--<ton>-foreground` | `text-success-foreground` | Schrift und Icons auf der gefüllten Fläche | 4,5 zu 1 auf `--<ton>`, auch auf `bg-<ton>/90` (Hover) |
| `--<ton>-text` | `text-success-text` | Der Ton als Schrift oder Icon auf neutralen Flächen und auf der getönten Fläche desselben Tons | 4,5 zu 1 auf jeder Fläche (`--background`, `--card`, `--popover`, `--muted`, `--surface-hover`, `--surface-*`, `--sidebar-*`) und auf deren Tönung mit bis zu 20 % der Füllfarbe |

Der Hauptknopf (`state-ink`) steht in `--action` mit Schrift in `--action-foreground`, vorgegeben als Textfarbe auf dem Seitengrund. Eine App, die ihre Hauptknöpfe in ihrem Akzent will, setzt beide, in Hell und in Dunkel, mit 4,5 zu 1 zwischen ihnen.

`--muted-foreground` hält 4,5 zu 1 auf denselben Flächen. Die Komponenten setzen abgeschwächte Schrift nicht über Deckkraft (`text-muted-foreground/60`); die Stufe unter `--foreground` ist `--muted-foreground`. Die Stories laufen im Vergleichslauf mit axe durch, ein Theme mit zu wenig Kontrast fällt dort auf.

Dark Mode hängt an der Klasse `.dark` auf `<html>`; `UiProviders` konfiguriert next-themes entsprechend. Im DS-Storybook zeigt der Theme-Switch neben hell/dunkel eine Demo-Marke.

Eigene semantische Tokens (z. B. Stage-Farben) gehören nicht ins Package; Priorität und Fälligkeit bringt es mit der Druckskala mit. Die App legt sie in einer eigenen Datei an: Werte in `:root`/`.dark`, dazu ein `@theme inline`-Block, der sie als Tailwind-Farben verfügbar macht (`--color-stage-1: var(--stage-1);`). Diese Datei per `@import` einbinden: Ein zweiter `@theme inline`-Block direkt in der Einstiegsdatei wird von Tailwind v4 nicht zuverlässig gemergt.

### 5. Root-Layout, Font und Provider

Die Tokens erwarten die Schrift in der CSS-Variable `--font-inter`:

```tsx
// app/layout.tsx
import { Inter } from 'next/font/google'
import { Providers } from './providers'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning>
      <body className={inter.variable}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

```tsx
// app/providers.tsx
'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { Toaster, UiProviders } from '@meimberg/ui'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <UiProviders linkComponent={Link}>
      {children}
      <Toaster />
    </UiProviders>
  )
}
```

`UiProviders` bündelt die Contexts, die das DS voraussetzt: next-themes `ThemeProvider` (Dark Mode über die Klasse `.dark`, Default `system`), Radix `TooltipProvider`, den Sprach-Context (siehe Schritt 8) die Verweis-Komponente und die angemeldete Person (`currentPerson`, ein `FieldReference`; die Aktion `me` am Feld setzt sie, ohne sie steht `me` nicht da). Der `Toaster` muss innerhalb sitzen, sonst folgt er dem Theme nicht. `ThemeToggle` bietet Hell/Dunkel/System an.

**Verweis-Komponente.** `linkComponent` an `UiProviders` setzt einmal für die ganze App, womit die Bibliothek Verweise rendert, etwa `next/link`: Navigation (`AppSidebar`, `SubNavLayout`), Pfad (`Breadcrumbs`), `UserMenu`, Aktionen mit `href` (`ActionButton`, `ActionMenu` und damit Seitenkopf, Abschnitte, Werkzeugleiste, Auswahlleiste und Detail), Zurück und Blättern der Datensatzseite, Abbrechen der Formularseite, Zeilen mit `rowHref` und „Vollständig öffnen". Die Eigenschaft `linkComponent` an einem einzelnen Baustein geht vor und bleibt die Ausnahme. Ohne Angabe ist es ein einfaches `<a>`. Die Komponente ist eine Client-Komponente; gesetzt wird sie deshalb in der Client-Datei mit den Providern, nicht im Server-Layout. `UiLinkProvider linkComponent` setzt sie ohne die übrigen Provider, etwa in einem Test; `useLinkComponent()` liest sie in eigenen Bausteinen.

### 6. App-Gerüst (Navigation)

Die Shell ist config-getrieben. Routing kommt von außen: der aktuelle Pfad als Prop, Links über die Verweis-Komponente aus `UiProviders` (Schritt 5).

```tsx
// app/shell.tsx
'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { AppShell, AppSidebar, Breadcrumbs, UserMenu, type SidebarNavGroup } from '@meimberg/ui'
import { House, Settings } from '@meimberg/ui/icons'

const groups: SidebarNavGroup[] = [{
  label: 'Navigation',
  items: [
    { label: 'Home', href: '/', icon: <House className="h-4 w-4" /> },
    { label: 'Settings', href: '/settings', icon: <Settings className="h-4 w-4" /> },
  ],
}]

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname()
  return (
    <AppShell
      sidebar={
        <AppSidebar
          groups={groups}
          currentPath={path}
          header={({ collapsed }) => <span className="heading-3">{collapsed ? 'A' : 'App'}</span>}
          footer={({ collapsed }) => <UserMenu name="Ada Lovelace" email="ada@example.com" collapsed={collapsed} />}
        />
      }
      headerStart={<Breadcrumbs rootLabel="App" rootHref="/" items={[{ label: 'Home' }]} />}
      themeToggle
    >
      {children}
    </AppShell>
  )
}
```

Das Ende der Kopfleiste ist eine Zone (`E-08`): `headerActions` nimmt Aktionen der Anwendung als Daten, etwa Erfassen oder Meldungen, und zeigt sie als Icon-Knöpfe in der Größe der Leiste, `count` neben dem Icon; die Palette bietet sie an. Danach stehen die benannten Ausgänge `themeToggle` (Hell/Dunkel/System in der Größe der Leiste) und `userMenu` (die Props von `UserMenu`, als `placement="header"`). Freie Elemente nimmt die Leiste dort nicht mehr.

`AppShell` bringt die Command-Palette (Cmd+K oder Strg+K) mit der Navigation der `AppSidebar` und den Aktionen der Seite mit; die Suche über Datensätze gibt die App als `commandPalette={{ search }}` dazu, siehe „Tastatur und Command-Palette“. `header`/`footer` bekommen `{ collapsed, isMobile, closeMobile }` — `closeMobile()` schließt die Sidebar auf dem Handy, z. B. nach einer Aktion im Footer. Eigener Inhalt unter der Navigation, etwa ein Ordnerbaum, kommt in den Slot `content` mit demselben Kontext; in der Icon-Leiste blendet er sich mit `collapsed` selbst aus. Trägt die Seitenleiste mehr als die Navigation, gibt `AppShell sidebarWidth="wide"` ihr 20 statt 16 rem. Sekundär-Navigation (Settings-Stil): `<SubNavLayout items currentPath onNavigate>`. Listenseiten: `<ListPage>` mit einer Sammlung, siehe „Seiten und Listen-Seiten". Fehlerseite: `app/error.tsx` rendert `<RouteErrorState error reset />`. Eine Adresse, die es nicht gibt: `app/(app)/not-found.tsx` rendert `<NotFoundState />` im Rahmen der App, mit dem Weg zur Startseite (`homeHref`, Vorgabe `/`); damit auch Adressen ohne Route im Rahmen landen, ruft eine Sammelroute `app/(app)/[...missing]/page.tsx` nur `notFound()` auf (so im Starter). `NoAccessState` ist derselbe Zustand für eine Seite ohne Zugriff. Alle drei stehen mit `standalone` als einzelne Karte außerhalb des Rahmens. Anmelden, Kein Zugriff und Bestätigungen außerhalb des Rahmens sind eine `SingleCardPage`: Logo oder Icon eines Zustands, Titel, Beschreibung, Hinweis (`notice`, ein `InfoBanner`), eigener Inhalt wie ein Formular und die Aktionen untereinander in der Breite der Karte, eine Aktion mit `primary` gefüllt. Sie nutzt keinen Hook und rendert in einer Server-Komponente; Aktionen von dort nur mit `href` und Texten, Aktionen mit `run` oder `icon` aus einer Client-Komponente. `NotFoundState` und `NoAccessState` nehmen nur Props, die vom Server zum Client gehen.

Der Rahmen von `AppShell` hat die Höhe des Viewports (`h-svh`); es scrollt der Hauptbereich (`<main>`), nicht das Dokument. Der Hauptbereich hat damit eine feste Höhe, die eine Seite füllen kann (`ListPage` mit `layout="fill"`). Solange er scrollt, ist er ein Tab-Stopp, damit auch eine Seite ohne fokussierbaren Inhalt per Tastatur scrollbar ist.

### 7. Toast

Den `<Toaster />` einmal in den Providern mounten (Schritt 5). Toasts auslösen:

```tsx
import { toast } from '@meimberg/ui'
toast.success('Gespeichert')
```

### 8. Sprache

Alle Komponenten-Texte (Beschriftungen, Platzhalter, `aria-label`) sind englisch. Deutsch kommt als mitgeliefertes Paket:

```tsx
import { de } from '@meimberg/ui/i18n/de'

<UiProviders {...de}>…</UiProviders>   // Labels, Zahlen-/Datumsformat (de-DE) und Kalender-Locale
```

Einzelne Texte lassen sich an zwei Stellen überschreiben, die spätere gewinnt:

1. App-weit: `<UiProviders {...de} messages={{ ...de.messages, kpiTile: { comparison: 'vs. letzte Woche' } }}>`.
2. Pro Instanz: jede Komponente mit Text hat eine `labels`-Prop, z. B. `<DatePicker labels={{ placeholder: 'Fälligkeit wählen' }} />`.

Die Label-Typen heißen `<Komponente>Labels` (z. B. `DatePickerLabels`), der Gesamt-Typ ist `UiMessages`. Eigene Komponenten einer App können denselben Mechanismus über `useLabels`, `useUiLocale` und `useDateLocale` nutzen.

**Zeitzone.** `<UiProviders timeZone="Europe/Berlin">` setzt die Zeitzone des Benutzers als IANA-Namen. In ihr zeigen, bearbeiten, filtern und gruppieren Felder vom Typ `datetime`, die keine eigene `timeZone` tragen. Ohne die Angabe gilt die Zeitzone der Laufzeit, auf dem Server also die des Servers: Eine Anwendung, die auf dem Server rendert, setzt sie deshalb, sonst zeigen Server und Browser verschiedene Uhrzeiten und React meldet einen Hydration-Fehler. `useUiTimeZone()` liest sie in eigenen Komponenten.

## Felder, Formate, Aktionen, Tabelle

**Felddefinition.** Eine Sammlung beschreibt ihre Felder einmal mit `defineFields`. Aus derselben Definition entstehen Tabellenspalte, Filter, Gruppierung, Suche, Eigenschaftsfeld und Formularfeld. Das Modul enthält nur Daten und Typen und lässt sich auf dem Server wie im Client importieren. Wie ein Feld an einer Stelle aussieht, wird dort gesetzt, in der Tabelle über `cells`.

```ts
import {defineFields} from '@meimberg/ui'

export const orderFields = defineFields<Order>([
  {id: 'number', label: 'Nr.', type: 'text', primary: true},
  {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS},
  {id: 'owner', label: 'Zuständig', type: 'person'},
  {id: 'due', label: 'Fällig', type: 'date'},
  {id: 'hours', label: 'Stunden', type: 'duration', aggregate: 'sum'},
  {id: 'budget', label: 'Budget', type: 'currency', currency: 'EUR', aggregate: 'sum'},
  {id: 'utilisation', label: 'Auslastung', type: 'percent', thresholds: [{to: 0.8, tone: 'success'}, {from: 1, tone: 'destructive'}]},
])
```

| Feldtyp | Wert | Eingabe |
| --- | --- | --- |
| `text` | `string` | `TextField`; mit `multiline` eine Textfläche, mit `secret` maskiert |
| `richText` | Markdown als `string` | `RichTextField`; in Zelle, Suche und Filter als Klartext |
| `number`, `currency`, `percent` | `number` | `NumberField`, `CurrencyField`, `PercentField`; mit `input: 'slider'` an `number` und `percent` ein `SliderField`, mit `input: 'rating'` an `number` eine Punkte-Wertung (`WeightDots`) |
| `duration` | Minuten als `number` | `DurationField`; leer zeigt es den Platzhalter „h:mm" gedämpft, `0` steht als „0:00". `TimeField` ebenso mit „hh:mm". Ein einzelnes Feld liest seine Zahl von links wie jede Eingabe, eine Spalte rechtsbündig; das gilt für Zahl, Betrag, Prozent und Dauer. Lesend steht eine Dauer am Datensatz (`RecordField`) mit Einheiten, „1 Std. 30 Min.“ (`display: 'units'`, die kurzen Einheiten der Sprache), in Spalten als „1:30“; ein Feld mit eigenem `display` behält es |
| `date`, `time`, `month` | `YYYY-MM-DD`, `HH:mm`, `YYYY-MM` | `DatePicker`, `TimeField`, `MonthPicker` |
| `datetime` | Zeitpunkt in ISO 8601 (`2026-05-20T14:30:00Z`, auch mit Versatz wie `+02:00`) | `DateTimePicker`: Tag und Uhrzeit in der Anzeigezone. Gefiltert wird mit den Operatoren und Werten eines Datums, also mit Tagen und Voreinstellungen wie `@today`, jeweils als ganzer Tag in der Anzeigezone |
| `dateRange` | `{from, to}` | `DateRangePicker` mit Voreinstellungen |
| `select`, `multiSelect` | `string`, `string[]` | `Select`, `MultiSelect`; `multiSelect` mit `create` oder `input: 'tags'` als `TagInput`; `select` mit mehr als sieben Optionen oder mit `loadOptionsFor` als durchsuchbare `Combobox`, mit `input: 'segmented'` als `SegmentedControl` |
| `reference`, `person` | `{id, label, imageUrl?, description?, group?}`, genau ein Datensatz | `Combobox` mit `loadItems` (Suche gegen den Server); `renderOption` und `renderValue` setzen die Darstellung von Option und gewähltem Wert; `groups` (`FieldReferenceGroup`: `id`, `label`, `icon`) ordnet die Kandidaten nach ihrem `group` unter Köpfe, `description` ist ihre zweite Zeile und gehört zur Suche. Dieselben Daten zeigt `TargetPicker` als Fläche |
| `boolean` | `boolean` | `Checkbox` (16 px, 1,5-px-Linie in warmem Grau, gewählt mit der Textfarbe gefüllt); im Feld steht der Hinweis (`placeholder`) als klickbare Beschriftung daneben |
| `files` | `FieldFile[]` (`{id, name, size?, type?, url?}`); mit `deferred` `(FieldFile \| File)[]` | `FileField`; in der Zelle Anzahl und Name, im Filter leer und nicht leer, nie gruppierbar |
| `color` | Hex-Farbe `#rrggbb` als `string` | Farbfläche, die den Farbwähler öffnet, und Hex-Text; in der Zelle Farbfläche und Code, im Filter leer und nicht leer, nie gruppierbar |

Was ein Feld über seinen Typ hinaus sagt:

| Option am Feld | Wirkung |
| --- | --- |
| `shortLabel`, `description` | Der Spaltenkopf zeigt `shortLabel ?? label`. Die volle Beschriftung und die Beschreibung stehen als Tooltip am Kopf, die volle Beschriftung bleibt der zugängliche Name. Filter-Menü, Anzeige-Menü und Chips zeigen weiter `label`. |
| `aggregate` | `'sum'`, `'average'`, `'min'`, `'max'`, `'count'` oder eine Funktion `(rows) => number \| null`, etwa eine Quote als Verhältnis zweier Summen. Gruppenkopf, Summenzeile und `aggregateField` rechnen damit; im Server-Betrieb liefert der Server den Wert unter der Kennung des Feldes. Die Summe einer Dauer lesen Gruppenkopf, Fuß und Summenzeile mit Einheiten („5 Std. 30 Min.“, `formatFieldAggregate`), solange weder das Feld (`display`) noch die Ansicht (Anzeige-Option `duration`) eine Form setzt; die Zellen bleiben bei 5:30. |
| `thresholds` | Färbt Zahlen nach Bereichen, in der Zelle und an den Summen in Gruppenkopf und Summenzeile. Eine Anzahl (`count`) bleibt ohne Farbe. |
| `tone` | `(value, row) => Tone \| undefined` an Zahlen-, Datums-, Zeitpunkt- und Monatsfeldern: der Ton gegen einen Wert derselben Zeile, etwa gebucht gegen geplant oder fällig gegen heute. Er geht `thresholds` vor; liefert er `undefined`, gelten sie. An einer Summe ist `row` `undefined`. Ein Datum zeigt den Ton als Textfarbe wie eine Zahl. |
| `groupBy` | An einem Datums- oder Zeitpunktfeld: `'day'` (Vorgabe), `'week'`, `'month'`, `'due'` oder `'age'`; ein Zeitpunkt zählt zu seinem Tag in der Anzeigezone. `'due'` bildet die Gruppen Überfällig, Heute, Diese Woche, Nächste Woche, Später und Ohne Datum gegen das Heute der Tabelle (`today`); der Wochenanfang kommt aus der Datums-Locale. `'age'` blickt zurück, etwa auf den Eingang einer Nachricht: Älter, Diese Woche (vor gestern, ab Wochenanfang), Gestern, Heute und Ohne Datum (Schlüssel `AGE_GROUP_KEYS`: `older`, `thisWeek`, `yesterday`, `today`). Gestern bleibt Gestern, auch wenn es vor dem Wochenanfang liegt; ein Datum nach heute zählt zu Heute. Die Gruppen stehen in der Reihenfolge der Zeit, nach dem Feld absteigend sortiert also Heute zuerst. `today` an der Sammlung setzt den Tag, gegen den gerechnet wird, für Tests und für Server und Browser, die sonst um Mitternacht verschiedene Gruppen zeigten. Die Beschriftungen stehen im Sprachpaket unter `dataTable` (`ageToday`, `ageYesterday`, `ageThisWeek`, `ageOlder`). |
| `searchable` | Ob die Suche der Sammlung in das Feld schaut. Vorgabe: wie `filterable`, ein Feld ohne Filter wird also auch nicht durchsucht. `searchable: true` an einem Feld mit `filterable: false` durchsucht es trotzdem, etwa eine Bemerkung; `searchable: false` nimmt ein filterbares Feld aus der Suche, etwa eine technische Kennung. Ein Ja/Nein-Feld hat keinen Text und wird nie durchsucht. Ist kein Feld durchsuchbar, lässt die Werkzeugleiste die Suche weg; im Server-Betrieb markiert die Anwendung die Felder, in die der Server schaut. |
| `column: false` | Das Feld wird nie Spalte. Für Filter, Gruppierung und Sortierung bleibt es da, etwa ein abgeleitetes Feld nur zum Gruppieren. |
| `opensRow` | Die Zelle öffnet die Zeile wie der Titel: mit `rowHref` als Verweis, mit `onRowOpen` als Knopf, auch um eine eigene Zelle aus `cells` herum, etwa die Nummer eines Datensatzes. In der Karte auf schmalen Bildschirmen ebenso. |
| `emphasis` | Die Spalte ist hervorgehoben: Kopf, Zellen und Summen liegen auf einer leichten Tönung der Markenfarbe, auch in festen Spalten und beim Bearbeiten in der Zelle. |
| `hideZero` | An einem Zahlen-, Währungs-, Prozent- oder Dauerfeld: Eine 0 steht als leere Zelle, in der Tabelle und in `FieldValue`. Summen, Filter und Eingaben behalten die 0; ein fehlender Wert zeigt weiter „–". |
| `hideBesideDetail` | In einer `ListDetailPage` tritt die Spalte zurück, solange ein Eintrag neben der Liste offen ist, damit Nummer und Titel neben dem Detail lesbar bleiben. Im Blatt auf schmalen Seiten bleibt sie. Ein Titelfeld (`primary`) bleibt immer stehen. |
| `noValueGroup` | `'first'` stellt die Gruppe der Zeilen ohne Wert an den Anfang, in beiden Richtungen der Sortierung; Vorgabe `'last'`. Es gilt in Tabelle, Zeilenliste, Kartenraster und in `groupRows` und `orderRows`. |
| `wrap` | An einem Textfeld: Der Text der Tabellenzelle bricht um, statt abgeschnitten zu werden. `true` zeigt bis zu zwei Zeilen, eine Zahl so viele (höchstens zehn); der Rest endet mit Auslassungspunkten. Eine einzeilige Zeile behält die Zeilenhöhe von 40 px, jede weitere Textzeile kommt mit einer Zeilenhöhe des Textes dazu, auch wenn der Titel als Knopf die Zeile öffnet. Die Karte auf schmalen Bildschirmen zeigt den ganzen Text. |
| `filterAs: 'chips'` | An Auswahl-, Personen-, Verweis-, Ja/Nein- und Datumsfeldern: Ein angehefteter Filter steht in der Werkzeugleiste als Reihe von Schalt-Chips statt als Pill (`FilterChips`). Ein Feld mit `role: 'priority'` oder ein Datum mit `role: 'due'` ist ohne Angabe Chips: die Priorität mit Punkt und Wort je Stufe, gedrückt mit Rand und Fläche ihrer Druckfarbe, das Datum mit „Überfällig“ (Warnzeichen, Stufe 1), „Heute“ (Uhr, Stufe 2) und „Diese Woche“ (Kalender, Primärfarbe). Ein Chip ohne Zeilen dimmt sein Zeichen. Ein Ja/Nein-Feld ist ohne die Angabe ein einzelner Schalter (`filterAs: 'toggle'`, die Vorgabe): ein Chip mit der Beschriftung des Feldes, gedrückt behält er die Zeilen mit „Ja"; `'icon'` zeigt denselben Schalter nur als `icon` des Feldes, die Beschriftung steht als Tooltip und Name; `'chips'` zeigt stattdessen einen Ja- und einen Nein-Chip. Bietet ein Ja/Nein-Feld über `filterValues` nur einen Wert, ist es in beiden Formen ein Chip mit der Beschriftung des Feldes (für `false` die von `labels.false`). Die Darstellung steht am Feld und nicht am angehefteten Eintrag der Ansicht, weil sie zum Feld gehört: Es sieht in jeder Ansicht und im Blatt auf dem Handy gleich aus, und `pinnedFilters` bleibt eine Liste von Kennungen, die gespeicherte Ansichten ohne Umstellung weiter lesen. |
| `operators` | Die Operatoren, die ein Filter des Feldes anbietet, als Teilmenge der Operatoren seines Typs (`FILTER_OPERATORS`), in dieser Reihenfolge; der erste ist die Vorgabe. Für einen Server, der nur bestimmte Bedingungen beantwortet: `operators: ['in', 'empty']`. Filter-Menü, Chips, `isFilterValid`, `applyFilters` und `parseCollection` halten sich daran, eine Adresse kann also keine andere Bedingung einschleusen. |
| `filterValues` | An Auswahl-, Mehrfachauswahl-, Verweis-, Personen- und Ja/Nein-Feldern: die Werte, die eine Bedingung nennen darf. `filterValues: ['true']` macht ein Ja/Nein-Feld, das nur „Ja" filtert: ein Chip, im Editor eine Wahl. Ein Personenfeld bietet „Ich" (`@me`) dann nur, wenn der Wert in der Liste steht. Eine Bedingung mit einem anderen Wert ist ungültig, in der Adresse wie in einer gespeicherten Ansicht. |
| `maxValues` | Höchstens so viele Werte nennt eine Bedingung (`in`, `notIn`, `all`). Mit `1` ersetzt eine Wahl im Editor und an den Chips die vorige; mit mehr sind die übrigen Werte gesperrt, sobald die Grenze erreicht ist, und der Editor sagt „Höchstens n" (an den Chips als Beschreibung der Gruppe). |
| `filterWhen` | Wann ein angehefteter Filter des Feldes in der Werkzeugleiste steht. `'matches'`: nur solange einer seiner Werte eine Zeile behält, im Client-Betrieb über die Zeilen gezählt, im Server-Betrieb aus `filterCounts` gelesen; ein Chip ohne Zeilen entfällt statt „0" zu zeigen. Eine Funktion `({rows, filters}) => boolean` entscheidet selbst, etwa „nur, wenn Nachrichten unter den Zeilen sind"; `rows` sind die Zeilen, die zu allem außer dem eigenen Filter passen (im Server-Betrieb die geladenen). Trägt das Feld eine Bedingung, steht der Filter immer, damit sie sich entfernen lässt; über das Filter-Menü bleibt das Feld erreichbar. Ohne Angabe steht der Filter immer. |
| `filterScope` | Wem die Bedingungen auf dem Feld gehören. `'view'` (Vorgabe): der Ansicht, wie jeder Teil des Zustands. `'page'`: der Seite, die von dem handelt, was sie auswählen, etwa die Schlagwörter einer Seite mit verschlagworteten Inhalten. Eine solche Bedingung ist keine Abweichung von der Ansicht (`collection.dirty`, die Markierung in `ViewTabs`), bleibt beim Zurücksetzen auf die Ansicht und beim Wechsel der Ansicht stehen, zählt in den Zahlen der Ansichten mit und gehört nicht zu einer Ansicht, die der Benutzer speichert. Adresse und Filterzeile tragen sie wie jede andere. `isStateDirty` und `diffState` lassen sie mit `{fields}` aus. |
| `filterChips` | An einem Datumsfeld mit `filterAs: 'chips'`: die Chips in ihrer Reihenfolge, aus `overdue`, `none` und den Zeitraum-Kürzeln (`today`, `thisWeek`, `thisMonth` …). Vorgabe: Überfällig, Heute, Diese Woche bei `groupBy: 'due'`, sonst Heute, Diese Woche, Dieser Monat. Die Zeiträume schließen einander aus. „Überfällig" lässt sich mit genau einem Zeitraum zusammen drücken, der heute enthält (`today`, `thisWeek`, `thisMonth`, `thisQuarter`, `thisYear`, `last30Days`): Beide schreiben die eine Bedingung `lte @<Zeitraum>`, also „bis einschließlich Ende dieses Zeitraums", und das sind genau die Zeilen beider Chips. Mit jedem anderen Zeitraum (`nextWeek`, `lastWeek`, `lastMonth`) schließen sich „Überfällig" und der Zeitraum aus, weil „bis Ende nächster Woche" auch die Tage dazwischen zeigte und „bis Ende letzter Woche" weniger als „Überfällig" allein. „Überfällig" allein bleibt `lt @today`, ein Zeitraum allein `between @<Zeitraum>`. Gelesen wird in der anderen Richtung: Eine Bedingung `lte @today` zeigt „Überfällig" und „Heute" gedrückt, `lte @nextWeek` keinen Chip. Eine Ansicht „Heute und überfällig" ist damit eine gewöhnliche Bedingung am Datumsfeld, `{field: 'due', operator: 'lte', values: ['@today']}`, ohne abgeleitetes Feld. Die Zahlen bleiben je Chip. |
| `filterChipLabels` | An einem Datumsfeld mit `filterAs: 'chips'`: eigene Namen einzelner Chips statt derer der Sprache, etwa `{thisWeek: 'Woche'}`. |
| `timeZone` | An einem Zeitpunktfeld (`datetime`): die Anzeigezone als IANA-Name, etwa `America/New_York`. In ihr steht der Zeitpunkt in Zelle, Eingabe und Suche, in ihren Tagen filtert und gruppiert er. Ohne die Angabe gilt die Zeitzone des Benutzers (`timeZone` an `UiProviders`, sonst die der Laufzeit). Sortiert wird immer nach dem Zeitpunkt selbst, gleich mit welchem Versatz er geschrieben ist. |
| `options` | An einem Personen- oder Verweisfeld: die Kandidaten, wenn es wenige sind und sie vorab feststehen. Die Chips eines Filters und der Filter-Editor ohne `loadOptions` bieten sie an; ohne `options` sind es die Datensätze, die in den Zeilen vorkommen. |
| `input: 'slider'` | An einem Zahlen- oder Prozentfeld: Eingabe per Schieberegler zwischen `min` und `max` in Schritten von `step` (Vorgabe 0 bis 100 in Schritten von 1), der Wert steht daneben und wird als `aria-valuetext` angesagt. Ein Prozentfeld zählt `min`, `max` und `step` in Prozent, wie sie dastehen (25 ist 25 %), gleich welche `basis` es hat. Pfeiltasten gehen einen Schritt, Bild auf und ab sowie Umschalt mit Pfeil zehn, Pos1 und Ende an die Grenzen. Übernommen wird, wenn der Zeiger den Griff loslässt, und nach Tasten mit Eingabe oder beim Verlassen. In der Zelle öffnet Eingabe den Regler, ein getipptes Zeichen nicht. |
| `input: 'rating'` | An einem Zahlenfeld mit ganzen Zahlen: Punkte-Wertung von 1 bis `max` (Vorgabe 5) als Optionsgruppe mit einem Tab-Halt; die Pfeiltasten wählen, Pos1 und Ende die Enden, ein Klick wählt und übernimmt sofort, Tasten mit Eingabe oder beim Verlassen. Lesend steht das Feld überall als seine Punkte, als Bild mit dem Namen „3 von 5" (`weightDots.value`); als Chip zeigt es die Punkte klein (`WeightDots size="sm"`), der Chip heißt „Gewichtung: 3 von 5". Auch in der ruhigen Darstellung steht die Wertung offen, wie ein Schalter. |
| `min`, `max`, `step` | Grenzen und Schritt von Regler und Wertung; das Zahlenfeld der Eingabe `field` hält einen getippten Wert ebenfalls in gesetzten Grenzen. |
| `display: 'bar'` | An einem Prozentfeld: Der Wert liest sich als Balken mit dem Wert daneben, im Ton des Werts (`thresholds`, `tone`), in Feld, Zelle und `KpiTile` mit `field`. Über 100 % bleibt der Balken voll. Der Name folgt `display` an einem Dauerfeld: Beide sagen am Feld, wie sein Wert überall liest; `display` an einem Platz ersetzt die Anzeige dagegen an einer Stelle. `PercentBar` ist derselbe Balken als Baustein. |
| `multiline` | An einem Textfeld: Text über mehrere Zeilen ohne Formatierung. `true` gibt eine Textfläche mit drei Zeilen, eine Zahl so viele. `{min, max}` lässt sie mit dem Text wachsen, von `min` Zeilen (Vorgabe 3) bis `max` Zeilen (Vorgabe 12), danach scrollt sie. Eingabe bricht die Zeile um, Cmd+Eingabe oder Strg+Eingabe und das Verlassen übernehmen. Der Wert behält seine Zeilenumbrüche, auch lesend am Datensatz und in einer Zelle mit `wrap`; in der Zelle liegt die Textfläche über den Zeilen darunter. |
| `secret` | An einem Textfeld: ein Geheimnis wie ein Token. Die Eingabe ist maskiert, mit `autoComplete="new-password"`, damit der Browser kein gespeichertes Passwort einsetzt, und mit einem Knopf „Anzeigen" und „Verbergen" (`recordField.showSecret`, `hideSecret`). Wo der Wert nur liest, in Zelle, Chip, ruhiger Darstellung und `formatFieldText`, steht er als `SECRET_MASK`, acht Punkte unabhängig von seiner Länge. Die Suche schaut nie hinein, auch nicht mit `searchable: true`. |
| `showValue` | An einer Wertung (`input: 'rating'`): Der Wert steht als Zahl neben den Punkten, etwa „3 / 5", in der Eingabe und wo das Feld liest. Die Punkte bleiben der zugängliche Wert. |
| `input: 'scale'` | An einer Auswahl mit `role: 'priority'`: eine schmale Spur aus gleich breiten Zellen in Reihenfolge der Optionen, je ein Punkt (7 px) in der Farbe der `pressure` der Option und ihr Wort; die gewählte Zelle ist eine weiße Pille mit 1-px-Ring und Schrift in der Farbe ihrer Stufe. Eine Radiogruppe wie `segmented`, mit Pfeiltasten. |
| `input: 'segmented'` | An einer Auswahl: die Optionen als Segmente nebeneinander (`SegmentedControl`), passend für zwei bis fünf kurze Optionen, mit ihrem `icon`. Ohne Wert ist kein Segment gewählt; das erste hält den Tab-Halt, eine Pfeiltaste wählt. |
| `loadOptionsFor` | An einer Auswahl oder Mehrfachauswahl: `(context, {signal}) => Promise<FieldOption[]>` lädt die Optionen im Formular für die Werte der Felder aus `dependsOn`, etwa die Listen eines Kontos vom Server. Geladen wird beim Öffnen, sofort, solange das Feld einen Wert hält, den keine bekannte Option nennt (so liest ein gespeicherter Wert schon vor dem Öffnen mit seiner Beschriftung, auch in der ruhigen Darstellung und in `RecordValue`), und für jeden anderen Kontext neu, je Kontext und Formular einmal; Eingabe, Chip und Formular teilen sich die Ladung. Die Suche filtert die geladenen. Die Eingabe zeigt Laden, eine leere Antwort und einen Fehler mit „Erneut versuchen". Der Wert bleibt der `value` der Option, das Schema prüft ihn wie jeden anderen. Ohne `isValidFor` leert ein Wechsel eines Felds aus `dependsOn` den Wert. `options` nennt weiter die Werte, die die Anwendung kennt, etwa für Zellen. Die geladenen Optionen liest die Anwendung mit allen eigenen Eigenschaften über `form.optionsOf(name)`. |
| `selectOnlyOption` | An einer Auswahl mit `dependsOn`: Ändert sich das Feld, von dem sie abhängt, und hält sie keinen Wert mehr, der gilt, wird die einzige Option gewählt, die `optionsFor` übrig lässt. Je Feld speichert sie nach dem Feld, das sie auslöste; `resolveDependentChange` meldet sie unter `chosen`. |
| `deferred`, `preview` | An einem Dateifeld: `deferred` lädt nichts hoch. Eine gewählte Datei steht als `File` im Wert, bis das Formular speichert, und das Speichern schickt sie, etwa in `FormData`; je Feld bekommt `saveField` sie sofort. `preview: 'image'` zeigt je Bild ein Vorschaubild, `'avatar'` ein rundes Bild mit „Ändern" und Entfernen (`fileField.change`). Mit `preview` gilt eine Datei mit `url` und ohne `type` als Bild, etwa ein Bild unter einer Adresse ohne Endung; eine Datei, deren `type` kein Bild ist, nie. |
| `removable`, `avatarName` | An einem Dateifeld: `removable: false` bietet kein Entfernen, etwa wo der Server ein Bild ersetzen, aber nicht löschen kann; „Ändern" bleibt. `avatarName` mit `preview: 'avatar'`: der Name, dessen Initialen im runden Bild stehen, solange es keines gibt (gefärbt wie `Avatar`), fest oder als `(row) => string` aus dem Datensatz; ohne ihn steht ein Bild-Icon. `FileField` nimmt beides als Props. |
| `placeholder` | Der Leertext des Felds im Formular, fest oder als `(row) => string` aus dem Datensatz: Platzhalter der Eingabe und das, was ein leerer Wert liest, wo er im Formular liest, auch ein leerer bearbeitbarer Titel (`titleField`), der sonst die Feldbeschriftung zeigt. Der `placeholder` eines Platzes gewinnt. Tabelle und Filter übergehen ihn. |
| `fallback` | An einem Farbfeld: die Farbe, die gilt, solange das Feld leer ist, fest oder als `(row) => string` abgeleitet, etwa aus dem Namen. Die Eingabe zeigt sie und bietet „Standard verwenden" (`recordField.colorDefault`); der Wert bleibt leer. Getippter Text, der keine Farbe ist, bleibt markiert in der Eingabe und ändert den Wert nicht; `parseHexColor` liest `#abc` und `#aabbcc`, auch ohne `#`. |
| `visibleWhen` | `(values) => boolean`: Das Feld steht im Formular nur, solange die Bedingung gilt, etwa die Felder eines Providers. Ein verborgenes Feld behält seinen Wert, aber das Schema sieht ihn nicht und `submit` schickt ihn nicht; ein Schema als Vereinigung je Provider braucht so kein `passthrough`. Eine Server-Aktion prüft mit `visibleFormValues(fields, input)` dasselbe. Tabelle, Filter und Suche übergehen die Bedingung. |
| `icon`, `description` an `FieldOption` | Ein Icon, eine Komponente wie an `Action`, steht vor der Beschriftung in Liste, Eingabe, Chip, Segment und im Badge der Zelle, statt des Punkts von `tone`; `description` steht als zweite Zeile in der Liste. |
| `suffix` | `(value, row) => ReactNode`: passiver Inhalt hinter Wert und Eingabe am Datensatz (`RecordField`), etwa der Anteil einer Dauer an der Summe. Er rechnet mit dem Wert, wie er gerade steht, auch einem Entwurf, und ist nie fokussierbar. Lesend sind Wert und Begleitwert eine Zeile Text und brechen gemeinsam um; neben einem Balken (`display: 'bar'`) steht er daneben. Eine Tabellenzelle zeigt ihn nicht; dort setzt `cells` eigene Inhalte. |
| `renderOption`, `renderValue` | An einem Personen- oder Verweisfeld: wie eine Option in der Liste der Eingabe und wie der gewählte Datensatz in der geschlossenen Eingabe aussieht, etwa mit dem Punkt seines Status. Beide bekommen den Datensatz so, wie `loadOptions` oder `options` ihn liefern, mit allen Eigenschaften der Anwendung; sie gelten im Feld, im Chip und im Editor der Zelle. Lesend entscheiden `display` am Platz oder `cells` der Tabelle. |

**Formate.** `formatNumber`, `formatCurrency`, `formatPercent` und `formatDuration` sind reine Funktionen mit der Sprache als Argument; Tabelle und Felder nutzen dieselben. `parseNumber` und `parseDuration` lesen die Schreibweise der Sprache (`1.234,5`, `1:30`, `1h 30m`). Anwendungen rufen in Komponenten weder `toFixed` noch `Intl.NumberFormat` auf.

`formatRelativeTime(date, {locale, now})` schreibt eine Zeit relativ zu `now`: „vor 12 Minuten", „in 3 Tagen", „vor 2 Monaten". Es nimmt die größte Einheit, die die Spanne ganz füllt; unter einer Minute heißt es „jetzt", ab 30 Tagen zählen Monate, ab 365 Tagen Jahre. Gezählt wird verstrichene Zeit, keine Kalendertage: vor 23 Stunden bleibt „vor 23 Stunden". `numeric: 'always'` schreibt „vor 1 Tag" statt „gestern". Der Verlauf (`RecordHistory`) nutzt dieselbe Funktion. Ohne `now` gilt die Uhr der Laufzeit; auf dem Server gerendert, weicht sie von der des Browsers ab.

Für Zeitpunkte stehen `formatDateTimeValue(value, locale, timeZone)` (Datum und Uhrzeit der Sprache, „20.05.2026, 16:30"), `zonedDayOf` und `zonedTimeOf` (Tag und Uhrzeit in einer Zone), `zonedInstantOf(day, time, timeZone)` (der Zeitpunkt einer Uhrzeit an einem Tag in einer Zone; eine Uhrzeit, die die Umstellung auf Sommerzeit überspringt, wird die eine Stunde später) und `dayStartInstant(day, timeZone)` bereit.

**Standardzelle als Baustein.** `FieldValue` rendert den Wert eines Feldes genau so wie die Tabellenzelle: Format nach Feldtyp, Badge der Option, Avatar der Person, Ton aus `thresholds` oder `tone`. Es nimmt `field` und `row` oder einen eigenen `value`; `align` richtet Zahlen wie eine Spalte rechts aus. Eine eigene Zelle in `cells` ergänzt damit die Standarddarstellung, statt sie nachzubauen. Den reinen Text liefern `formatFieldText(field, value, {locale})` und für Summen `formatFieldAggregate`; beide laufen auch auf dem Server.

In einer eigenen Zelle eines Feldes mit `wrap` begrenzt `<FieldValue wrap />` den Text auf dieselbe Zahl von Zeilen wie die Standardzelle.

```tsx
cells={{
  utilisation: ({field, row}) => (
    <span className="flex items-center justify-end gap-2">
      {row.overPlan && <Badge compact tone="destructive">Über Plan</Badge>}
      <FieldValue field={field} row={row} />
    </span>
  ),
}}
```

**Aktion.** Eine Aktion ist ein Datensatz (`Action`: `id`, `label`, `icon`, `shortcut`, `tone`, `disabled`, `run` oder `href`). `external` mit `href` öffnet in einem neuen Tab mit `rel="noopener noreferrer"`, auch über die Link-Komponente der Anwendung, und sagt es mit einem Icon und den Worten „öffnet in neuem Tab" (`actionMenu.opensInNewTab`). `ActionButton` rendert eine, `ActionMenu` eine Liste. Eine Zeile hat nach `RowActions` höchstens eine direkte Aktion (`primary`) und ein Menü (`menu`). Mit `input` fragt eine Aktion vor dem Ausführen eine kleine Eingabe ab, siehe „Datensatz und Formular".

- **Rückfrage** (`A-33`). `confirm` lässt eine Aktion vor `run` fragen, überall gleich: im Seitenkopf, in Menü und Kontextmenü, in der Auswahlleiste, im Detail, in Dialogen, auf ihrer Taste und in der Palette. `confirm: true` fragt „<Beschriftung>?" (`actionConfirm.question`) mit der Beschriftung der Aktion als bestätigendem Knopf in ihrem Ton; `{title, description, confirmLabel}` setzt eigene Worte, etwa `{title: 'Aufgabe löschen?', description: '…'}`. Abbrechen führt nichts aus und gibt den Fokus zurück. Eine Aktion mit `input` fragt über ihre Eingabe, eine mit `href` navigiert ohne Frage. Den Dialog stellt `UiProviders`; wer die Provider selbst zusammensetzt, bindet `ActionConfirmHostProvider` ein. Ohne ihn läuft eine fragende Aktion nicht, und die Konsole nennt den Fehler.
- **Zonen nehmen Aktionen als Daten** (`E-08`). Jede Stelle, an der Aktionen stehen, nimmt sie als `Action` und gibt jeder Größe und Variante: `Page` und `PageHeader` (`actions`), Abschnittskopf `SectionCardHeader` (`actions`, zwei als kleine Knöpfe ohne Rahmen, eine mit `link` als Textverweis, der Rest im Menü), Kopf einer eigenen Karte `CardActions` (`actions` als `RowActions`: die direkte als Icon, der Rest im Menü), Leerzustand `EmptyState` (`action`: mit `create` als Hauptknopf, sonst mit Rahmen; eine Aktion ohne `run`, `href`, `input` oder Unteraktionen nennt die Konsole während der Entwicklung, `A-62`), Dialogkopf und -fuß, Auswahlleiste, Zeile und Karte, Kopfleiste von `AppShell`. `Badge` gibt `leading` die Größe vor: ein Icon in Schrifthöhe, ein Bild rund in Zeilenhöhe.

- **Umschalter mit Zahl.** `pressed` macht eine Aktion zum Umschalter, etwa für einen schnellen Filter: `ActionButton` rendert sie mit `aria-pressed` und dem Ton der Auswahl, `ActionMenu` als Eintrag mit Häkchen (`menuitemcheckbox`). `run` schaltet um, die Anwendung gibt den neuen Zustand herein. `count` steht als Zahl hinter der Beschriftung oder dem Icon, in der Zahlenschreibweise der Sprache, und gehört zum zugänglichen Namen („Überfällig 4“). Eine Aktion mit `href` ist kein Umschalter.
- **Form als Daten.** Wo eine Aktion als eigenes Bedienelement steht, etwa im Kopf eines Abschnitts, zeigt `iconOnly` nur ihr Icon; die Beschriftung ist der Name und steht mit dem Kürzel als Tooltip (`title`). `link` mit `href` zeigt sie als Textverweis statt als Knopf, etwa „Alle anzeigen“. Menüs zeigen beide als Eintrag. `iconOnly` als Prop an `ActionButton` geht der Angabe an der Aktion vor.
- **Kürzel.** `shortcut` schreibt Tasten wie `mod+k`, `shift+enter` oder `alt+arrowup`. Die Pfeiltasten heißen `arrowup`, `arrowdown`, `arrowleft` und `arrowright`; sie stehen als ↑ ↓ ← → im Menü und als `ArrowUp` … in `aria-keyshortcuts`. Im Menü ist das gedruckte Kürzel nicht Teil des Namens eines Eintrags, `aria-keyshortcuts` nennt es. Die Taste führt die Aktion dort aus, wo sie steht, siehe „Tastatur und Command-Palette“; `create: true` gibt der Aktion im Seitenkopf, die einen Datensatz anlegt, das feste Kürzel `C`.

Mit `children` hat eine Aktion Unteraktionen, etwa je Zielstatus eine unter „Status setzen". Sie läuft dann nicht selbst: Im Menü und im Kontextmenü ist sie ein Untermenü, als `ActionButton` öffnet sie ein Menü ihrer Unteraktionen. Das gilt überall, wo Aktionen stehen, also im Seitenkopf, in der Werkzeugleiste, an der Zeile, in der Auswahlleiste und im Gruppenkopf. Eine Aktion ohne sichtbare Unteraktion entfällt. `primary: true` an einer Aktion zeigt sie dort als Knopf, wo eine Liste von Aktionen sonst im Menü steht (Gruppenkopf).

```ts
const setStatus: Action = {
  id: 'status',
  label: 'Status setzen',
  children: STATUS_OPTIONS.map(option => ({id: option.value, label: option.label, run: () => setStatusOf(selected, option.value)})),
}
```

**Tabelle.** `DataTable` rendert Zeilen aus Felddefinitionen:

```tsx
<DataTable
  fields={orderFields}
  rows={orders}
  getRowId={order => order.id}
  pinned={['number']}
  grouping="status"
  selection={selection}
  onSelectionChange={setSelection}
  rowActions={order => ({primary: openOrder(order), menu: [assign(order), archive(order)]})}
  rowHref={order => `/orders/${order.id}`}
  linkComponent={Link}
  maxHeight={640}
/>
```

| Fähigkeit | Wie |
| --- | --- |
| Sortierung | Klick auf den Spaltenkopf, Umschalt-Klick für eine zweite Sortierung; `sort` und `onSortChange` |
| Auswahl | Kästchen je Zeile, im Kopf und je Gruppe, Bereich mit Umschalt-Klick; `selection` und `onSelectionChange` |
| Gruppierung mit Summen | `grouping`; Gruppenkopf mit Anzahl und den Summen der Felder mit `aggregate`, einklappbar; Summenzeile im Fuß. Eine Spalte mit Summen ist nie schmaler als ihre breiteste Summe der Seite, Gruppen außerhalb des Fensters eingeschlossen; Zahlen und Summen schneiden mit Auslassungspunkten ab. Ein Klick oder Tipp auf den ganzen Gruppenkopf klappt die Gruppe auf und zu, außer auf seinen Bedienelementen (Auswahl, Aktionen, Verweise) und wenn er eine Textauswahl beendet; das gilt auch für den Gruppenkopf von `CollectionList` und `RowList`. Die Spalte des Gruppierfelds ist dabei ausgeblendet, weil der Gruppenkopf den Wert zeigt; `hideGroupedColumn={false}` lässt sie stehen. Ein Datumsfeld gruppiert nach `groupBy` des Feldes, `today` setzt das Heute für `'due'` |
| Spaltenkopf | Kurzlabel und Tooltip mit Beschriftung und Beschreibung aus `shortLabel` und `description` des Feldes; bei einer Spalte, die nicht sortiert, ist die Beschriftung dann ein Knopf, den Tastatur und Tippen erreichen. Der Pfeil der Sortierung steht im Innenabstand neben der Beschriftung (nach einem Text, vor einer Zahl), die Beschriftung behält ihre Breite |
| Feste Spalten | `pinned`; die Auswahlspalte steht immer links, die Aktionen rechts |
| Spaltenbreite | Ziehen am Spaltenrand oder Pfeiltasten am Griff, mit `onColumnSizeChange` |
| Virtualisierung | mit `maxHeight` stehen nur die sichtbaren Zeilen im DOM, auch mit Gruppen; die aktive Zeile bleibt dazu im DOM, wenn das Fenster von ihr wegscrollt, damit sie den Fokus behält (ebenso in `RowList`) |
| Server-Betrieb | `mode="server"`: Die Zeilen kommen sortiert, `groups` und `totals` liefern Anzahl und Summen. Einen Kopf bekommt nur eine Gruppe, die auf der geladenen Seite Zeilen hat, oder eine mit `always: true` |
| Eine Seite im Client | Sind `rows` nur eine Seite einer längeren Liste, ersetzen `groups` und `totals` auch im Client-Betrieb Anzahl und Summen, damit Gruppenkopf und Summenzeile für die ganze Liste sprechen |
| Zeilenaktionen | `rowActions`: eine direkte Aktion und ein Menü; dieselben Einträge öffnen sich als Kontextmenü per Rechtsklick, Kontextmenü-Taste oder Umschalt+F10 |
| Zeilen als Verweise | `rowHref` macht die Hauptzelle und die Zellen der Felder mit `opensRow` zu einem echten `<a>` über `linkComponent` (etwa `next/link`), ohne die Prop über die Verweis-Komponente von `UiProviders`; in `RowList` und in Kacheln ist es der ganze Eintrag. Ein Klick und Eingabe auf der Zeile folgen dem Verweis, Cmd- oder Strg-Klick, Umschalt-Klick und die mittlere Taste überlässt die Tabelle dem Browser, also etwa einem neuen Tab. Ist zusätzlich `onRowOpen` gesetzt, nimmt es den einfachen Klick und Eingabe, der Verweis bleibt für alles andere: so öffnet `ListDetailPage` das Detail und ein neuer Tab den Datensatz. `ListPage`, `ListDetailPage`, `CollectionTable`, `CollectionList` und `CollectionTiles` reichen `rowHref` und das `linkComponent` der Seite weiter |
| Zustände | `loading`, `error`, `empty`; beim Nachladen bleiben die Zeilen stehen |
| Bearbeiten in der Zelle | `onCellCommit` schaltet es für Felder mit `editable` ein; Eingabe, F2, Doppelklick oder ein getipptes Zeichen öffnen den Editor des Feldtyps, Eingabe speichert und geht eine Zeile tiefer, Tab zur nächsten bearbeitbaren Zelle, Escape verwirft; `editors` ersetzt den Editor je Feld |
| Tastatur | Pfeile, Pos1 und Ende wechseln die Zeile, Eingabe öffnet, Leertaste wählt aus; mit Bearbeiten wechseln Pfeil links und rechts die Zelle |
| Schmale Bildschirme | Unter `md` eine Karte je Zeile. Der Server kennt die Breite nicht: Er rendert Tabelle und Karten, CSS zeigt die passende Form, und nach der Hydration bleibt nur sie stehen, ohne neu zu montieren. Rendert die Tabelle allein im Client, kennt sie die Breite schon beim ersten Render |
| Lange Kartenliste | Ab 60 Karten stehen auf schmalen Bildschirmen nur die Karten im Sichtbereich im DOM, auch mit Gruppen, Auswahl und Zeilenaktionen. Gerechnet wird gegen das nächste scrollende Element, sonst gegen die Seite; `maxHeight` gilt dort nicht. |
| Umbruch in Zellen | `wrap` am Textfeld. Die virtualisierte Tabelle misst jede Zeile beim Rendern; Tastatur, feste Spalten und Gruppenköpfe arbeiten mit verschieden hohen Zeilen. |
| Gruppenkopf | `groupLabel`, `groupDescription`, `groupSummary` und `groupActions` bekommen `{field, key, rows, label}`; `label` ist die Beschriftung, die der Kopf ohne `groupLabel` zeigt, so setzt eine eigene Beschriftung einen Wochentag davor, ohne den Wert neu zu formatieren. Das Zeichen des Werts steht von selbst vor der Beschriftung: das Icon oder der Punkt einer Option, das Bild einer Person oder eines Verweises. `groupActions` liefert die Aktionen einer Gruppe: Sie stehen in der Aktionsspalte des Gruppenkopfs, die erste mit `primary: true` als Symbolknopf, der Rest im Menü „Aktionen der Gruppe"; eine gruppierte Tabelle mit ihnen hat die Aktionsspalte auch ohne `rowActions`. In der Karte auf schmalen Bildschirmen stehen sie am Ende der Gruppenüberschrift. `groupDescription` liefert einen Satz, der gedämpft hinter Beschriftung und Anzahl steht und den Kopf für Hilfstechnik beschreibt (`aria-describedby`). `groupSummary` liefert passiven Inhalt, etwa kleine Zähl-Badges, am Ende der Beschriftung vor den Summen. Beim seitlichen Scrollen bleibt die Beschriftung des Gruppenkopfs und der Summenzeile hinter den festen Spalten stehen. |
| Auswahl- und Aktionsspalte | 40 px und 80 px breit. Die ganze Zelle der Auswahlspalte schaltet die Zeile, im Kopf alle Zeilen, im Gruppenkopf die Gruppe. Bei grobem Zeiger (Touch) sind es 44 px und 104 px, damit Kästchen-Zelle und Knöpfe die Trefferfläche von 44 px behalten. |

Jeder Zustand lässt sich von außen steuern oder der Tabelle überlassen. Eine Zeile ist 40 px hoch, der Kopf 48 px.

**Bearbeiten in der Zelle.** `onCellCommit({row, field, value})` speichert einen Wert im Typ des Feldes; lehnt es mit einem `Error` ab (Wurf oder abgelehntes Promise), steht dessen Meldung an der Zelle, sonst zeigt die Zelle den Wert aus `rows`, den die Anwendung aktualisiert. In der Zelle werden nur Datensätze bearbeitet, die je Feld speichern (`R-17`), und nur Felder ohne `dependsOn` (`R-31`); Datensätze mit ausdrücklichem Speichern und abhängige Felder öffnen stattdessen das Detail.

**Sammlung.** `useCollection` hält den Zustand der Liste. Was es über Ansichten, Filter und Suche hinaus kann:

| Option von `useCollection` | Wirkung |
| --- | --- |
| `pageSize` | Blättern. Im Client-Betrieb ist `collection.rows` die aktuelle Seite, geschnitten aus den sortierten und gruppierten Zeilen; `filteredRows` sind alle Zeilen nach Filter und Suche, `total` ihre Anzahl, `pageCount` die Zahl der Seiten. `collection.summary` trägt Anzahl und Summen der ganzen Liste und je Gruppe für `groups` und `totals` der Tabelle. Im Server-Betrieb bleiben die Zeilen, wie sie kommen, und `pageSize` ergibt nur `pageCount`. Liegt `snapshot.page` hinter der letzten Seite, etwa weil Zeilen wegfallen oder die Adresse `page=99` nennt, wird sie zur letzten Seite: im Snapshot und über `onSnapshotChange`, also auch in der Adresse. Das geschieht, sobald die Zeilen feststehen, nicht während `loading` und im Server-Betrieb nur mit `total`. Eine Anwendung, die ihre Zeilen nachlädt, setzt deshalb `loading`, solange `rows` noch leer ist. |
| `today` | Der Tag, gegen den Datums-Kürzel (`@today`, `@thisWeek`) und die Gruppen von `groupBy: 'due'` aufgelöst werden. Ohne die Option ist es der Kalendertag der Laufzeit. Eine Anwendung, die auf dem Server rendert, übergibt `today`: Der Server liest sonst den Tag seiner Zeitzone, der Browser den des Benutzers, und um Mitternacht zeigen beide verschiedene Zeilen, Zähler und Gruppen, was React als Hydration-Fehler meldet. Zeilen, `viewCounts` und die Zähler der Chips werden neu gerechnet, sobald ein Render auf einen neuen Tag fällt. |
| `snapshot`, `onSnapshotChange` | Der Zustand von außen gesteuert, etwa aus der Adresse. Der Besitzer entscheidet: Übernimmt er eine gemeldete Änderung nicht, ist sie weg, und die nächste Änderung baut auf dem Snapshot auf, den er übergibt. Mehrere Änderungen in einem Ereignis bauen aufeinander auf. |
| `selection`, `onSelectionChange`, `defaultSelection` | Die Auswahl von außen steuern oder nur ihren Start setzen. `onSelectionChange` meldet jede Änderung, gesteuert oder nicht. |
| `defaultSnapshot` | Startzustand ohne Steuerung: `{view, state, page}`, also eine Ansicht und was von ihr abweicht. Ein Snapshot aus `onSnapshotChange` taugt als Start, auch der einer Sammlung ohne Ansichten mit `view: null`; `null` und eine unbekannte Ansicht führen zur Standardansicht. Mit `snapshot` gilt der gesteuerte Zustand. |
| `currentUser` | `{id, label}`. Der Filterwert `@me` (`ME_TOKEN`) an einem Personen- oder Verweisfeld steht für diese Kennung; eine Ansicht „Meine offenen" trägt so keine feste Benutzer-Kennung. Der Chip zeigt „Ich". |
| `referenceLabel` | `(fieldId, id) => string \| undefined` für die Beschriftung eines Verweises, dessen Datensatz nicht geladen ist. `collection.referenceLabel(fieldId, id)` fragt erst diese Option, dann die geladenen und früher geladenen Zeilen. |
| `viewCounts` | Die Zahl der Zeilen je Ansicht für die Tabs von `ViewTabs`; `collection.viewCounts` trägt sie nach Kennung der Ansicht. `true` zählt im Client-Betrieb über alle Zeilen mit den Filtern und der Suche, die die Ansicht selbst speichert. Die Suche aus der Werkzeugleiste und jede andere Abweichung vom gespeicherten Stand zählen nicht mit: Ein Tab sagt, was ein Klick auf ihn zeigt. Gerechnet wird nur mit der Option und nur, wenn sich Zeilen oder Ansichten ändern, nicht beim Tippen oder Filtern. Ein Objekt nach Kennung der Ansicht sind die Zahlen der Anwendung; so kommt der Server-Betrieb zu Zahlen. |
| `userDefaultView`, `onUserDefaultViewChange` | Die Ansicht, die der Benutzer als seinen Standard gewählt hat, etwa aus seinen Einstellungen. Sie gewinnt gegen `defaultView`, wenn sie eine der Ansichten nennt; `collection.defaultView` ist die Ansicht, mit der die Sammlung öffnet. Mit `onUserDefaultViewChange` bietet das Menü des aktiven Tabs jeder Ansicht „Als Standard", angehakt an der Standardansicht; `collection.setUserDefaultView(id)` meldet die Wahl, `null` geht zurück zu `defaultView`. Wird die eigene Standardansicht gelöscht, meldet die Sammlung `null`. Die Wahl wechselt die Ansicht nicht. |
| `nextCursor` | Blättern mit Cursor im Server-Betrieb, ohne Gesamtzahl: der Cursor der Zeilen nach den übergebenen, `null` nach den letzten. Der Fuß bietet dann „Weitere laden" statt Seiten; das setzt `snapshot.after` auf den Cursor, die Adresse schreibt ihn als `after=`. Die Sammlung behält die Zeilen, die sie für den Zustand schon bekam, und fügt die des neuen Cursors an; eine Zeile mit derselben Kennung ersetzt die alte. Eine Änderung an Filtern, Suche, Sortierung, Gruppierung oder Ansicht beginnt wieder beim ersten Cursor, Spalten, Breiten und Ansichtsart nicht. Nennt die Adresse beim Öffnen einen Cursor, beginnen die Zeilen dort, `collection.startsAfter` nennt ihn, und der Fuß bietet „Von vorn zeigen" (`collection.loadFromStart`). Ohne `total` zählt der Fuß „40 Zeilen geladen", solange weitere folgen. Hat sich an den Daten etwas geändert, lädt `collection.loadFromStart()` die Zeilen ab dem ersten Cursor neu; bis die Antwort da ist, bleiben die gehaltenen Zeilen stehen (während `loading` und solange die Zeilen die des vorigen Cursors sind). Ist nur klar, welche Zeilen weg sind, etwa nach dem Archivieren, nimmt `collection.removeRows(ids)` sie heraus, ohne neu zu laden: Die geladenen Cursor bleiben, die Zeilen bleiben draußen, bis eine Antwort sie wieder bringt. `removeRows` gilt in jedem Betrieb, bis die Anwendung neue `rows` übergibt. Gruppiert, ohne `groups` der Antwort, zählt der Kopf der Gruppe der letzten Zeile als Untergrenze („50+“, für Screenreader „Mindestens 50 Einträge“), solange ein Cursor folgt: Die Zeilen kommen in der Reihenfolge ihrer Gruppen, und die letzte kann weitergehen. In der Tabelle gibt `CollectionTable` das als `moreRows` an `DataTable`. |
| `unfilteredTotal` | Im Server-Betrieb die Zahl der Zeilen der aktiven Ansicht ohne Filter und Suche des Zustands, ihre Grundbedingungen eingerechnet. `collection.unfilteredTotal` trägt sie, im Client-Betrieb gezählt; ein Inhalt unterscheidet damit „nichts da" von „nichts passt". |
| `filterCounts` | Die Zahl der Zeilen je Chip eines Filters mit `filterAs: 'chips'`, je Schalter eines Ja/Nein-Feldes, je Datums-Chip und je Wert im Menü eines Schnellfilters. `true` zählt im Client-Betrieb über die Zeilen, die zur Suche und zu jedem Filter außer dem auf dem eigenen Feld passen (wie `CollectionBreakdown`). Ein Objekt nach Feld und Filterwert sind die Zahlen der Anwendung für den Server-Betrieb, etwa `{status: {open: 12}, due: {overdue: 3}}`; Schlüssel sind Optionswert, Kennung des Datensatzes, `true` und `false` oder der Name eines Datums-Chips. |

Die Spaltenbreiten gehören zum Zustand (`state.columnSizes`, `collection.setColumnSizes`): Eine Ansicht speichert sie, und die Adresse trägt sie als `w.<Feld>=<px>`, etwa `?w.title=320`.

**Angeheftete Filter der Sammlung.** `defaults.pinnedFilters` nennt die Felder, deren Schnellfilter die Werkzeugleiste unter jeder Ansicht ohne eigene `pinnedFilters` zeigt; das gilt auch für Ansichten, die der Benutzer speichert, und für eine Sammlung ohne Ansichten. Eine Ansicht mit eigener Liste zeigt ihre, eine leere Liste heftet nichts an. „Speichern als…" übernimmt die Liste der aktiven Ansicht; erbt diese die Vorgabe, erbt die neue sie auch. `collection.pinnedFilters` ist die Liste der aktiven Ansicht. Die angehefteten Filter gehören nicht zum Zustand: `resolveViewState` nimmt sie nicht auf, und die Adresse trägt sie nicht. `useCollection`, `useUrlCollection`, `parseCollection` und `serializeCollection` nehmen dieselben `defaults` (Typ `CollectionDefaults`), sodass eine gemeinsame Konfiguration für alle reicht. `defaults.quickFilterGroups` (`{label, fields}[]`) gruppiert die angehefteten Filter nach der Frage, die sie beantworten: Eine Gruppe steht am Platz ihres ersten angehefteten Felds, sammelt ihre angehefteten Felder in ihrer Reihenfolge; ihr `label` ist ihr zugänglicher Name, in der Leiste steht keine sichtbare Beschriftung (`E-12`), im Menü „Weitere Filter“ steht er als Überschrift; ein Feld der Gruppe, das die Ansicht nicht anheftet, fehlt. `collection.quickFilterGroups` trägt die Gruppen.

```ts
const defaults: CollectionDefaults = {pinnedFilters: ['context', 'priority', 'done'], grouping: 'due'}
```

**Grundbedingungen einer Ansicht.** `baseFilters` an `CollectionView` sind Bedingungen, die gelten, solange die Ansicht aktiv ist, etwa „Erledigt ist Nein" unter jeder Ansicht einer Aufgabenliste. Sie gehören nicht zum Zustand: Kein Chip zeigt sie, „Alle entfernen" lässt sie stehen, die Zahl am Filter-Knopf zählt sie nicht, und die Ansicht gilt mit ihnen nie als geändert. Das Filter-Menü listet sie unter den Feldern als Teil der Ansicht („Immer in „Aktuell"") zum Lesen. Im Client-Betrieb wendet die Sammlung sie auf Zeilen, `viewCounts`, `filterCounts` und `rowsIgnoringFilter` an; `collection.baseFilters` sind die der aktiven Ansicht. Ein Server wendet `appliedFilters(snapshot, views)` an, die Grundbedingungen der Ansicht vor den Filtern des Zustands. „Speichern als…" übernimmt sie in die neue Ansicht. Eine eigene Ansicht schreibt sie in der Adresse unter ihre Filter, weil der Empfänger die Ansicht nicht haben muss; unter der Ansicht gelesen, sind es wieder ihre Grundbedingungen. Ein abhängiges Feld (`R-04`) liest sie wie jede andere Bedingung.

```ts
const views: CollectionView[] = [
  {id: 'current', label: 'Aktuell', readonly: true, state: {sort: [{field: 'due', direction: 'asc'}]}, baseFilters: [{field: 'done', operator: 'is', values: ['false']}]},
]
```

**Enthält alle.** Eine Mehrfachauswahl kennt neben „enthält eines von" (`in`) und „enthält keines von" (`notIn`) den Operator `all`, „enthält alle von": Die Zeile trägt jeden der Werte. In der Adresse steht er wie jeder andere (`?f.tags=all:angebot,eilig`). Für Verweis- und Personenfelder gibt es ihn nicht, weil ihr Wert genau ein Datensatz ist; zwei Werte träfe nie eine Zeile.

`fields`, `rows`, `views`, `userViews`, `viewTypes` und `selection` nimmt `useCollection` als `readonly`-Listen; die reinen Funktionen ebenso. Die Sammlung ändert keine davon. `fields` bleibt über die Render hinweg dieselbe Liste (auf Modulebene oder mit `useMemo`), sonst rechnet die Sammlung bei jedem Render neu. `DEFAULT_COLLECTION_STATE` ist eingefroren: Ein Zustand wird geändert, indem ein neuer entsteht.

Eine gespeicherte Ansicht, die eine Bedingung auf ein Feld trägt, das die Sammlung nicht mehr hat, wird ohne diese Bedingung aufgelöst: im Hook, in der Adresse und in `resolveViewState(view, defaults, {fields})`.

**Suche.** `applySearch` und die Suche der Sammlung finden einen Begriff im Text jedes durchsuchbaren Feldes (`searchable`, Vorgabe wie `filterable`): Text, wie er ist, die Beschriftung einer Option oder eines Datensatzes, Zahlen und Daten in ihrer rohen Form (`1234.5`, `2026-05-06`) und so, wie die Tabelle sie in der Sprache zeigt (`1.234,50 €`, `06.05.2026`).

**Reine Funktionen für den Server.** Unter `@meimberg/ui/collection` und im Root-Barrel stehen die Funktionen, mit denen Tabelle und Sammlung im Client selbst rechnen. Ein Server, der einen Zustand beantwortet, kommt damit zur selben Reihenfolge, zu denselben Gruppenschlüsseln und Summen:

```ts
const snapshot = parseCollection(await searchParams, {fields, views, viewTypes})
const days = {today, weekStartsOn: weekStartOf(dateLocale)}
const filters = resolveFilterTokens(appliedFilters(snapshot, views), {fields, me: user.id, ...days})
const ordered = orderRows(await query(filters), fields, {...snapshot.state, filters: []}, {locale, ...days})
const direction = snapshot.state.sort.find(entry => entry.field === snapshot.state.grouping)?.direction
const groups = groupRows(ordered, fields, snapshot.state.grouping, {locale, ...days, direction})
const rows = pageRows(ordered, snapshot.page, pageSize)
const totals = {count: ordered.length, aggregates: aggregateRows(ordered, fields)}
```

Hier filtert die Datenbank, `orderRows` sucht, sortiert und ordnet nach Gruppen. `appliedFilters` stellt die Grundbedingungen der Ansicht (`baseFilters`) vor die Filter des Zustands. Hält der Server die Zeilen selbst, filtert `orderRows` auch, mit `me` für `@me`: `orderRows(rows, fields, {...snapshot.state, filters: appliedFilters(snapshot, views)}, {locale, ...days, me: user.id})`.

Zwei Dinge liest der Client aus seiner Umgebung, der Server bekommt sie übergeben. Ein drittes kommt mit Zeitpunktfeldern dazu: `timeZone`, die Zeitzone des Benutzers, nehmen `orderRows`, `groupRows`, `applyFilters` und `applySearch` als Option, so wie die Sammlung sie von `UiProviders` liest. `today` ist der Tag des Benutzers. `weekStartsOn` ist der Wochenanfang seiner Datums-Locale: Die Sammlung liest ihn aus der Locale des `UiI18nProvider` (`de`: Montag, ohne Sprachpaket `enUS`: Sonntag), die reinen Funktionen beginnen die Woche ohne Angabe am Montag. `weekStartOf(dateLocale)` liefert den Wert der Locale; ein Server, der ihn weglässt, filtert bei `@thisWeek` und `@nextWeek` andere Tage, als Chips, Zähler und die Gruppen von `groupBy: 'week'` und `'due'` im Client zeigen.

| Funktion | Ergebnis |
| --- | --- |
| `orderRows(rows, fields, state, {locale, today, weekStartsOn, me})` | Die Zeilen, die die Liste für `state` zeigt, in ihrer Reihenfolge: Filter mit `@me` und Datums-Kürzeln, Suche, Sortierung, Gruppe nach Gruppe in der Richtung der Sortierung, die Gruppe ohne Wert zuletzt. `useCollection` ordnet mit denselben Funktionen |
| `sortRows(rows, fields, sort, {locale})` | Die Zeilen in der Reihenfolge der Tabelle: stabil, fehlende Werte zuletzt |
| `groupRows(rows, fields, grouping, {locale, today, weekStartsOn, direction})` | Gruppen mit `key`, `label`, `rows`, `count` und `aggregates`, in der Reihenfolge der Tabelle. `key` ist der Schlüssel, den `groups` der Tabelle erwartet. Ein Datum mit Zeitanteil zählt zu seinem Tag, wie im Filter |
| `aggregateRows(rows, fields)` | Die Summe jedes Feldes mit `aggregate`, nach Kennung |
| `pageRows(rows, page, pageSize)`, `pageCountOf(total, pageSize)` | Die Zeilen einer Seite und die Zahl der Seiten |
| `resolveFilterTokens(filters, {me, today, weekStartsOn, fields})` | Die Bedingungen ohne `@me` und ohne Datums-Voreinstellungen wie `@thisWeek`, für die Abfrage gegen eine Datenbank. An einem Zeitpunktfeld bleiben es Tage, jeder der ganze Tag in der Anzeigezone; `dayStartInstant(day, timeZone)` gibt den Zeitpunkt, an dem er beginnt |
| `weekStartOf(dateLocale)` | Der Wochenanfang einer date-fns-Locale (0 Sonntag … 6 Samstag), für `weekStartsOn` |
| `applySearch(rows, fields, search, {locale})` | Die Zeilen, in denen jeder Begriff vorkommt, siehe „Suche" |

**Adresse.** `serializeCollection(snapshot, {views, defaults, defaultView, userDefaultView, prefix, fields})` schreibt einen Zustand als Parameter, `parseCollection(params, {fields, views, defaults, defaultView, userDefaultView, prefix, viewTypes})` liest ihn.

- **Standardansicht des Benutzers.** Eine Adresse ohne jeden Parameter der Sammlung öffnet die Ansicht `userDefaultView`; jede andere Adresse ohne `view` meint die Standardansicht der Anwendung (`defaultView`). Deshalb schreibt die Adresse die Ansicht der Anwendung mit ihrer Kennung, wenn sie sonst leer bliebe, der Benutzer aber eine andere gewählt hat. Ein Link öffnet so bei jedem Empfänger dieselbe Ansicht, gleich welchen Standard er hat.
- **Cursor.** Blättern mit Cursor steht als `after=<Cursor>` in der Adresse, statt `page`.

- **Mitgelieferte und eigene Ansichten.** Eine mitgelieferte Ansicht trägt `readonly: true`; die Adresse nennt sie mit ihrer Kennung und dem, was von ihr abweicht (`?view=open&q=drucker`). Eine Ansicht ohne `readonly: true` gilt als Ansicht eines Benutzers. Sie steht mit ihrer Kennung und dem ganzen Zustand in der Adresse (`?view=view-1a2b3c4d&q=toner&f.status=in:new&sort=&group=-&cols=*&w=&as=table&d=`), weil der Empfänger eines Links sie nicht haben muss: Wer sie hat, sieht die Ansicht unverändert, wer sie nicht hat, sieht die Standardansicht im selben Zustand, als geändert markiert. Mitgelieferte Ansichten tragen deshalb `readonly: true`, auch die in `views` von `useUrlCollection`; ohne die Angabe werden ihre Adressen so lang wie die einer eigenen Ansicht. Die Regel hängt allein an der Angabe: `useCollection` zeigt die Ansichten aus `views` zwar immer als mitgeliefert, die Adresse liest aber nur `readonly`.
- **Was gelesen wird.** Unbekannte Ansichten, Felder und Operatoren entfallen, ebenso eine Bedingung, die `operators`, `filterValues` oder `maxValues` des Feldes nicht erlauben, ebenso ein Feld in `sort`, das nicht sortierbar ist, ein Feld in `group`, das nicht gruppierbar ist, mit `viewTypes` eine Ansichtsart in `as`, die die Sammlung nicht anbietet, und ein Datums-Kürzel, das keine der Voreinstellungen ist. `parseCollection` wirft bei keiner Adresse.
- **Spalten.** Mit `fields` vergleicht die Adresse wie die Sammlung: Eine Spaltenliste mit allen Feldern in ihrer Reihenfolge ist „alle Spalten" und steht nicht in der Adresse.
- **Präfix.** `prefix` stellt jeden Namen hinter `<prefix>.`, damit zwei Sammlungen eine Adresse teilen. `f`, `d` und `w` sind als Präfix nicht erlaubt, auch nicht als erster Teil (`f.tasks`): `f.<name>` ist schon ein Filter. Die Funktionen werfen dann einen Fehler mit dieser Begründung.

**Zustand in der Adresse mit Next.js.** `useUrlCollection` aus `@meimberg/ui/next` liest den Snapshot aus der Adresse und schreibt Änderungen mit `router.replace` zurück. Beide Hooks lesen dieselbe Konfiguration, damit sie dieselben Ansichten mit denselben Vorgaben auflösen:

```tsx
'use client'

const [userViews, setUserViews] = useLocalStorageViews('orders')
const config = {fields, views, userViews, defaults, defaultView, userDefaultView, viewTypes}
const address = useUrlCollection(config)
const orders = useCollection({...config, id: 'orders', rows, getRowId, onUserViewsChange: setUserViews, ...address})
```

`views` sind die mitgelieferten Ansichten, jede mit `readonly: true`, `userViews` die eigenen des Benutzers; `useUrlCollection` braucht beide, sonst lässt sich eine eigene Ansicht nicht aktivieren. `prefix` und `history` (`'replace'` oder `'push'`) gehen nur an `useUrlCollection`. Stehen zwei Sammlungen auf einer Seite, bekommt jede ihr `prefix`; ihre Änderungen bauen aufeinander auf, auch wenn die Navigation der ersten noch unterwegs ist. Eine Server-Komponente liest dieselbe Adresse mit `parseCollection` und denselben `fields`, `views`, `defaults`, `defaultView`, `viewTypes` und `prefix`.

## Datensatz und Formular

Ein Datensatz wird aus denselben Felddefinitionen bearbeitet, aus denen die Tabelle ihre Spalten bildet. `useRecordForm` hält den Zustand, die Seitentypen `RecordPage` (`ST-03`), `FormPage` und `FormDialog` (`ST-04`) und `ListDetailPage` mit `DetailPanel` (`ST-02`) zeigen ihn. Geprüft wird über [Standard Schema](https://standardschema.dev); zod 3.25 und zod 4 erfüllen es, die Bibliothek importiert zod nicht.

**Formularzustand.** `useRecordForm` bindet react-hook-form an Felder, Schema und eine Speicherweise und liefert ein `RecordForm`. Jeder Baustein dieses Abschnitts liest es aus seiner Prop `form` oder aus dem umgebenden `Form`.

```tsx
'use client'

const form = useRecordForm({
  fields: requestFields,
  record: request,
  recordKey: request.id,
  schema: requestSchema,
  save: {mode: 'field', saveField: ({name, value}) => saveRequestField(request.id, name, value)},
})
```

| Option | Wirkung |
| --- | --- |
| `fields` | Die Felder des Datensatzes; ihre Kennungen sind die Namen der Werte. |
| `record` | Der gespeicherte Datensatz. Ohne ihn legt das Formular einen an. |
| `recordKey` | Kennung des Datensatzes. Ändert sie sich, beginnt das Formular neu aus `record` und verwirft, was es hält. Ohne sie beginnt es neu, wenn `record` ein anderes Objekt ist und das Formular keine Änderungen hält. Hält es Änderungen, übernimmt ein neuer `record` mit gleicher Kennung die Felder, die keine halten: ausdrücklich die unberührten, je Feld die ohne ungespeicherten Wert; die geänderten bleiben, und der neue Stand ist der, zu dem Verwerfen zurückkehrt. |
| `defaultValues` | Startwerte. Mit `record` gilt dieselbe Regel wie nach einem Speichern: Jedes Feld mit Definition kommt über `formValuesOf` aus dem Datensatz, jeder weitere Name, den `defaultValues` nennt, aus `record[name]`, wenn der Datensatz ihn hat. Kind-Zeilen stehen so mit `defaultValues: {positions: []}` im Formular, ohne Umwandlung. Ohne `record` sind es die Werte, mit denen ein neuer Datensatz beginnt; Vorgabe `formValuesOf(fields, record)`. `formValuesOf` ist nach den Feldern typisiert und passt ohne `as` zu den Werten des Schemas. |
| `today` | Der Tag, den die Eingaben des Formulars als heute lesen: das Heute der Datums- und Monatsauswahl und `now` an einem Datum oder Monat. Ohne die Option der Tag der Laufzeit; eine Anwendung, die auf dem Server rendert, übergibt den Tag des Benutzers. Datensatzseite, Formularseite, Dialog und Detail lesen ihn aus dem Formular. |
| `schema` | Ein Standard Schema. Ein- und Ausgabetyp leiten sich daraus ab; der Server prüft beim Speichern noch einmal. |
| `resolver` | Ein Resolver von react-hook-form statt `schema`, etwa `zodResolver` mit eigenen Optionen. |
| `save` | `{mode: 'field', saveField, saveRow?}` oder `{mode: 'explicit', submit}`, siehe unten. |
| `leaveGuard` | Fragt vor dem Verlassen ungespeicherter Änderungen. Vorgabe `true`. |

| Speicherweise | Verhalten |
| --- | --- |
| Je Feld (`mode: 'field'`) | Jedes Feld speichert, wenn der Benutzer damit fertig ist: nach der Wahl in einer Auswahl, beim Verlassen eines Textfelds oder mit Eingabe. Geprüft wird mit dem ganzen Schema, gemeldet nur, was das Feld betrifft; gespeichert wird nur ein geänderter gültiger Wert. Nach einem Fehler bleibt der versuchte Wert stehen. `saveField({name, value, parsed, previous, values})` bekommt neben dem Wert der Eingabe (`value`) den Wert, wie ihn das Schema zurückgibt (`parsed`, etwa getrimmt); geparst wird mit den gespeicherten Werten der übrigen Felder, so stört ein ungültiger Entwurf daneben nicht, ohne Schema ist es der Wert selbst. `fieldStatus(name)` ist `idle`, `saving`, `saved` oder `error`. `commitPending()` speichert jedes Feld, das einen ungespeicherten Wert hält, und sagt, ob alle durchgingen; `discard()` setzt solche Felder auf ihren gespeicherten Wert zurück. `saveRow` speichert eine Änderung an Kind-Zeilen sofort; ohne sie sind die Zeilen nur lesbar. |
| Ausdrücklich (`mode: 'explicit'`) | Der Datensatz speichert als Ganzes über `form.submit()`: aus der Speicherleiste, mit Cmd+S oder Strg+S und aus dem Fuß von Formularseite und Dialog. `submit(values, {dirtyNames, previous})` bekommt die Werte, die das Schema zurückgibt. Nach dem Erfolg beginnt das Formular neu aus dem gespeicherten Datensatz der Antwort, ohne ihn aus den gesendeten Werten. `form.discard()` verwirft alle Änderungen. |

**Optionen am Formular.** `form.optionsOf(name)` gibt die Optionen einer Auswahl oder Mehrfachauswahl für die aktuellen Werte des Formulars als `{options, status}`, jede Option mit allen eigenen Eigenschaften der Anwendung, etwa für eine Vorschau dessen, was die gewählte Quelle trägt: `form.optionsOf<Source>('source').options`. Mit `loadOptionsFor` sind es die für die aktuellen Werte der Felder aus `dependsOn` geladenen, `idle`, bis dafür geladen wurde (eine Eingabe öffnete, das Feld hielt einen Wert ohne bekannte Option, oder `loadOptions`), dann `loading`, `ready` oder `error`; ohne `loadOptionsFor` die aus `optionsFor` oder `options` und die über `create` angelegten, `ready`. Die Komponente des Formulars rendert neu, wenn eine Ladung beginnt oder endet. `form.loadOptions(name)` lädt dieselben Optionen, die eine Eingabe des Felds lädt, wenn sie noch nicht geladen sind oder laden, und gibt sie zurück; ein Feld, das noch auf ein anderes wartet, gibt `[]` ohne zu laden.

**Antwort eines Speicherns.** `saveField`, `saveRow`, `submit` und die Eingabe einer Aktion antworten mit Daten (`FormSaveResult`): nichts oder `{ok: true, record?}` ist ein Erfolg, `{ok: false, message?, formErrors?, fieldErrors?}` ein Fehler in der Form von zods `flatten`. Feldfehler stehen am Feld und in der Fehlerübersicht, `message` und `formErrors` in der Übersicht. Ein Wurf gilt als Fehler des ganzen Formulars mit seiner Meldung, sonst mit dem Label `saveFailed`. Eine Server-Aktion von Next verliert die Meldung eines Wurfs im Produktivbetrieb; deshalb antwortet sie mit Daten.

Eine Server-Aktion prüft mit denselben Funktionen aus `@meimberg/ui/collection`, die das Formular im Client nutzt. Je Feld meldet sie nur, was das eine Feld betrifft:

```ts
'use server'

import {formErrorsFor, formErrorsFromIssues, formValuesOf, saveFailure, validateSchema, type FormSaveResult} from '@meimberg/ui/collection'

export async function saveRequestField(id: string, name: string, value: unknown): Promise<FormSaveResult> {
  try {
    const current = await loadRequest(id)
    const parsed = await validateSchema(requestSchema, {...formValuesOf(requestFields, current), [name]: value})
    if (!parsed.ok) return {ok: false, ...formErrorsFor(formErrorsFromIssues(parsed.issues), name)}
    return {ok: true, record: await updateRequest(id, {[name]: value})}
  } catch (error) {
    return saveFailure(error, 'Die Anfrage ließ sich nicht speichern.')
  }
}
```

`saveFailure(error, fallback)` macht aus einem Wurf die Antwort, die die Aktion so zurückgibt (`{ok: false, message}`): die Meldung des Fehlers, sonst `fallback`.

Ausdrücklich prüft sie den ganzen Datensatz:

```ts
export async function saveOrder(id: string, input: unknown): Promise<FormSaveResult> {
  const parsed = await validateSchema(orderSchema, input)
  if (!parsed.ok) return {ok: false, ...formErrorsFromIssues(parsed.issues)}
  if (await isLocked(id)) return {ok: false, message: 'Der Auftrag ist abgerechnet.'}
  return {ok: true, record: await updateOrder(id, parsed.value)}
}

// Client
const form = useRecordForm({fields: orderFields, record: order, recordKey: order.id, schema: orderSchema, save: {mode: 'explicit', submit: values => saveOrder(order.id, values)}})
```

`formErrorsFromIssues` nimmt auch die Fehler von zods `safeParse` (`parsed.error.issues`). Ein Feld in Kind-Zeilen heißt mit Punkten wie in react-hook-form (`positions.2.amount`).

**`Form` und `FormField` mit Namen.** `Form` ist das `<form>` eines `RecordForm`: Es stellt das Formular den Feldern bereit, fragt vor dem Verlassen und speichert ausdrücklich mit Cmd+S oder Strg+S (`saveShortcut={false}` schaltet das ab). `submitShortcut` speichert ausdrücklich auch mit Cmd+Eingabe oder Strg+Eingabe, solange der Fokus im Formular steht, auch in einer Textfläche, etwa in einer Maske zum schnellen Erfassen. `FormField` mit `name` zeigt innerhalb eines `Form` den Fehler des Felds aus Schema und Server; eine Funktion als Kind bekommt die Bindung `{name, value, onChange, onBlur, ref, invalid, disabled}`. Ohne `name` bleibt `FormField` gesteuert wie bisher.

```tsx
<Form form={form}>
  <FormField name="title" label="Titel">
    {binding => <TextField ref={binding.ref} value={String(binding.value ?? '')} onChange={event => binding.onChange(event.target.value)} onBlur={binding.onBlur} aria-invalid={binding.invalid || undefined} />}
  </FormField>
  <FormErrorSummary />
  <SaveBar />
</Form>
```

**Fehlerübersicht und Speicherleiste.** `FormErrorSummary` zeigt jede Meldung des Formulars, die eines Felds als Verweis, der den Fokus zum Feld bringt; liegt es in einem geschlossenen Tab, öffnet die Seite ihn vorher. Ohne Fehler rendert sie nichts. `SaveBar` gehört zum ausdrücklichen Speichern: Sie sagt, dass sich etwas geändert hat, zählt die Fehler mit einem Sprung zur Übersicht und bietet Verwerfen und Speichern. Ohne Änderungen ist sie ausgeblendet; `position="sticky"` (Vorgabe) steht am unteren Rand des scrollenden Bereichs, `static` an ihrem Platz. Datensatzseite, Formularseite, Dialog und Detail setzen beide selbst.

**Abfrage beim Verlassen.** Hält ein Formular ungespeicherte Änderungen, fragt die Seite, bevor sie verloren gehen: beim Schließen und Neuladen des Tabs (`beforeunload`), beim Klick auf einen Verweis derselben Herkunft, beim Navigieren über `useGuardedRouter` aus `@meimberg/ui/next` und vor jeder eigenen Navigation, die `await requestLeave()` fragt. `Form` richtet das ein; `useLeaveGuard({when})` liefert `{confirm, dialog}` für einen eigenen Fall, etwa einen Abbrechen-Knopf, und der Aufrufer rendert `dialog`. Stehen zwei Formulare auf einer Seite, fragt die Seite einmal je Navigation.

Grenze: Die Zurück-Taste des Browsers innerhalb der Anwendung fragt nicht. Der App Router von Next meldet keinen Wechsel, bevor er geschieht; abfangen ließe sie sich nur über manipulierte Einträge im Verlauf.

**Eingabe eines Felds.** `FieldInput` wählt die Eingabe nach dem Feldtyp, gesteuert und ohne Beschriftung: `value`, `onChange`, dazu `onCommit`, sobald der Benutzer fertig ist (Text und Zahl mit Eingabe und beim Verlassen, eine Auswahl beim Wählen, Mehrfachauswahl und Schlagwörter beim Verlassen der Liste, ein Ja/Nein-Feld beim Umschalten, Dateien nach jedem Hochladen und Entfernen, formatierter Text beim Verlassen des Editors). Eine Textfläche (`multiline`) übernimmt mit Cmd+Eingabe oder Strg+Eingabe und beim Verlassen, Eingabe bricht dort die Zeile; ein Schieberegler, wenn der Zeiger loslässt, eine Wertung beim Klick, beide nach Pfeiltasten mit Eingabe und beim Verlassen. `appearance="chip"` zeigt das Feld als Chip der Kopfreihe eines Datensatzes (26 px, `rounded-control`, `caption`, die eine Chip-Form wie die Pills der Werkzeugleiste): eine Auswahl öffnet ein Menü mit Icon je Option und Haken am gewählten Wert, Datum, Monat und Zeitraum ihren Picker in Chip-Form, Person, Verweis und eine Auswahl mit Suche ihre Combobox in Chip-Form, Ja/Nein ist ein Schalt-Chip, eine Mehrfachauswahl zeigt ihre Werte als Chips mit Kreuz neben einem gestrichelten Chip „Hinzufügen“ (`recordField.addValue`, leer mit dem Namen des Felds), mit `input: 'tags'` als Schlagwörter neben einem gestrichelten Schlagwort, jedes andere Feld öffnet ein Popover mit seiner Eingabe: Schließen übernimmt, Escape stellt den Wert beim Öffnen wieder her. `editor` setzt dort die Eingabe der Anwendung in das Popover, der Chip bleibt der der Bibliothek. Die Aktionen am Rand (`actions`, `menuActions`) stehen im Chip so: `clear` ist das Leeren der Auswahl selbst (X am Datum, an Monat, Zeitraum, Person und Verweis, „Leeren" im Menü einer Auswahl), die übrigen stehen im Fuß des Popovers, bei einer Auswahl und einem Schalter neben dem Chip. Im Feld steht keine Aktion: Alle stehen neben der Eingabe (`FieldActions`), `clear` auch bei Datum, Zeitpunkt, Auswahl, Person und Verweis; ein Monat und ein Zeitraum, die sich selbst leeren, verzichten im Rahmen darauf, sobald `clear` unter den Aktionen steht. Das X einer Auswahl heißt überall wie die Aktion (`recordField.clear`, „Leeren"), im Chip wie im Feld, auch an Monat und Zeitraum. Eine Auswahl ohne Wert zeigt „Wählen…" (`recordField.choose`), eine Option mit `tone` einen Punkt in diesem Ton davor, in der Liste und im Feld. `today` setzt den Tag, den Datums- und Monatsauswahl als heute lesen. `RecordField` setzt `FieldInput` an seinen Platz und reicht `today` des Formulars weiter; eine eigene Maske nutzt es direkt.

| Feld | Eingabe |
| --- | --- |
| `richText` | `RichTextField`: liest sich als gerenderter Markdown und bearbeitet im Markdown-Editor. Lesend (`mode: 'read'`) steht der Text ohne Rahmen und ohne Werkzeugleiste; ein Klick auf den Text (nicht auf einen Verweis darin) oder „Bearbeiten“, das beim Überfahren und mit dem Fokus erscheint, öffnet den Editor, erst der hat Rahmen und Werkzeugleiste, und wenn der Fokus ihn verlässt, wird er wieder Text. In einem Abschnitt der Datensatzseite liest sich formatierter Text immer so, auch wenn das Formular ausdrücklich speichert, außer der Abschnitt oder der Platz nennen eine `presentation`; nur lesend (`readOnly`) steht er auf einer eigenen, gedämpften Fläche mit dem Rahmen eines Felds; Überschriften des Inhalts stehen in der Größe des Fließtexts, nur fetter, nie größer als Beschriftungen und Abschnittstitel; ein langer Text steht in `maxHeight` (240 px) mit „Mehr anzeigen", ein leerer zeigt seinen Leertext auf der Fläche. `format="html"` liest bereinigtes HTML, etwa einen Mail-Inhalt, auf derselben Fläche und in derselben Typografie; es bearbeitet nie. Es lädt TipTap und steht deshalb nur unter `@meimberg/ui/organisms/rich-text-field`; `FieldInput` lädt es nach, wenn ein solches Feld erscheint. |
| `datetime` | `DateTimePicker`: Tagesauswahl und Uhrzeit nebeneinander, in der Anzeigezone des Felds. Ein neuer Tag behält die Uhrzeit, eine neue Uhrzeit den Tag; ein Tag ohne Uhrzeit bekommt `00:00`, eine Uhrzeit ohne Tag fällt auf heute (`today`). Jede Änderung meldet den ganzen Zeitpunkt in UTC auf die Minute und speichert; das Leeren des Tags leert den Wert. Als Chip ist er ein Chip, dessen Popover Tag und Uhrzeit hält, mit den Aktionen im Fuß des Popovers. In der Tabellenzelle wechselt Tab vom Tag zur Uhrzeit, Eingabe auf der Uhrzeit speichert. |
| `files` | `FileField`: Liste mit Name, Größe und Entfernen, dazu ein Knopf und eine Fläche zum Ablegen. Das Hochladen gehört der Anwendung: `upload(files, {onProgress, signal})` an der Felddefinition wird je Datei gerufen und gibt die gespeicherten `FieldFile` zurück. Jede Datei zeigt ihren Fortschritt, lässt sich abbrechen (`signal`) und zeigt ihren Fehler mit „Erneut versuchen". `accept`, `maxSize` und `multiple` (Vorgabe `true`) prüft das Feld vor dem Hochladen. Ohne `upload` listet und entfernt es nur. |
| `multiSelect` mit `create` | `TagInput`: Schlagwörter mit Vorschlägen aus `options`; Eingabe auf einem Text ohne passende Option legt über `create(label)` eine an. `null` oder eine Ablehnung zeigt die Meldung und behält den Text. Innerhalb eines `Form` behält das Formular die angelegten Optionen je Feld, so nennt eine Eingabe, die neu erscheint, und der Wert als Text sie weiter; die Anwendung nimmt sie trotzdem in ihre eigenen Daten auf, damit `options` sie beim nächsten Laden enthält. `input: 'tags'` wählt die Eingabe auch ohne `create`, `input: 'list'` die Liste mit Kästchen. |

**Abhängige Felder** (`R-27`). Ein Feld mit `dependsOn` wartet auf das andere: Es ist gesperrt und sagt warum, bis das andere einen Wert hat. `dependsOn` nennt auch mehrere Felder (`['account', 'scope']`): Gesperrt ist das Feld, bis jedes einen Wert hat, der Hinweis nennt die, die noch fehlen („Zuerst Konto und Bereich wählen"), der Kontext von `optionsFor`, `loadOptionsFor`, `loadOptions` und `isValidFor` hält den Wert jedes Felds unter seiner Kennung, geladene Optionen gelten je Kombination, und ein Wechsel jedes dieser Felder prüft und leert den Wert. In einem Filter wartet das Feld auf die Bedingungen jedes dieser Felder und entfällt, wenn sich eine davon ändert. `optionsFor(context)` liefert die Optionen zum Wert des anderen Felds, `loadOptions(query, context)` an einem Verweis bekommt ihn ebenso. Ändert sich das andere Feld, prüft das Formular den abhängigen Wert: mit `isValidFor(value, context)`, sonst behält eine Auswahl ihre Optionen aus `optionsFor` und jedes andere Feld wird geleert. Das Leeren setzt sich über weitere abhängige Felder fort, und das Feld zeigt einen Hinweis, wodurch es geleert wurde. `resolveDependentChange(fields, values, changed)` rechnet dasselbe ohne React.

**Felder am Datensatz.** `RecordField name="…"` zeigt ein Feld aus seiner Definition mit Beschriftung, Wert oder Eingabe, Fehler, Speicherzustand und den Aktionen am Rand, gebunden an das umgebende `Form`. `RecordFields fields={[…]}` ordnet mehrere an. Ein Eintrag ist die Kennung des Felds oder ein Platz (`FieldPlacement`): `label`, `labelHidden` (die Beschriftung ist unsichtbar und bleibt der zugängliche Name, etwa für Regler und Punkte, die in jeder Zeile einer Liste stehen; das Layout `inline` verliert dann seine Beschriftungsspalte), `description`, `hint`, `placeholder`, `required` (nur die Markierung, ob ein Wert Pflicht ist, entscheidet das Schema), `readOnly`, `span`, `appearance`, `presentation`, `actions`, `menuActions`, `optional` (das Feld darf leer bleiben, in festen Worten neben der Beschriftung, `recordField.optional`), dazu `display` und `editor`, die Anzeige und Eingabe der Anwendung einsetzen (`R-30`), auch im Chip: `display` ist dort, was der Chip liest, `editor` füllt das Popover des Chips, den die Bibliothek rendert; `FieldEditorContext.appearance` sagt dem Editor, ob er als Feld oder im Chip steht. Ein Wert, der nur liest, steht unter offenen Eingaben (`control`) im Rahmen eines Felds, eine Auswahl darin mit Icon oder Punkt wie die Auswahl daneben, und in einer Chip-Reihe als nur lesbarer Chip derselben Form ohne Pfeil. `disabled` sperrt die Eingabe, ohne sie zu verbergen, wie `Action.disabled`: `true` oder der Grund, der unter dem Feld steht und es für Screenreader beschreibt (`aria-describedby`). Ein gesperrter Chip zeigt seinen Grund zusätzlich als Tooltip, auch über die Tastatur; in einer Chip-Reihe (`RecordFields layout="chips"`) steht jeder Grund einmal unter der Reihe, gleich wie viele Chips er sperrt, und beschreibt jeden dieser Chips. `trailing` setzt ein Element ans Ende der Eingabe, etwa ein Prüf-Icon mit Tooltip: in das Textfeld einer einzeiligen freien Eingabe, das dafür Platz hält, neben jede andere Eingabe und neben einen ruhigen Wert; anders als `suffix` darf es bedienbar sein. `placeholder` ist auch der Leertext, wo der Wert nur liest, an `richText` statt „Kein Text". Der `suffix` des Felds steht hinter Wert und Eingabe. Ein `label` am Platz nennt das Feld auch in der Fehlerübersicht und im Hinweis der Felder, die von ihm abhängen („Zuerst Quelle wählen"). Ein Feld, dessen `visibleWhen` nicht gilt, rendert nichts. `loading` lässt einen Platz warten, solange die Anwendung lädt, was das Feld braucht, etwa Optionen, die sie selbst holt: Die Beschriftung bleibt, statt der Eingabe steht ein Platzhalter in ihrer Form (im Chip ein Platzhalter-Chip), `aria-busy` mit der Meldung „{field} wird geladen…" (`recordField.loading`). `collapsed` zeigt ein Feld erst auf Wunsch: An seiner Stelle steht ein Knopf in Link-Form mit dem Text des Platzes, etwa „Titel überschreiben", mit `true` „{field} hinzufügen" (`recordField.reveal`); der Druck zeigt das Feld und setzt den Fokus hinein. Ein Wert, ein Fehler oder `focusField` zeigen es ebenso, danach bleibt es stehen. In einer Chip-Reihe und wo das Feld nur liest, gilt `collapsed` nicht. Stehen in `RecordFields` (Layout `stacked` oder `inline`) mehrere solcher Felder nebeneinander und alle ohne Wert, werden sie zu einer Zeile: ihre Beschriftungen mit Komma („Provision, Fremdkosten, Wahrscheinlichkeit“), dahinter gedämpft „leer“ (`recordField.revealGroupEmpty`); ein Druck öffnet alle und setzt den Fokus ins erste. Ein Feld mit Wert oder Fehler steht immer offen und trennt die Zeilen davor und danach; ein einzelnes leeres Feld behält seinen Knopf. Es gibt dafür keine eigene Option. Ein Eintrag `SEPARATOR` (aus `@meimberg/ui`, auch Abschnitten als Eintrag in `fields` erlaubt) setzt eine Haarlinie und teilt die Felder in Gruppen; am Anfang, am Ende und doppelt entfällt sie, `property` und `chips` kennen sie nicht.

**Darstellung am Platz.** `renderOption`, `renderValue` und `suffix` gehen auch am Platz und gewinnen dort gegen die der Definition, zusammen mit `display`. So bleibt die Felddefinition ein Datenmodul ohne JSX, das auch der Server importiert (Server-Action, Route-Handler), und die Seite setzt, was rendert: `{field: 'dependsOn', renderOption: renderTicket, renderValue: renderTicket}`. `renderOption` und `renderValue` gelten an Verweis- und Personenfeldern, andere Typen übergehen sie. Gilt eine Darstellung überall, wo der Client die Felder zeigt, erweitert ein Client-Modul die Definitionen einmal: `extendFields(fields, {dependsOn: {renderOption, renderValue}, booked: {suffix}})` gibt dieselben Felder in derselben Reihenfolge zurück, die genannten mit ihrer Darstellung; eine Kennung ohne Feld wirft. Das Datenmodul importiert dann nur der Server, die Seiten das Client-Modul. `fieldAtPlacement(field, placement)` liefert ein Feld so, wie es an einem Platz steht; `resolveFieldEntries` gibt jedem Eintrag dieses Feld mit.

**Wert am passiven Platz.** `RecordValue name="…"` zeigt den Wert eines Felds des Formulars, nur lesend und gebunden: Er folgt dem Wert, wie er gerade steht, auch einem Entwurf, ohne Beschriftung, Eingabe und Fehler. Er gehört an Plätze neben den Feldern, etwa in `headerEnd` eines `FormDialog`, das das Formular dort bereitstellt, oder in eine Zeile über den Feldern. `display` setzt die Darstellung wie am Platz eines Felds und wird nur mit einem Wert gerufen; solange das Feld leer ist, steht `placeholder` oder nichts. Außerhalb eines `Form` nimmt er `form`.

| Prop | Werte |
| --- | --- |
| `mode` an `RecordField` und `RecordFields` | `auto` (Vorgabe): eine Eingabe, wo das Feld bearbeitet werden darf, sonst der Wert. `read` zeigt immer den Wert, `edit` immer die Eingabe. |
| `presentation` | `quiet`: Der Wert liest sich als Text und wird auf Klick, Eingabe oder F2 zur Eingabe; Escape stellt den Wert beim Öffnen wieder her. `control`: Die Eingabe steht offen. Vorgabe `quiet` je Feld, `control` ausdrücklich. An `RecordFields` gilt es für alle Felder, am Platz eines Felds (`FieldPlacement.presentation`) für dieses eine und geht vor, etwa ein langer Text, der in einem ausdrücklichen Formular ruhig mit Stift liest. Häkchen, Dateiliste und Wertung stehen in beiden offen. |
| `layout` an `RecordField` | `stacked` (Vorgabe), `inline` mit der Beschriftung in einer Spalte daneben (`R-26`). Ist das Feld schmaler als 28rem, etwa auf dem Telefon, steht die Beschriftung über der Eingabe; gemessen wird per Container Query am Feld selbst. Ein Feld mit `readOnly` steht in denselben Spalten, so stehen nur lesbare und bearbeitbare Zeilen in einer Flucht. |
| `layout` an `RecordFields` | `stacked`, `inline`, `property` oder `chips`. `inline` mit einer Spalte (`columns` fehlt oder 1) legt für die ganze Karte eine Beschriftungsspalte an, per Subgrid für alle Felder gemeinsam: so breit wie die längste Beschriftung, höchstens 40 %, die Beschriftungen rechtsbündig vor den Werten; unter 28rem Breite der Karte (Container Query an der Karte, nicht am Feld) steht die Beschriftung über dem Feld. Mit `columns` über 1 behält jedes Feld seine eigenen zwei Spalten. `property` sind die Zeilen einer Eigenschaftenspalte: Beschriftung 12 px gedämpft in einer festen Spalte von 92 px, der Wert linksbündig als Text in 13 px ohne Rahmen, jede Zeile mindestens 30 px hoch wie ein Feld, auch wenn das Formular ausdrücklich speichert. Eine bearbeitbare Zeile ist ein Bedienelement: Beim Überfahren hellt sie auf und zeigt rechts einen Pfeil für eine Auswahl oder einen Stift für alles Getippte, ein Klick auf Wert oder Beschriftung öffnet die Eingabe; Aktionen am Rand erscheinen dort erst beim Überfahren oder mit dem Fokus. Werte mit Rolle lesen sich wie überall (Priorität als Punkt und Wort, Fälligkeit als Datum in ihrer Druckfarbe, Kontext als Kachel 16 mit Namen, Person rund in 20 mit Namen); eine Mehrfachauswahl steht als Chips mit Kreuz und gestricheltem „Hinzufügen“, ohne Kreuz, das alles leert. `chips` ist die Kopfreihe eines Datensatzes (Status, Priorität, Termin, Schlagwörter, Herkunft): eine Chip-Familie in einer Höhe, einem Radius und einer Schrift aus bearbeitbaren Chips, Schaltern, Wert-Chips und nur lesbaren Chips; eine Angabe neben der Reihe ist ein Feld der Reihe mit `readOnly`, kein `Badge`. Die Kopfzeile von `RecordPage` liest das Formular: `status` und `meta` nehmen Einträge einer `MetaRow`, ein Feld darin als `{kind: 'field', name: 'status', readOnly: true}`. `columns` setzt ab `md` ein Raster aus bis zu vier Spalten. |
| `title`, `description` an `RecordFields` | Eine Überschrift über den Feldern wie bei `FormSection`; die Felder stehen dann in einem Abschnitt, den sie benennt, und brauchen keinen `FormSection` darum. |

Was bearbeitet wird: Datensatzseite und Detail bearbeiten, was die Definition `editable` nennt, ein Formular jedes Feld, das es platziert; `readOnly` am Platz geht beidem vor. `RecordFieldScope edits="editable" | "placed"` setzt die Regel für eigene Masken.

**Aktionen am Feld** (`R-19`). `actions` am Platz nimmt höchstens drei Aktionen, der Typ lässt keine vierte zu; weitere stehen in `menuActions` hinter einem „…“-Knopf in derselben Reihe. Die Aktionen stehen rechts neben dem Feld, nie in dessen Rahmen: Ghost-Knöpfe in der Höhe des Felds (Icon allein 28 px breit), 2 px voneinander und 4 px nach dem Feld, mit Namen und Tooltip. Mitgeliefert sind `'clear'` (leert das Feld, Icon X), `'now'` (heute an einem Datum, dieser Monat an einem Monat, jetzt an einer Uhrzeit, der Zeitpunkt der laufenden Minute an einem Zeitpunktfeld), `'tomorrow'` (morgen an einem Datum, dieselbe Minute morgen an einem Zeitpunktfeld) und `'me'` (die angemeldete Person an einem Personenfeld; die App nennt sie `UiProviders currentPerson`, ohne sie steht `me` nicht da). Eine eigene Aktion ist ein `FieldAction` mit `run({name, value, values, setValue})`, etwa „Anlegen" neben einem Verweis; mit `pressed(context)` ist sie ein Umschalter, der `aria-pressed` trägt und gedrückt aussieht, etwa „Alle zeigen“ neben einem Verweis, dessen Kandidaten die Anwendung nach ihrem eigenen Zustand filtert. `FieldActions` rendert dieselben Knöpfe neben einer eigenen Eingabe.

```ts
const entries: FieldEntry[] = ['title', {field: 'due', actions: ['now', 'tomorrow', 'clear']}, {field: 'owner', actions: ['me', createPerson]}]
```

**Aktionen mit Eingabe** (`R-18`). Eine Aktion, die vor dem Ausführen etwas wissen muss, etwa „Ablehnen" mit Begründung, trägt `input`, gebaut mit `actionInput({fields, entries?, schema?, defaultValues?, title?, submitLabel?, submit})`. `submit` ist dann, was die Aktion tut, und antwortet wie jedes Speichern mit `FormSaveResult`; `run` und `href` gelten nicht. Jede Stelle, die Aktionen zeigt, öffnet die Eingabe als `ActionInputDialog`: Seitenkopf, Menüs, Auswahlleiste, Abschnitte und Detail. `Page` stellt dafür den Ort; außerhalb einer Seite tut es `ActionInputHostProvider`. Der Dialog speichert für sich, unabhängig davon, wie der Datensatz speichert, und fragt beim Schließen, wenn er Eingaben hält. Als Abschnitt `{id, title, action}` steht die Eingabe offen als `ActionInputForm`.

```ts
const reject: Action = {
  id: 'reject',
  label: 'Ablehnen',
  input: actionInput({
    fields: defineFields<{reason: string}>([{id: 'reason', label: 'Begründung', type: 'richText'}]),
    schema: z.object({reason: z.string().min(1)}),
    submit: values => rejectRequest(request.id, values.reason),
  }),
}
```

**Kind-Zeilen** (`R-20`). `RecordRows` bearbeitet Zeilen, die zum Datensatz gehören, etwa die Positionen eines Auftrags, als Tabelle am Feld `name` des Formulars: anlegen (`createRow`), in der Zelle ändern, nach Rückfrage löschen (`deletable`), Summen der Felder mit `aggregate` im Fuß. Ausdrücklich speichern die Zeilen mit dem Datensatz, je Feld geht jede Änderung sofort an `saveRow`. Fehler einer Zeile markieren ihre Zelle und stehen unter der Tabelle mit dem Namen der Zeile (`rowLabel`); nach einem gescheiterten Speichern und aus der Fehlerübersicht geht der Fokus auf die Zelle, ohne Spalte auf die Zeile. `numbered` setzt eine erste Spalte „Pos." mit der Stelle jeder Zeile, die der Reihenfolge folgt. Mit `reorderable` wandert eine Zeile über „Nach oben" und „Nach unten" im Zeilenmenü oder mit Alt+Pfeil hoch und Alt+Pfeil runter auf einer Zeile oder Zelle mit Fokus; der Fokus geht mit. Eine Verschiebung speichert wie jede Änderung, je Feld als Änderung `{action: 'move', from, index}` an `saveRow`. Eine nummerierte oder verschiebbare Tabelle zeigt die Zeilen in ihrer eigenen Reihenfolge, ihre Spaltenköpfe sortieren nicht. Die Anzahl im Summenfuß schreiben `labels.rowCount` und `labels.rowCountOne` (Einzahl), etwa „4 Positionen". Auf einer Seite steht sie als Abschnitt mit `content`, eine breite Tabelle mit `placement: 'below'` unter der Eigenschaftenspalte.

```tsx
{
  id: 'positions',
  title: 'Positionen',
  placement: 'below',
  content: (
    <RecordRows
      name="positions"
      fields={positionFields}
      createRow={() => ({title: '', quantity: 1, amount: null})}
      numbered
      reorderable
      labels={{rowCount: '{count} Positionen', rowCountOne: '{count} Position'}}
    />
  ),
}
```

**Verlauf.** `RecordHistory` zeigt `entries` (`RecordHistoryEntry`: Notiz, Änderung oder Ereignis mit `at`, `author`, `text`, `changes`, ohne Autor `icon` für das Zeichen der Herkunft) nach Tagen in der Zeitzone `timeZone`, mit dem Filter Alles, Notizen, Änderungen. Die volle Form ist eine Karte „Verlauf“ mit dem Filter im Kopf. Eine Haarlinie läuft durch die Marken, alle eine Größe (`EventMarker`, 24 px): eine Person mit Bild oder Initialen, ein Eintrag ohne Autor mit dem Zeichen seiner Herkunft (`icon`, sonst ein Blitz), nie ein einzelner Buchstabe. Jeder Tag beginnt mit seinem Namen (12 px, fett) und einer Haarlinie. Jeder Eintrag liest sich gleich: Marke, wer fett, was, wann gedämpft. Eine Notiz steht in einer Sprechblase, eine Änderung in einer Zeile, „Ben Okafor Priorität ● Normal → ● Dringend · vor 2 Std.“, mehrere mit Komma; Werte mit Rolle lesen sich wie ihre Rolle (Priorität mit Punkt, der neue Wert in seiner Druckfarbe, Fälligkeit als Datum, Kontext mit Kachel). Server und Browser lesen verschiedene Uhren und Zeitzonen; bis der Verlauf im Browser steht, zeigt er deshalb, was beide gleich rechnen: Datum und Uhrzeit statt relativer Zeiten, Tage und Zeiten in UTC, wenn `timeZone` fehlt, und „Heute" und „Gestern" nur mit `now`. Danach folgen die relativen Zeiten und die Zeitzone des Browsers. Mit `now` und `timeZone` rendert schon der Server relativ. Änderungen formatiert er mit den Feldern des Formulars der Seite oder mit `fields`. `compose: {submit, richText?, author?, placeholder?}` öffnet die Eingabe einer Notiz: ein Rahmen, der den Fokus als Ganzes zeigt, darin die Marke des Schreibenden (`author`, etwa der angemeldete Benutzer), „Notiz schreiben …“, der Hinweis „⌘ ↵ zum Senden“ und „Senden“; formatierter Text bringt den Rahmen seines Editors mit, Marke und Senden stehen daneben und darunter. `hasMore` und `onLoadMore` laden ältere Einträge, dazu `loading` und `error`. `filter` (`all`, `messages`, `changes`) wählt die Einträge; die volle Form beginnt damit und lässt umschalten. `limit` zeigt höchstens so viele, die neuesten, die der Filter behält. `variant: 'compact'` zeigt nur die Einträge, ohne Filter, Tage, Eingabe und Nachladen, etwa die letzte Mitteilung in einem Abschnitt: `<RecordHistory entries={entries} variant="compact" filter="messages" limit={1} />`. Mit `title` steht die kompakte Form unter einer kleinen Überschrift, etwa in der Eigenschaftenspalte (`properties.content`). `historyDays` bildet die Tage ohne React.

**Datensatzseite.** `RecordPage` ist der Seitentyp `ST-03`. Die Seite steht auf dem getönten Grund, jeder Abschnitt, auch der Verlauf, und die Eigenschaftenspalte je in einer Karte (die Rolle `surface-card`: Fläche, Rand 12 %, Radius 10, Kartenschatten, Titel 15 px fett); in einer Karte gliedern nur Abstand und Haarlinien; die Schlagwörter des Datensatzes (ein Feld mit `input: 'tags'`) stehen im Sekundärbereich der Karte unten statt als Zeile, mit der Beschriftung des Felds gedämpft links, den Schlagwörtern und, wenn bearbeitbar, dem gestrichelten Schlagwort, das eines hinzufügt (ein Feld mit `collapsed` oder `span` über 1 bleibt Zeile); Kind-Zeilen verlieren dort den eigenen Kasten ihrer Tabelle, eine `CollectionSection` mit `framed` titelt wie die übrigen Karten. Die Tabs sind Seitenrahmen über den Karten. Die Eigenschaftenspalte zeigt ihre Felder als Zeilen (`layout: 'property'`). Hat das Formular ein Feld mit `role: 'priority'` und eines mit `role: 'done'`, steht vor dem Titel der Abhakkreis (`PriorityCheck` in 28) in der Farbe der Priorität; er hakt über das Erledigt-Feld ab wie dessen Bearbeiten, je Feld sofort gespeichert, ausdrücklich mit der Speicherleiste. In `meta` stehen Felder mit Rolle als Chips ihrer Rolle: eine Priorität auf dem getönten Band ihrer Stufe mit Punkt und Wort, eine Fälligkeit mit Uhr, auf dem Band, wenn sie überfällig oder heute ist, ein Kontext mit Kachel 16 und Namen; `{kind: 'origin', label, icon, reference}` nennt die Herkunft mit Zeichen, Namen und Nummer in Monospace. Zonen von oben: Zurück und Blättern, die Zone über dem Kopf (`aboveHeader`), Kopf (mit `framedHeader` als Panel) mit Kennung (`identifier`), Titel, Status und Aktionen, Banner, Kennzahlen (`kpis`, siehe unten), dann die Abschnitte neben der Eigenschaftenspalte (`properties`), darunter die Abschnitte mit `placement: 'below'` über die ganze Breite. Der Verlauf ist ein Abschnitt wie jeder andere (`history` am Abschnitt, siehe unten). Unter `lg` steht die Eigenschaftenspalte unter den Abschnitten des Hauptbereichs. Mit `titleField` wird der Titel an Ort und Stelle als dieses Feld bearbeitet; leer liest er als `placeholder` der Felddefinition, sonst als ihre Beschriftung. Außerhalb einer Datensatzseite gibt es denselben Titel an `Page` und `PageHeader` (`titleField` im umgebenden `Form`). Ausdrücklich stehen Fehlerübersicht und Speicherleiste dazu, je Feld keine Speicherleiste.

Ohne `form` liest die Seite nur: `fields` und `record` geben die Felder, jedes zeigt seinen Wert, auch eines, das die Definition `editable` nennt, und der Titel bleibt Text. Es gibt kein `<form>`, keine Fehlerübersicht, keine Speicherleiste und keine Abfrage beim Verlassen. Aktionen im Kopf und in den Abschnitten, angeheftete Aktionen mit Eingabe und der Verlauf arbeiten wie mit Formular. Eine Seite nur mit eigenen Inhalten braucht auch `fields` und `record` nicht.

```tsx
<RecordPage fields={undertakingFields} record={undertaking} title={undertaking.title} actions={headerActions} sections={sections} properties={{fields: ['status', 'owner']}} />
```

| Prop | Inhalt |
| --- | --- |
| `sections` | Abschnitte mit genau einem Inhalt: Felder (`fields` mit `SEPARATOR` als Haarlinie zwischen Gruppen, `footer`, `columns`, `layout`, `presentation`, optional `content` danach), eigener Inhalt (`content`, `framed: false` für eine `CollectionSection`) oder eine angeheftete Aktion mit Eingabe (`action`). `presentation` (`quiet` oder `control`) gilt für alle Felder des Abschnitts, auch in `FormPage`; der Platz eines Felds mit eigener `presentation` geht vor. Eine `CollectionSection` mit `framed`, direkt als `content` gesetzt, ist selbst der Rahmen des Abschnitts; steckt sie in einer Komponente der Anwendung, trägt der Abschnitt `framed: false`. `width` (`full`, `threeQuarters`, `twoThirds`, `half`, `third`, `quarter`) ordnet sie ab `lg` auf zwölf Spalten nebeneinander: `twoThirds` mit `third`, `threeQuarters` mit `quarter` füllen eine Reihe. `placement: 'below'` stellt einen Abschnitt unter Hauptbereich und Eigenschaftenspalte über die Breite der Seite, etwa eine breite Kind-Tabelle; `width` gilt dort als Anteil dieser Breite. In Tabs steht er dort, solange sein Tab offen ist. Ab acht Abschnitten werden sie Tabs; Abschnitte mit gleichem `tab` teilen einen. `tab` und `onTabChange` steuern den offenen Tab, etwa aus der Adresse. |
| `sections[].footer` | Felder, die den Inhalt einordnen (Dateien, Verweise, Schlagwörter): sie stehen in einer Zeile unter einer Haarlinie am Fuß der Karte, auf `surface-secondary`, derselben Fläche wie der Kartenkopf. Jedes Feld mit gedämpfter Beschriftung und dem Chip des Felds. Schlagwort-Felder in `fields` wandern wie bisher von selbst in den Fuß, hinter die Felder aus `footer`. |
| `kpis` | Berechnete Kennzahlen als Daten: `{label, value, of?, progress?, tone?, hint?, trend?, delta?, comparison?}[]`. `value` steht, wie es lesbar sein soll (die Anwendung formatiert), `of` ist das Ganze („von 12“, `recordPage.kpiOf`), `progress` ein Anteil von 0 bis 1 als Balken unter dem Wert, `tone` färbt Wert, Balken, Verlauf und Veränderung. `hint` ist eine kurze Zeile, was die Zahl zählt; `trend` der Verlauf als Sparkline (ältester Wert zuerst), `delta` die Veränderung wie an `KpiTile`, `comparison` der Vergleichszeitraum (Vorgabe: `kpiTile.comparison`). Mit `framedHeader` stehen sie als Streifen in der Karte des Kopfes unter der Zeile mit Kennung und Titel (durch eine Haarlinie getrennt, `PageHeader strip`, `Page headerStrip`), sonst als `KpiTile`-Kacheln über den Abschnitten. Kennzahlen sind berechnet und nie bearbeitbar; frei gestalteten Inhalt wie früher (`kpis` als JSX) gibt es nicht mehr, eine Kachel mit Filter oder Link setzt die Anwendung selbst als `KpiTile` in einen Abschnitt. |
| `sections[].history` | Der Verlauf als Abschnitt: `{id: 'history', area: 'log', title: 'Historie', history: {entries, timeZone, now, compose}}` mit den Angaben von `RecordHistory`; `title` ist die Überschrift der Karte, die wie jede andere in Reihe, Spalte oder Tab steht. Die frühere Zone `history` der Seite unter dem Hauptbereich gibt es nicht mehr. |
| `areas` | Bereiche, additiv: `{id, title, description?, columns?, tab?}[]`. Ein Abschnitt nennt seinen Bereich mit `area: '<id>'` (wie seinen Tab mit `tab`); jeder Abschnitt einer Seite mit `areas` braucht einen, sonst wirft die Seite. Ein Bereich steht als Überschrift ohne eigene Karte (`title`, `description`; keine Aktionen, keine Werte), darunter seine Karten (Titel eine Ebene tiefer). Ohne `areas` steht alles wie bisher. Ohne `columns` stehen die Karten eines Bereichs in Reihen auf zwölf Spalten (`width`, Karten einer Reihe gleich hoch). Mit `columns: number | ('fill' \| 'side')[]` stehen sie in Spalten: jeder Abschnitt nennt seine `column` (1 bis n, Vorgabe 1), die Karten einer Spalte stehen mit dem üblichen Abstand untereinander, die letzte jeder Spalte wächst bis zur Unterkante des Bereichs; `side` ist die Breite der Eigenschaftenspalte (22 rem, ab `xl` 24 rem), `fill` nimmt den Rest, eine Zahl teilt gleich. Unter `lg` stehen alle Karten in der Reihenfolge der Abschnitte untereinander. `width` und `placement` gelten in einem Bereich mit Spalten nicht. Die Tabs zählen mit `areas` die Bereiche (ab acht), `tab` steht am Bereich, Bereiche mit gleichem `tab` teilen einen; der Tab trägt die Karten seiner Bereiche. |
| `paging` | `RecordPaging` aus `recordPaging(ids, id, {href})`: „6 / 49" und die Nachbarn in der Liste, aus der der Datensatz geöffnet wurde (`R-15`). J und K blättern, wenn der Fokus nicht in einer Eingabe steht. Ein Ziel ohne `href` ruft `onNavigate(id)`. |
| `back` | `{label?, href?, onClick?}`: zurück zur Liste in ihrem Zustand; Escape tut dasselbe. |
| `loading`, `notFound`, `error` | Die Zustände anstelle der Zonen unter dem Kopf (`R-25`); Zurück, Blättern, Kennung und Titel bleiben. |

```tsx
// page.tsx, Server-Komponente: der Verweis aus der Liste trägt deren Adresse in `from`
const snapshot = parseCollection(new URLSearchParams(from), {fields: requestFields, views})
const ids = orderRows(await loadRequests(), requestFields, snapshot.state, {locale, today, weekStartsOn, me: user.id}).map(request => request.id)
const paging = recordPaging(ids, id, {href: other => `/requests/${other}?from=${encodeURIComponent(from)}`})
return <RequestRecord request={await loadRequest(id)} paging={paging} back={{href: `/requests?${from}`}} />

// request-record.tsx, Client
<RecordPage form={form} identifier={request.number} title={request.title} titleField="title" paging={paging} back={back} sections={[...sections, {id: 'history', title: 'Verlauf', history: {entries}}]} properties={{fields: ['status', 'owner', 'due']}} />
```

**Formularseite und Dialog.** `FormPage` ist `ST-04` als Seite: Kopf, Banner, Fehlerübersicht, Abschnitte und ein Fuß mit Speichern und Abbrechen, der sichtbar bleibt. Sie speichert immer ausdrücklich; `cancel` (`{href}` oder `{onClick}`) fragt bei Änderungen und verwirft sie danach, `footerActions` stehen links daneben. `FormDialog` mit `form` ist dasselbe als Dialog: Der Inhalt steht in `Form`, Speichern ruft `form.submit` und schließt nach dem Erfolg, Abbrechen, Escape und ein Klick daneben fragen bei Änderungen, `secondaryActions` stehen links im Fuß. Kopf und Fuß nehmen Aktionen nur als Daten und geben jeder Größe und Variante ihrer Zone (`E-08`): `headerActions` klein und ohne Rahmen vor dem Schließen-Knopf, `secondaryActions` ohne Rahmen links im Fuß, `footerActions` mit Rahmen vor Abbrechen und Speichern, etwa die gleichrangigen Antworten eines Detail-Dialogs; je Zone stehen zwei als Knöpfe, der Rest im Menü. `footerInfo` ist ein Hinweistext links im Fuß. Statt freier Werte nimmt der Dialog Stufen (`A-26`, `A-27`): `size` (`sm` 480 px, `md` 680 px als Vorgabe, breit genug für die Werkzeugleiste eines Rich-Text-Felds in einer Zeile, `lg` 800 px, `xl` 1024 px), `icon` mit `iconTone` als Quadrat vor Überschrift und Titel und `purpose` für den Speichern-Knopf: `create` heißt „Anlegen" mit Plus, `save` „Speichern" mit Haken (Sprachpaket `formDialog.create`, `formActions.save`). `submitLabel` nennt eine eigene Beschriftung, `submitTone` kennt `destructive` und `ai`; ein Dialog einer Aktion mit Eingabe übernimmt diese beiden Töne der Aktion für seinen Absenden-Knopf. `headerEnd` ist passiver Inhalt am Ende der Titelzeile vor dem Schließen-Knopf, etwa der Kontext mit seinem Icon: im breiten Dialog neben dem Titel, im schmalen darunter; Bedienelemente gehören in `headerActions`. Mit `form` steht dort das Formular bereit, sodass `RecordValue name="context"` dem Feld folgt, auch bei einem neuen Datensatz. Beide bearbeiten jedes Feld, das sie platzieren, und setzen den Fokus nach einem fehlgeschlagenen Speichern in das erste Feld mit Fehler. Ein Dialog gibt den Fokus beim Schließen dem Element zurück, das ihn beim Öffnen hatte. Er schließt nur nach einem Speichern, das durchging: Ein `{ok: false}` hält ihn offen, auch ohne Meldung, etwa wenn die Anwendung vor dem Speichern nachfragt und der Benutzer abbricht.

Speichert das Formular je Feld, zeigt der Fuß nur „Schließen"; Schließen, Escape und der Klick daneben speichern zuerst, was noch nicht gespeichert ist (`commitPending`), schlägt das fehl, bleibt der Dialog offen, und erst dann fragt er, ob der Wert verworfen werden soll. `titleField` bearbeitet den Titel im Kopf als dieses Feld wie an `RecordPage`, mit seinem Fehler darunter und seinem Speicherzustand daneben; Escape im Titel stellt ihn wieder her und schließt den Dialog nicht. `headerActions` stehen vor dem Schließen-Knopf, zwei als Knöpfe, weitere im Menü, etwa „Im Planer öffnen" als `external`-Aktion. `submitShortcut` speichert mit Cmd+Eingabe oder Strg+Eingabe aus dem ganzen Dialog; der Knopf nennt das Kürzel.

```tsx
<FormDialog open={open} onOpenChange={setOpen} title="Aufgabe bearbeiten" form={form} secondaryActions={[deleteTask]}>
  <RecordFields fields={['status', 'priority', 'due', 'tags']} layout="chips" />
  <RecordFields fields={['title', 'description']} />
</FormDialog>
```

**Liste mit Detail.** `ListDetailPage` ist der Seitentyp `ST-02`: alle Zonen von `ListPage` und daneben das Detail des geöffneten Eintrags, ab `lg` mit fester Breite (`panelWidth`, Vorgabe 420 px) neben der Liste, darunter als Blatt. Die Liste behält neben dem Detail mindestens `minListWidth` (Vorgabe 480 px): Bietet die Seite nicht beides nebeneinander, etwa bei 1040 px mit der Seitenleiste der Anwendung, öffnet das Detail auch ab `lg` als Blatt. Gemessen wird die Breite der Seite, nicht die des Fensters; sie hängt nicht davon ab, ob das Detail offen ist. Ohne offenen Eintrag gibt es keine Detailfläche und keinen Hinweis: Die Liste nimmt die ganze Breite, erst das Öffnen stellt das Detail daneben. Solange ein Eintrag neben der Liste offen ist, treten die Spalten der Tabelle zurück, deren Felder `hideBesideDetail` tragen. Ein Klick auf die Zeile und Eingabe öffnen, Schließen und Escape schließen das Detail. Der geöffnete Eintrag gehört nicht zum Zustand der Sammlung: `openId` und `onOpenIdChange` steuern ihn, `useUrlDetail()` aus `@meimberg/ui/next` hält ihn als `?open=` in der Adresse. Ein Eintrag, den die geladenen Zeilen nicht enthalten, etwa im Server-Betrieb auf einer anderen Seite, kommt als `openRow`. Hält das Detail Änderungen, fragt der Wechsel vorher. Mit mehreren gewählten Einträgen zeigt das Detail einen Hinweis statt Feldern. `workThrough` öffnet nach jeder Aktion im Detail den nächsten Eintrag (`idAfter`). `fullHref` oder `onOpenFull` öffnen den Eintrag vollständig, aus dem Detail und mit Cmd+Eingabe in der Liste.

`DetailPanel` ist der Inhalt des Details: Kopf mit Kennung, Titel und Status, „Vollständig öffnen" und Schließen, die Aktionen, die Felder als Zeilen einer Eigenschaftenspalte wie auf der Datensatzseite (`layout`, Vorgabe `property`; `entries`, Vorgabe alle) und eigener Inhalt. Mit `form` bearbeitet es wie die Datensatzseite desselben Datensatzes, mit `fields` und `record` zeigt es nur. Innerhalb einer `ListDetailPage` liest es Schließen, „Vollständig öffnen" und das Abarbeiten von der Seite; `useListDetail()` gibt eigenem Inhalt `{openId, open, close, advance, workThrough, fullHref, onOpenFull}`; `ListDetailProvider` stellt ihn für ein Detail außerhalb der Seite bereit, etwa in einem Test.

```tsx
'use client'

const detail = useUrlDetail()
<ListDetailPage
  title="Tickets"
  collection={tickets}
  content={{table: <CollectionTable pinned={['number']} />}}
  {...detail}
  fullHref={ticket => `/tickets/${ticket.id}`}
  detail={ticket => <TicketDetail ticket={ticket} />}
/>

function TicketDetail({ticket}: {ticket: Ticket}) {
  const form = useRecordForm({fields: ticketFields, record: ticket, recordKey: ticket.id, schema: ticketSchema, save: {mode: 'field', saveField: ({name, value}) => saveTicketField(ticket.id, name, value)}})
  return <DetailPanel form={form} identifier={ticket.number} title={ticket.title} entries={['status', 'owner', 'due']} />
}
```

**Reine Funktionen.** Neben `validateSchema`, `formErrorsFromIssues`, `formErrorsFor`, `normalizeSaveResult`, `saveFailure`, `formValuesOf`, `orderRows`, `recordPaging` und `idAfter` stehen unter `@meimberg/ui/collection` und im Root-Barrel `nestFieldErrors` (Feldfehler als verschachteltes Objekt für `setError`), `orderFormErrors`, `emptyFieldValue`, `isFieldLocked`, `fieldOptionsFor`, `resolveDependentChange`, `isFieldVisible`, `visibleFormValues`, `parseHexColor`, `SECRET_MASK`, `fieldActionPresetValue`, `resolveFieldEntries`, `recordSectionLayout`, `sectionOfField`, `historyDays` und `actionInput`. `requestLeave` gibt es nur im Root-Barrel, weil es die Abfragen der Seite im Browser fragt.

## Tastatur und Command-Palette

Jede Hauptaktion eines Seitentyps hat ein festes Kürzel, das die Anwendung nicht vergeben muss (`R-24`). `AppShell` bringt die Command-Palette und die Übersicht der Kürzel einmal für die ganze Anwendung mit; die Seitentypen melden ihre Tasten und Aktionen selbst an.

| Aktion | Kürzel | Wo |
| --- | --- | --- |
| Command-Palette | Cmd+K oder Strg+K | überall, `AppShell` |
| Übersicht der Kürzel | `?` | überall, `AppShell` |
| Seitenleiste ein und aus | Cmd+B oder Strg+B | überall, `AppShell` |
| Suche fokussieren | `/` | `ListPage`, `ListDetailPage` |
| Filter hinzufügen | `F` | `ListPage`, `ListDetailPage` |
| Anlegen | `C` | Seitenkopf jeder Seite: die Aktion mit `create: true` |
| Nächster und vorheriger Eintrag | `J` und `K` | Liste: Fokus wandert wie mit den Pfeiltasten; mit offenem Detail öffnet der nächste Eintrag |
| Nächster und vorheriger Datensatz | `J` und `K` | `RecordPage` mit `paging` |
| Eintrag auswählen | `X` | Liste mit `bulkActions`, wie die Leertaste; mit offenem Detail der offene Eintrag |
| Öffnen, vollständig öffnen | Eingabe, Cmd+Eingabe | Liste; vollständig mit `fullHref` oder `onOpenFull` an `ListDetailPage` |
| Detail schließen, zurück zur Liste | Escape | `ListDetailPage`, `RecordPage` mit `back`, Dialoge |
| Formular speichern | Cmd+S oder Strg+S | `Form` im ausdrücklichen Speichern, also `RecordPage`, `FormPage`, `DetailPanel`, `FormDialog` |

**Wann eine Taste gilt.** Eine Taste gehört der Seite vorne: Steht ein Dialog oder ein Popover davor, gelten nur seine Tasten, nicht die der Seite dahinter. Innerhalb der Seite gewinnt der Bereich um den Fokus, etwa das Detail neben der Liste vor der Liste. Eine Taste ohne Cmd, Strg oder Alt ist kein Kürzel, solange der Fokus in einem Textfeld, einem bearbeitbaren Inhalt, einer Auswahlliste oder einem Menü steht; dort tippt sie. Kürzel mit Cmd oder Strg gelten auch beim Tippen, außer Cmd+B oder Strg+B für die Seitenleiste: Im Textfeld und im Editor bleibt es beim Feld, das damit fett setzt. `mod` nimmt auf jeder Plattform Cmd oder Strg an; angezeigt wird die Schreibweise der Plattform (⌘K auf dem Mac, Strg+K sonst). Ein Bedienelement, das eine Taste selbst behandelt, behält sie. Eine gehaltene Taste wiederholt nur das Blättern mit J und K.

**Eigene Aktionen.** Eine Aktion mit `shortcut` läuft auf ihre Taste: im Seitenkopf, in der Werkzeugleiste (`toolbarActions`), in der Auswahlleiste (`bulkActions`, solange etwas ausgewählt ist), als Zeilenaktion für den Eintrag unter dem Fokus oder den offenen, im `DetailPanel` und im Kopf und Fuß eines `FormDialog`. Steht ein Knopf für die Aktion da, drückt die Taste diesen Knopf, sodass sein Ladezustand erscheint; sonst führt sie die Aktion aus, öffnet ihre Eingabe (`input`) oder folgt ihrem `href` über die Link-Komponente der Anwendung. Eine deaktivierte oder versteckte Aktion läuft nicht. Eine Aktion mit Unteraktionen öffnet diese in der Palette. Menüs und Tooltips zeigen das Kürzel, `aria-keyshortcuts` nennt es. Die festen Tasten gehen eigenen Kürzeln derselben Seite vor; eine Aktion sollte deshalb keine von ihnen tragen.

```tsx
const newTicket: Action = {id: 'create', label: 'Neues Ticket', icon: AddIcon, create: true, run: openForm}
const assign = (ticket: Ticket): Action => ({id: 'assign', label: 'Mir zuweisen', shortcut: 'a', run: () => assignToMe(ticket)})

<ListPage actions={[newTicket]} rowActions={ticket => ({menu: [assign(ticket)]})} … />
```

**Command-Palette.** `CommandPalette` auf `cmdk` öffnet mit Cmd+K oder Strg+K und zeigt, von oben nach unten: zuletzt geöffnete Datensätze (`recent`, solange nichts getippt ist), die Aktionen vor dem Fokus (offener Eintrag oder Eintrag unter dem Fokus, Auswahl, Liste, Seite), die Navigation der `AppSidebar`, die Datensätze aus der Suche der Anwendung und die Übersicht der Kürzel. Tippen filtert Aktionen und Navigation und fragt die Suche; sie läuft verzögert (`searchDelay`, Vorgabe 200 ms), eine neuere Anfrage bricht die ältere über ihr `signal` ab. Während der Suche, ohne Treffer und nach einem Fehler sagt die Palette es, nach einem Fehler mit „Erneut versuchen". Eine Aktion mit Unteraktionen öffnet diese als eigene Seite; Rücktaste im leeren Feld geht zurück. Wer etwas wählt, schließt die Palette, bekommt den Fokus zurück und dann läuft der Eintrag.

```tsx
const searchRecords: CommandSearch = async (query, {signal}) => {
  const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {signal})
  const hits: {id: string; number: string; title: string}[] = await response.json()
  return hits.map(hit => ({id: hit.id, label: hit.title, description: hit.number, href: `/tickets/${hit.id}`, group: 'Tickets'}))
}

<AppShell sidebar={<AppSidebar groups={groups} currentPath={path} />} commandPalette={{search: searchRecords, recent}}>
```

Ein `CommandRecord` hat `id`, `label`, wahlweise `description`, `icon`, `group` (die Überschrift, Vorgabe „Datensätze") und `href` mit `external` oder `run`. `commandPalette={false}` lässt Palette und Übersicht weg, etwa für eine Anwendung, die beide selbst einbindet; `CommandPalette` und `ShortcutOverview` nehmen dann `open`, `onOpenChange` und `shortcut` (`false` für keine Taste).

**Übersicht der Kürzel.** `?` öffnet `ShortcutOverview`. Sie listet die Tasten, die dort gelten, wo der Fokus steht, in drei Gruppen: „Diese Seite" mit den festen Tasten des Seitentyps, „Aktionen" mit den Kürzeln der Anwendung und „Allgemein". Eine Taste, die zwei Bereiche nennen, steht einmal, als die, die gewinnt.

**Eigene Tasten.** Wo kein Seitentyp passt, etwa auf einer freien Arbeitsfläche aus `Page` mit eigenen Bereichen, meldet `useShortcuts(shortcuts, {ref})` eigene Tasten an: Jedes `Shortcut` hat `id`, `shortcut`, `label`, wahlweise `group`, `run` (gibt es `false` zurück, geht die Taste weiter), `disabled`, `repeat` und `whileTyping` (gilt die Taste auch beim Tippen; Vorgabe: ja mit Cmd, Strg oder Alt, sonst nein). Ein Eintrag ohne `run` steht nur in der Übersicht, für eine Taste, die ein Bedienelement selbst behandelt. `useActionShortcuts(actions, {ref, label})` macht dasselbe für Aktionen eines eigenen Bereichs und bietet sie in der Palette unter `label` an; die Knöpfe des Bereichs tragen `data-action-id`, wie `ActionButton` es setzt. `ref` ist das Element des Bereichs; ohne `ref` gehört der Bereich zum ganzen Dokument. `Kbd` zeigt ein Kürzel als Tastenkappen in der Schreibweise der Plattform; `formatShortcut`, `shortcutKeys`, `ariaKeyShortcuts`, `parseShortcut` und `matchesShortcut` sind die reinen Funktionen dazu.

**Texte.** Die Beschriftungen stehen unter `commandPalette`, `shortcutOverview` und `shortcuts` (was die festen Tasten tun, die Überschriften der Aktionen in der Palette); das deutsche Paket liefert sie.

## Themes, Maße, Bewegung

**Theme.** Ein Theme ist eine CSS-Datei, die nach `@meimberg/ui/tokens` importiert wird und die Tokens aus `brand.css` unter einer Klasse auf `<html>` setzt; welche Tokens das sind, steht unter „4. Eigene Marke und Produkt-Tokens“. Das neutrale Theme ist die Vorgabe ohne Klasse. `@meimberg/ui/themes/demo` ist ein erfundenes zweites Theme unter `.theme-demo`; es setzt jeden Farb-Token, nutzt halbtransparente Linien und dient als Vorlage. Marken-Themes gehören zur jeweiligen Anwendung und nicht in dieses Repository.

**Maße.** Es gibt eine Stufe und keine Umschaltung der Dichte. Feld, Zeile, Tabellenkopf und Zelle haben feste Maße auf der Skala der Bedienelemente (26, 30, 40 px); eine ausdrücklich gesetzte `size` bleibt. Der Rahmen einer Liste ist ebenso fest: Ansichtenleiste, Werkzeugleiste, Fuß, Auswahlleiste, Seitenleiste und die Abstände der `ListPage` haben in jeder Liste dieselben Maße.

| Token | Klasse | Wert |
| --- | --- | --- |
| `--field-height` | `h-field` | 30 px |
| `--row-height` | `h-row` | 40 px |
| `--row-control` | `size-row-control` | 30 px |
| `--row-head-height` | `h-row-head` | 48 px |
| `--cell-padding-x` / `-y` | `px-cell-x` / `py-cell-y` | 16 px / 16 px |
| `--card-inset` | `px-card-x` / `py-card-y` | 10 px |

**Bewegung.** Komponenten nutzen Rollen und keine rohen Zeiten. Die Regeln: Bewegt werden nur Deckkraft und Lage. Verschwinden ist schneller als Erscheinen. Nichts im Arbeitsfluss dauert länger als 300 ms. Daten erscheinen ohne Effekt.

| Rolle | Wofür |
| --- | --- |
| `motion-feedback` | Farbe, Rahmen, Schatten und Deckkraft bei Zeiger, Fokus und Druck |
| `motion-overlay` | Menüs, Popover, Tooltips und Dialoge; die Zeiten folgen `data-state` |
| `motion-panel` | Blätter und Seitenbereiche |
| `motion-layout` | Layout, das sich an Ort und Stelle ändert, etwa eine einklappende Spalte |
| `motion-move` | Etwas, das sich dreht oder verschiebt, etwa ein Chevron |
| `motion-spring` | Ein Zeichen, das mit Gewicht erscheint und kurz nachfedert, etwa der Haken beim Abhaken |

Einfache `transition-*`-Klassen folgen der Rolle für Rückmeldung. Die Tokens stehen in `src/tokens/motion.css`.

## Bildsprache

Die Bildsprache legt fest, welche Bedeutung welches Mittel trägt; eine Anwendung sagt nur, was ein Feld bedeutet, das Aussehen leitet die Bibliothek überall gleich daraus ab. Die Übersicht steht im Storybook unter „01 Tokens/Bildsprache“ ([`next`](https://meimberg-io.github.io/io.meimberg.ui/next/?path=/story/01-tokens-bildsprache--overview)).

- **Formgrammatik.** Ein Kreis ist eine Person oder etwas zum Abhaken, ein Quadrat ein Ort, zu dem etwas gehört (Kontext, Bereich, Projekt), ein Zeichen auf leiser Fläche die Art oder Herkunft, die Uhr die Zeit. Eine Form trägt nie zwei Bedeutungen.
- **Ein Kanal je Dimension.** Priorität und Fälligkeit teilen die Druckskala: 1 Rot „jetzt“, 2 Orange „bald“, 3 Gelb „demnächst“, 4 Blau „geplant“, 5 Grau „irgendwann“ (`--pressure-1` … `-5`, dazu `-text` für Schrift und `-soft` für getönte Flächen; Klassen `bg-pressure-1`, `text-pressure-1-text`, `bg-pressure-1-soft`). Der Kopf einer Gruppe mit Druck ist die Rolle `surface-band` mit `tint-pressure-*` (`PRESSURE_BAND`): im Hellen das weiche Band, im Dunkeln die eingelassene Stufe mit einer 3 px breiten Kante in der Druckfarbe am Anfang, weil ein dünn gemischtes Orange oder Gelb auf dunklem Grund braun wirkt; die Schrift trägt die Farbe in beiden. Rot, Orange und Gelb bedeuten nur Druck. Ein Kontext hat eine der neun Farben ohne Rot, Orange und Gelb (`ContextTint`, `--context-*`, Klassen `bg-context-teal` …); der Typ lässt keine andere zu. Kontexte und Schlagwörter teilen diese eine Palette; `sand` ist das warme Beige, deutlich kein Amber.
- **Lautstärke.** Der Normalfall ist leise, eine Angabe erscheint nur, wenn sie etwas sagt; heute Fälliges ist ein Hinweis, Überfälliges die Ausnahme.
- **Schliff (`E-12`).** Der Hauptknopf ist fast schwarz (Rolle `state-ink`, in der Textfarbe), Blau bleibt für „an“, Verweise und Status. Beschriftungen stehen nie in Versalien mit Sperrung: Die Typorolle `eyebrow` und die Gruppenüberschriften der Seitenleiste („Arbeit“) sind Satzschrift, 12 px, Gewicht 500, gedämpft, ohne Zeichenabstand. Die Schrift ist höchstens 600 stark. Symbole im Kopf einer Karte (`KpiTile icon`) stehen ohne Kasten in der Farbe ihres Tons.

| Rolle | Feldtyp | Aussehen |
| --- | --- | --- |
| `priority` | `select`, Optionen mit `pressure` | Farbe des Abhakkreises der Zeile; in Zelle, Chip und Eigenschaft Punkt und Wort in der Schriftfarbe der Stufe |
| `due` | `date`, `datetime` | `DueLabel`; ohne Datum steht nichts |
| `context` | `select` mit `tint` (und `initials`, `imageUrl`) an den Optionen, `reference` mit `tint` (und `imageUrl`) an den Datensätzen | `ContextTile` mit Namen: 16 in Zelle, Chip und Eigenschaft, 22 in Menü und Zeile; mit `imageUrl` zeigt die Kachel das Logo des Kontexts |
| `done` | `boolean` | ob der Abhakkreis der Zeile gefüllt ist; mit `rowForm` und `editable` hakt der Kreis ab und speichert das Feld; als Wert bleibt es Ja/Nein; angeheftet ein Umfangsschalter „Erledigte“ (`labels.true` oder `filterMenu.chipDone`), der seine Bedingung durch seinen Zustand sagt: aus ist „erledigt ist Nein“, die Erledigten sind verborgen, an ist keine Bedingung, sie stehen mit in der Liste; eine Ansicht mit `done is false` im Zustand zeigt ihn aus und keinen Chip „Erledigt ist Nein“; setzt die Ansicht das Feld mit `baseFilters`, steht der Schalter nicht da (nicht in der Zeile, nicht in „Weitere Filter“, kein `FilterChips`), ebenso jeder Ja/Nein-Schnellfilter eines Felds, das die Ansicht festlegt |

```ts
const fields = defineFields<Task>([
  {id: 'priority', label: 'Priorität', type: 'select', role: 'priority', options: [
    {value: 'urgent', label: 'Dringend', pressure: 1},
    {value: 'high', label: 'Hoch', pressure: 2},
  ]},
  {id: 'due', label: 'Fällig', type: 'date', role: 'due'},
  {id: 'context', label: 'Kontext', type: 'select', role: 'context', options: [
    {value: 'ag', label: 'Agentur', tint: 'teal', initials: 'AG'},
  ]},
  {id: 'done', label: 'Erledigt', type: 'boolean', role: 'done'},
])
```

Eine Rolle passt nur zu ihren Feldtypen; `fieldRoleOf(field)` liest sie. Fehlt einem Wert, was seine Rolle braucht (`pressure`, `tint`), sieht er aus wie ohne Rolle. `CollectionDefaults.quickFilterGroups` ordnet angeheftete Filter in Gruppen nach Nähe, benannt wie „Wann“ und „Wichtig“. Wie Zeile, Gruppenkopf und Werkzeugleiste die Rollen zeigen, steht bei der Anatomie der Zeile, beim Gruppenkopf der Zeilenliste und bei `Toolbar` und `FilterControl`. Die Kontextfarben tragen weiße Kürzel mit mindestens 4,5:1, hell und dunkel.

**Rollen statt Stärken.** Eine Fläche oder ein Zustand hat eine Rolle, und wo er Farbe trägt, eine Bedeutung (`tint-*`). Deckkraft, Mischanteil und Randstärke stehen nur in `src/tokens/roles.css`, als Custom Properties (`--role-tinted-fill` …), die ein Theme wie jeden Markenwert überschreibt. Ein Baustein nennt die Rolle und setzt nie eine Stärke: `state-tinted tint-primary` statt `border-primary/30 bg-primary/10`.

| Rolle | Bedeutung |
| --- | --- |
| `surface-page`, `surface-card`, `surface-secondary`, `surface-control`, `surface-sunken`, `surface-raised`, `surface-overlay`, `scrim` | Flächen: Seite, Abschnitt als Karte (Rand 12 %, Radius 10), Sekundärbereich unten in der Karte, Grund und Rand eines Chips oder Auslösers, vertiefter Bereich, schwebende Fläche, Menü und Dialog, das abgedunkelte Dahinter |
| `state-hover`, `state-active`, `state-selected` | Überfahren, hervorgehobener Eintrag (offen, markiert, gedrückt), gewählte Zeile |
| `state-tinted` | An: gedrückter Schalter, aktiver Filter, Chip mit Wert; nimmt ein `tint-*` |
| `state-soft` | Etikett ohne Rahmen in einer Farbe; nimmt ein `tint-*` |
| `state-solid` | Gefülltes Bedienelement in seiner Farbe, Hover eine Stufe dunkler; nimmt ein `tint-*` |
| `state-ink` | Die Hauptaktion: fast schwarz in der Textfarbe, Hover eine Stufe heller; `Button` und `IconButton` mit `variant="solid"` und `tone="primary"` |
| `hover-card` | Hover einer Karte oder Kachel, die verweist oder filtert: ein Schleier aus einem Zehntel Seitengrund über der Fläche, sofort und ohne Übergang (`--role-hover-veil`, im Dunkeln ein Hauch Aufhellung); Rand und Schatten bleiben, eine gewählte oder getönte Fläche behält ihren Ton. `Card interactive`, `KpiTile`, die Kacheln und Fließ-Einträge der Sammlungen und `SelectableTile` tragen ihn |
| `callout` | Hinweis im Fluss (`InfoBanner`, `FormErrorSummary`); nimmt ein `tint-*` |
| `line-subtle`, `line-strong`, `line-tinted`, `text-faint`, `mark-neutral` | feine und kräftige Linie, getönte Linie, gedämpfte Schrift, neutraler Punkt oder Balken |
| `edge-tinted` | Der Rand einer `surface-card` in der Farbe von `tint-*`, für eine Karte, die einer Farbe gehört |
| `surface-filter-bar` | Die Filterleiste einer Liste (`Toolbar`): eine `surface-card` im warmen Ton der Kartenköpfe (`--surface-2`), damit sie sich als Bedienleiste von den weißen Inhaltskarten abhebt; eine Karte darin behält ihre eigene Fläche |
| `fill-chosen` | Die gewählte Stufe einer Skala: die Kartenfläche, hell gefüllt mit der Farbe von `tint-*`, ohne eigenen Ring |
| `ring-focus`, `ring-halo`, `ring-invalid`, `pressed-ring` | Fokusring, Hof in der Farbe von `tint-*`, Ring eines ungültigen Felds, Ring eines gedrückten gefüllten Knopfs |

`tint-primary`, `tint-success`, `tint-warning`, `tint-info`, `tint-destructive`, `tint-ai`, `tint-neutral`, `tint-pressure-1` … `-5` und `tint-context-<farbe>` geben einer Rolle ihre Farbe. Eine Rolle verliert gegen eine gewöhnliche Farbklasse derselben Eigenschaft (`bg-card`), die Reihenfolge entscheidet das Stylesheet; ein Baustein setzt deshalb nie beide.

**Ein Radius.** Jedes Bedienelement hat 6 px (`rounded-control`, `--role-radius-control`), Karten und Leisten 10 px (`rounded-card`, `--role-radius-card`); beide folgen `--radius`. Nur das `Tag` ist ganz rund.

**Vier Familien von Bedienelementen**, je einmal gebaut aus der einen Chip-Form (`src/internal/chip-form.ts`: 26 px hoch mit 1 px Rand, 12 px halbfett, Innenabstand 10 px, 7 px zwischen den Teilen, Icon 14 px, Rundung eines Bedienelements; `size="sm"` derselben Form ist 30 px für Property-Bars):

| Familie | Verhalten | Bausteine |
| --- | --- | --- |
| Filter-Chip | Schalter (`aria-pressed`); aus: weiß mit Rand, an: `state-tinted` in der Farbe seiner Bedeutung (`tint-pressure-n` für Priorität und Fälligkeit, `tint-primary` sonst, neutral für einen Umfangsschalter); optional Icon oder Punkt und ein bündiger `Count` | `Chip`, `FilterChips`, Chips der `Toolbar` |
| Auswahl-Knopf | öffnet ein Menü: links bündig ein quadratisches Fach (24 × 24 im 26-px-Element, schrumpft nie) mit einer `ContextTile` oder einem Icon auf vertiefter Fläche, dann der Wert, dann ein blasser Pfeil | `FilterControl`, `Select variant="pill"`, die Picker in Chip-Form |
| Wert-Chip | der Chip der Kopfreihe eines Datensatzes: bearbeitbar weiß mit Rand und Pfeil oder Haken, nur lesbar vertieft ohne Rand, hinzufügen gestrichelt | `RecordFields layout="chips"`, `MetaRow` |
| Knopf | löst aus; eine Hauptaktion pro Seite fast schwarz (`state-ink`); dieselben 6 px; mit Rand steht ein Zähler als bündiges Fach | `Button`, `ActionButton` |
| Segmentgruppe | eins aus mehreren (`radiogroup`); eine Pille: graue, ganz runde Bahn mit 2 px Einzug, das gewählte Segment eine weiße Pille mit leichtem Schatten, 26 px hoch; über der Liste (Ansichten und Gruppierung) eine Reihe von Tabs ohne Bahn, 30 px mit 13 px Schrift, der gewählte halbfett mit einer Linie in der Primärfarbe am Fuß (`edge-chosen`, `internal/segment-form.ts`); eine Option trägt ein `icon` und eine Zahl (`count`, `countLabel`) | `SegmentedControl`, die Ansichten von `ViewTabs`, die Gruppierung über der Liste |

Eine Bedingung der Filterzeile (`FilterRow`) ist ein Chip derselben Form mit einem Kreuz.

**Filterleiste (`E-12`).** Die Werkzeugleiste ist eine Karte. Über ihr stehen links die Ansichten (`ViewTabs`) und rechts die Gruppierung, beide als Segmentgruppe in 30 px mit 13 px Schrift und demselben Aussehen: die Ansichten mit der Zahl ihrer Zeilen als gedämpftem Text, die mitgelieferten und die eigenen Ansichten in je einer Segmentgruppe, die eigenen mit Lesezeichen oder dem Icon, das die App ihnen gibt (`CollectionView.icon`, nicht gespeichert); die Gruppierung als „Keine“ und je ein Segment je Feld, nach dem die Sammlung sich gruppieren lässt, jedes ein Icon nach der Art des Feldes, benannt durch „Pro …“, das auch sein Tooltip ist. „Mehr“ und das Anzeige-Menü stehen in der Form der Segmentgruppen: 30 px auf deren Grau. Hat die Sammlung mehr als vier gruppierbare Felder oder keines, steht die Gruppierung weiter im Anzeige-Menü, sonst nicht mehr. In der Karte steht eine Zeile, immer eine, 48 px hoch und in Zellen geteilt: die Filter, die Suche, die Änderungen an der Ansicht, die Aktionen, getrennt durch Haarlinien über die volle Höhe der Karte. Die Bedienelemente der Zeile stehen ruhig, in 13 px und mit weniger Innenabstand: ohne eigene Fläche und ohne Rand, solange sie aus sind, nur mit dem Hover; ihre Zahlen sind bloßer Text (`Count form="plain"`), ein gewählter Wert steht halbfett; Kontext und Option mit Icon stehen rund vor dem Wert; ein gewähltes trägt die getönte Fläche mit Rand in der Farbe seiner Bedeutung, ein Schalter wie „Überfällig“ oder „Heute“ trägt die Farbe auch aus an seinem Icon. Die Zeile hält die Schnellfilter nach Nähe in Gruppen (5 px zwischen den Bedienelementen einer Gruppe, 16 px und eine Haarlinie zwischen Gruppen, keine sichtbare Beschriftung; der Name der Gruppe ist ihr zugänglicher Name), dann das Filter-Menü (nur, solange ein filterbares Feld nicht angeheftet ist, und nicht mit `filterMenu={false}`), die Anzeige als Icon-Knopf, die Suche als Lupe, bei geänderter Ansicht „Änderungen verwerfen“ und „Speichern“ (eine grüne Diskette), dann die Aktionen. Die Lupe öffnet das Suchfeld an ihrem Platz, mit dem Fokus darin (mit `searchOpen` steht das Feld von Anfang an offen, ohne Fokus, wo die Suche der Haupteinstieg ist); mit `conditionsInRow` stehen die gesetzten Bedingungen vor der Suche in derselben Zeile statt darunter; es nimmt den Platz, den die anderen Gruppen lassen (mindestens 160 px), und die Filter weichen ihm. Es bleibt offen, solange es den Fokus oder einen Begriff hat; Escape in einem leeren Feld schließt es. Was nicht passt, rückt von hinten, eine Gruppe als Ganzes, in „Weitere Filter“ mit der Zahl der Bedienelemente darin, die an sind (eine Pill mit Wert, ein gedrückter Schalter oder Chip; der Schalter „Erledigte“ ist aus, solange die Ansicht „erledigt ist Nein“ setzt); diese Bedingungen stehen nicht noch einmal als Chips im Sekundärbereich. Dort steht nur, was kein Bedienelement der Zeile ausdrückt. Die Priorität steht als vier Chips mit Punkt und Zahl, ein Klick je Stufe, das Wort als Tooltip und zugänglicher Name (dieselben Chips ohne Werkzeugleiste und Sammlung: `PressureChips`); die Chips einer Fälligkeit zeigen keine Zahl. Die Taste `/` öffnet und fokussiert die Suche. Die gewählten Werte eines angehefteten Felds mit `input: 'tags'` stehen neben seiner Pill als entfernbare Schlagwörter in der Farbe ihres Vokabulars, höchstens drei, der Rest als „+n“, das die Auswahl öffnet; die Pill nennt nur das Feld. Im Sekundärbereich stehen die gesetzten Bedingungen, die kein Bedienelement der Zeile zeigt (Chips mit Kreuz, „Alle entfernen“, eine abweichende Sortierung). Jeder Chip einer Bedingung trägt ihr Feld als `data-field`, so dass eine App ihre Chips nach Feld kennzeichnen kann. Er ist offen, solange er etwas trägt.

**Karte und Sekundärbereich.** `Card` und der Abschnitt einer Datensatzseite sind die Rolle `surface-card`: Kartenfläche, ein Haarstrich in der Textfarbe mit 6 % (dunkel 14 %, `--role-card-edge`), der auf dem Grund liegt und nicht über der Kartenfläche, Radius 10, Schatten `--elev-section`; innere Linien bleiben Haarlinien. Der Kopf einer Sektionskarte ist die Rolle `surface-card-head`: Stufe `--surface-2` mit Haarlinie unten, wie der Fuß. Eine Karte kann unten einen Sekundärbereich haben (`CardSecondary` neben `Card` in `ui/card`): volle Breite, Haarlinie oben, eine Fläche eine Stufe unter der Karte (`surface-secondary`, Stufe `--surface-2`), Innenabstand wie die Karte (10 px 14 px, kompakt 8 px 12 px). Die Werte stehen links und brechen um, eine Eingabe (`end`) rechts an der Kante. Ohne Inhalt oder mit `open={false}` ist er zu: Höhe 0, `inert`, nicht fokussierbar; er fährt über 260 ms (Bewegungsrolle `motion-layout`) zwischen `0fr` und `1fr` auf und zu, mit reduzierter Bewegung sofort. Die Karte schneidet ihn ab (`overflow: hidden`), solange sie einen hat. `layout/Surface` bleibt die freie Flächenhülle mit Stufe, Rand, Radius und Schatten ohne Rolle; sie hat keinen Verbraucher in der Bibliothek.

Die Bausteine der Bildsprache:

- `Count` (Particle): der eine Zähler. Die Zahl auf einer Fläche aus ihrer eigenen Textfarbe, gleich auf Weiß, Grau und Getöntem. `form="free"` (Vorgabe) ist eine kleine Fläche neben einem Namen (18 px hoch, mindestens 20 px breit, Ecke 4 px, 12 px halbfett mit Ziffern gleicher Breite), `form="flush"` ein bündiges Fach rechts in einem Bedienelement mit Rand: es streckt sich auf dessen Höhe, trägt links eine Haarlinie und reicht mit negativem Rand (`--count-bleed`, Vorgabe 10 px) über die Innenabstände. `form="plain"` ist die bloße Zahl in der Schrift ringsum, unter ruhigen Bedienelementen: in der Zeile der Werkzeugleiste (gewählt halbfett im Ton des Chips) und an den Ansichten-Tabs (gedämpft). `tone="muted"` (Vorgabe) oder `"inherit"` (Farbe des umgebenden Elements, etwa ein gedrückter roter Chip oder ein roter Gruppenkopf). `max` ergibt „99+“, `atLeast` „40+“ für eine Untergrenze, `sign` „+3“. Gruppenköpfe, Filter-Menü, Ansichten-Tabs, Dashlet, `MetaCount`, Aktionen, Aufschlüsselung und `Chip count` zeichnen ihre Zahl damit; `Count` ist die Zahl und kein Knopf: ein Zähler, den man drückt und der filtert, ist `PressureChips`; „12 von 60“ ist Text und kein Zähler, die Zahlen der Seitenleiste bleiben gedämpfte Zahlen.
- `TagList` (Molecule): die Schlagwörter eines Datensatzes in einer Zeile, jedes ein `Tag` in der Farbe seines Vokabulars; was über `max` (Vorgabe `TAG_LIST_MAX`, 3) hinausgeht, steht als „+n“ (`Count sign`) mit den Namen im Tooltip. Die Meta-Reihe (`MetaItem` mit `kind: 'tags'` oder einem Feld mit `input: 'tags'`) und der Körper einer Kachel zeigen Schlagwörter so.
- `PressureChips` (Molecule): die Prioritäts-Chips der Filterleiste als gesteuerter Baustein ohne Sammlung, für Zähler auf einer Kachel, die zugleich filtern. `labels` nennt das Wort je Stufe (Tooltip und zugänglicher Name; nur Stufen mit Wort stehen da), `counts` die Zahl je Stufe, `pressed` die gedrückten Schlüssel (Stufen 1 bis 4 und die Schlüssel von `extra`), `onPressedChange(pressed)` bekommt die Menge nach dem Klick; der Baustein hält keinen Zustand. Ohne `onPressedChange` zeigen die Chips nur die Zahlen: ruhige Chips ohne Knopf (`Chip readOnly`), die auch im Link einer Kachel stehen dürfen. `extra` (`{key, label, count, tone?}`) fügt Einträge hinter den Stufen an, etwa die Zahl der Erledigten, mit Punkt im Ton. `size="compact"` ist die Stufe von 24 px derselben Chip-Form (`CHIP_FORM_COMPACT`, `Chip size="compact"`) für Kacheln und Karten; `label` benennt die Gruppe. Es ist derselbe Chip wie der Schnellfilter der Priorität: Punkt in der Farbe der Stufe, bündige Zahl, gedrückt `tint-pressure-n`, eine Stufe ohne Zeilen dimmt ihren Punkt. `Count` bleibt die Zahl und bekommt keinen Ton- oder Knopfmodus: ein Zähler, den man drücken kann, ist dieser Chip.
- `Tag` (Atom): das Schlagwort. Das einzige ganz runde Element: 20 px hoch, 11 px halbfett, ohne Rahmen, mit weicher Fläche in der Farbe seines Vokabulars (`tint` einer Option, sonst neutral), mit `onRemove` entfernbar. `TagAddButton` ist der leere Platz, gestrichelt. Die Werte eines Felds mit `input: 'tags'` (oder `multiSelect` mit `create`) sind überall Schlagwörter: Zelle, Zeile, Datensatz, `TagInput`. Eine Mehrfachauswahl ohne Tags behält Chip und Badge.

**Eigene Farbtöne einer Anwendung.** Ein Vokabular, das keine der neun Kontextfarben ist, nennt die Anwendung als Utility in ihrem eigenen CSS. Der Vertrag steht in [`src/tokens/README.md`](src/tokens/README.md): `@utility tint-<name> { --role-c; --role-text; --role-on }`, die Werte für Hell und Dunkel als Custom Properties der Anwendung, `--role-on` auf `--role-c` und `--role-text` auf der Seite mit mindestens 4,5:1, kein Rot und kein Amber für ein Vokabular (sie gehören der Druckskala). Rollen wie `state-tinted`, `state-soft` und `state-solid` nehmen dann `tint-<name>` wie jedes `tint-*` der Bibliothek, und `meimberg/no-raw-strength` meldet es nicht, weil es eine Klasse ohne Deckkraft ist. Die Story „01 Tokens/App tints“ zeigt es. `FieldOption.tint` und `Tag tint` bleiben bei den neun Farben von `ContextTint`.

**Farbpunkt an jeder Auswahl.** `FieldOption.tint` gilt an jeder Option einer Auswahl, nicht nur mit `role: 'context'` und `input: 'tags'`: ein Punkt in dieser Farbe steht, wo die Option erscheint (Zelle, Wert, Chip, Wertliste des Filter-Menüs, Auslöser und Liste der Eingabe, Gruppenkopf). Der `tone` wirkt weiter; steht beides an einer Option, gewinnt `tint`, und das Badge der Zelle bleibt neutral. Ein Icon der Option geht dem Punkt vor, eine Rolle (Priorität, Kontext) ihrer eigenen Marke.

- `ContextTile` (Particle): Kachel eines Kontexts mit Kürzel in 16, 22, 28 oder 40, mit `imageUrl` stattdessen mit dem Logo des Kontexts; `flush` füllt den Anfang eines Auslösers bündig aus.
- `EventMarker` (Particle): Kreis in 24 (20 im Text) für die Person, von der ein Ereignis stammt, oder das Zeichen seiner Herkunft, nie ein einzelner Buchstabe.
- `PriorityCheck` (Atom): Abhakkreis mit Priorität (Farbe) und Status (`open`, `progress`, `waiting`, `done`); mit `onCheckedChange` ein Kontrollkästchen.
- `DueLabel` (Atom): Uhr und Abstand zu heute, „seit 2 Tagen“, „heute“, „morgen“, später das Datum, gefärbt nach Druck; `dueStatusOf` liefert dieselbe Einordnung als Funktion.

## Von v3 auf v4: Farb-Tokens umstellen

Bis v3 war ein Farb-Token ein HSL-Kanal-Tripel ohne Funktion (`--primary: 221 83% 53%`, verwendet als `hsl(var(--primary))`). Seit v4 ist es ein vollständiger Farbwert. Das Bin `meimberg-ui-codemod-colors` stellt eine Anwendung um:

```bash
pnpm exec meimberg-ui-codemod-colors --dry src
```

| Vorher | Nachher |
| --- | --- |
| `--token: 221 83% 53%;` | `--token: hsl(221 83% 53%);` |
| `hsl(var(--token))` | `var(--token)` |
| `hsl(var(--token) / 0.4)` | `color-mix(in srgb, var(--token) 40%, transparent)` |
| `--token: 0 0% 0% / 0.8;` | `--token: hsl(0 0% 0% / 0.8);` |
| `'--token': '221 83% 53%'` (JS-Style-Objekt) | `'--token': 'hsl(221 83% 53%)'` |
| `text-success`, `hover:text-primary/80` | `text-success-text`, `hover:text-primary-text/80` |

Der Token-Name darf Template-Platzhalter enthalten: `` `hsl(var(--prio-${n}) / 0.5)` `` wird zu `` `color-mix(in srgb, var(--prio-${n}) 50%, transparent)` ``.
Ohne `--dry` schreibt es die Dateien. Jeden verbleibenden `hsl()`-/`hsla()`-Aufruf, der `var(` oder einen Platzhalter für weniger als die drei Kanäle enthält, meldet es und lässt ihn stehen, etwa `` `hsl(${tint} / .12)` ``, `hsl(var(--x) / ${alpha})` oder `hsl(var(--x, 0 0% 50%))`. Ein Aufruf wie `` `hsl(${hue} 60% 45%)` `` ist ein gewöhnlicher Farbwert und wird nicht gemeldet. Dort wird ein vollständiger Farbwert übergeben und mit `color-mix()` gemischt. `FormDialog.heroTint` erwartet seit v4 einen solchen Farbwert.

## Testen in Apps

Das Package bringt das Test-Setup mit, das es selbst nutzt. Voraussetzung sind die optionalen Peers `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom` und `@testing-library/user-event` als devDependencies der App.

**Setup.** `@meimberg/ui/testing/setup` registriert die jest-dom-Matcher und polyfillt in jsdom fehlende Browser-APIs (`matchMedia`, `ResizeObserver`, Pointer-Capture, `scrollIntoView`, Range-Rects). Es polyfillt nur, was fehlt.

```ts
// vitest.config.ts: test: { environment: 'jsdom', globals: true, setupFiles: ['./vitest.setup.ts'] }
// vitest.setup.ts
import '@meimberg/ui/testing/setup'
// … danach app-eigene Mocks
```

**Rendern.** `renderWithUi(ui, options?)` mountet in `UiProviders` und gibt das Testing-Library-Ergebnis plus eine `userEvent`-Instanz (`user`) zurück.

| Option | Wirkung |
| --- | --- |
| `providers` | Komplette `UiProviders`-Props (`theme`, `locale`, `dateLocale`, `messages`, `tooltipDelayDuration`), z. B. `{...de}`. |
| `messages` · `locale` · `dateLocale` | Kurzformen, gewinnen gegen `providers`. |
| `withToaster` | `<Toaster>` innerhalb der Provider mitmounten (Default `false`). |
| `wrapper` | App-Provider (QueryClient, …), liegt außen um `UiProviders`. |
| übrige | Wie `render()` von Testing Library (`container`, `baseElement`, …). |

```tsx
import { de } from '@meimberg/ui/i18n/de'
import { renderWithUi } from '@meimberg/ui/testing'

const { user } = renderWithUi(<MyForm />, { providers: de, wrapper: QueryWrapper })
await user.click(screen.getByRole('button', { name: 'Speichern' }))
```

Ein app-eigener Helper baut darauf auf und ergänzt nur, was die App zusätzlich braucht (Pulse: `renderWithProviders` mit QueryClient).

**Listen in jsdom.** jsdom rechnet kein Layout, jedes Element ist dort null Pixel hoch. Eine Liste, die die Höhe ihres Containers füllt (`ListPage` mit `layout="fill"`, `maxHeight="fill"`), rendert deshalb in jsdom alle Zeilen statt eines Fensters; ein Test sieht jede Zeile der Seite. Mit einer festen `maxHeight` bleibt die Virtualisierung an.

**Story-Pflicht prüfen.** Das Bin `meimberg-ui-check-stories` (plain Node, keine Dependencies) prüft, dass jede `.tsx` in den Layer-Ordnern eine sibling `.stories.tsx` hat und keine Story ohne Komponente existiert. Server-Components sind ausgenommen (`import 'server-only'` oder async-Export ohne `'use client'`); eine Story für sie ist ein Fehler.

```jsonc
// package.json der App
"scripts": { "check:stories": "meimberg-ui-check-stories --src src/components --allowlist scripts/check-stories-allowlist.json" }
```

| Option | Default |
| --- | --- |
| `--root <dir>` | Aufruf-Verzeichnis; Basis aller relativen Pfade |
| `--src <dir>` | `src` |
| `--layers <liste>` | `layout,particles,atoms,molecules,organisms,templates` (fehlende Ordner werden übersprungen, keiner vorhanden ist ein Fehler) |
| `--ignore <liste>` | `index.ts,index.tsx,icons.ts` |
| `--ignore-dirs <liste>` | `__tests__` |
| `--allowlist <datei>` | keine; JSON `{"files": ["molecules/Foo.tsx"]}`, Pfade relativ zu `--src`. Einträge, die inzwischen eine Story haben oder gelöscht sind, schlagen fehl. |

## Barrierefreiheit und Gestaltungsregeln im Browser

`make visual` prüft jede Story des gebauten Storybooks in Hell und Dunkel mit axe und misst im echten Browser, was jsdom nicht zeigen kann: Verhalten wie das Fenster einer virtualisierten Tabelle oder die Tastatur, und die Regeln der Gestaltung (`tests/visual/behaviour.spec.ts`, Abschnitt „rules of the look“), etwa die 48 px der Werkzeugleiste mit 10 px Rand um jedes Bedienelement. Eine Regel sagt, wie ein Teil aussehen soll; wer sie ändert, ändert den Test mit. Pixel-Vergleichsbilder gibt es nicht: Sie hielten nur fest, wie es zuletzt aussah. Der Lauf braucht Docker: Er startet den Playwright-Container, damit jeder Rechner mit demselben Browser und denselben Schriften misst. Er läuft nur lokal und auf Anforderung, nicht in der CI; die CI prüft Typecheck, Lint, Tests und den Build des Starters.

| Befehl | Wofür |
| --- | --- |
| `make visual` | Mit axe prüfen und die Regeln messen. Schlägt bei jedem neuen Befund und jeder gebrochenen Regel fehl; der Bericht liegt danach unter `tests/visual/report/`. |
| `make visual-a11y-update` | Liste der bekannten axe-Befunde in `tests/visual/a11y-known.json` neu schreiben. Schlägt mit Exit-Code 1 und einer Liste fehl, wenn ein Eintrag neu ist oder eine Zahl gewachsen ist; `make visual-a11y-update ALLOW_NEW=1` nimmt solche Befunde bewusst auf. |

**Regeln:**

- Eine Story hängt nicht am Netz und nicht an der Uhrzeit. Der Lauf sperrt fremde Adressen und hält die Uhr auf einem festen Datum an.
- Eine Story heißt in `a11y-known.json` nach Komponente und Story, ohne die Ebene. Zieht eine Komponente in eine andere Ebene, bleibt ihr Eintrag gültig.
- `a11y-known.json` hält je Story, Farbschema (`light`, `dark`) und axe-Regel die Zahl der betroffenen Knoten: `{"<schlüssel>": {"light": {"<regel>": <anzahl>}, "dark": {…}}}`. Die Liste darf nur kürzer werden: Eine Regel, die nicht aufgeführt ist, oder eine höhere Zahl schlägt fehl („new accessibility violations"). Eine aufgeführte Regel, die verschwunden ist, oder eine niedrigere Zahl schlägt ebenfalls fehl („a11y-known.json lists more than was found"); `make visual-a11y-update` schreibt das Schrumpfen immer.
- Die axe-Regel `region` ist abgeschaltet: Sie verlangt Seiten-Landmarken, die eine einzelne Komponente nicht hat.
- Die Version von `@playwright/test` in `package.json` und das Image im `Makefile` müssen übereinstimmen.
- Eine Gestaltungsregel, die wir festlegen, wird eine Messung in `behaviour.spec.ts`. Ein Test, dessen Browser abstürzt, läuft einmal neu und steht im Bericht als wackelig.

## API-Konventionen

Verbindlich für alle Komponenten.

**`size` — eine Control-Skala.** Button, IconButton, ActionButton, ActionMenu, Select, Chip, DatePicker, SearchInput und SegmentedControl nutzen dieselben Stufen (je Komponente eine Teilmenge):

| size | Höhe | Text | Icon | typischer Ort |
| --- | --- | --- | --- | --- |
| `sm` | 26 px | `caption` | 14 px | kompakt: Chips, Filter-Pillen, Segmente in Köpfen, Meta-Zeile, erste Zeile der Werkzeugleiste |
| `md` | 30 px | `body-sm` | 14 px | Standard (Default): Eingaben, Selects, Prioritätsskala, Buttons, IconButtons, alles neben einem Feld |
| `lg` | 40 px | `body` | 16 px | groß: Formularfelder mit Label darüber |

Keine Zwischengrößen — auch kein 28, 32 oder 36 px bei Bedienelementen: IconButton hat genau diese drei Boxen mit fester Icon-Zuordnung, ohne Icon-Override — krumme Stufen waren die Drift-Quelle. Einzige bewusste Ausnahme ist `DragHandle` (24×32 px, hochkant).

Eigene Skalen haben nur Anzeige-Elemente: `Icon` (`xs`–`lg`, 12–20 px), `Avatar` (`xs`–`2xl`, 20–80 px), `FormDialog` (Dialog-Breiten). `Badge` hat keine Größe, nur `compact`.

**`tone` — semantische Farbe:** `neutral | primary | success | warning | info | destructive | ai`, jeweils auf das gleichnamige Token gemappt (`neutral` auf Secondary/Muted); `ai` trägt, was ein Modell für den Nutzer tut, als Knopf, Aktion, Badge oder `InfoBanner`, damit KI-Funktionen auf einen Blick erkennbar sind; als Schrift und Icon steht der Ton in `--<ton>-text`. **`variant` — nur die Form**, nie die Farbe: Button `solid | outline | ghost | link`, IconButton `quiet | ghost | outline | solid` (quiet: Ton erst bei Hover, ghost: Ton in Ruhe, outline: Rahmen + Ton bei Hover, solid: mit dem Ton gefüllt; im Ton `ai` beim Button wie beim IconButton nur getönt mit Rahmen, damit die KI-Aktion auffällt, ohne sich vorzudrängen), Badge `solid | soft | outline | plain`, Select `field | pill`, EmptyState `plain | dashed`, InfoBanner `muted | subtle`.

**Weitere Regeln:**

- **Werte:** Controls sind `value` + `onChange(next)`; nur das Compound `Select.Root` behält Radix' `onValueChange`.
- **Icons:** Eine Prop `icon` ist immer eine Komponenten-Referenz (`IconComponent`, z. B. `icon={Inbox}`), die Größe setzt das DS. Beliebige Visuals (Dots, Glyphen, Avatare) gehen als `ReactNode` in `leading`/`trailing`.
- **Zustände:** `busy` an Button/IconButton (Spinner, keine Disabled-Optik), `pressed` an IconButton (Toggle: `aria-pressed` + `data-state="on|off"`, „an" hält den Ton in Ruhe; Hover-Reveal-Wrapper verstecken einen gedrückten Button besser nicht — das entscheidet die Aufrufstelle), `compactBelow` an Select-Pill und Chip (Label unterhalb des Breakpoints ausgeblendet).
- **`className`** hat jede Komponente — als Escape-Hatch für Layout, nicht als Styling-Mechanismus. Einzige legitime Farb-Nutzung: produkteigene Tints auf `Badge variant="outline"`.
- **Test-IDs:** Das DS verdrahtet keine `data-testid`; `data-*`/`aria-*` werden aufs primäre Element durchgereicht, interne Teile tragen `data-slot`.
- **Texte:** nie hart kodiert — englische Defaults als `<Komponente>Labels`, aufgelöst über `useLabels`, überschreibbar per `labels`-Prop; deutsche Fassung in `src/i18n/de/`.
- **Form und Rendering:** IconButton `shape` `rounded` (Default) | `circle`; `asChild` an Button und IconButton rendert das einzige Kind (z. B. `next/link`) mit derselben Optik, `type="button"` nur ohne `asChild`. `Button` hat ohne Angabe `type="button"` und sendet damit kein umgebendes Formular ab; ein Knopf, der absendet, sagt `type="submit"`.
- **Slots und Routing:** `children` = primärer Inhalt; benannte Slots (`leading`, `meta`, `header`/`footer`) für Zusatz-Regionen. Framework-Kopplung nie hart im Package — Pfad als Prop (`currentPath`), Links über die Verweis-Komponente, einmal an `UiProviders linkComponent` gesetzt; `linkComponent` am Baustein ist die Ausnahme.
- **Story-Pflicht:** jede Komponente in den Ordnern von Layout bis Templates hat eine sibling `.stories.tsx` (`make check-stories`).

**Einzelne Bausteine:**

- **`Checkbox`, `Switch`:** `checked` + `onChange(next: boolean)`. `label` steht als klickbare Beschriftung neben dem Control, `description` darunter; `disabled`, `invalid`, an `Checkbox` zusätzlich `indeterminate`, `shape` (`square` | `round`) und `tone`, an `Switch` `size` (`sm` | `md`). `shape="round"` mit `tone` ist der Erledigt-Schalter einer Aufgabe in der Farbe ihrer Priorität: Rand und Füllung im Ton, ungewählt eine leichte Tönung. Ohne `label` steht das Control allein und bekommt seinen Namen von außen: In einem `FormField` benennt und schaltet es die Beschriftung des Felds, sonst `aria-label`. Apps importieren beide aus dem Root-Barrel statt aus `@meimberg/ui/ui/checkbox` und `@meimberg/ui/ui/switch`.
- **`DatePicker`:** `referenceDate` ist der Tag, der als heute gilt (Vorgabe `new Date()`): Er bestimmt die Schnellauswahl, die Heute-Markierung und den Monat eines leeren Felds. `MonthPicker` und `DateRangePicker` haben dieselbe Prop. Stories und Tests setzen ein festes Datum. Die Auslöser aller Auswahlen stehen in der Schriftstufe von `Select`, `Combobox` und `TextField` (`body-sm`), in jeder Höhe.
- **`Grid`:** `columns` nimmt eine Zahl von 1 bis 6 (oder 12) oder eine Zahl je Breakpoint, etwa `columns={{base: 2, lg: 4}}` oder für fünf Kennzahlen `columns={{base: 2, md: 3, xl: 5}}` (Schlüssel `base`, `sm`, `md`, `lg`, `xl`). `minItemWidth` füllt stattdessen so viele Spalten, wie passen. `fill` legt fest, wie: `auto-fill` (Vorgabe) hält leere Spalten frei, sodass wenige Elemente ihre Breite behalten; `auto-fit` lässt sie die Zeile füllen, etwa fünf Kennzahlen in einer Reihe.
- **`InfoBanner`:** `tone` (`neutral` | `info` | `success` | `warning` | `destructive` | `ai`) tönt die Fläche und bringt ein Icon mit; der Text bleibt in der Vordergrundfarbe. `icon` ersetzt das Icon, `icon={null}` lässt es weg. Dazu `title`, `actions` als Daten (`Action[]`, `E-08`) am Ende, bis zu zwei als kleine Knöpfe mit Rahmen und der Rest im Menü, und `onDismiss` für den Schließen-Knopf. Die Rolle ist `status`; `role="alert"` nur für eine Warnung oder einen Fehler, der erscheint, während jemand arbeitet. `neutral` ohne Zusätze ist der graue, kursive Hinweis mit `variant` `muted` | `subtle`.
- **`KpiTile`:** Die Beschriftung bricht in eine zweite Zeile um, bevor sie abschneidet; die Sparkline gibt zuerst Breite ab (von 70 bis 40 px) und entfällt in einer Kachel, deren Inhalt schmaler als 8rem ist. `children` ist der Platz für eigenen, passiven Inhalt unter Wert und Vergleich, etwa ein segmentierter Balken. `tone` färbt den Wert in der lesbaren Textfarbe des Tons (`text-<tone>-text`), Icon-Chip, Sparkline und Vergleich, mit `accentBar` zusätzlich eine schmale Leiste an der Vorderkante. Ein `sublabel`, das nicht neben den Wert passt, bricht unter ihn um und behält seinen ganzen Text. Mit `field` kommen Beschriftung, Format und Ton aus der Felddefinition, wie in der Spalte der Liste: `value` ist dann der Rohwert in der Einheit des Felds, ohne `value` der Wert des Felds an `row`, und eine Ton-Funktion bekommt `row` mit. `label` und `tone` überschreiben die Definition. Wer den Text eines Werts anderswo braucht, nimmt `formatFieldText`. Die Bindung `filter` bleibt davon unberührt. `filter={{field}}` ohne `value` ist die Kachel „Alle": Sie ist gedrückt, solange das Feld keinen Filter trägt, und ein Klick entfernt jede Bedingung auf dem Feld. Mit `href` ist die ganze Kachel ein Verweis über die Verweis-Komponente der Provider (`linkComponent` als Ausnahme), etwa von einer Übersicht in die Liste, die sie zählt; Zeiger, Hover und Fokusring sind die einer Kachel der Liste. Eine Kachel filtert oder verweist, nie beides.

```tsx
<Grid minItemWidth="9.5rem" fill="auto-fit">
  <KpiTile field={figure('hoursLeft')} row={order} icon={Hourglass} accentBar />
  <KpiTile field={figure('value')} row={order} icon={Euro} />
</Grid>
```
- **`UserMenu`:** `placement="sidebar"` (Vorgabe) füllt den Fuß der Seitenleiste und öffnet zur Seite. `placement="header"` ist die kompakte Form für das Ende der Kopfzeile: Avatar, ab `md` der Name, Farben der Seite, das Menü öffnet nach unten. `collapsed` zeigt in beiden Formen nur den Avatar. Der Name des Auslösers besteht aus dem Namen der Person und dem Label `trigger`.
- **`Breadcrumbs`:** Unter `md` zeigen sie einen Zurück-Link zur übergeordneten Seite und die aktuelle Seite, ab `md` den ganzen Pfad. Die Kopfzeile braucht dafür kein `hidden md:block` mehr; mit `className="flex-1"` gibt der Pfad dort vor den Aktionen nach und kürzt lange Namen mit Auslassungspunkten.
- **`PercentBar`:** ein Anteil von 0 bis 1 als Balken im Ton (`tone`), der Wert als Text daneben (`children`). In Zelle, Feld und Kachel ist er passiv und für Hilfstechnik verborgen; der Text trägt den Wert. Mit `label` steht er allein als Fortschrittsanzeige: `role="progressbar"` mit dem Anteil als Wert von 0 bis 100, die Beschriftung über dem Balken, der Wert am Ende der Zeile. `aria-label` ohne sichtbare Beschriftung macht ihn ebenso zur Fortschrittsanzeige. `size="sm"` ist eine Linie von 2 px, etwa unter einer Zahl in der Zelle. Apps nehmen ihn statt `@meimberg/ui/ui/progress`.
- **`SelectableTile`:** `description` ist eine zweite Zeile unter der Beschriftung, gedämpft und mit Auslassungspunkten gekürzt, etwa was in einem Bereich offen ist; sie gehört zum Namen der Kachel. `TileGrid` reicht `description` je Kachel weiter. Mit `href` statt `onClick` ist die Kachel ein Verweis über die Verweis-Komponente der Provider, etwa ein Umschalter zwischen Bereichen, die eigene Seiten sind; `active` markiert dann die aktuelle Seite mit `aria-current="page"`, `disabled` nimmt den Verweis aus der Tab-Reihenfolge.
- **`MetaRow`:** die Angaben eines Datensatzes in einer Reihe (`E-08`), als Beschreibungen statt Elemente: `text` (eigener Text mit Icon und Ton), `value` (Wert eines Felds, formatiert und getönt wie in seiner Spalte, mit `empty` für einen fehlenden; die Werte eines Felds mit `input: 'tags'` stehen als `Tag`s in der Farbe ihrer Optionen, eine gewählte Option mit `tint` nach einem Punkt in dieser Farbe), `tags` (`{kind: 'tags', tags: {label, tint?}[], max?}`: Schlagwörter für Daten ohne Feld, in einer Zeile in der Höhe der Reihe, was über `max` (Vorgabe 3) hinausgeht, steht als „+n“ mit den Namen als Tooltip), `badge` (Status, Art, Schlagwort; `dot`, `icon`, `outline`), `count` (Zahl mit Icon, `label` benennt sie), `link` (über die Verweis-Komponente, `external` in neuem Tab), `person` (Bild oder Initialen, rund), `mark` (Icon eines Bereichs auf einem Quadrat im Ton), `origin` (Herkunft: Zeichen, Name und Nummer in Monospace, etwa „Tickets · T-1042“) und `field` (ein Feld des umgebenden Formulars als Chip der Chip-Familie, mit `presentation: 'control'` offen ohne sichtbare Beschriftung, etwa ein Regler). Jeder Eintrag steht in der Höhe der Chip-Familie (26 px), mit einem Radius und einer Schrift; `false`, `null` und `undefined` lassen einen Eintrag aus. `width` gibt einem Eintrag in der breiten Zeile einer Liste eine feste Spalte, `align: 'end'` stellt ihn an deren Ende. `meta` von Zeile, Karte und Fluss, `meta` von `Page`, `PageHeader` und `RecordPage` und `status` von `RecordPage` und `DetailPanel` nehmen dieselben Einträge.
- **`Dashlet`:** eine Karte einer Übersichtsseite (`ST-06`, `E-08`): Kopf mit `title`, `count`, `description`, `meta` (Einträge einer `MetaRow`) und `actions` als Daten (bis zu zwei als ruhige Knöpfe, der Rest im Menü), `allHref` als Verweis „Alle anzeigen" (`allLabel` für eigene Worte); bleiben dem Titel neben den Aktionen weniger als 160 px, rücken sie unter ihn. Darunter der Inhalt der Anwendung. `loading` zeigt Platzhalterzeilen und markiert die Region als beschäftigt, `empty` (`{title, description, icon?, action?}`) steht an Stelle des Inhalts, solange es nichts zu zeigen gibt. `flush` lässt eine Liste bis an die Kanten der Karte laufen. Kopf und Abstände sind die der Sektionskarten einer Datensatzseite: getönter Kopf (`surface-card-head`) mit Haarlinie, Titel in 15 px halbfett. Die Region heißt wie ihr Titel; `headingLevel` folgt der Seite, `className` setzt den Platz im Raster.
- **`Combobox`:** `groups` (`ComboboxGroup`: `id`, `label`, `icon`) stellt die Einträge nach ihrem `group` unter Köpfe (`role="group"`), Einträge ohne bekannte Gruppe zuerst; die Pfeiltasten laufen über die Gruppen hinweg, eine Suche blendet Gruppen ohne Treffer aus. `icon` am Eintrag steht vor der Beschriftung.
- **`TargetPicker`:** ein Ziel aus mehreren Gruppen wählen, etwa wohin ein Eintrag verschoben wird. Die Ziele (`TargetPickerTarget`, ein `FieldReference` mit `icon` und `disabled` samt Grund) stehen je Gruppe (`FieldReferenceGroup`) unter einem Kopf mit Icon und Zahl als `SelectableTile` mit dem Icon der Gruppe; ab sieben Zielen steht eine Suche darüber, die Bezeichnung und zweite Zeile durchsucht und die Zahl der Treffer meldet. `selection="single"` (Vorgabe) führt beim Wählen `onChoose` aus und hält die Kachel beschäftigt, solange dessen Promise läuft; `value` markiert das aktuelle Ziel. `selection="multiple"` schaltet Kacheln und meldet die Kennungen über `onValueChange`, der Fuß des Dialogs handelt damit. Eine Kachel steht in der Tab-Reihenfolge, die Pfeiltasten wandern zwischen den Kacheln, hoch und runter nach Reihen, Pfeil runter in der Suche führt hinein. `loading` zeigt Platzhalter, `actions` stehen unter den Zielen, etwa „Neuer Ordner". Dieselben Daten zeigt ein `reference`-Feld mit `groups` als Liste in seiner Eingabe.
- **`CollapsibleSection`:** ein Abschnitt mit Titel, der seinen Inhalt auf- und zuklappt, für den Banner-Platz und freie Seiten. Der Titel ist ein Knopf in der Überschrift mit `aria-expanded` und `aria-controls`; Eingabe und Leertaste schalten. Geschlossen bleibt der Inhalt eingehängt, aber verborgen, und behält seinen Zustand. `open` mit `onOpenChange` steuert ihn, `defaultOpen` (Vorgabe `true`) setzt den Start. `description` steht unter dem Titel, auch geschlossen; `meta` ist passiver Inhalt am Ende des Kopfs, etwa eine Zahl. `headingLevel` (2, 3, 4) wählt das Element, `framed` setzt Kopf und Inhalt in eine Karte.
- **`SearchInput`:** `size="sm"` ist ab `md` 200 px breit; `bordered` gibt ihm Rand und den Grund eines Bedienelements für einen grauen Grund, etwa den Sekundärbereich einer Karte.
- **`SegmentedControl`:** Eine Option trägt `icon`, `label`, `count` (ein `Count` hinter der Beschriftung) und `countLabel` (was die Zahl zählt, für Hilfstechnik). Darunter füllt die Suche ihren Platz und behält in einer Flex-Zeile eine Inhaltsbreite von 9rem, solange Platz frei ist; ein Container mit `min-w-0` darf sie weiter stauchen.

**Seiten und Listen-Seiten** (Seitenaufbau, den Apps nicht frei komponieren):

**`Page`** ist das Gerüst jeder Seite: `PageContainer`, Zone über dem Kopf, Seitenkopf, Banner, Inhalt. Seiten stapeln `PageContainer` und `PageHeader` nicht selbst; `pageComposition` erzwingt das (siehe „ESLint-Regeln für Apps").

| Prop | Inhalt |
| --- | --- |
| `title`, `description`, `leading`, `meta` | Seitenkopf |
| `eyebrow`, `visual` | Zeile über dem Titel, die die Seite einordnet (gedämpft, außerhalb der Überschrift, über die Breite von Titelblock und Aktionen, so dass ein Zustand an ihrem Ende rechts im Kopf steht; die Aktionen stehen dann darunter, bündig mit der letzten Zeile des Titelblocks), und ein dekoratives Bild am Ende des Kopfes über dessen volle Höhe, auf schmalen Bildschirmen ausgeblendet |
| `titleField` | Der Titel als Feld des umgebenden `Form`, an Ort und Stelle bearbeitet wie `titleField` an `RecordPage`: Er liest als Überschrift und wird auf Klick, Eingabe oder F2 zur Eingabe; Eingabe und Verlassen speichern je Feld, Escape stellt ihn wieder her. Sein Fehler steht unter dem Titel, sein Speicherzustand daneben, ein leerer Titel liest als `placeholder` der Definition, sonst als ihre Beschriftung. Ob er bearbeitbar ist, sagt `editable` der Definition; sonst steht er als Text, leer als `title`. `PageHeader titleField` ist dasselbe am einzelnen Kopf; außerhalb eines `Form` wirft er. |
| `aboveHeader` | Zone über dem Seitenkopf, etwa ein Umschalter des Kontexts, den die Seite zeigt (Bereich, Mandant). Sie gehört zur Seite, nicht zum Kopf, und steht auch über einem gerahmten Kopf außerhalb des Rahmens. |
| `framedHeader` | Rahmt den Seitenkopf als Panel: eine Karte um Titel, Beschreibung, Meta und Aktionen. `PageHeader framed` ist dasselbe am einzelnen Kopf. |
| `headerStrip` | Ein Streifen im Panel des Kopfes unter der Zeile mit Titel und Aktionen, durch eine Haarlinie getrennt, etwa Kennzahlen; nur mit `framedHeader`. `PageHeader strip` ist dasselbe am einzelnen Kopf. |
| `meta` | Einträge einer `MetaRow` unter der Beschreibung: Status, Art, Person, Daten, Felder des Formulars als Chips, alle in einer Höhe (`E-08`). |
| `actions` | Aktionen als Daten (`Action[]`), nur so (`E-08`): Die erste ist der Hauptknopf, bis zu zwei weitere stehen als Knöpfe mit Rahmen davor, der Rest im Menü; Größe und Variante gibt der Kopf vor. Eine Aktion mit `hidden` entfällt, eine mit `href` rendert die Verweis-Komponente (`UiProviders linkComponent`, sonst `linkComponent` der Seite). `PageHeader actions` ist dasselbe am einzelnen Kopf. `description`, `leading` und `meta` sind passiv und nehmen keine Bedienelemente; `no-own-buttons-in-zones` meldet sie. |
| `banner` | Ein Zustand der Seite direkt unter dem Seitenkopf (`R-23`), etwa ein `InfoBanner`. Das Ergebnis einer Aktion bleibt ein Toast. |
| `contained` | Vorgabe `true`. `false`, wenn ein Layout den Container schon stellt, etwa `SubNavLayout`. |
| `children` | Freier Inhalt. Ihn brauchen die Übersicht (`ST-06`) und die Inhaltsseite (`ST-08`). |

**`ListPage`** ist der Seitentyp `ST-01`: eine Sammlung in festen Zonen, ohne freien Inhalt. Die Sammlung kommt aus `useCollection` und geht als `collection` an die Seite. Jede Zone liest und schreibt nur sie; für Filter, Sortierung, Suche und den Wechsel der Ansichtsart hat die Seite keine Slots. Die Props von `Page` gelten weiter, außer `children`.

| Zone | Baustein | Props an `ListPage` | Ruhezustand (`R-21`) |
| --- | --- | --- | --- |
| Seitenkopf, Banner | `Page` | `title`, `description`, `actions`, `banner` | sichtbar, Banner nur wenn gesetzt |
| Einstieg | Inhalt der Anwendung, passiv (`R-06`); steht mit 12 px mehr Abstand über Ansichten und Werkzeugleiste, die zusammengehören | `intro` | ausgeblendet, wenn leer |
| Ansichten, Sortierung, Gruppierung, Anzeige | `ViewTabs` links, rechts die benannten Sortierungen als Menü (`sortOptions`, Feld und Richtung zusammen, z. B. „Neueste zuerst“), die Ansichtsarten als Segmentgruppe (`viewTypeControl`), die Gruppierung als Segmentgruppe und das Anzeige-Menü als Symbolknopf | `viewTypes`, `displayOptions` für das Anzeige-Menü, `sortOptions`, `viewTypeControl`, `displayMenu` | die Ansichten ab der zweiten Ansicht; das Sortiermenü mit `sortOptions`, dann ohne Sortier-Chip in der Filterleiste; die Ansichtsarten ab der zweiten mit `viewTypeControl`; die Gruppierung, solange die Sammlung gruppierbare Felder hat; das Anzeige-Menü, solange nicht `displayMenu={false}` |
| Werkzeugleiste | `Toolbar`, eine Karte mit der Lupe der Suche und, bei geänderter Ansicht, „Änderungen verwerfen“ und „Speichern“ am Ende; ihr Sekundärbereich trägt die gesetzten Bedingungen (`FilterRow`) | `toolbarActions`, `searchPlaceholder`, `search`, `filterMenu`, `countIn` | sichtbar; die Lupe, solange ein Feld durchsuchbar ist; „Filter“, solange ein filterbares Feld nicht angeheftet ist und `filterMenu` nicht `false` ist; der Sekundärbereich zu, solange nichts zu zeigen bleibt: keine Bedingung außerhalb der Werkzeugleiste, keine abweichende Sortierung |
| Inhalt | `CollectionTable`, `CollectionList`, `CollectionTiles` | `content`, `rowActions`, `onRowOpen`, `layout` | sichtbar |
| Überlagerung | Inhalt der Anwendung | `overlay` | nur wenn gesetzt |
| Auswahlleiste | `BulkActionBar` | `bulkActions` | nur bei Auswahl |
| Fuß | `ListFooter` | `totals`, `pageSize` (nur Server-Betrieb) | sichtbar, solange er etwas zeigt |
| Seitenleiste | `ListAside` | `aside`, `asideTitle` | eingeklappt und ab `md` ohne eigene Spalte; ihr Schalter steht in der Werkzeugleiste am Ende der Aktionen (Symbolknopf mit dem Titel als Namen und `aria-pressed`), geöffnet steht sie neben dem Inhalt; unter `md` steht sie unter der Liste mit eigenem Schalter |
| Facetten | Spalte neben der ganzen Seite, Titel eingeschlossen, ab `xl`; darunter ein Sheet von rechts | `facets`, `facetsTitle`, `facetsDescription` | mit `facets`: ab `xl` eine Spalte, so breit wie der Platz zwischen 20 und 32 rem, ihre Abschnitte (etwa je Feld ein `CollapsibleSection framed`) untereinander; mit `layout="flow"` scrollt sie mit der Seite, mit `fill` für sich wie die Liste; unter `xl` öffnet eine Aktion „Verfeinern“ am Ende der Werkzeugleiste sie als Sheet |

- **Inhalt je Ansichtsart.** `content` hält je Schlüssel einer Ansichtsart einen Inhalt-Baustein. Gezeigt wird der zur Ansichtsart der Sammlung, sonst der erste. Filter, Suche und Auswahl bleiben beim Wechsel erhalten. `viewTypes` gibt den Ansichtsarten im Anzeige-Menü Beschriftung und Icon.
- **Aktionen an der Zeile und an der Auswahl.** `rowActions`, `onRowOpen` und `bulkActions` setzt die Seite. Die Inhalt-Bausteine lesen sie aus dem Kontext der Seite, deshalb zeigen Tabelle, Zeilenliste und Kartenraster dieselben Aktionen, auch im Kontextmenü (`R-12`). Mit `bulkActions` bietet der Inhalt die Auswahl an (`R-11`).
- **Höhe.** `layout="fill"` ist die Vorgabe: Die Seite nimmt die Höhe ihres Containers, also des Hauptbereichs von `AppShell`. Seitenkopf, Einstieg, Ansichtenleiste, Werkzeugleiste, Filterzeile, Auswahlleiste und Fuß behalten ihre Höhe, der Inhalt nimmt den Rest und scrollt in sich. Tabelle und Zeilenliste virtualisieren gegen diese Höhe, ohne feste `maxHeight`; das Kartenraster scrollt im Inhaltsbereich. Der Container braucht dafür eine feste Höhe. Der Rest ist mindestens 320 px hoch: Lässt der Container dem Inhalt weniger, behält der Inhalt diese 320 px, die Seite wächst darunter weiter und der Container scrollt (`data-too-low` an der Seite). Mit `layout="flow"` wächst die Seite mit ihren Zeilen und der Container scrollt. Unter `md` fließt die Seite in beiden Fällen.
- **Ein Ort für Summen.** In der Tabelle stehen die Summen unter ihren Spalten: Sie zeigt ihre Summenzeile, die unten stehen bleibt, und der Fuß der Seite zeigt nur Anzahl und Blättern. Bei Zeilenliste und Kartenraster zeigt der Fuß die Summen. Das regelt sich ohne Prop; `showFooter={false}` an `CollectionTable` gibt die Summen an den Fuß zurück. Im Server-Betrieb gehen die `totals` der Seite in die Summenzeile der Tabelle.
- **Blättern.** Die Seitengröße gehört zur Sammlung: `useCollection({pageSize})` schneidet im Client-Betrieb die Zeilen, die der Inhalt zeigt, und der Fuß blättert danach; Gruppenköpfe und Summen sprechen weiter für alle Seiten. `pageSize` an `ListPage` gilt nur im Server-Betrieb für eine Sammlung ohne eigene Seitengröße.
- **Kennzahl als Filter.** Eine `KpiTile` im Einstieg filtert über ihre Bindung `filter` an die Sammlung und führt keinen eigenen Zustand.
- **Ladezustand ohne Sammlung.** `ListPageSkeleton` ist die Listenseite, bevor es ihre Sammlung gibt, etwa als `loading.tsx` einer Route im App Router: der Seitenkopf wie bei `Page` (`title`, `description`, `actions` und die übrigen Props von `Page`), darunter die Zonen von `ListPage` als Platzhalter an denselben Stellen und in denselben Höhen, damit die Liste ohne Sprung an ihre Stelle tritt. `viewType` wählt den Ladezustand des Inhalts: `table` wie `CollectionTable` mit Kopfzeile und `columns` Spalten (unter `md` als Karten), `list` wie `CollectionList`, `tiles` und `flow` wie `CollectionTiles` in seinen beiden Formen. `views` ist die Zahl der Tabs der Ansichtenleiste (Vorgabe 0, ohne Ansichtenleiste), `filters` die der angehefteten Filter in der Werkzeugleiste (Vorgabe 2), `rows` die der Zeilen, Karten oder Einträge, `footer`, `minTileWidth` und `layout` wie an `ListPage`. Die Platzhalter sind für Hilfstechnik ausgeblendet; eine Statusmeldung sagt „Liste lädt“ (`listPage.loading`). Die Komponente hat keinen Zustand und keinen Hook und rendert damit in einer Server-Komponente; nur die Statusmeldung ist eine Client-Komponente.

```tsx
// app/requests/loading.tsx
import {ListPageSkeleton} from '@meimberg/ui'

export default function Loading() {
  return <ListPageSkeleton title="Anfragen" views={3} columns={6} />
}
```

- **Überlagerung.** `overlay` stellt ein Element der Anwendung mittig über den unteren Rand des Inhalts, etwa eine Ablage, solange eine Zeile gezogen wird. Es bleibt dort, während der Inhalt darunter scrollt, in beiden Layouts und unter `md`, nimmt keinen Platz und fängt nur selbst Zeiger ab; der Streifen daneben bleibt bedienbar. Erscheint oder verschwindet es, bleiben Inhalt und Scrollstand erhalten. `null` zeigt nichts. Über Auswahlleiste und Fuß liegt es nicht.
- **Trefferzahl.** `countIn="toolbar"` stellt die Zahl der Treffer vor die Suche der Werkzeugleiste („12 Treffer", „8 von 12", solange Filter oder Suche die Zeilen verringern), auch in ihrer schmalen Form; der Fuß lässt sie dann weg und entfällt, wenn ihm weder Summen noch Blättern bleiben. Vorgabe ist `footer`. Die Zahl ist eine Statusmeldung, Hilfstechnik hört die neue Zahl nach einem Filter.

**Inhalt-Bausteine an der Sammlung.** Sie lesen Zeilen, Sortierung, Gruppierung, Auswahl und die Zustände Laden, Leer und Fehler (`R-25`) aus der Sammlung. Als Props bleibt, was nur diese Darstellung betrifft.

| Baustein | Ansichtsart | Eigene Props |
| --- | --- | --- |
| `CollectionTable` | `AA-01 Tabelle` | Alles von `DataTable`, was nicht aus der Sammlung kommt: `pinned`, `cells`, `maxHeight`, `onCellCommit`, `editors`, `groupLabel`, `groups`, `totals`, `showFooter`, `labels` |
| `CollectionList` | `AA-02 Zeilenliste` | `renderRow` für die Teile einer Zeile (`RowParts`), `maxHeight` für die Virtualisierung, `groupLabel`, `groupActions` |
| `CollectionTiles` | `AA-03 Kartenraster` | `renderTile` für die Teile einer Karte (`TileParts`), `layout` (`grid` oder `flow`), `weight` für die Größe im Fluss, `minTileWidth` (Vorgabe `18rem`), `groupTileWidth` für die Kartenbreite je Gruppe, `tileTone` für den Ton je Karte, `tileEmphasis` für eine hervorgehobene Karte, `groupLabel`, `groupActions` |

- **Fachinhalt bleibt in der Anwendung** (`R-30`). `renderRow` und `renderTile` bekommen die Zeile und `{selected, focused}`. Den Rahmen stellt die Bibliothek: Kästchen, die direkte Aktion bei Hover oder Fokus, das Menü, Gruppenkopf mit Anzahl und Summen (`R-10`). Eigene Knöpfe und Menüs gehören nicht in Zeile oder Karte, sondern in `rowActions`.
- **Anatomie der Zeile** (`E-08`, `A-19`). `renderRow` an `CollectionList` und `RowList` gibt die Teile einer Zeile zurück: `{title, leading?, description?, meta?}`. Die Zeile richtet sich nach ihrer eigenen Breite, nicht nach der des Bildschirms: Ab 28rem stehen `leading`, Titel (eine Zeile) und `meta` in einer Zeile, `meta` am Ende; schmaler bekommt der Titel bis zu zwei Zeilen und `meta` steht darunter. `description` ist eine gedämpfte Zeile unter dem Titel. `meta` nimmt Einträge einer `MetaRow`, keine Elemente; ein Eintrag, der nicht passt, bricht als Ganzes um, und `width` gibt ihm in der breiten Zeile eine feste Spalte, damit die Einträge aller Zeilen untereinander stehen; Einträge ohne `width`, etwa Schlagwörter, stehen dort vor allen Spalten, auch vor der Fälligkeit der Sammlung. Das Menü einer Zeile hält alle ihre Aktionen, die direkte zuerst; als Knopf steht die direkte Aktion nur in der breiten Zeile, die schmale zeigt das Menü allein.
- **Was die Rollen der Felder der Zeile geben** (`CollectionList`, `CollectionTiles`). Hat die Sammlung ein Feld mit `role: 'priority'`, führt jede Zeile ein `PriorityCheck` in der Stufe ihrer Option an, vor `leading`; eine Zeile ohne Stufe steht auf Stufe 4. Gefüllt ist er, solange das Feld mit `role: 'done'` Ja ist. Mit `rowForm` und einem für die Zeile `editable` Feld `done` ist er ein Kontrollkästchen, das das Feld über das Formular der Zeile setzt und speichert; sonst nur eine Markierung. Ein Feld mit `role: 'due'` steht als `DueLabel` am Anfang von `meta`, eines mit `role: 'context'` als Kachel in 22 px am Ende, beide in der breiten Zeile in festen Spalten über alle Zeilen; fehlt der Wert, bleibt die Spalte leer, ohne „—“. Eine erledigte Zeile streicht ihren Titel in der gedämpften Schriftfarbe durch, ohne die Zeile blasser zu machen (der Titel behält AA), ihr Datum ohne Druckfarbe. In einer Kachel steht der Kreis vorn im Kopf, Datum und Kachel in der Zeile von `meta`. Eine Sammlung ohne solche Felder zeigt nichts davon.
- **Anatomie der Karte** (`E-08`). `renderTile` gibt keine freie Karte zurück, sondern ihre Teile: `{title, leading?, meta?, body?, footer?}`. Die Karte legt sie in jedem Raster gleich aus und gibt jedem Teil Größe, Schrift und Abstand. Der Kopf trägt in seiner ersten Zeile Kästchen, `leading` als Quadrat von 40 px (Icon der Art, Avatar, Vorschaubild; ein Icon steht in 20 px, ein Bild füllt das Quadrat), `meta` als Einträge einer `MetaRow` (Art, Quelle, kurzes Datum; ein Eintrag, der nicht passt, bricht als Ganzes um) und am Ende die Zeilenaktionen; darunter steht der Titel über die ganze Breite der Karte, höchstens zwei Zeilen, als Überschrift eine Ebene unter der Gruppe (`h3`, gruppiert `h4`), und benennt den Verweis der Karte. Ohne `leading` und `meta` steht der Titel in der ersten Zeile. Unter dem Kopf folgt `body` (Text in `body-sm`, Teile mit Abstand untereinander), unten `footer` als gedämpfte Zeile über einer Linie; die Füße einer Rasterzeile stehen auf einer Höhe. So kann ein langes Datum oder ein Menü den Titel nicht mehr verdrängen. Im Fluss (`layout="flow"`) nimmt `renderTile` nur `{title, leading?, meta?}` und zeigt sie in einer Zeile.

```tsx
<CollectionTiles<Signal>
  rowActions={signalActions}
  renderTile={signal => ({
    leading: <MediaIcon kind={signal.kind} />,
    title: signal.title,
    meta: [{kind: 'badge', label: kindLabel(signal.kind)}, {kind: 'link', label: signal.source, href: signal.url, external: true}, {kind: 'value', field: dateField, row: signal}],
    body: <p className="line-clamp-2">{signal.summary}</p>,
    footer: <span>{signal.minutes} min</span>,
  })}
/>
```
- **Felder in der eigenen Zeile.** Mit `rowForm={{fields?, schema?, save: (row, change) => FormSaveResult}}` an `CollectionList`, `CollectionTiles` oder `RowList` bekommt jede gerenderte Zeile ein eigenes Formular, das je Feld speichert. Ein Eintrag `{kind: 'field'}` in `meta` oder ein `RecordField` in einem anderen Teil von `renderRow` oder `renderTile` zeigt den Wert dieser Zeile und bearbeitet, was die Definition `editable` nennt, ruhig wie auf der Datensatzseite; `save` bekommt die Zeile und die Änderung `{name, value, previous, values}` und antwortet wie jedes Speichern. Ein Fehler steht am Feld der Zeile. `fields` ist an den Inhalt-Bausteinen der Sammlung die Vorgabe der Sammlung, an `RowList` Pflicht. Tasten und Klicks im Feld gehören dem Feld: Die Zeile öffnet sich nicht und wird nicht gewählt. Das Formular entsteht mit der Zeile, eine virtualisierte Liste hält also nur Formulare für die sichtbaren Zeilen. Gemessen mit 1.000 Zeilen in jsdom: ohne Feld kostet `rowForm` rund 65 ms mehr (106 statt 41 ms), mit einem `RecordField` je Zeile rund ein Viertel mehr als dieselben Felder an einem gemeinsamen Formular (354 statt 285 ms); virtualisiert auf 480 px sind es 18 ms für die 20 sichtbaren Zeilen.

```tsx
<CollectionList<Objective>
  renderRow={objective => ({
    title: objective.title,
    meta: [{kind: 'field', name: 'progress'}, {kind: 'field', name: 'weight'}],
  })}
  rowForm={{save: (objective, {name, value}) => saveObjectiveField(objective.id, name, value)}}
/>
```
- **Tastatur.** Zeilenliste und Kartenraster haben einen Tab-Stopp. Pfeiltasten, Pos1 und Ende wechseln den Eintrag, Eingabe öffnet ihn, die Leertaste wählt ihn aus, mit Umschalt den Bereich. Auf einem Gruppenkopf klappt Eingabe die Gruppe ein und aus. Im Kartenraster führen links und rechts zum Nachbarn, hoch und runter in derselben Spalte; im Fluss hoch und runter zum Eintrag der Zeile darüber oder darunter, dessen Mitte am nächsten liegt.
- **Überschreiben.** `rowActions`, `onRowOpen` und `selectable` an einem Inhalt-Baustein gehen dem Kontext der Seite vor.
- **Gruppenkopf.** Vor der Beschriftung steht von selbst das Zeichen des Werts (`E-08`), in Tabelle, Zeilenliste und Kartenraster gleich: das Icon einer Option in ihrem Ton, sonst der Punkt ihres Tons, das Bild einer Person (sonst ihre Initialen) und das Bild eines Verweises, der eines hat; eine `RowListGroup` trägt es als `mark`. Ein Feld mit Rolle zeichnet seine Gruppen danach: ein Kontext mit seiner Kachel in 22 px, eine Priorität mit dem Punkt ihrer Stufe, ein Datum mit `role: 'due'` und `groupBy: 'due'` mit der Zeit, für die die Gruppe steht (Warnzeichen für Überfällig, Uhr für Heute, Kalender danach, nichts ohne Datum). Hat die Sammlung ein Feld mit `role: 'done'`, zählt der Kopf nur die offenen Zeilen seiner Gruppe, in Zeilenliste, Kartenraster und Tabelle. Die Köpfe von „Überfällig“ und „Heute“ stehen auf dem getönten Band ihrer Druckstufe, die Schrift in deren Farbe (`pressure` an der `RowListGroup`); die übrigen bleiben ruhig. Die Reihenfolge ist Überfällig, Heute, Diese Woche, Nächste Woche, Später, dann Ohne Datum (oder zuerst mit `noValueGroup: 'first'`). `groupLabel({field, key, rows, label})` rendert die Beschriftung einer Gruppe, mit demselben Kontext wie an `DataTable`; `label` ist die Standardbeschriftung, das Zeichen bleibt davor. `groupActions({field, key, rows, label})` liefert die Aktionen einer Gruppe; sie stehen am Ende des Gruppenkopfs im Menü, die erste mit `primary: true` als Knopf daneben.
- **Gruppen als Karten.** Gruppierte Zeilen (`CollectionList`, `RowList`) stehen je Gruppe auf einer eigenen Karte mit dem getönten Gruppenkopf, 16 px Abstand zur nächsten; ungruppiert teilen sich die Zeilen einen Rahmen. Abstand und Oberkante der Karte zählen zum Gruppenkopf, so rechnet eine virtualisierte Liste weiter exakt. Füllen die Karten eine `ListPage`, steht ihre Scrollleiste neben der Spalte, im Raum, den die Seite rechts daneben freihält; so schließen die Karten bündig mit der Werkzeugleiste ab.
- **Höhe.** `maxHeight="fill"` an `CollectionTable` und `CollectionList` nimmt die Höhe des Elternelements, das eine feste Höhe braucht, und scrollt darin. In einer `ListPage` mit `layout="fill"` ist das die Vorgabe; eine eigene `maxHeight` geht vor.
- **Spaltenbreiten und Seiten.** `CollectionTable` schreibt gezogene Spaltenbreiten in den Zustand der Sammlung (`state.columnSizes`), sie gehören damit zur Ansicht; `columnSizes` und `onColumnSizeChange` als Props gehen vor. Blättert die Sammlung im Client, zeigen Tabelle, Zeilenliste und Kartenraster eine Seite, Gruppenköpfe und Summenzeile die Zahlen der ganzen Liste.
- **`RowList`** ist die Zeilenliste ohne Sammlung: `rows`, `groups`, `selection` und die Zustände kommen als Props, dazu `groupLabel({key, rows, label})` mit dem `label` der Gruppe, `groupActions(group)` und `maxHeight` (auch `"fill"`). `CollectionList` verdrahtet sie.
- **Beschreibung und Zusammenfassung der Gruppe.** `groupDescription` und `groupSummary` gibt es an `DataTable`, `CollectionTable`, `RowList`, `CollectionList` und `CollectionTiles`, mit demselben Kontext wie `groupLabel` (an `RowList` `{key, rows}`). Die Beschreibung ist ein Satz hinter Beschriftung und Anzahl und beschreibt die Gruppe für Hilfstechnik; die Zusammenfassung ist passiver Inhalt vor den Summen und den Aktionen.
- **Gruppe an der Zeile und an der Karte.** `renderRow` und `renderTile` bekommen als Kontext `{selected, focused, group}`. `group` ist die Gruppe, in der der Eintrag steht (`key`, `label`, `rows`, `count`, `aggregates`), ohne Gruppierung `null`. Eine Anwendung kann die Karten einer Gruppe damit anders füllen, etwa nur mit Titel und Meta.
- **Kartenraster in Gruppen.** Jede Gruppe ist ein Abschnitt: Überschrift (`h3`), Anzahl, Beschreibung, Zusammenfassung, Summen und Aktionen über einer Linie, darunter das Raster.
- **Ton und Breite der Karten.** `tileTone(row)` gibt einer Karte einen Ton, gezeigt als schmale Leiste an ihrer Vorderkante wie `accentBar` an `KpiTile`; die Bedeutung trägt weiter der Inhalt der Karte. `groupTileWidth({field, key, rows, label})` gibt den Karten einer Gruppe eine eigene Mindestbreite, etwa breitere Karten und damit weniger Spalten für die Gruppe im Fokus; `undefined` lässt `minTileWidth` gelten.
- **Hervorgehobene Karte.** `tileEmphasis(row)` hebt eine Karte als Ganzes hervor, etwa ein Vorhaben im Fokus: eine in der Primärfarbe getönte Fläche wie eine Spalte mit `emphasis`, ohne Rahmen. Den Rahmen trägt die Auswahl, so bleiben beide auch zusammen unterscheidbar. Wie beim Ton trägt der Inhalt der Karte die Bedeutung; die Hervorhebung ist für Hilfstechnik nicht zu hören. Neben `tileTone` bleibt sie, wo eine Karte zusätzlich zu ihrem Status herausstehen soll.
- **Fluss.** `layout="flow"` an `CollectionTiles` stellt die Einträge nicht in Spalten, sondern umbrechend wie Wörter, je so breit wie ihr Inhalt, etwa als Wolke von Schlagwörtern; ein Eintrag zeigt `leading`, `title` und gedämpft `meta` in einer Zeile. `weight(row)` gibt jedem Eintrag ein Gewicht, etwa die Zahl der Verwendungen; die Schriftgröße steigt in fünf Stufen vom leichtesten bis zum schwersten Eintrag der Sammlung, ohne `weight` oder bei gleichem Gewicht stehen alle auf der zweiten Stufe. Die Größe ist nur Darstellung: Was sie bedeutet, gehört in den Inhalt, etwa die Zahl als Eintrag `{kind: 'count'}` in `meta` hinter dem Schlagwort. Alles andere gilt wie im Raster: Auswahl, Aktionen, Verweis (`rowHref`), Gruppen als Abschnitte, Laden, Leer und Fehler; `tileTone` steht im Fluss als Punkt vor dem Inhalt.
- **Gruppen ohne Zeilen.** `alwaysGroups` an `DataTable`, `CollectionTable`, `CollectionList` und `CollectionTiles` nennt Gruppen, die auch ohne Zeile stehen, als Schlüssel des Gruppierungsfelds; `true` steht für jede Gruppe, die das Feld ohne Zeilen bilden kann: die Optionen einer Auswahl, Ja und Nein, die `options` eines Verweises oder einer Person, die Gruppen von `due`. Nach Feld, etwa `{focus: ['true'], status: true}`, gelten die Schlüssel nur, solange nach diesem Feld gruppiert ist; ein Feld ohne Eintrag hat keine solche Gruppe. Eine fehlende Gruppe steht an ihrem Platz in der Reihenfolge des Felds, im Client-Betrieb wie im Server-Betrieb ohne `groups`, wo die Gruppen der Zeilen in ihrer Ankunftsreihenfolge stehen. Mit den `groups` einer Antwort gelten deren Gruppen mit diesen Schlüsseln als `always`, ein Schlüssel, den die Antwort nicht nennt, kommt zuletzt. `groupEmpty({field, key, rows, label})` gibt einer aufgeklappten Gruppe ohne Zeile einen Hinweis unter ihrem Kopf, etwa wie ein Eintrag dorthin kommt; an `RowList` mit dem Kontext `{key, rows, label}`. Der Hinweis erscheint nur bei einer Gruppe, die keine Zeile zählt, nicht bei einer, deren Zeilen auf einer anderen Seite stehen. Er nimmt keinen Fokus: Die Pfeiltasten gehen an ihm vorbei. In der Tabelle ist er eine Zeile über die ganze Breite, auf schmalen Bildschirmen ein Satz unter der Überschrift der Gruppe. Hat die Sammlung gar keine Zeile, steht wie bisher der Leerzustand der ganzen Liste.
- **Zeile in eine andere Gruppe verschieben.** Mit `onRowGroupChange` an `CollectionList` und `CollectionTiles` lässt sich ein Eintrag auf eine andere Gruppe ziehen; die Gruppe, über der er steht, ist umrandet und getönt, der gezogene Eintrag blasser. Ohne Maus führt „Verschieben nach“ im Zeilenmenü und im Kontextmenü zu denselben Gruppen; nach dem Verschieben über das Menü geht der Fokus mit dem Eintrag in seine neue Gruppe. Angeboten wird es, solange die Sammlung nach einem Feld gruppiert ist, das für die Zeile `editable` ist und dessen Gruppen Werte des Felds sind: Auswahl, Ja/Nein, Verweis und Person, Text, Zahl, ein Datum je Tag, die Gruppe ohne Wert als leerer Wert. Eine Woche, ein Monat, `due` und eine Mehrfachauswahl bieten es nicht an. `onRowGroupChange({row, field, value, from, to})` bekommt die Zeile, das Feld und den neuen Wert; die Anwendung speichert und gibt die geänderte Zeile in die Sammlung, die sie dann in der neuen Gruppe zeigt. Ein Promise markiert den Eintrag als beschäftigt (`aria-busy`), bis es sich erfüllt; einen Fehler meldet die Anwendung, wie bei `Action.run`. Eine Gruppe aus `alwaysGroups` ohne Zeile ist ebenfalls ein Ziel. Ziehen nutzt das Ziehen und Ablegen des Browsers ohne weitere Abhängigkeit. Der Typ der Änderung ist als `RowGroupChange` exportiert.
- **Einträge auf Ziele der Anwendung ziehen.** `rowDraggable` an `CollectionList`, `CollectionTiles` und `RowList` macht Einträge ziehbar, unabhängig von der Gruppierung: `true` jeden, eine Funktion je Zeile, etwa `row => !row.promoted`. Einträge, die ihre Gruppe wechseln können, bleiben ohnehin ziehbar; über einer Gruppe der Liste landet nur ein solcher. Das Ziehen trägt die Kennung der Zeile als `text/plain` und als `ROW_DRAG_TYPE` (`application/x-row-id`); an diesem Typ erkennt ein Ziel der Anwendung schon beim Darüberziehen, dass ein Eintrag kommt, wenn `getData` noch nichts liefert. `onRowDragStart({row, id, dataTransfer})` meldet den Beginn, etwa um die Ziele zu zeigen, auch in `overlay` von `ListPage`; über `dataTransfer` setzt die Anwendung eigene Daten oder ein Bild. `onRowDragEnd({row, id, dropped})` meldet das Ende, abgelegt oder abgebrochen, auch wenn der Eintrag beim Ablegen aus der Liste verschwindet. Ziehen ist eine Geste des Zeigers: Für Tastatur und Screenreader bietet die Anwendung dasselbe als Aktion des Eintrags an.
- **Nichts da oder nichts passt.** Die Inhalt-Bausteine unterscheiden beides selbst. `emptyAll` steht, solange die Sammlung keine Zeile hat, etwa mit einer Erklärung, woher Einträge kommen; `empty` ersetzt den Leerzustand, wenn Filter oder Suche alle Zeilen ausschließen, und ist sonst „Keine Treffer“ mit „Kein Eintrag passt zu den Filtern und der Suche.“ Ohne `emptyAll` steht `empty` in beiden Fällen, ohne beides der bisherige Leerzustand für eine leere Sammlung. Im Client-Betrieb zählt die Sammlung ihre Zeilen selbst (`unfilteredTotal`), im Server-Betrieb nennt die Anwendung sie mit `useCollection({unfilteredTotal})`; ohne diese Zahl gilt eine leere Antwort ohne Filter und Suche als „nichts da“, eine mit Filter oder Suche als „nichts passt“.

**`CollectionSection`** ist eine Sammlung innerhalb einer anderen Seite (`R-20`), etwa die Positionen an einem Auftrag: Überschrift (`title`, `description` als Zeile darunter, `headingLevel`), Aktionen (`actions`), ein Inhalt-Baustein als `children` oder einer je Ansichtsart als `content` wie an `ListPage`: Gezeigt wird der zur Ansichtsart der Sammlung, sonst der erste, und das Anzeige-Menü der Werkzeugleiste wechselt zwischen ihnen; `viewTypes` gibt ihnen dort Beschriftung und Icon. Mit `bulkActions(rows)` bietet der Inhalt die Auswahl an, und unter den Zeilen steht die Auswahlleiste, solange etwas gewählt ist (`R-11`), bei `framed` innerhalb der Karte; verschwindet sie mit dem Fokus darin, geht er an den aktiven Eintrag. Von den Aktionen stehen zwei als eigene Bedienelemente, mit `iconOnly` als Symbolknopf, mit `link` und `href` als Verweis, der Rest im Menü. `framed` setzt Kopf, Werkzeugleiste, Zeilen und Fuß in eine Karte wie die Abschnitte einer Datensatzseite; Zeilenliste und Tabelle geben ihren eigenen Rahmen auf und reichen bis an die Kanten der Karte, ein Kartenraster behält ihren Innenabstand. Sie hat eine eigene Sammlung (`collection`), keine Ansichtenleiste und keinen Einstieg. Eine Werkzeugleiste zeigt sie nur mit `toolbar`, also wenn gefiltert werden muss; der Fuß erscheint, sobald ein sichtbares Feld eine Summe hat und der Inhalt sie nicht selbst zeigt (`footer`): Unter einer Tabelle steht die Summenzeile der Tabelle, unter Zeilenliste und Kartenraster der Fuß. Sie ist der eine Ort für eine Werkzeugleiste außerhalb einer Listenseite. Die Aktionen bleiben oben rechts; in einem schmalen Abschnitt brechen nur Titel und Unterzeile um.

```tsx
'use client'

const fields = defineFields<Order>([
  {id: 'number', label: 'Nr.', type: 'text'},
  {id: 'title', label: 'Titel', type: 'text', primary: true},
  {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS},
  {id: 'due', label: 'Fällig', type: 'date'},
  {id: 'budget', label: 'Budget', type: 'currency', currency: 'EUR', aggregate: 'sum'},
])

const views: CollectionView[] = [
  {id: 'all', label: 'Alle', readonly: true, state: {}, pinnedFilters: ['status']},
  {id: 'open', label: 'Offen', readonly: true, state: {filters: [{field: 'status', operator: 'in', values: ['new', 'active']}]}},
]

export function OrdersPage({orders}: {orders: Order[]}) {
  const [userViews, setUserViews] = useLocalStorageViews('orders')
  const collection = useCollection({
    id: 'orders',
    fields,
    rows: orders,
    getRowId: order => order.id,
    views,
    userViews,
    onUserViewsChange: setUserViews,
    viewTypes: ['table', 'list'],
  })

  return (
    <ListPage
      title="Aufträge"
      actions={[{id: 'create', label: 'Neuer Auftrag', icon: AddIcon, href: '/orders/new'}]}
      linkComponent={Link}
      collection={collection}
      intro={<KpiTile label="Offen" value={12} filter={{field: 'status', value: 'active'}} />}
      viewTypes={[{key: 'table', label: 'Tabelle'}, {key: 'list', label: 'Liste'}]}
      rowActions={order => ({primary: openOrder(order), menu: [assign(order), archive(order)]})}
      bulkActions={selected => [assignAll(selected), archiveAll(selected)]}
      aside={<CollectionBreakdown field="status" />}
      asideTitle="Nach Status"
      content={{
        table: <CollectionTable pinned={['number', 'title']} />,
        list: <CollectionList renderRow={orderRow} />,
      }}
    />
  )
}
```

Auf einer Datensatzseite steht dieselbe Sammlungsmechanik als Abschnitt:

```tsx
<CollectionSection title="Positionen" collection={positions} actions={[addPosition]}>
  <CollectionTable onCellCommit={savePosition} />
</CollectionSection>
```

**Zonen der Liste einzeln.** `ListPage` setzt die Zonen zusammen; jede ist auch für sich nutzbar, innerhalb eines `CollectionProvider`. Keine Zone hält Filter, Sortierung, Gruppierung oder Ansicht selbst.

| Baustein | Props | Verhalten |
| --- | --- | --- |
| `ViewTabs` | keine | Ansichten als Tabs in zwei Segmentgruppen (`R-07`, `R-08`; `E-12`), erst die mitgelieferten, dann die eigenen mit Lesezeichen: Tabs ohne Bahn, der aktive halbfett mit einer Linie in der Primärfarbe am Fuß. Weicht der Zustand ab, trägt der aktive Tab einen Punkt; Verwerfen und Speichern stehen am Ende der `Toolbar`. Der aktive Tab einer eigenen Ansicht öffnet ein Menü mit „Umbenennen" und „Löschen", bei geändertem Zustand auch „Als neue Ansicht speichern…"; Löschen fragt vorher nach. Mit `onUserDefaultViewChange` an der Sammlung öffnet der aktive Tab jeder Ansicht das Menü, mit „Als Standard" als Schalter, angehakt und gesperrt an der Standardansicht. Tabs, die nicht passen, stehen unter „Mehr". |
| `FilterMenu` | `defaultOpen` | Knopf „Filter": Liste der filterbaren Felder (ab neun durchsuchbar), danach Operator und Wert-Editor nach Feldtyp, mit den Operatoren, Werten und der Höchstzahl, die das Feld erlaubt (`operators`, `filterValues`, `maxValues`). Unter den Feldern stehen die Grundbedingungen der aktiven Ansicht (`baseFilters`) zum Lesen. Auswahlfelder nehmen mehrere Werte (`R-05`). Ein Feld mit `dependsOn` ist gesperrt, bis das andere Feld einen Filter trägt; ändert sich dieser, entfällt der abhängige Filter (`R-04`). Kennt die Sammlung den Benutzer (`currentUser`), bietet der Editor eines Personenfelds als erste Wahl „Ich" und schreibt den Wert `@me`. Text schreibt der Editor einen Moment nach dem letzten Tastendruck und sofort bei Eingabe, wenn das Feld den Fokus verliert und wenn der Editor schließt; wer direkt nach dem Tippen schließt, behält den Filter. |
| `FilterControl` | `field` | Der Schnellfilter eines Feldes als Pill für einen angehefteten Filter (`pinnedFilters`, `R-03`), ohne Wahl des Operators; die Operatoren stehen im Filter-Menü. Ein Auswahl-, Personen- oder Verweisfeld mit `maxValues: 1` öffnet ein Menü: „Alle" zuerst, je Option ihr Icon, ein Haken am gewählten Wert; die Pill zeigt den gewählten Wert mit Icon, sonst die Beschriftung des Feldes. Ein Feld mit `role: 'context'` zeigt dort die Kachel des gewählten Kontexts bündig am Anfang der Pill, ohne Wahl ein neutrales Quadrat mit Raster; sein Menü führt jeden Kontext mit seiner Kachel in 22 px, „Alle“ mit dem Raster. Eine Priorität zeigt ihren Punkt; ein Wert ohne Zeilen dimmt sein Zeichen. Ein solches Feld mit mehreren Werten öffnet seine Werte mit Kästchen und, wo die Sammlung sie kennt (`filterCounts`), mit ihrer Zahl. Jedes andere Feld öffnet den Wert-Editor seines ersten Operators. Die Pill heißt nach dem Feld, solange sie nichts trägt, und nach Feld und Werten, sobald sie etwas trägt, nie nach dem Operator. Eine Bedingung, die der Schnellfilter nicht ausdrückt, etwa „ist keines von" oder zwei Bedingungen auf dem Feld, steht als Pill mit ihrer vollen Beschreibung und öffnet das Filter-Menü an diesem Feld. Pills, Chips und Schalter einer Leiste haben eine Höhe, einen Radius und eine Schrift. |
| `DisplayMenu` | `viewTypes`, `options`, `defaultOpen` | Icon-Knopf „Anzeige": Ansichtsart (ab zwei `viewTypes` der Sammlung), Gruppierung (nur dort, wo keine Seite sie über der Liste zeigt), Sortierung in bis zu zwei Ebenen, Spalten und eigene Optionen der Anwendung (`DisplayOption`, gespeichert über `setDisplay`). „Spalten" steht nur bei einer Ansichtsart mit Spalten: `columns` an `DisplayViewType`, Vorgabe `true` für `table`, sonst `false`. Ab zehn Feldern, die Spalte sein können, hat die Spaltenwahl eine Suche über die Beschriftungen („Spalten durchsuchen…"). Ist ein sichtbares Feld eine Dauer, bietet das Menü von selbst „Zeitformat" (Stunden:Minuten oder dezimal) und schreibt die Anzeige-Option `duration`, die Tabelle, Zeilenliste und Fuß lesen; eine Option der Anwendung mit dem Schlüssel `duration` ersetzt sie. |
| `Toolbar` | `actions`, `viewTypes`, `displayOptions`, `searchPlaceholder`, `search`, `filterMenu`, `maxActions` | Eine Karte (`E-12`) mit einer Zeile in fester Reihenfolge (`R-01`): angeheftete Filter und Filter-Menü (nur, solange ein filterbares Feld nicht angeheftet ist), Anzeige als Icon-Knopf, die Lupe der Suche, bei geänderter Ansicht „Änderungen verwerfen“ und „Speichern“ (in einer eigenen Ansicht speichert es in sie, in einer mitgelieferten fragt es nach dem Namen einer neuen), Aktionen; darunter ein Sekundärbereich. Die angehefteten Filter (`pinnedFilters` der Ansicht, sonst `defaults.pinnedFilters`) bleiben in einer Zeile, immer; was dort nicht passt, rückt von hinten in ein Menü „Weitere Filter" am Ende der Zeile, das sie in ihrer eigenen Form zeigt und zählt, wie viele Bedienelemente darin an sind (bündiger `Count`). Mit `quickFilterGroups` stehen die Filter in Gruppen nach Nähe: 5 px zwischen den Bedienelementen einer Gruppe, 16 px und eine Haarlinie zwischen Gruppen, keine sichtbare Beschriftung (der Name der Gruppe ist ihr zugänglicher Name; im Menü „Weitere Filter“ steht er als Überschrift). Eine Gruppe bricht nicht zwischen ihren Filtern um und rückt als Ganzes in „Weitere Filter“; ein Filter ohne Gruppe steht für sich, sobald andere gruppiert sind, sonst neben den anderen. Die empfohlene Reihenfolge der angehefteten Filter: Auswahl (Kontext, Bucket, Schlagwörter), Priorität, Fälligkeit, Umfangsschalter; die Leiste ordnet sie nicht um. Eine Priorität (`role: 'priority'`) steht als vier Chips mit Punkt und Zahl, das Wort als Tooltip und Name; die Chips einer Fälligkeit (`role: 'due'`) zeigen keine Zahl. Die Suche ist eine Lupe am Ende der Zeile; sie öffnet das Feld an ihrem Platz, das den Raum nimmt, den die anderen Gruppen lassen, mindestens 160 px, und offen bleibt, solange es den Fokus oder einen Begriff hat. `filterMenu={false}` lässt das Filter-Menü weg. Die gewählten Werte eines angehefteten Felds mit `input: 'tags'` stehen neben seiner Pill als entfernbare Schlagwörter in ihrer Farbe, höchstens drei, der Rest als „+n“; die Pill nennt nur das Feld. Der Sekundärbereich trägt die gesetzten Bedingungen, die kein angehefteter Filter zeigt (der Inhalt der `FilterRow`; eine `FilterRow` neben dieser Leiste zeigt nichts mehr), eine Sortierung, die von der der Ansicht abweicht, und „Alle entfernen“; er ist offen, solange er etwas trägt, und fährt auf und zu. Der Rand der Karte bleibt neutral; den gewählten Kontext zeigt seine Kachel in der Pill. Die Leiste richtet sich nach ihrer eigenen Breite, nicht nach dem Fenster, etwa neben einem offenen Detail: Passt die Zeile nicht, zeigen die Aktionsknöpfe zuerst nur ihr Icon (Name und Tooltip ist die Beschriftung), dann wandern sie von hinten ins Menü der Aktionen, zuletzt nimmt die Leiste die schmale Form an. Die Beschriftungen weichen auch, bevor ein angehefteter Filter in „Weitere Filter" rückt; erst wenn die Icons nicht reichen, rücken Filter. Für Filter wandert kein Knopf ins Menü, und Aktionen ohne Icon behalten ihre Beschriftung. Die Suche steht, solange die Suche der Sammlung in ein Feld schaut (`searchable`); `search={false}` lässt sie weg, etwa für einen Server, der nicht sucht, `search` zeigt sie auch ohne solches Feld. `ListPage` reicht `search` an die Leiste weiter. `showCount` zeigt die Zahl der Treffer vor der Suche. Unter `md` gilt immer die schmale Form: das Suchfeld und ein Knopf, der ein Blatt mit Filter und Anzeige öffnet (`R-26`), die Bedingungen im Sekundärbereich wie in der breiten Form; im HTML des Servers stehen beide Formen, und CSS zeigt die passende. |
| `FilterRow` | keine | Ein Chip je Bedingung in Worten, die nicht schon anderswo zu sehen ist; der Text öffnet den Editor, das Kreuz entfernt sie. Die `Toolbar` zeigt diesen Inhalt im Sekundärbereich ihrer Karte (ohne die Werte eines angehefteten Felds mit `input: 'tags'`, die neben seiner Pill stehen, und ohne Chip für die Suche, die sie in ihrem eigenen Feld zeigt); eine `FilterRow` neben einer solchen Leiste rendert nichts, damit keine Bedingung doppelt steht. Für sich, neben eigenen Bedienelementen der Anwendung, ist sie die Reihe von Chips darunter. Eine Bedingung auf einem Feld, dessen angehefteter Filter sichtbar in der Werkzeugleiste steht, wiederholt die Zeile nicht: die Pill zeigt sie, Chips zeigen sie, solange einer von ihnen gedrückt ist. Eine Bedingung, die die Chips nicht darstellen können (etwa ein eigener Zeitraum an einem Feld mit Datums-Chips), und eine, deren Filter hinter den Knopf des Filter-Menüs gerückt ist, bleibt in der Zeile. Dazu ein Chip für die Sortierung, wenn sie von der der Ansicht abweicht (sein Kreuz führt zur Sortierung der Ansicht zurück), einer für den Suchbegriff und „Alle entfernen". „Alle entfernen" arbeitet in zwei Schritten: Weichen Filter oder Suche von der aktiven Ansicht ab, führt der erste Klick zu den Filtern und der Suche der Ansicht zurück; stehen genau die der Ansicht da, entfernt der Klick auch diese. Bei einer Ansicht ohne eigene Filter ist es ein Schritt. Die Sortierung bleibt, sie hat ihr eigenes Kreuz. |
| `BulkActionBar` | `actions(rows)`, `returnFocus` | Erscheint bei Auswahl (`R-11`): Anzahl, Sammelaktionen, „Auswahl aufheben". Klebt am unteren Rand der Liste und sagt die Anzahl an. Verschwindet sie mit dem Fokus darin, nach „Auswahl aufheben" oder einer Aktion, die die Auswahl leert, bekommt `returnFocus()` den Fokus; die `ListPage` gibt ihn der aktiven Zeile, sonst dem Inhalt. |
| `ListFooter` | `totals`, `pageSize`, `showAggregates`, `showCount`, `durationDisplay` | Anzahl („12 von 60 Zeilen", wenn Filter sie verringern; `showCount={false}` lässt sie weg, ohne Summen und Blättern entfällt der Fuß dann ganz), die Summen der sichtbaren Felder mit `aggregate` über alle Seiten und Blättern, sobald die Sammlung eine Seitengröße hat. Zeigt der Inhalt die Summen selbst (Summenzeile der Tabelle), lässt der Fuß sie weg. Dauern folgen der Anzeige-Option `duration`. Im Server-Betrieb kommen Anzahl und Summen von `collection.total` und `totals`; `pageSize` gilt dort für eine Sammlung ohne eigene Seitengröße. Mit Cursor (`nextCursor` an der Sammlung) gibt es keine Seiten: „Weitere laden", solange ein Cursor folgt, und „Von vorn zeigen", wenn die Zeilen nach einem Cursor beginnen. |
| `ListAside`, `CollectionBreakdown` | `title`, `defaultOpen`, `open`, `onOpenChange`, `toggle`; `field`, `counts` | Einklappbare Seitenleiste (`R-21`); mit `toggle="narrow"` hat sie ihren eigenen Schalter nur unter `md` und nimmt ab `md` geschlossen keinen Platz ein, `open` und `onOpenChange` geben den Zustand dem, der den Schalter hält (in `ListPage` die Werkzeugleiste) und darin die Verteilung der Zeilen über die Werte eines Feldes; ein Klick auf einen Wert schaltet ihn im Filter um. Gezählt werden die Zeilen, die zur Suche und zu jedem Filter außer dem auf dem eigenen Feld passen (`collection.rowsIgnoringFilter`): Nach einem Klick bleiben alle Werte mit ihren Zahlen stehen, die gewählten sind markiert. Im Server-Betrieb liefert die Anwendung die Zahlen als `counts` je Filterwert, unter `''` die Zeilen ohne Wert. Ein Filterwert, der ein Kürzel ist, markiert den Wert, für den er steht: `@me` die Zeile des angemeldeten Benutzers (`currentUser`), ein Datums-Kürzel für einen einzelnen Tag (`@today`) diesen Tag. Ein Kürzel ist nie selbst eine Zeile der Auswertung. Ein Klick nimmt den ersten Operator, den das Feld erlaubt (`operators`) und der einen Wert nennt, etwa `all` an einer Mehrfachauswahl, die nur „enthält alle“ anbietet; erlaubt es keinen, ist kein Wert ein Schalter. `filterValues` und `maxValues` gelten wie an den Chips: Ein Wert außerhalb ist gesperrt, mit `1` ersetzt ein Wert den vorigen, mit mehr sind die übrigen gesperrt, sobald die Grenze erreicht ist. |
| `PressureChips` | `labels`, `counts`, `pressed`, `onPressedChange`, `extra`, `size`, `label` | Die Prioritäts-Chips der Filterleiste als gesteuerter Baustein: je Stufe der Druckskala ein Chip mit Punkt und Zahl, das Wort als Tooltip und zugänglicher Name, gedrückt in der Farbe der Stufe; `extra` fügt Einträge hinter den Stufen an, `size="compact"` ist die Stufe von 24 px für Kacheln. Hält keinen Zustand; Einzelheiten bei „Bausteine der Bildsprache“. |
| `FilterChips` | `field`, `counts`, `wrap`, `showLabel` | Ein angehefteter Filter als Reihe von Schalt-Chips mit `aria-pressed`, für ein Feld mit `filterAs: 'chips'`: je Option einer Auswahl, je Person oder Verweis, je Datums-Chip, bei Ja/Nein mit `filterAs: 'chips'` zwei Chips, die einander ausschließen: beschriftet mit `labels.true` und `labels.false` des Feldes, sonst mit „Ja“ und „Nein“ der Sprache (`filterOperators.true`/`false`), gruppiert unter der Beschriftung des Feldes als Name der Gruppe; sonst ein Schalter mit der Beschriftung des Feldes, mit `filterAs: 'icon'` nur mit seinem Icon. Jeder Chip zeigt das Icon seiner Option und hat die Form der Pills der Leiste; die Chips einer Priorität zeigen in der Leiste nur Punkt und Zahl, das Wort steht als Tooltip und Name, wo sie umbrechen (`wrap`) mit Wort. Die Chips einer Fälligkeit zeigen keine Zahl. Eine Bedingung `is false` der Ansicht zeigt den Nein-Chip gedrückt; jeder Chip hat seine eigene Zahl. Ein Chip schreibt eine gewöhnliche Bedingung (`in`, `is`, `between`, `lt`, `empty`); Zustand, Adresse, Filterzeile und Filter-Menü lesen sie wie jede andere. Die Chips einer Auswahl ergänzen sich, von den Datums-Chips und von Ja/Nein gilt einer. Zahlen zeigt ein Chip, wenn die Sammlung sie führt (`filterCounts`) oder `counts` sie setzt; die Zahl gehört zum zugänglichen Namen. Mit mehr als acht Werten, ohne Werte oder solange das Feld auf ein anderes wartet, steht stattdessen die Pill von `FilterControl`. `wrap` und `showLabel` sind die Form für schmale Plätze. Ein Klick schaltet genau diesen Chip um, und was danach gedrückt ist, ist der Filter des Feldes: Wird der letzte Chip ausgeschaltet, hat das Feld keine Bedingung mehr, auch wenn die aktive Ansicht eine setzt. Eine Ansicht, die nicht weiter werden darf, hält ihre Bedingung in `baseFilters`, die kein Chip berührt. Ein Chip, der eingeschaltet wird, nimmt „ist leer" und „ist nicht leer" vom selben Feld weg, weil beide zusammen keine Zeile zeigten. Die Chips von Personen und Verweisen stehen in der Reihenfolge der Sprache der Oberfläche. Die Chips halten sich an `filterValues` und `maxValues` des Feldes; mit `filterWhen: 'matches'` entfällt ein Chip ohne Zeilen, ein gedrückter bleibt. |

Die Texte der Operatoren („ist eines von", „zwischen") stehen als `filterOperators` im Sprachpaket; Filterzeile, Filter-Menü und angeheftete Filter lesen dieselben.

**Datum bis und ab einschließlich.** Datums-, Monats- und Zeitfelder kennen neben `lt` und `gt` die Operatoren `lte` („bis einschließlich") und `gte` („ab einschließlich"), im Filter-Editor, in der Filterzeile und in der Adresse (`?f.due=lte:@today`). Mit einem Zeitraum-Kürzel als Wert meint `lte` das Ende des Zeitraums und `gte` seinen Anfang; `lt` meint wie bisher die Tage vor seinem Anfang, `gt` die Tage nach seinem Ende. `lte @thisWeek` sind also alle Tage bis einschließlich Sonntag, `lt @thisWeek` alle Tage vor Montag. `resolveFilterTokens` löst genauso auf. Neu ist das Kürzel `@nextWeek`; `DateRangePicker` und der Filter-Editor bieten „Nächste Woche" an.

- **Zahlen an den Tabs.** `ViewTabs` zeigt als `Count` hinter jeder Ansicht die Zahl ihrer Zeilen, sobald die Sammlung sie führt (`viewCounts` an `useCollection`). Die Zahl gehört zum zugänglichen Namen des Tabs („Offen, 48 Zeilen") und steht auch im Menü „Mehr".
- **Angeheftete Filter als Chips.** `Toolbar` zeigt ein angeheftetes Feld mit `filterAs: 'chips'` als `FilterChips`, ein Ja/Nein-Feld als einen Schalter. Eine Reihe von Chips rückt als ein Eintrag in „Weitere Filter" und bricht dort um. Unter `md` stehen Chips und Schalter oben im Blatt, Chips mit Beschriftung und umbrechend.
- **Werkzeugleiste auf dem Handy.** Unter `sm` zeigt der Knopf für Filter und Anzeige nur Icon und Zähler; die Beschriftung bleibt sein zugänglicher Name und erscheint ab `sm`. Die Suche behält so bei 390 px ihre Breite.
- **Neuladen mit vorhandenen Zeilen.** Lädt eine Liste neu, während Zeilen da sind, bleiben die Zeilen in vollem Kontrast und bedienbar. Tabelle, Zeilenliste, Kartenraster und die Kartenliste auf schmalen Bildschirmen zeigen dann eine dünne laufende Linie in der Markenfarbe: in der Tabelle direkt unter der Kopfzeile, sonst am oberen Rand. Sie ist für Hilfstechnik ausgeblendet (`aria-busy` und die Statusmeldung sagen den Zustand an), verschiebt nichts und steht bei reduzierter Bewegung still. Das erste Laden behält seine Platzhalter.
- **Fester Rahmen der Listenfläche.** Keine Zone hängt von einer Einstellung ab: `ViewTabs` mit 12 px zwischen den Gruppen, `Toolbar` mit einer Zeile von 48 px, deren Bedienelemente von 26 px mittig stehen und mindestens 10 px Abstand zu jedem Rand haben, auch in den Zellen am Ende und im Sekundärbereich, `BulkActionBar` und `ListFooter` mit Knöpfen der Stufe `sm`, `ListAside` und die Abstände der `ListPage`.

**Auswahl im Server-Betrieb.** Mit `mode: 'server'` behält `useCollection` die Auswahl über Seiten hinweg; `selectedRows` enthält dann nur die geladenen Zeilen. `useUrlCollection` nimmt `viewTypes` wie `useCollection`, damit die Adresse die Ansichtsart weglässt, mit der die Sammlung öffnet.

## ESLint-Regeln für Apps

`@meimberg/ui/eslint` liefert die Regeln, die korrekte DS-Nutzung erzwingen — ohne Build-Step. Die Import- und Syntax-Regeln sind ESLint-Core-Regeln (`no-restricted-imports`, `no-restricted-syntax`); Regeln mit mehr Logik stecken im exportierten `plugin`. `recommended` registriert es unter dem Namen `meimberg`, die Regeln heißen daher `meimberg/<regel>`.

| Export | Inhalt |
| --- | --- |
| `restrictedImportPaths` | Einträge für `no-restricted-imports` → `paths`: `lucide-react` (→ `@meimberg/ui/icons` + `Icon`), `@radix-ui/react-dialog` (→ `FormDialog`, `ui/dialog`, `ui/alert-dialog`), `@meimberg/ui/ui/avatar` (→ `Avatar`), `@meimberg/ui/ui/calendar` und `react-day-picker` (→ `DatePicker`), `@meimberg/ui/ui/sonner` (→ `Toaster`/`toast` aus dem Root-Barrel). |
| `restrictedImportPatterns` | Einträge für `patterns`: pfadbasierte `KpiTile`-Importe (→ Root-Barrel), sonstige `@radix-ui/*` (→ `@meimberg/ui/ui/*`). |
| `restrictedSyntax` | Selektoren für `no-restricted-syntax`: rohes `<input>`/`<textarea>`/`<select>` (→ `TextField`, `Select`, `Combobox`), `<h1 className="heading-1">` (→ `Page`/`ListPage`), `max-w-[1440px]` (→ `Page`/`ListPage` bzw. `PageContainer`), Inline-Card-Frame `bg-card border rounded-lg shadow-card` (→ `Card`/`Dashlet`), `hover-lift` (→ `Card interactive`), `setTheme(...)` (→ `ThemeToggle`). |
| `recommended` (auch Default-Export) | Fertiges Flat-Config-Array für `**/*.{ts,tsx}` aus allen drei Listen; registriert das Plugin als `meimberg` und setzt `meimberg/no-raw-motion`, `meimberg/no-raw-tone-text`, `meimberg/no-raw-strength`, die vier Listen-Regeln, die zwei Zonen-Regeln und `meimberg/no-raw-number-format` auf `warn`. |
| `pageCompositionPaths` | Opt-in-Einträge für `paths`: `PageHeader` und `PageContainer` aus `@meimberg/ui` (per `importNames`) → `Page`/`ListPage`. |
| `pageComposition(files, {ignores?})` | Flat-Config-Array, das `pageCompositionPaths` plus die Basis-Listen für `files` setzt; nach `recommended` einhängen. |
| `meimberg/no-raw-motion` · `motionRules(files, {ignores?})` | Regel im Plugin `plugin`: meldet die Klassen `duration-<n>`, `duration-[…]`, `duration-(--x)`, `ease-linear`/`-in`/`-out`/`-in-out`, `ease-[…]`, `ease-(--x)` und `transition-all` (auch mit Varianten-Präfix und mit `!` davor oder danach). Geprüft werden nur Klassen-Kontexte: String- und Template-Literale in einem JSX-`className`/`class` und in den Argumenten von `cn`, `clsx`, `cva`, `twMerge` und `twJoin` (in beliebiger Tiefe, auch Objekt-Schlüssel und Array-Elemente). Literale an anderer Stelle (`{easing: 'ease-in-out'}`, `animationEasing="ease-out"`) bleiben unberührt und verweist auf die Bewegungsrollen `motion-feedback`, `motion-overlay`, `motion-panel`, `motion-layout`, `motion-move`. `recommended` setzt sie auf `warn`; `motionRules` setzt sie für `files` auf `error`. |
| `meimberg/no-raw-tone-text` · `colorRules(files, {ignores?})` | Meldet die Füllfarbe eines Tons als Textfarbe: `text-primary`, `text-success`, `text-warning`, `text-info`, `text-destructive` und `text-ai`, auch mit Varianten-Präfix, Deckkraft (`/80`) und `!`. Sie hält auf neutralen Flächen keine 4,5 zu 1; Schrift und Icons im Ton nutzen `text-<ton>-text`. Geprüft werden dieselben Klassen-Kontexte wie bei `no-raw-motion`; `text-<ton>-foreground` und `text-<ton>-text` bleiben unberührt. `eslint --fix` stellt um wie `meimberg-ui-codemod-colors`. `recommended` setzt sie auf `warn`, `colorRules` für `files` auf `error`. |
| `meimberg/no-raw-strength` · `colorRules(files, {ignores?})` | Meldet eine Stärke im Baustein: eine Deckkraft auf einer Farbklasse (`bg-primary/10`, `border-success/30`, `hover:bg-surface-hover/40`, `ring-ring/50`, `bg-black/80`) und einen eigenen Farbwert (`bg-[color-mix(…)]`, `border-[#e5e5e5]`, `shadow-[…hsl(…)]`), auch mit Varianten-Präfix und `!`. Stärken stehen nur in `tokens/roles.css`; ein Baustein nennt die Rolle (`state-tinted tint-*`, `state-soft`, `state-hover`, `callout`, `line-subtle`, `text-faint`, `scrim`, `ring-focus`). Geprüft werden die Klassen-Kontexte wie bei `no-raw-motion` und Zeichenketten, die nur aus Klassen bestehen und als Konstante, Objekt-Wert, Array-Element oder Zweig einer Bedingung stehen (`const ACTIVE = 'border-primary/30 bg-primary/10'`); in einer Testdatei zählen nur die Klassen-Kontexte. Brüche (`w-1/2`) und Schriftgrößen (`text-sm/6`) bleiben unberührt. `recommended` setzt sie auf `warn`, `colorRules` für `files` auf `error`. |
| `meimberg/no-off-scale` · `scaleRules(files, {ignores?})` | Meldet Werte außerhalb der Skalen der Gestaltungsrichtlinie (`docs/gestaltung.md`): Abstände zwischen den Stufen des 4-px-Rasters (`px-2.5`, `gap-5`, `py-7`, `-mt-3.5`, auch mit Varianten-Präfix), Tailwinds Schriftgrößen (`text-xs` bis `text-9xl`), freie Schriftgrößen (`text-[13px]`) und freie Radien (`rounded-[5px]`). Positionen, Höhen und freie Abstände (`px-[var(--x)]`) bleiben unberührt, ebenso Zeichenketten unter `id`, `key`, `value`, `label` und `name` und Testdateien. Geprüft werden dieselben Klassen-Kontexte wie bei `no-raw-strength`. Nicht in `recommended`; `scaleRules` setzt sie für `files` auf `error`. |
| `meimberg/no-free-list-slots` | Meldet die freien Slots der v3-Liste, die es in v4 nicht mehr gibt: an `ListPage` die Props `filters`, `view`, `search`, `filterActions`, `filterBelow`, `filterTint`, an `FilterBar` die Props `filters`, `view`, `search`, `actions`, `below`, `tint`. Dazu jeden Import von `FilterBar`, einen Spread, dessen Schlüssel die Datei zeigt (Objekt-Literal, Konstante, typisierter Parameter, Ergebnis einer Funktion derselben Datei), und Typen, die diese Props benennen: den Zugriff auf `ListPageProps` mit einem Slot-Namen und `Pick` über `ListPageProps`. Die Meldung nennt den Ersatz: Felder und eine Sammlung (`useCollection`, `ListPage collection`). |
| `meimberg/intro-is-passive` | Meldet im `intro` von `ListPage` jedes Element mit einer Prop, die mit `on` und einem Großbuchstaben beginnt (`onClick`, `onChange`, `onSelect`). Der Einstieg hält keinen eigenen Zustand: Eine Kachel filtert über `KpiTile filter`, Schnellzugriffe sind Ansichten, Gruppierung und Sortierung stehen im Anzeige-Menü (`R-06`, `R-08`, `R-09`). Die Regel folgt Fragmenten, Bedingungen, Schleifen und Variablen derselben Datei. |
| `meimberg/collection-needs-list` | Meldet `DataTable`, `CollectionTable`, `CollectionList`, `CollectionTiles` und `RowList` in einer Datei, die `Page` rendert und kein `ListPage`, sofern sie nicht in einer `CollectionSection` stehen (`R-02`, `R-20`). |
| `meimberg/toolbar-only-in-list` | Meldet `Toolbar`, `FilterMenu`, `FilterControl`, `DisplayMenu`, `ViewTabs` und `FilterRow` im Code der Anwendung. Diese Zonen rendert das Listen-Template; in einer Seite bringt `CollectionSection toolbar` die Werkzeugleiste (`R-01`, `R-02`). |
| `meimberg/no-raw-number-format` | Meldet in `.tsx`- und `.jsx`-Dateien Aufrufe von `.toFixed()` sowie `Intl.NumberFormat` mit und ohne `new`, und verweist auf `formatNumber`, `formatCurrency`, `formatPercent`, `formatDuration` (`R-14`). `toLocaleString` meldet sie nicht, weil sich eine Zahl ohne Typinformation nicht von einem Datum unterscheiden lässt. |
| `listRules(files, {ignores?, sources?})` | Flat-Config-Array, das die vier Listen-Regeln und `meimberg/no-raw-number-format` für `files` auf `error` setzt. `sources` nennt als reguläre Ausdrücke, welche Import-Pfade als Bibliothek gelten; Standard ist `^@meimberg/ui$`. |
| `meimberg/no-own-buttons-in-zones` | Meldet eigene Knöpfe und Menüs (`button`, `Button`, `IconButton`, `ActionButton`, `ActionMenu`) in den Zonen, deren Aktionen Daten sind (`E-08`): in `renderTile` von `CollectionTiles` und `renderRow` von `CollectionList` und `RowList` (→ `rowActions`), in `title`, `description` und `leading` von `Page`, `PageHeader`, `ListPage`, `ListDetailPage` und `RecordPage` (→ `actions`), dazu in `identifier` von `RecordPage` (→ `actions`), in denselben drei Props von `FormPage` (→ `footerActions`), in `title` und `description` von `CollectionSection` (→ `actions`), in `title`, `headerEnd` und `caption` von `FormDialog` (→ `headerActions`), in `title` und `identifier` von `DetailPanel` (→ `actions`), in `title` und `subtitle` von `SectionCardHeader` (→ `actions`) und in `groupLabel`, `groupSummary` und `groupDescription` der Listen und Tabellen (→ `groupActions`). Die Regel folgt Funktionen und Konstanten derselben Datei, die eine solche Prop nennt. |
| `meimberg/no-badge-beside-chip-fields` | Meldet `Badge` und `Chip`, die als Geschwister neben `RecordFields layout="chips"` stehen. Eine nur lesbare Angabe in der Chip-Reihe eines Datensatzes ist ein Feld der Reihe: Ein Eintrag mit `readOnly` liest als Chip derselben Familie, in derselben Höhe und Form, ein Wert, der nicht gespeichert wird, ist ein Feld mit `value: row => …` (`E-08`). |
| `zoneRules(files, {ignores?, sources?})` | Flat-Config-Array, das `meimberg/no-own-buttons-in-zones` und `meimberg/no-badge-beside-chip-fields` für `files` auf `error` setzt; `sources` wie bei `listRules`. |

Einfache App (Parser kommt aus `eslint-config-next`), vollständig in `examples/next-starter/eslint.config.mjs`:

```js
import {recommended as meimbergUi} from '@meimberg/ui/eslint'

export default defineConfig([...nextVitals, ...nextTs, ...meimbergUi])
```

**Eigene Restriktionen:** Flat Config merged Rule-Optionen nicht — ein späterer Block, der `no-restricted-imports` oder `no-restricted-syntax` für dieselben Dateien setzt, ersetzt die frühere Einstellung. Apps mit eigenen Listen nutzen deshalb nicht `recommended`, sondern spreaden die Bausteine in **jeden** Block, der diese Regeln setzt:

```js
'no-restricted-imports': ['error', {
  paths: [...restrictedImportPaths, ...appPaths],
  patterns: [...restrictedImportPatterns, ...appPatterns],
}],
'no-restricted-syntax': ['error', ...restrictedSyntax, ...appSelectors],
```

**Icons aus Server-Komponenten (opt-in):** `icon` nimmt Komponenten-Referenzen (`icon={Inbox}`). Eine Server-Komponente kann eine Funktion nicht an eine Client-Komponente übergeben — Next.js bricht dann erst zur Laufzeit ab, Build und Typecheck merken nichts. `serverComponentRules(files)` aktiviert die Regel `meimberg/no-server-icon-props`: Sie meldet solche Übergaben in Dateien ohne `'use client'`. Abhilfe ist eine kleine Client-Komponente für das betroffene Stück, oder `'use client'`, wenn die Datei ohnehin nur aus Client-Code importiert wird. Das Plugin selbst ist als `plugin` exportiert (eigene Regel-Namen, kollidiert nicht mit `no-restricted-syntax`-Listen der App).

```js
export default defineConfig([
  ...nextVitals, ...nextTs, ...meimbergUi,
  ...serverComponentRules(['app/**/*.tsx'], {ignores: ['app/**/*.test.tsx']}),
])
```

**Listen-Regeln:** `recommended` setzt die vier Listen-Regeln und `meimberg/no-raw-number-format` auf `warn`. `listRules(files)` setzt sie für den Code der Anwendung auf `error`:

```js
export default defineConfig([
  ...nextVitals, ...nextTs, ...meimbergUi,
  ...listRules(['src/**/*.{ts,tsx}'], {ignores: ['src/**/*.test.tsx']}),
])
```

**Zonen-Regeln:** Leisten, Zeilen, Karten und Köpfe bestimmen die Form ihrer Einträge (`E-08`). Was die Typen nicht schon verhindern, weil eine Zone nur noch `Action[]` nimmt, melden die zwei Zonen-Regeln: eigene Knöpfe in Zeile, Karte und passiven Teilen eines Kopfs, rohe Badges neben der Chip-Reihe. `recommended` setzt sie auf `warn`, `zoneRules(files)` auf `error`:

```js
export default defineConfig([
  ...nextVitals, ...nextTs, ...meimbergUi,
  ...listRules(['src/**/*.{ts,tsx}'], {ignores: ['src/**/*.test.tsx']}),
  ...zoneRules(['src/**/*.{ts,tsx}'], {ignores: ['src/**/*.test.tsx']}),
])
```

Die Regeln erkennen einen Baustein daran, dass sein Name aus `@meimberg/ui` importiert ist; umbenannte Importe und `import * as` werden verfolgt. Die Typ-Fälle von `no-free-list-slots` brauchen den TypeScript-Parser.

**Was die Listen- und Zonen-Regeln nicht sehen.** Jede Regel liest eine Datei und nie den Datenfluss zwischen Dateien.

- `no-free-list-slots` sieht keinen Spread, dessen Schlüssel aus einer anderen Datei kommen, etwa `{...filterSlots(…)}` mit importiertem Helfer. Gemeldet wird dann nur der Rückgabetyp in der Datei des Helfers, sofern er `ListPageProps` benennt. Eine eigene Hülle um `ListPage` und Typen über `Omit`, `keyof` oder einen Alias von `ListPageProps` sieht sie nicht.
- `intro-is-passive` meldet die Verwendung, nicht die Datei des Bausteins. Eine Hülle ohne Props (`<TodoIntro />`), Handler als Spread, Handler ohne `on` im Namen und ein `intro` aus einem Funktionsaufruf oder einer anderen Datei sieht sie nicht. Umgekehrt meldet sie jeden Handler, auch einen, der keinen Zustand der Liste berührt.
- `collection-needs-list` sieht eine Tabelle nicht, die in einer anderen Datei steht als `Page`, und keine Liste aus eigenen Bausteinen der Anwendung. Sie prüft die Schachtelung im Quelltext: Eine Tabelle, die über eine Variable in eine `CollectionSection` gelangt, meldet sie trotzdem.
- `toolbar-only-in-list` sieht keine von Hand gebaute Filterzeile: Ein `div` mit eigener Hülle und `Select` in der Feld-Variante oder als Pill bleibt ungemeldet und fällt erst im Review auf. `Select variant="pill"` ist als Feld erlaubt, das in Dialogen und im Kopf eines Datensatzes einen Wert bearbeitet. Einen Baustein, der über eine Variable umbenannt ist (`const Bar = Toolbar`), sieht die Regel nicht.
- `no-raw-number-format` meldet jedes `.toFixed()`, auch für Koordinaten oder Dateigrößen, und prüft keine `.ts`-Dateien. `toLocaleString`, `toPrecision` und Rundung mit `Math.round` sieht sie nicht.
- `no-own-buttons-in-zones` kennt nur die Knöpfe der Bibliothek und `button`. Einen eigenen Knopf-Baustein der Anwendung, ein Element mit `onClick`, einen Renderer aus einer anderen Datei und eine Karte, die einen eigenen Baustein rendert (`title: <SignalTitle />`), sieht sie nicht; gemeldet wird nur, was in der Datei der Verwendung steht.
- `no-badge-beside-chip-fields` sieht nur direkte Geschwister im selben Element oder Fragment. Ein `Badge` in einer eigenen Hülle neben der Chip-Reihe oder eine Chip-Reihe aus einer anderen Datei sieht sie nicht.

**Seiten-Komposition (opt-in):** Die Regel gilt nur für die Routen-/Seiten-Dateien der App und ist deshalb nicht in `recommended` — welche Dateien Seiten sind, hängt vom Datei-Layout ab (Next: `app/**`). Komponenten, die bewusst einen `PageHeader` in einem bestehenden Container rendern (Hero-Header), liegen außerhalb der `files` oder stehen in `ignores`:

```js
export default defineConfig([
  ...nextVitals, ...nextTs, ...meimbergUi,
  ...pageComposition(['app/**/*.tsx'], {ignores: ['app/**/_components/*Hero*.tsx']}),
])
```

Apps mit eigenen Listen spreaden `pageCompositionPaths` in den `paths` ihres Seiten-Blocks: `paths: [...restrictedImportPaths, ...pageCompositionPaths, ...appPaths]`.

**Ausnahmen:** nur inline mit Begründung, z. B. `// eslint-disable-next-line no-restricted-syntax -- native file input, kein DS-Pendant`. Keine Datei-Whitelists für DS-Regeln in der App (einzige Ausnahme: `ignores` von `pageComposition` für Hero-Header); fehlt dem DS etwas, gehört die Erweiterung ins DS.

## Komponenten-Inventar

Source of Truth pro Komponente ist **Storybook** — veröffentlicht unter https://meimberg-io.github.io/io.meimberg.ui/ (Stand des letzten Release-Tags) und unter https://meimberg-io.github.io/io.meimberg.ui/next/ (Stand `main`), lokal mit `make storybook` (http://localhost:6007) — Varianten, States, Props live. Foundations (Colors/Spacing/Typography/Radius/Responsive) dokumentieren `@meimberg/ui/tokens` app-agnostisch. Alle Entwicklungs-Befehle (Checks, Changeset, Release): `make help`.

## Bekannte offene Punkte

- `Select.TriggerIcon` gibt seinen Kindern die Pixelgröße nicht weiter; ein Kind mit numerischer Größe muss die Tabelle der Größen selbst kennen.
- `EditableInlineHeading.size` nutzt die Typografie-Skala und nicht die Größenskala der Controls.
- `sonner` lässt sich in einer Anwendung noch direkt importieren; die Lint-Regel sperrt nur `@meimberg/ui/ui/sonner`.

## Vendor-Kuration (`ui/`)

`ui/` enthält nur die **real genutzten** shadcn-/Radix-Primitives. Wird ein weiteres gebraucht, aus Upstream nach `src/ui/` kopieren und an die Tokens anpassen — die `./ui/*`-Export-Map nimmt es automatisch auf.

### Vendor-Änderungen

Abweichungen von Upstream, damit Updates aus shadcn nachvollziehbar bleiben:

- Alle Primitives: Typografie-Rollen (`body`/`body-sm`/`caption`) statt Tailwind-Textgrößen, Tap-Target `pointer-coarse:min-h-tap`, Close-/Aktions-Icons aus `particles/icons`, Screenreader-Texte über `useLabels`.
- Alle Primitives: Zeiten und Kurven über die Bewegungsrollen (`motion-overlay`, `motion-panel`, `motion-layout`, `motion-move`) statt `duration-*`/`ease-*`/`transition-all`.
- `card`: `interactive` (Hover-Schleier `hover-card` + Pointer).
- `alert-dialog`: `AlertDialogAction` nimmt `variant`/`tone`/`size` des Buttons.
- `dialog`: Bottom-Sheet auf Mobile (`disableMobileSheet` schaltet es ab).
- `popover`: exportiert `PopoverAnchor`.
- `slider`: `tone`; Name (`aria-label`, `aria-labelledby`), Beschreibung, `aria-invalid` und `id` stehen am Griff mit der Rolle `slider` statt an der Wurzel, die keine Rolle hat; `getValueText` setzt `aria-valuetext`; je Wert ein Griff.
- `sidebar`: Trigger als `IconButton`. `SidebarProvider keyboardShortcut={false}` lässt den eigenen Listener für Cmd+B weg; `AppShell` meldet die Taste stattdessen in der Ablage der Kürzel an, damit sie beim Tippen nicht gilt.

## Provider-Contract

Details siehe `src/providers.tsx`. Kurz: `UiProviders` = next-themes `ThemeProvider` + Radix `TooltipProvider` + Sprach-Context (`UiI18nProvider`); den `Toaster` setzt die App hinein, alles andere (QueryClient, Auth) mountet sie selbst.
