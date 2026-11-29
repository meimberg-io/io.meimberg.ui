// The invented detail of every undertaking, written out: its objectives and
// the linked task lists. The objectives give the progress of the tile in the
// list by their weights, their open tasks add up to the open tasks of the
// undertaking, and so do the lists, priority by priority. Times are relative
// to `DETAIL_NOW`.

import {formatISO, subMinutes} from 'date-fns'
import {TODAY} from '../today'
import {undertakings} from './data'
import type {Bucket, BucketSource, Objective, ObjectiveStatus, UndertakingRecord} from './detail-fields'
import type {TaskCounts} from './fields'

/** The moment the detail pages count as now: 10:30 on the day of the examples. */
export const DETAIL_NOW = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate(), 10, 30)

const HOUR = 60
const DAY = 24 * HOUR

type ObjectiveEntry = [title: string, description: string, weight: number, progress: number, open: number, status: ObjectiveStatus]
type BucketEntry = [name: string, source: BucketSource, tasks: [urgent: number, high: number, normal: number, low: number], minutesAgo: number]

interface DetailEntry {
  objectives: ObjectiveEntry[]
  buckets: BucketEntry[]
  opened: number[]
  done: number[]
}

const DETAILS: Record<string, DetailEntry> = {
  'v-01': {
    objectives: [
      ['Geltungsbereich festgelegt', 'Standorte, Systeme und Abläufe, die das Audit umfasst.', 3, 1, 0, 'reached'],
      ['Risikoanalyse abgeschlossen', 'Jedes Risiko hat eine Bewertung und eine verantwortliche Person.', 5, 0.65, 4, 'onTrack'],
      ['Richtlinien geschrieben', 'Zugang, Passwörter, mobile Geräte und Datensicherung.', 4, 0.55, 6, 'onTrack'],
      ['Schulung aller Teams', 'Alle Kolleginnen und Kollegen haben die Grundschulung besucht.', 3, 0.3, 5, 'atRisk'],
      ['Notfallplan geprobt', 'Der Wiederanlauf der wichtigsten Systeme ist einmal durchgespielt.', 4, 0.2, 4, 'atRisk'],
      ['Dienstleister bewertet', 'Die zwölf wichtigsten Dienstleister haben den Fragebogen beantwortet.', 2, 0.5, 3, 'onTrack'],
      ['Zugriffsrechte bereinigt', 'Nur wer ein Konto braucht, hat eines.', 3, 0.6, 2, 'onTrack'],
      ['Internes Audit', 'Ein Probelauf mit zwei Kolleginnen aus der Verwaltung.', 3, 0, 3, 'open'],
      ['Freigabe der Geschäftsführung', 'Die Geschäftsführung bewertet das System und gibt es frei.', 2, 0, 2, 'open'],
    ],
    buckets: [
      ['Audit-Vorbereitung', 'tasks', [1, 3, 5, 2], 12],
      ['IT-Tickets Sicherheit', 'tickets', [0, 2, 4, 1], 45],
      ['Postfach Datenschutz', 'mail', [0, 1, 2, 1], 3 * HOUR],
      ['Schulungsplanung', 'board', [0, 0, 3, 4], 2 * DAY],
    ],
    opened: [6, 4, 7, 3, 5, 4],
    done: [3, 5, 4, 6, 4, 5],
  },
  'v-02': {
    objectives: [
      ['Fragebogen abgestimmt', 'Zwölf Fragen, mit dem Vertrieb und zwei Kunden erprobt.', 3, 1, 0, 'reached'],
      ['Antworten von 40 Kunden', 'Eine Erinnerung nach einer und nach zwei Wochen.', 4, 0.5, 6, 'onTrack'],
      ['Ergebnisse vorgestellt', 'Auswertung und drei Maßnahmen für die Teamrunde.', 3, 0.27, 4, 'atRisk'],
    ],
    buckets: [
      ['Befragung', 'tasks', [0, 2, 3, 1], 20],
      ['Rückmeldungen', 'mail', [0, 1, 2, 1], 2 * HOUR],
    ],
    opened: [3, 2, 4, 1, 2, 3],
    done: [1, 3, 2, 3, 2, 2],
  },
  'v-03': {
    objectives: [
      ['Stand gebucht', 'Fläche, Strom und Möbel sind bestellt.', 2, 1, 0, 'reached'],
      ['Vortrag eingereicht', 'Thema und Kurzfassung liegen beim Veranstalter.', 3, 0.43, 3, 'onTrack'],
      ['Material gedruckt', 'Flyer, Aufsteller und Visitenkarten.', 2, 0.2, 5, 'atRisk'],
      ['Kontakte nachgefasst', 'Jeder Kontakt bekommt innerhalb einer Woche eine Antwort.', 3, 0, 8, 'open'],
    ],
    buckets: [['Messe', 'tasks', [2, 4, 7, 3], 8]],
    opened: [2, 3, 5, 2, 4, 3],
    done: [1, 2, 2, 3, 2, 1],
  },
  'v-04': {
    objectives: [
      ['Ablauf der ersten Woche', 'Arbeitsplatz, Zugänge und eine feste Ansprechperson.', 4, 1, 0, 'reached'],
      ['Patenschaften', 'Wer neu anfängt, bekommt eine Patin oder einen Paten aus einem anderen Team.', 3, 0.6, 2, 'onTrack'],
      ['Rückmeldung nach vier Wochen', 'Ein kurzes Gespräch und ein Fragebogen.', 3, 0.43, 3, 'onTrack'],
    ],
    buckets: [
      ['Einarbeitung', 'tasks', [0, 1, 2, 0], HOUR],
      ['Personal-Tickets', 'tickets', [0, 0, 1, 1], DAY],
    ],
    opened: [1, 2, 1, 0, 2, 1],
    done: [2, 2, 3, 1, 2, 2],
  },
  'v-05': {
    objectives: [
      ['Stundensätze kalkuliert', 'Kosten je Stunde und der Aufschlag je Leistung.', 3, 0.13, 3, 'onTrack'],
      ['Bestandskunden informiert', 'Ein Schreiben und ein Gespräch mit den fünf größten Kunden.', 2, 0, 3, 'open'],
    ],
    buckets: [['Preise', 'tasks', [0, 2, 4, 0], 5 * HOUR]],
    opened: [0, 0, 2, 1, 2, 1],
    done: [0, 0, 0, 0, 1, 0],
  },
  'v-06': {
    objectives: [
      ['Eingang per E-Mail', 'Rechnungen kommen an eine Adresse und landen im Eingang.', 3, 1, 0, 'reached'],
      ['Freigabe im System', 'Wer freigibt, sieht den Beleg und den Auftrag dazu.', 3, 0.6, 4, 'atRisk'],
      ['Altbestand gescannt', 'Die Ordner der letzten drei Jahre.', 2, 0.2, 5, 'atRisk'],
      ['Steuerberatung angebunden', 'Die Kanzlei liest die Belege direkt aus der Ablage.', 2, 0, 2, 'open'],
    ],
    buckets: [
      ['Belege', 'tasks', [0, 1, 4, 2], 30],
      ['Buchhaltung', 'mail', [0, 1, 2, 1], 4 * HOUR],
    ],
    opened: [2, 3, 1, 2, 2, 1],
    done: [2, 2, 3, 1, 1, 0],
  },
  'v-07': {
    objectives: [
      ['Raumplan', 'Wer wo sitzt und wo die Besprechungsräume liegen.', 3, 0.2, 3, 'onTrack'],
      ['Umzugsfirma beauftragt', 'Drei Angebote, eines davon beauftragt.', 2, 0.1, 2, 'onTrack'],
      ['Netzwerk und Telefon', 'Leitungen, Funknetz und Telefonanlage im neuen Büro.', 4, 0, 4, 'open'],
      ['Möbel bestellt', 'Tische, Stühle und Schränke für 25 Plätze.', 3, 0, 3, 'open'],
      ['Kisten gepackt', 'Jedes Team packt seine Sachen selbst.', 1, 0, 2, 'open'],
      ['Adresse geändert', 'Website, Briefpapier, Verträge und Register.', 2, 0, 1, 'open'],
    ],
    buckets: [
      ['Umzug', 'tasks', [0, 1, 2, 4], 2 * HOUR],
      ['Einkauf', 'board', [0, 0, 2, 3], DAY],
      ['Hausverwaltung', 'mail', [0, 0, 1, 2], 3 * DAY],
    ],
    opened: [0, 2, 3, 4, 2, 5],
    done: [0, 0, 1, 0, 1, 1],
  },
  'v-08': {
    objectives: [
      ['Grundgerüst steht', 'Bereiche, Vorlagen und eine Suche, die findet.', 3, 0.6, 6, 'onTrack'],
      ['Zehn Seiten je Team', 'Die häufigsten Fragen jedes Teams sind beantwortet.', 4, 0.12, 13, 'atRisk'],
    ],
    buckets: [
      ['Wissen Kundenarbeit', 'tasks', [0, 0, 2, 3], 15],
      ['Wissen Vertrieb', 'tasks', [0, 0, 1, 2], HOUR],
      ['Wissen Verwaltung', 'tasks', [0, 0, 2, 2], 6 * HOUR],
      ['Wissen Team', 'tasks', [0, 0, 1, 3], 2 * DAY],
      ['Vorschläge', 'mail', [0, 0, 2, 1], 5 * DAY],
    ],
    opened: [4, 2, 3, 3, 1, 2],
    done: [1, 2, 1, 2, 2, 1],
  },
  'v-09': {
    objectives: [
      ['Prüfliste', 'Die Anforderungen, die jedes Projekt prüft, auf einer Seite.', 2, 1, 0, 'reached'],
      ['Mieterportal', 'Kontraste, Tastatur und Vorlesen im Portal der Hafenkante.', 3, 0.6, 3, 'onTrack'],
      ['Patientenaufnahme', 'Die Formulare der Klinik sind ohne Maus bedienbar.', 3, 0.4, 4, 'onTrack'],
      ['Buchungsstrecke', 'Jeder Schritt der Buchung hat lesbare Fehlermeldungen.', 3, 0.25, 5, 'atRisk'],
      ['Fahrerportal', 'Große Schaltflächen und klare Texte für unterwegs.', 2, 0.3, 3, 'onTrack'],
      ['Schulung der Entwicklung', 'Ein halber Tag Barrierefreiheit für alle im Team.', 2, 0.2, 4, 'atRisk'],
      ['Erklärung veröffentlicht', 'Jede Website nennt, was noch fehlt, und eine Kontaktadresse.', 1, 0, 3, 'open'],
    ],
    buckets: [
      ['Barrierefreiheit', 'tasks', [1, 2, 4, 2], 10],
      ['Kunden-Tickets', 'tickets', [2, 2, 4, 1], 25],
      ['Prüfergebnisse', 'board', [0, 1, 2, 1], DAY],
    ],
    opened: [5, 3, 4, 6, 3, 4],
    done: [3, 4, 3, 2, 4, 3],
  },
  'v-10': {
    objectives: [
      ['Termin abgestimmt', 'Jeden zweiten Dienstag im Monat, von 18 bis 22 Uhr.', 3, 1, 0, 'reached'],
      ['Alle Kunden umgestellt', 'Die Verträge nennen das neue Wartungsfenster.', 3, 0.32, 5, 'onTrack'],
    ],
    buckets: [['Wartung', 'tickets', [0, 1, 2, 2], 40]],
    opened: [1, 1, 0, 2, 1, 1],
    done: [2, 1, 2, 1, 2, 1],
  },
  'v-11': {
    objectives: [
      ['Mentorinnen und Mentoren gefunden', 'Fünf erfahrene Kolleginnen und Kollegen machen mit.', 3, 0.38, 1, 'onTrack'],
      ['Leitfaden', 'Was ein Gespräch klärt und wie oft es stattfindet.', 2, 0.15, 2, 'onTrack'],
      ['Erste Runde gestartet', 'Drei Paare treffen sich zum ersten Mal.', 3, 0, 2, 'open'],
    ],
    buckets: [['Mentoring', 'tasks', [0, 0, 3, 2], 3 * DAY]],
    opened: [0, 1, 1, 2, 0, 1],
    done: [0, 0, 1, 1, 0, 1],
  },
  'v-12': {
    objectives: [
      ['Dienstplan', 'Zwei Personen je Wochenende, ein Quartal im Voraus.', 3, 1, 0, 'reached'],
      ['Abrechnung', 'Pauschale und Einsatzstunden laufen über die Zeiterfassung.', 2, 1, 0, 'reached'],
      ['Erreichbarkeit', 'Eine Nummer, die an die Person in Bereitschaft weiterleitet.', 3, 1, 0, 'reached'],
    ],
    buckets: [
      ['Bereitschaft', 'tasks', [0, 0, 0, 0], 20 * DAY],
      ['Dienstplan-Tickets', 'tickets', [0, 0, 0, 0], 18 * DAY],
    ],
    opened: [2, 1, 0, 0, 0, 0],
    done: [3, 2, 2, 1, 0, 0],
  },
}

const toObjective = (undertakingId: string, [title, description, weight, progress, open, status]: ObjectiveEntry, index: number): Objective => ({
  id: `${undertakingId}-z${index + 1}`,
  title,
  description,
  weight,
  progress,
  open,
  status,
})

const toBucket = (undertakingId: string, [name, source, [urgent, high, normal, low], minutesAgo]: BucketEntry, index: number): Bucket => ({
  id: `${undertakingId}-l${index + 1}`,
  name,
  source,
  tasks: {urgent, high, normal, low} satisfies TaskCounts,
  syncedAt: formatISO(subMinutes(DETAIL_NOW, minutesAgo)),
})

/** Every undertaking with its detail, in the order of the list's data. */
export const undertakingRecords: UndertakingRecord[] = undertakings.map(undertaking => {
  const detail = DETAILS[undertaking.id]!
  return {
    ...undertaking,
    objectives: detail.objectives.map((entry, index) => toObjective(undertaking.id, entry, index)),
    buckets: detail.buckets.map((entry, index) => toBucket(undertaking.id, entry, index)),
    opened: detail.opened,
    done: detail.done,
  }
})

/** The undertaking with its detail; `undefined` for an unknown id. */
export const undertakingRecord = (id: string): UndertakingRecord | undefined => undertakingRecords.find(record => record.id === id)
