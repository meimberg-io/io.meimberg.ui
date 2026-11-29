---
validity: living
---

# Next-Starter

Eine lauffähige Next.js-App (App Router), die `@meimberg/ui` aus dem Arbeitsstand dieses Repositorys nutzt (`"@meimberg/ui": "file:../.."`). Sie zeigt die Schritte aus „Getting Started" im README der Bibliothek in einer echten App und dient als Integrationstest: CI baut sie bei jedem Push und Tag, lintet sie und prüft die Hydration.

Alle Daten sind erfunden. Die Anfragen liegen im Speicher des Server-Prozesses (`app/(app)/requests/store.ts`); Änderungen gelten, bis der Prozess endet. Eine echte App liest und schreibt an dieser Stelle ihre Datenbank.

## Seiten

| Route | Zeigt |
| --- | --- |
| `/` | Ein paar Komponenten und einen Toast. |
| `/requests` | Liste „Anfragen" im Client-Betrieb: Ansicht, Filter, Suche, Sortierung und Darstellung stehen in der Adresse (`useUrlCollection`). Eine Zeile ist ein Verweis auf die Anfrage (`rowHref`), Cmd- oder Strg-Klick öffnet sie in einem neuen Tab; „Neue Anfrage" öffnet das Formular. Solange der Server liest, zeigt `loading.tsx` die Listenseite als Platzhalter (`ListPageSkeleton`). |
| `/requests/[id]` | Datensatzseite (`RecordPage`) einer Anfrage, gespeichert je Feld über eine Server-Aktion. Blättern und Zurück beziehen sich auf die Liste, aus der die Anfrage geöffnet wurde. |
| `/requests/new` | Formularseite „Anfrage anlegen" (`FormPage`), ausdrücklich gespeichert über eine Server-Aktion; danach öffnet sich die neue Anfrage. |
| `/requests-server` | Dieselbe Liste im Server-Betrieb: Der Server liest die Adresse mit `parseCollection` und liefert eine Seite samt Summen. |
| `/streaming` | Eine Seite, die in Teilen ankommt; `check-hydration.mjs` lädt sie. |
| `/settings` | Platzhalter für das Benutzermenü. |
| jede andere Adresse | 404 im Rahmen der App: Die Sammelroute `app/(app)/[...missing]/page.tsx` ruft `notFound()`, `app/(app)/not-found.tsx` rendert `NotFoundState` als Server-Komponente mit dem Weg zur Startseite. |

## Datensatz und Formular

Wie im Abschnitt „Datensatz und Formular" des Bibliotheks-READMEs, hier als App:

- **Felder und Schema** stehen einmal in `app/(app)/requests/requests.ts`: die Felddefinitionen, aus denen Liste, Datensatzseite und Formular bauen, und das zod-Schema, mit dem das Formular im Browser und die Server-Aktionen prüfen.
- **Server-Aktionen** in `app/(app)/requests/actions.ts` prüfen mit `validateSchema` und `formErrorsFromIssues` aus `@meimberg/ui/collection` und antworten mit Daten (`FormSaveResult`), nie mit einem Wurf: Next verliert die Meldung eines Wurfs im Produktivbetrieb. Ein unerwarteter Fehler wird mit `saveFailure` zur Antwort. Je Feld meldet `saveRequestField` über `formErrorsFor` nur, was das gespeicherte Feld betrifft; `createRequest` prüft die ganze Anfrage und leitet nach dem Anlegen mit `redirect` auf die Datensatzseite.
- **Was nur der Server weiß**, prüfen die Aktionen zusätzlich zum Schema: ob die zuständige Person im Team arbeitet (Datensatzseite und Formular) und ob es eine offene Anfrage mit demselben Titel schon gibt (Formular). Diese Meldungen stehen am Feld wie die des Schemas.
- **Blättern.** Der Verweis aus der Liste trägt deren Adresse in `from`. Die Server-Komponente der Datensatzseite liest sie mit `parseCollection` und derselben Konfiguration wie die Liste, ordnet die Zeilen mit `orderRows` wie die Liste und bildet daraus `recordPaging`. Die Server-Liste unter `/requests-server` antwortet mit denselben Funktionen (`query.ts`). Steht die Anfrage nicht mehr in der Liste, etwa nach einer Änderung des Status, entfällt das Blättern.
- **Verlauf.** Jede gespeicherte Änderung schreibt einen Eintrag in den Verlauf der Anfrage. Die Aktion ruft `revalidatePath`, damit Liste, Datensatzseite und Verlauf die Änderung zeigen. Die relativen Zeiten liest der Verlauf vom Zeitpunkt, zu dem der Server die Seite gerendert hat, und die Tage bildet er in `Europe/Berlin`, damit Server und Browser denselben Text rendern.

## Tastatur und Command-Palette

Wie im Abschnitt „Tastatur und Command-Palette" des Bibliotheks-READMEs: `AppShell` bringt Palette (Cmd+K oder Strg+K) und Übersicht der Kürzel (`?`) mit, die Seitentypen ihre festen Tasten. Die App gibt nur zwei Dinge dazu:

- **Suche über Datensätze.** `app/shell.tsx` übergibt `commandPalette={{ search: searchRequests }}`. `searchRequests` in `app/search.ts` fragt den Endpunkt `app/api/requests/search/route.ts` mit dem `signal` der Palette, sodass eine überholte Anfrage abbricht, und macht aus jedem Treffer einen Verweis auf die Datensatzseite. Ein Route-Handler statt einer Server-Aktion, weil Next Server-Aktionen eines Browsers nacheinander ausführt und sie sich nicht abbrechen lassen.
- **Anlegen mit `C`.** „Neue Anfrage" trägt `create: true` und bekommt damit die feste Taste `C`.

## Befehle

| Befehl | Wirkung |
| --- | --- |
| `pnpm install` | Installiert die Abhängigkeiten und kopiert den Arbeitsstand der Bibliothek. Nach Änderungen an der Bibliothek erneut ausführen. |
| `pnpm update @meimberg/ui` | Löst die Abhängigkeiten der Bibliothek neu auf. Nötig, wenn die Bibliothek eine Abhängigkeit gewonnen oder geändert hat: `pnpm install` liest sie für `file:../..` nur einmal und behält sie im Lockfile. |
| `pnpm dev` | Entwicklungsserver. |
| `pnpm lint` | ESLint mit den Regeln aus `@meimberg/ui/eslint`. |
| `pnpm typecheck` | TypeScript ohne Build. |
| `pnpm build` | Produktions-Build, prüft dabei auch die Typen der App und der Bibliothek. |
| `pnpm check:hydration` | Lädt `/streaming` des Builds 40-mal mit gedrosselter CPU und verzögertem Stream und scheitert an jedem Hydrations-, Seiten- oder Konsolenfehler. |
| `pnpm check:record` | Geht Datensatzseite und Formular im Build durch: Fehler der Server-Aktionen und des Schemas stehen am Feld, eine gültige Änderung landet im Verlauf, eine neue Anfrage öffnet sich. Danach öffnet `C` auf der Liste das Formular, und die Command-Palette findet die neue Anfrage über die Suche und öffnet sie. Zuletzt antwortet eine unbekannte Adresse mit 404 im Rahmen der App und dem Weg zur Startseite. Scheitert auch an Seiten- und Konsolenfehlern. |

Beide Prüfskripte starten `next start` selbst, `check:hydration` auf Port 3190, `check:record` auf Port 3192 (`PORT` ändert das), und brauchen Chromium in der Version von `playwright` (`pnpm exec playwright install chromium`). Mit `BASE_URL` prüfen sie einen laufenden Server; `check:record` erwartet dann den Anfangsstand der erfundenen Daten.

## Dateien

| Pfad | Inhalt |
| --- | --- |
| `app/layout.tsx`, `app/providers.tsx`, `app/globals.css`, `app/brand.css` | Root-Layout, Provider, Stylesheet und Marken-Tokens wie in „Getting Started". |
| `app/shell.tsx`, `app/(app)/layout.tsx` | App-Gerüst mit Navigation, Pfadnavigation und Command-Palette. |
| `app/(app)/not-found.tsx`, `app/(app)/[...missing]/page.tsx` | „Nicht gefunden“ im Rahmen der App, auch für Adressen ohne Route. |
| `app/search.ts`, `app/api/requests/search/route.ts` | Suche über die Anfragen für die Command-Palette: der Aufruf im Browser und der Endpunkt, der Nummer und Titel durchsucht. |
| `app/(app)/requests/` | Felder, Schema, Ansichten, Speicher, Server-Aktionen und Abfrage der Anfragen; Liste, Datensatzseite (`[id]/`) und Formular (`new/`). |
| `app/(app)/requests-server/` | Die Liste im Server-Betrieb. |
| `check-hydration.mjs`, `check-record.mjs` | Die beiden Prüfungen im Browser. |
| `eslint.config.mjs`, `next.config.ts`, `postcss.config.mjs` | Konfiguration wie in „Getting Started". |
