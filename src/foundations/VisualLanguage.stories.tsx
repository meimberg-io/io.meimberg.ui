// Tokens/Bildsprache — the visual language of @meimberg/ui: which meaning each
// means carries. The shape grammar, the pressure scale that priority and due
// date share, the channels by dimension and the context tints, drawn with the
// building blocks that carry them. The page speaks German, as the design board
// it comes from.

import type {Meta, StoryObj} from '@storybook/react-vite'
import type {ReactNode} from 'react'
import {Avatar} from '../atoms/Avatar'
import {DueLabel} from '../atoms/DueLabel'
import {PriorityCheck} from '../atoms/PriorityCheck'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {PressureDot} from '../internal/role-value'
import {CONTEXT_TINTS, PRESSURES, type ContextTint, type Pressure} from '../lib/visual-language'
import {ContextTile} from '../particles/ContextTile'
import {EventMarker} from '../particles/EventMarker'
import {CalendarDays, Droplet, FileText, Flag, Layers, Mail, Radio, Sprout, Ticket} from '../particles/icons'
import type {IconComponent} from '../lib/variants'

const meta = {
  title: '01 Tokens/Bildsprache',
  parameters: {layout: 'padded'},
} satisfies Meta

export default meta

type Story = StoryObj

// The day the page counts as today: Sunday, 29 November 2026.
const TODAY = new Date(2026, 10, 29)

const PRESSURE_WORD: Record<Pressure, string> = {1: 'jetzt', 2: 'bald', 3: 'demnächst', 4: 'geplant', 5: 'irgendwann'}

const TINT_NAME: Record<ContextTint, string> = {
  teal: 'Petrol',
  sky: 'Himmel',
  indigo: 'Indigo',
  violet: 'Violett',
  plum: 'Pflaume',
  green: 'Grün',
  slate: 'Schiefer',
  olive: 'Oliv',
  sand: 'Sand',
}

const CONTEXTS: {tint: ContextTint; label: string; initials: string}[] = [
  {tint: 'teal', label: 'Agentur', initials: 'AG'},
  {tint: 'indigo', label: 'Beratung', initials: 'BE'},
  {tint: 'green', label: 'Kunde Nord', initials: 'KN'},
  {tint: 'violet', label: 'Verein', initials: 'VE'},
  {tint: 'plum', label: 'Privat', initials: 'PR'},
]

function Panel({children, className}: {children: ReactNode; className?: string}) {
  return <div className={`rounded-lg border border-border bg-card shadow-card ${className ?? ''}`}>{children}</div>
}

function Block({id, title, lead, rule, children}: {id: string; title: string; lead: string; rule: string; children: ReactNode}) {
  return (
    <section aria-labelledby={id} className="grid gap-5 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:gap-10">
      <div className="flex flex-col gap-2.5">
        <h2 id={id} className="heading-2">
          {title}
        </h2>
        <p className="body-sm text-muted-foreground">{lead}</p>
        <p className="border-l-2 border-primary pl-2.5 body-sm">{rule}</p>
      </div>
      {children}
    </section>
  )
}

function Glyph({icon: Icon}: {icon: IconComponent}) {
  return (
    <span className="inline-flex size-5.5 shrink-0 items-center justify-center rounded-md bg-surface-2 text-foreground">
      <Icon aria-hidden className="size-3.5" />
    </span>
  )
}

function Scale({children}: {children: ReactNode}) {
  return <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">{children}</div>
}

function Entry({children}: {children: ReactNode}) {
  return <span className="inline-flex items-center gap-1.5">{children}</span>
}

function ShapeGrammar() {
  const cells: {title: string; text: string; demo: ReactNode}[] = [
    {
      title: 'Kreis',
      text: 'Etwas Lebendiges oder Abzuhakendes: eine Person, eine Aufgabe, ein Status.',
      demo: (
        <>
          <PriorityCheck pressure={2} state="open" label="Beispiel: offene Aufgabe" />
          <Avatar initials="AL" colorSeed="p-2" label="Ana Lopez" size="sm" shape="circle" />
        </>
      ),
    },
    {
      title: 'Quadrat',
      text: 'Ein Ort, zu dem etwas gehört: Kontext, Bereich, Projekt.',
      demo: (
        <>
          <ContextTile tint="teal" label="Agentur" initials="AG" size={28} />
          <ContextTile tint="indigo" label="Beratung" initials="BE" />
        </>
      ),
    },
    {
      title: 'Zeichen',
      text: 'Die Art eines Dings oder seine Herkunft: Signal, Keim, Mail, Ticket. Einfarbig auf leiser Fläche.',
      demo: (
        <>
          <Glyph icon={Radio} />
          <Glyph icon={Sprout} />
          <Glyph icon={Mail} />
        </>
      ),
    },
    {
      title: 'Uhr',
      text: 'Alles, was mit Zeit zu tun hat. Die Farbe der Zeitangabe zeigt den Druck.',
      demo: <DueLabel date="2026-11-27" today={TODAY} />,
    },
  ]
  return (
    <Block
      id="h-grammar"
      title="Formgrammatik"
      lead="Bevor Farbe ins Spiel kommt, sagt die Form, womit man es zu tun hat. Das Auge sortiert Formen schneller als Text."
      rule="Eine Form hat eine Bedeutung. Ein Kreis ist nie ein Kontext, ein Quadrat nie eine Person."
    >
      <Panel className="grid divide-y divide-border sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
        {cells.map(cell => (
          <div key={cell.title} className="flex flex-col gap-3 p-5">
            <div className="flex h-11 items-center gap-2">{cell.demo}</div>
            <b className="body-sm font-semibold">{cell.title}</b>
            <p className="caption text-muted-foreground">{cell.text}</p>
          </div>
        ))}
      </Panel>
    </Block>
  )
}

function PressureScale() {
  return (
    <Block
      id="h-pressure"
      title="Druckskala"
      lead="Eine Skala aus vier Farben für den Handlungsdruck. Priorität und Fälligkeit nutzen sie beide."
      rule="Rot und Amber bedeuten immer Handlungsdruck, nie etwas anderes. Deshalb teilen Priorität und Fälligkeit dieselbe Skala, und Kontexte bekommen nie Rot oder Amber."
    >
      <Panel className="overflow-x-auto">
        <table className="w-full border-collapse body-sm">
          <thead>
            <tr className="caption font-semibold text-muted-foreground">
              <th className="border-b border-border px-4 py-3 text-left">Stufe</th>
              <th className="border-b border-border px-4 py-3 text-left">Fläche</th>
              <th className="border-b border-border px-4 py-3 text-left">Text</th>
              <th className="border-b border-border px-4 py-3 text-left">Band</th>
            </tr>
          </thead>
          <tbody>
            {PRESSURES.map(pressure => (
              <tr key={pressure} className="border-b border-border last:border-b-0">
                <td className="px-4 py-3">
                  <Entry>
                    <PressureDot pressure={pressure} />
                    {pressure} {PRESSURE_WORD[pressure]}
                  </Entry>
                </td>
                <td className="px-4 py-3 font-mono caption">--pressure-{pressure}</td>
                <td className="px-4 py-3 font-mono caption" style={{color: `var(--pressure-${pressure}-text)`}}>
                  --pressure-{pressure}-text
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex rounded-md px-2 py-0.5 font-mono caption" style={{background: `var(--pressure-${pressure}-soft)`, color: `var(--pressure-${pressure}-text)`}}>
                    --pressure-{pressure}-soft
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </Block>
  )
}

function Channels() {
  const rows: {dimension: string; scale: ReactNode; note: string; never: string}[] = [
    {
      dimension: 'Handlungsdruck',
      scale: PRESSURES.map(pressure => (
        <Entry key={pressure}>
          <PressureDot pressure={pressure} />
          {PRESSURE_WORD[pressure]}
        </Entry>
      )),
      note: 'Eine Skala aus fünf Farben. Priorität und Fälligkeit nutzen sie beide.',
      never: 'Rot, Orange und Gelb nie für Kontexte, Objektarten oder Schmuck.',
    },
    {
      dimension: 'Priorität',
      scale: (['Dringend', 'Hoch', 'Mittel', 'Normal', 'Niedrig'] as const).map((word, index) => (
        <Entry key={word}>
          <PriorityCheck pressure={PRESSURES[index]!} state="open" label={word} />
          {word}
        </Entry>
      )),
      note: 'Steckt im Abhakkreis. Benannt mit Worten, nie „P1“.',
      never: 'Nie als Text „P2 10“, nie als eigene Pille neben dem Kreis.',
    },
    {
      dimension: 'Fälligkeit',
      scale: ['2026-11-27', '2026-11-29', '2026-11-30', '2026-12-11'].map(date => <DueLabel key={date} date={date} today={TODAY} />),
      note: 'Uhr und Farbe der Angabe. Ohne Datum steht nichts.',
      never: 'Kein „—“ als Platzhalter, keine Datumsangabe ohne Uhr.',
    },
    {
      dimension: 'Status',
      scale: (
        [
          ['open', 'offen'],
          ['progress', 'in Arbeit'],
          ['waiting', 'wartet'],
          ['done', 'erledigt'],
        ] as const
      ).map(([state, word]) => (
        <Entry key={state}>
          <PriorityCheck pressure={state === 'waiting' ? 5 : 4} state={state} label={word} />
          {word}
        </Entry>
      )),
      note: 'Die Füllung des Kreises. Der übliche Status wird nicht gezeigt.',
      never: 'Keine Status-Pille auf jeder Zeile, wenn fast alle offen sind.',
    },
    {
      dimension: 'Kontext',
      scale: CONTEXTS.map(context => (
        <Entry key={context.label}>
          <ContextTile tint={context.tint} label={context.label} initials={context.initials} decorative />
          {context.label}
        </Entry>
      )),
      note: 'Farbige Kachel mit Kürzel. Die Farbe gehört dem Kontext und nur ihm.',
      never: 'Nie als kleines Icon im Kreis, nie in Rot oder Amber.',
    },
    {
      dimension: 'Objektart',
      scale: (
        [
          [Radio, 'Signal'],
          [Droplet, 'Keim'],
          [Sprout, 'Spross'],
          [Layers, 'Cluster'],
          [Flag, 'Mission'],
        ] as const
      ).map(([icon, word]) => (
        <Entry key={word}>
          <Glyph icon={icon} />
          {word}
        </Entry>
      )),
      note: 'Zeichen, einfarbig. Die Farbe der Stufe nur in ihrer eigenen Ansicht.',
      never: 'Nie farbig neben Priorität oder Fälligkeit.',
    },
    {
      dimension: 'Herkunft',
      scale: (
        [
          [Mail, 'Mail'],
          [Ticket, 'Tickets'],
          [CalendarDays, 'Kalender'],
          [FileText, 'Notiz'],
        ] as const
      ).map(([Icon, word]) => (
        <Entry key={word}>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Icon aria-hidden className="size-3.5" />
            {word}
          </span>
        </Entry>
      )),
      note: 'Zeichen und Name, gedämpft, immer an derselben Stelle der Zeile.',
      never: 'Fehlt, wenn alle Einträge dieselbe Herkunft haben.',
    },
    {
      dimension: 'Person',
      scale: (
        <>
          <EventMarker person={{id: 'p-1', label: 'Ben Okafor'}} label="Ben Okafor" />
          <EventMarker person={{id: 'p-2', label: 'Ana Lopez'}} label="Ana Lopez" />
          <EventMarker icon={Mail} label="Mail" />
        </>
      ),
      note: 'Kreis mit Initialen in 24. Das System ist ein Kreis gleicher Größe mit dem Zeichen seiner Herkunft.',
      never: 'Nie ein einzelner Buchstabe für das System.',
    },
  ]
  return (
    <Block
      id="h-channels"
      title="Bedeutungskanäle"
      lead="Jede Dimension, nach der man eine Liste liest, bekommt genau ein visuelles Mittel, überall gleich. Wer es einmal gelernt hat, liest es auf jeder Seite."
      rule="Ein Feld sagt, was es bedeutet (role: priority, due, context, done); die Bibliothek leitet das Aussehen überall daraus ab."
    >
      <Panel className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse body-sm">
          <thead>
            <tr className="caption font-semibold text-muted-foreground">
              <th className="border-b border-border px-4 py-3 text-left">Dimension</th>
              <th className="border-b border-border px-4 py-3 text-left">Mittel und Stufen</th>
              <th className="border-b border-border px-4 py-3 text-left">Nie</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.dimension} className="border-b border-border align-top last:border-b-0">
                <td className="w-36 px-4 py-3.5 font-semibold">{row.dimension}</td>
                <td className="px-4 py-3.5">
                  <Scale>{row.scale}</Scale>
                  <p className="mt-1.5 caption text-muted-foreground">{row.note}</p>
                </td>
                <td className="w-52 px-4 py-3.5 caption text-muted-foreground">{row.never}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </Block>
  )
}

function ContextPalette() {
  return (
    <Block
      id="h-contexts"
      title="Kontextfarben"
      lead="Ein Kontext ist eine Marke. Er hat genau eine Darstellung in vier Größen, und jeder Baustein nimmt sie von dort."
      rule="Ein Baustein entscheidet nie selbst, wie ein Kontext aussieht. Er fragt die Kachel nach der Größe, die seine Rolle verlangt."
    >
      <Panel className="grid divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
        <div className="flex flex-col gap-3 p-5">
          <span className="caption font-semibold text-muted-foreground">Acht Farben zur Wahl, alle ohne Rot und Amber</span>
          <ul className="grid grid-cols-2 gap-2.5">
            {CONTEXT_TINTS.map(tint => (
              <li key={tint} className="flex items-center gap-2.5 body-sm">
                <ContextTile tint={tint} label={TINT_NAME[tint]} decorative />
                <span className="flex flex-col">
                  {TINT_NAME[tint]}
                  <span className="font-mono caption text-muted-foreground">--context-{tint}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3 p-5">
          <span className="caption font-semibold text-muted-foreground">Größen</span>
          <div className="flex items-end gap-3.5">
            {(
              [
                [16, 'im Text'],
                [22, 'Zeile, Menü'],
                [28, 'Karte, Kopf'],
                [40, 'Seite'],
              ] as const
            ).map(([size, place]) => (
              <figure key={size} className="m-0 flex flex-col items-center gap-1.5 caption text-muted-foreground">
                <ContextTile tint="teal" label="Agentur" initials="AG" size={size} decorative />
                {size} {place}
              </figure>
            ))}
          </div>
          <span className="caption font-semibold text-muted-foreground">Filter und Auswahl</span>
          <span className="inline-flex h-7 items-stretch self-start overflow-hidden rounded-md border border-border bg-card body-sm">
            <ContextTile tint="teal" label="Agentur" initials="AG" size={28} flush decorative />
            <span className="inline-flex items-center px-2.5">Agentur</span>
          </span>
          <span className="caption text-muted-foreground">Die Kachel füllt den Anfang des Knopfs bündig aus, im Menü steht sie in 22.</span>
        </div>
      </Panel>
    </Block>
  )
}

export const Overview: Story = {
  render: () => (
    <UiI18nProvider {...de}>
      <div className="flex max-w-6xl flex-col gap-16">
        <header className="flex max-w-3xl flex-col gap-3">
          <h1 className="heading-1">Bildsprache</h1>
          <p className="body text-muted-foreground">
            Welche Bedeutung welches Mittel trägt. Die Form sagt, was ein Ding ist; jede Dimension hat genau ein Mittel; ein Kontext sieht
            überall gleich aus; der Normalfall ist leise, die Ausnahme laut.
          </p>
        </header>
        <ShapeGrammar />
        <PressureScale />
        <Channels />
        <ContextPalette />
      </div>
    </UiI18nProvider>
  ),
}
