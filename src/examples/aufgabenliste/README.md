---
validity: living
---

# examples/aufgabenliste

Die Aufgabenliste: `ST-01` mit Zeilenliste, gruppiert, Voreinstellungen als Ansichten, Kennzahl-Kacheln als Filter, Client-Betrieb. Priorität, Termin, Kontext und „Erledigt“ tragen ihre Rolle (`fields.ts`); Abhakkreis, Fälligkeit, Kachel, die getönten Gruppenköpfe und die Schnellfilter leitet die Bibliothek daraus ab. Die Ansichten Aktuell, Heute, Warten und Alle stehen mit ihren Zahlen links über der Filterkarte, die Gruppierung (Flach, Pro Kontext, Pro Bucket, Pro Priorität, Pro Termin) rechts; die Filterkarte trägt in einer Zeile die Auswahl (Kontext mit Kachel, Bucket, Schlagwörter), die Priorität als vier Chips mit Punkt und Zahl, die Fälligkeit, die Schalter „Erledigt“ und „Nur aktuell“ (ein abgeleitetes Feld, `current`), dann Filter, Anzeige und Lupe; die gewählten Schlagwörter stehen als Schlagwörter im Sekundärbereich der Karte. Dazu „Aufgabe bearbeiten“ (`TaskDialog.tsx`): `ST-04` als Dialog.

Regeln für alle Beispiele: [`../README.md`](../README.md).
