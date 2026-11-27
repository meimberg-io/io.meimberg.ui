---
validity: record
---

# Abgleich: Pulse, Linear, Twenty und Attio gegen den Pattern-Katalog

Stand 27.11.2026. Der Abgleich prüft, ob sich die Masken von vier Anwendungen mit dem [Pattern-Katalog](katalog.md) abbilden lassen. Der fünfte Fall, eine Bestandsanwendung, ist getrennt abgelegt und nicht Teil dieses Repositories.

**Ergebnis:** Alle untersuchten Masken lassen sich zuordnen; bei Twenty sind KI-Chat und Inbox nicht zugeordnet, weil ihr Aufbau nicht dokumentiert ist. Außerhalb des Katalogs liegen Editoren und Baukästen, die als `ST-07 Arbeitsfläche` geführt werden, und einzelne Bedienweisen, die unten als offene Punkte stehen.

**Der Abgleich hat den Katalog verändert.** Neu hinzugekommen sind `ST-08 Inhaltsseite`, die Varianten „Abarbeiten" und „Sofort anlegen" sowie die Regeln `R-27` bis `R-31`. Geändert wurden `R-09` und `R-10`.

## Grundlage

| Anwendung | Woher die Angaben stammen | Verlässlichkeit |
| --- | --- | --- |
| Pulse | Quelltext unter `io.meimberg.pulse/app/src/app/(app)/` und fünf Screenshots | Im Code gelesen |
| Linear | Öffentliche Dokumentation unter `linear.app/docs` und drei Screenshots | Dokumentiert; Peek und Sammelleiste nur aus Suchtreffern belegt |
| Twenty | Öffentliche Dokumentation unter `docs.twenty.com`, Release Notes, öffentliches Repository | Dokumentiert; nicht belegt ist, dass Filter beim Wechsel der Ansichtsart erhalten bleiben |
| Attio | Zwei Screenshots: Deals als Board, Notes als Kartenraster | Nur diese zwei Masken gesehen |

## Pulse

| Maske | Katalog | Rest |
| --- | --- | --- |
| Start `/` | `ST-06 Übersicht` | keiner |
| Kontext `/contexts/[id]` | `ST-06 Übersicht` | keiner |
| Todo `/todo` | `ST-01 Liste` mit `AA-02 Zeilenliste`, gruppiert | Verstößt gegen `R-06`, `R-08`, `R-09`, `R-03`, `R-30`, siehe unten |
| Todo anlegen und bearbeiten | `ST-04 Formular` als Dialog | keiner |
| Inbox `/inbox` | `ST-02 Liste mit Detail`, Variante Abarbeiten | Verstößt gegen `R-06` und `R-09` |
| Mails `/inbox/mails` | `ST-02 Liste mit Detail` | Eigene Filterzeile neben `ListPage`, verstößt gegen `R-02` |
| Signals `/signals` | `ST-01 Liste`, gruppiert | Ablegen auf ein Ziel per Ziehen, siehe offene Punkte |
| Garden `/garden` | `ST-01 Liste` mit `AA-03 Kartenraster` | Abhängiger Filter erscheint erst nach Auswahl, `R-04` sieht ihn gesperrt vor |
| Cluster `/garden/clusters/[id]` | `ST-03 Datensatzseite` mit Kind-Sammlung und Sammelauswahl | Sortierung im Filter-Slot, verstößt gegen `R-09` |
| Missions `/missions` | `ST-01 Liste` mit `AA-03 Kartenraster`, Kennzahlen im Einstieg | Kennzahl filtert mit eigenem Zustand, `R-06` |
| Mission `/missions/[id]` | `ST-03 Datensatzseite` mit Kennzahlen und zwei Kind-Sammlungen | keiner |
| Objectives `/missions/[id]/objectives` | Kind-Sammlung in `AA-04 Board` | keiner |
| Bucket `/buckets/[id]` | `ST-01 Liste` | keiner |
| Tags `/tags` | `ST-01 Liste` | Die Tag-Wolke ist ein eigener Inhalt nach `R-30` |
| Einstellungen `/settings/*` | Unterrahmen mit `ST-01 Liste` und `ST-04 Formular` | Zwei Seiten mit eigener Filterzeile, verstößt gegen `R-02` |
| Anmeldung `/login` | `ST-04 Formular` ohne Rahmen | keiner |

**Wo Pulse von den Regeln abweicht.** Das ist die Drift, um die es geht. Die Belege stehen im Code.

| Regel | Befund | Stelle |
| --- | --- | --- |
| `R-06 Kennzahl als Filter` | Die Kontext-Kacheln über der Todo-Liste setzen denselben Filter wie das Kontext-Dropdown in der Leiste. Es gibt zwei Bedienelemente für einen Filter. | `todo/todo-view.tsx`, `ContextCardsStrip` |
| `R-06 Kennzahl als Filter` | Die Kacheln der Inbox filtern nach Medientyp, ohne dass die Leiste es zeigt. | `inbox/components/InboxStatsBar.tsx` |
| `R-06 Kennzahl als Filter` | Die Kennzahlen über der Missions-Liste filtern mit eigenem Zustand: Die Kachel „Aktiv" ist markiert, die Leiste zeigt „Alle Status". | Am Screenshot gesehen, nicht im Code geprüft |
| `R-04 Abhängige Filter` | Der Status-Filter erscheint erst, wenn eine Stage gewählt ist, statt gesperrt sichtbar zu sein. | `garden/components/GardenFilterBar.tsx` |
| `R-08 Voreinstellungen sind Ansichten` | Die Tabs „Aktuell, Heute, Warten, Alle" sind eine eigene Komponente der Anwendung. | `todo/components/ShortcutTabs.tsx` |
| `R-09 Sortierung und Gruppierung sind Anzeige` | Der Gruppierungs-Umschalter ist zweimal von Hand entwickelt und steht im Einstieg. | `todo/components/GroupingToolbar.tsx`, `inbox/components/InboxGroupingToolbar.tsx` |
| `R-09 Sortierung und Gruppierung sind Anzeige` | Die Sortierung steht im Filter-Slot. | `garden/clusters/[id]/components/MembersToolbar.tsx`, `tags/tags-view.tsx` |
| `R-03 Überlauf der Filter` | Die Todo-Leiste hat drei Gruppen mit Trennlinien; Beschriftungen fallen unter einer Breite weg, Chips schrumpfen zu Icons. | `todo/components/FilterBar.tsx` |
| `R-02 Eine Filterleiste je Sammlung` | Drei Seiten setzen ihre Filterzeile ohne `ListPage` zusammen. | `inbox/mails/mails-view.tsx`, `settings/buckets/buckets-view.tsx`, `settings/evolution/evolution-view.tsx` |
| `R-30 Eigene Bausteine der Anwendung` | Ein eigener Filter-Chip mit Zähler steht neben dem `Chip` der Bibliothek. | `todo/components/PrioFilterChip.tsx` |

**Was in Pulse zu Recht eigen ist:** die Karten für Missions und Kontexte, der gewichtete Fortschritt einer Mission, die Tag-Wolke. Sie sind Fachinhalt und füllen eine Zone.

## Linear

| Maske | Katalog | Rest |
| --- | --- | --- |
| Issues als Liste | `ST-01 Liste` mit `AA-02 Zeilenliste`, gruppiert, Seitenleiste mit Auswertung | Zweite Gruppierungsebene, siehe offene Punkte |
| Issues als Board | `ST-01 Liste` mit `AA-04 Board` | keiner |
| Issue | `ST-03 Datensatzseite` mit Eigenschaftenspalte und Blättern nach `R-15` | keiner |
| Vorschau eines Issues | Detail aus `ST-02 Liste mit Detail` | keiner |
| Issue anlegen | `ST-04 Formular` als Dialog | Entwürfe, siehe offene Punkte |
| Projekte | `ST-01 Liste` mit `AA-02`, `AA-04`, `AA-06 Zeitachse` | keiner |
| Projekt | `ST-03 Datensatzseite` mit Tabs und Eigenschaftenspalte | keiner |
| Inbox, Triage | `ST-02 Liste mit Detail`, Variante Abarbeiten | keiner |
| My Issues | `ST-01 Liste` mit vier Ansichten | keiner |
| Dashboards | `ST-06 Übersicht` | keiner |
| Einstellungen | Unterrahmen mit `ST-01` und `ST-04` | keiner |
| Dokumente | `ST-07 Arbeitsfläche` | Ausnahme: gemeinsamer Editor mit Kommentaren und Versionen |

**Was Linear für den Katalog belegt:** die Trennung nach `R-01` in Ansichten-Tabs, Filter-Icon, Anzeige-Icon und Anlegen-Aktion; den Ruhezustand nach `R-21`, in dem kein Filterpanel sichtbar ist; Filter in der Adresse nach `R-29`.

## Twenty

| Maske | Katalog | Rest |
| --- | --- | --- |
| Datensätze als Tabelle | `ST-01 Liste` mit `AA-01 Tabelle`, Bearbeiten nach `R-31` | keiner |
| Datensätze als Kanban | `AA-04 Board` mit Summe je Spalte nach `R-10` | keiner |
| Datensätze als Kalender | `AA-05 Kalender` | keiner |
| Datensätze als Liste | `AA-02 Zeilenliste` | keiner |
| Seitenbereich | Detail aus `ST-02 Liste mit Detail`; „Open" führt zur Vollseite | keiner |
| Datensatzseite | `ST-03 Datensatzseite` mit Tabs | Layout je Objekttyp vom Benutzer einstellbar, siehe offene Punkte |
| Datensatz anlegen | `ST-04 Formular`, Variante Sofort anlegen | keiner |
| Dashboards | `ST-06 Übersicht` mit Tabs | keiner |
| Datenmodell und Einstellungen | Unterrahmen mit `ST-01` und `ST-04` | keiner |
| CSV-Import mit Feldzuordnung | `ST-05 Assistent` | keiner |
| Workflow-Baukasten | `ST-07 Arbeitsfläche` | Ausnahme: Diagramm mit Knoten und Kanten |
| Layout-Editor | `ST-07 Arbeitsfläche` | Ausnahme: Raster mit Ziehen und Größenänderung |
| KI-Chat, Inbox | nicht zugeordnet | Aufbau ist nicht dokumentiert |

**Was Twenty für den Katalog belegt:** Filter als Chips in einer eigenen Zeile; erweiterte Filter als ein Chip nach `R-28`; eine Ansicht speichert Filter, Sortierung, sichtbare Felder und Gruppierung nach `R-07`; Datensätze speichern je Feld ohne Bearbeiten-Modus nach `R-17`.

## Attio

| Maske | Katalog | Rest |
| --- | --- | --- |
| Deals | `ST-01 Liste` mit `AA-04 Board`, Summe je Spalte nach `R-10` | keiner |
| Notes | `ST-01 Liste` mit `AA-03 Kartenraster`, gruppiert nach Zeitraum | keiner |

Beide Masken zeigen die Trennung nach `R-01`: Auswahl der Ansicht oben links, Chip-Zeile für Sortierung und Filter, „View settings" für die Anzeige, Anlegen-Aktion oben rechts.

## Ausnahmen

| Anwendung | Maske | Warum |
| --- | --- | --- |
| Linear | Dokumente | Gemeinsamer Editor |
| Twenty | Workflow-Baukasten | Diagramm-Editor |
| Twenty | Layout-Editor | Seitenlayout vom Benutzer gestaltbar |
| Pulse | keine | Tag-Wolke und Ablagefläche sind eigene Inhalte innerhalb eines Seitentyps |

## Offene Punkte

Diese Bedienweisen deckt der Katalog nicht ab. Der Vorschlag gilt jeweils, bis ein zweiter Fall auftritt.

| Punkt | Wo gesehen | Vorschlag |
| --- | --- | --- |
| Zweite Gruppierungsebene | Linear, Sub-Grouping und Bahnen im Board | Nicht aufnehmen. `R-10` regelt eine Ebene. |
| Entwürfe beim Anlegen | Linear | Nicht aufnehmen. Die Abfrage ungespeicherter Änderungen aus `ST-04` genügt. |
| Zuordnen durch Ziehen auf ein Ziel | Pulse Signals | Als eigener Inhalt der Anwendung führen. Jede Zuordnung muss auch ohne Ziehen über das Zeilenmenü gehen. |
| Layout der Datensatzseite vom Benutzer einstellbar | Twenty | Nicht aufnehmen. Abschnitte legt die Anwendung fest. |
| Pivot-Auswertung als eigene Ansichtsart | Bestandsanwendung | Nicht aufnehmen. Die eine Maske läuft als `ST-07 Arbeitsfläche`. |

## Quellen

- Linear: [Display options](https://linear.app/docs/display-options), [Filters](https://linear.app/docs/filters), [Custom views](https://linear.app/docs/custom-views), [Triage](https://linear.app/docs/triage), [Board layout](https://linear.app/docs/board-layout)
- Twenty: [Layout](https://docs.twenty.com/getting-started/core-concepts/layout), [Filters and sorting](https://docs.twenty.com/user-guide/views-pipelines/capabilities/filters-and-sorting), [View settings](https://docs.twenty.com/user-guide/views-pipelines/capabilities/view-settings), [Record pages](https://docs.twenty.com/user-guide/layout/capabilities/record-pages), [Releases](https://twenty.com/releases)
