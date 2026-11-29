// 50 invented tasks. The titles are written out per list; a seeded generator
// adds priority, date, effort and markers, so every run shows the same list.
// Goals follow the position of a task in its list, outside the generator, so
// they leave its sequence alone. All dates are relative to `TODAY`.

import {createRandom} from '../random'
import {dayFromToday} from '../today'
import {GOALS, LISTS, TAG_OPTIONS, type Task, type TaskPriority} from './fields'

const TITLES: Record<string, string[]> = {
  relaunch: [
    'Startseite mit dem Kunden abstimmen',
    'Bildrechte für die Teamfotos klären',
    'Texte der Leistungsseiten gegenlesen',
    'Weiterleitungen der alten Adressen prüfen',
    'Termin für die Abnahme vorschlagen',
    'Rückrufformular testen',
    'Schriftlizenz verlängern',
  ],
  maintenance: [
    'Monatsbericht versenden',
    'Sicherung zurückspielen und prüfen',
    'Zertifikat der Testumgebung erneuern',
    'Zugänge ausgeschiedener Nutzer sperren',
    'Updateplan für Juni abstimmen',
    'Störung vom Wochenende nachbereiten',
  ],
  offers: [
    'Angebot für das Kundenkonto nachfassen',
    'Rahmenvertrag zur Durchsicht schicken',
    'Referenzen für die Ausschreibung zusammenstellen',
    'Preisliste aktualisieren',
    'Rückruf wegen des Wartungsvertrags',
    'Erstgespräch vorbereiten',
    'Schulungsangebot kalkulieren',
  ],
  fair: [
    'Standfläche bestätigen',
    'Flyer in den Druck geben',
    'Hotelzimmer reservieren',
    'Vortrag einreichen',
    'Standdienst einteilen',
    'Gästeliste abstimmen',
  ],
  accounting: [
    'Belege für April an die Steuerberatung schicken',
    'Reisekosten abrechnen',
    'Zahlungserinnerung schreiben',
    'Umsatzsteuervoranmeldung prüfen',
    'Kontoauszüge abgleichen',
    'Rückfragen zum Jahresabschluss beantworten',
    'Lastschriftmandat erneuern',
  ],
  premises: [
    'Druckerpatronen bestellen',
    'Mietvertrag für den Stellplatz verlängern',
    'Schlüssel für den Lagerraum nachmachen lassen',
    'Kaffeemaschine entkalken lassen',
    'Geräteversicherung anpassen',
    'Reinigung nach dem Sommerfest buchen',
  ],
  hiring: [
    'Stellenanzeige für die Entwicklung überarbeiten',
    'Bewerbungsgespräch vorbereiten',
    'Absage formulieren',
    'Probearbeitstag organisieren',
    'Vertrag für die Werkstudentin aufsetzen',
  ],
  training: [
    'Konferenztickets buchen',
    'Lernbudget für das zweite Halbjahr freigeben',
    'Workshop zur Barrierefreiheit terminieren',
    'Bücherwünsche sammeln',
    'Feedbackgespräche einplanen',
    'Zum Erste-Hilfe-Kurs anmelden',
  ],
}

const DESCRIPTIONS = [
  'Vorher **kurz mit dem Team** abstimmen.',
  'Die Unterlagen liegen in der Ablage:\n\n- Entwurf\n- Protokoll der letzten Runde',
  'Rückmeldung bis Ende der Woche zugesagt.',
  'Angefragt, Antwort steht aus.',
  'Vorlage vom letzten Jahr verwenden.',
]

const PRIORITIES: TaskPriority[] = ['p3', 'p3', 'p3', 'p2', 'p2', 'p4', 'p1']
const EFFORTS = [15, 30, 30, 45, 60, 90, 120]

function makeTasks(): Task[] {
  const random = createRandom(50260520)
  const tasks: Task[] = []
  for (const list of LISTS) {
    const goals = GOALS.filter(goal => goal.context === list.context)
    for (const [position, title] of (TITLES[list.value] ?? []).entries()) {
      const done = random.chance(0.12)
      let due: string | null
      if (done) due = dayFromToday(-random.int(0, 6))
      else if (random.chance(0.15)) due = null
      else if (random.chance(0.2)) due = dayFromToday(-random.int(1, 9))
      else if (random.chance(0.22)) due = dayFromToday(0)
      else if (random.chance(0.45)) due = dayFromToday(random.int(1, 4))
      else if (random.chance(0.5)) due = dayFromToday(random.int(5, 11))
      else due = dayFromToday(random.int(12, 45))
      tasks.push({
        id: `task-${String(tasks.length + 1).padStart(2, '0')}`,
        title,
        description: random.chance(0.4) ? random.pick(DESCRIPTIONS) : '',
        context: list.context,
        // Every third task serves no goal.
        goal: position % 3 === 2 ? null : (goals[position % goals.length]?.value ?? null),
        list: list.value,
        priority: random.pick(PRIORITIES),
        due,
        effort: random.chance(0.75) ? random.pick(EFFORTS) : null,
        waiting: !done && random.chance(0.16),
        done,
        tags: TAG_OPTIONS.filter(() => random.chance(0.15)).map(option => option.value),
        note: random.chance(0.2) ? 'Beim nächsten Termin *ansprechen*.' : '',
      })
    }
  }
  return tasks
}

export const tasks: Task[] = makeTasks()
