---
validity: living
---

# examples/aufgabenliste

Die Aufgabenliste, im Aufbau wie das Todo von Pulse: `ST-01` mit Zeilenliste, gruppiert, Voreinstellungen als Ansichten, Kennzahl-Kacheln als Filter, Client-Betrieb. Priorität, Fälligkeit, Kontext und „Erledigt“ tragen ihre Rolle (`fields.ts`); Abhakkreis, Fälligkeit, Kachel, die getönten Gruppenköpfe und die Schnellfilter leitet die Bibliothek daraus ab. Die Ansichten Aktuell, Heute, Warten, Alle und Erledigt stehen mit ihren Zahlen links über der Filterkarte; was eine Ansicht bedeutet, sind ihre Grundfilter, die kein Chip zeigt. Rechts steht die Gruppierung als Symbole (Keine, Kontext, Bucket, Priorität, Fälligkeit). Die Filterkarte trägt in einer Zeile Kontext mit Kachel und Bucket (je eine Wahl, der Bucket mit Symbol), die Priorität als vier Chips mit Punkt und Zahl, die Fälligkeit als „Überfällig“ und „Heute“ und die Tags, im Menü unter den Köpfen ihrer Vokabulare; die gewählten Tags stehen neben ihrer Pill. Ein allgemeines Filter-Menü gibt es nicht (`filterMenu={false}`), am Ende stehen Lupe und Anzeige. Dazu „Aufgabe bearbeiten“ (`TaskDialog.tsx`): `ST-04` als Dialog.

Regeln für alle Beispiele: [`../README.md`](../README.md).
