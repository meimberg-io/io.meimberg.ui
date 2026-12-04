---
'@meimberg/ui': patch
---

Das Test-Setup (`@meimberg/ui/testing/setup`) läuft auch mit jsdom 30 und 31 und mit Vitest 5; die optionalen Peer-Dependencies erlauben `jsdom` `^29.1.1 || ^30 || ^31` und `vitest` `^4.1.5 || ^5`. jsdom 29 löst eine CSS-Variable, die auf keinem Vorfahren gesetzt ist, mit einem Aufwand auf, der sich mit jeder DOM-Ebene verdoppelt. Tabellen lesen beim Mount `--cell-padding-x` und `--row-height` über `getComputedStyle`, und in einer tief geschachtelten Seite kostet das in jsdom 29 pro Mount über eine Sekunde. Consumer-Tests mit Tabellen werden mit jsdom 31 deutlich schneller; jsdom ab 30 braucht Vitest 5, weil Vitest 4 die Bytes eines jsdom-Blobs dort nicht mehr lesen kann (`URL.createObjectURL`).
