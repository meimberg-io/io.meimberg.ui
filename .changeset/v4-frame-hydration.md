---
"@meimberg/ui": patch
---

`AppShell` und `SubNavLayout` hydrieren auch dann, wenn der Inhalt aus einem Server-Layout während der Hydration nachkommt.

Ist die RSC-Zeile eines Rahmens größer als etwa 3 KB (etwa durch Navigationsdaten oder Meldungen in seinen Props), schickt React die Seite darunter als eigene Zeile. Kam sie an, während React den Rahmen hydrierte, schlug die Hydration am `<main>` fehl („Hydration failed …", danach `Cannot read properties of null (reading 'parentNode') at $RS`), und React baute die ganze Seite auf dem Client neu. Die Slots (`sidebar`, `headerStart`, `headerEnd`, `children`) stehen jetzt nicht mehr direkt in einem HTML-Element der Bibliothek.
