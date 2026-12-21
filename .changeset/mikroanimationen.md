---
'@meimberg/ui': minor
---

Mikroanimationen, gebaut auf Motion und den Bewegungs-Tokens, bei `prefers-reduced-motion` ohne Bewegung:

- **Detail:** Der Bereich neben der Liste öffnet sich aus der Breite null auf seine eigene und schließt sich zurück; die Liste macht dabei Platz. Ein anderer Eintrag blendet weich ein.
- **Einträge:** Kacheln, Zeilen und Fluss-Einträge einer neuen Menge (andere Ansicht, anderer Filter) steigen nacheinander auf, je 24 ms versetzt, höchstens bis zum zwölften. Was nachgeladen oder hineingescrollt wird, erscheint ohne Effekt. Kacheln heben sich unter dem Zeiger um 2 px und werfen den Schatten des Schwebenden (`motion-lift`).
- **Filter-Chips:** Chips kommen und gehen mit Blende und leichter Skalierung, die Nachbarn und „Alle entfernen“ rücken nach.
- **Zahlen:** `Count` rollt eine neue Zahl herein, von unten, wenn sie wächst, von oben, wenn sie sinkt; die erste Zahl steht einfach da.

Die Regeln in `tokens/motion.css` nennen jetzt die Breite einer Tafel als bewegte Größe und erlauben das versetzte Erscheinen einer neuen Menge. `@meimberg/ui/testing/setup` schaltet die Animationen in Tests ab; ein Element, das geht, verschwindet dort einen Frame später, ein Test wartet darauf mit `waitFor`.
