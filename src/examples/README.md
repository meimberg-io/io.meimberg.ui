---
validity: living
---

# examples

Die Referenzmasken als Beispiel-Stories im Storybook unter „08 Beispiele“. Jede ist eine vollständige Seite im Rahmen einer erfundenen Anwendung (`frame.tsx`), mit festen erfundenen Daten und festem Tagesdatum (`today.ts`). Sie sind kein Teil des Pakets: Das Root-Barrel exportiert sie nicht.

| Ordner | Beispiel |
| --- | --- |
| `ticketliste/` | Ticketliste, `ST-02` mit Tabelle, Server-Betrieb |
| `ticket/` | Ticket, `ST-03`, speichert ausdrücklich |
| `ticket-anlegen/` | Ticket anlegen, `ST-04` als Seite |
| `auftragsliste/` | Auftragsliste, `ST-01` als Auswertung mit Summen |
| `auftrag/` | Auftrag, `ST-03` mit Positionen als Kind-Zeilen |
| `aufgabenliste/` | Aufgabenliste, `ST-01` mit Zeilenliste, und „Aufgabe bearbeiten“ als Dialog |
| `vorhaben/` | Vorhaben, `ST-01` mit Kartenraster, und das Detail eines Vorhabens, `ST-03` je Feld |
| `uebersicht/` | Übersicht, `ST-06` |

Ein Ordner hält Felder (`fields.ts`), Daten (`data.ts`), Ansichten, Aktionen, Schema und den nachgestellten Server eines Beispiels; die Dateien direkt hier teilen alle Beispiele.

Ändern: Ein Beispiel ist wie Code einer Anwendung geschrieben. Es hält keinen eigenen Zustand für Filter, Sortierung, Gruppierung, Auswahl oder Ansichten und besteht die Listen- und Zonenregeln ohne Ausnahme-Kommentar; `eslint.config.mjs` wendet sie hier an. Fehlt der Bibliothek etwas, bleibt es im Beispiel weg und wird in der Bibliothek ergänzt.
