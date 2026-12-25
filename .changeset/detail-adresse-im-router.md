---
'@meimberg/ui': patch
---

`useUrlDetail` übergibt die Adresse jetzt wirklich an den Router von Next:

- **`?open=` bleibt nach einem `refresh()` stehen:** Der Hook gab der History den Zustand des Routers mit, und Next übersah die Änderung deshalb. Nach einem Speichern mit `refresh()` sprang die Adresse auf einen früheren Eintrag zurück. Öffnen und Schließen lösen weiterhin keine Server-Anfrage aus.
- **Zurück und Vorwärts mit `history: 'push'`:** Der zuletzt gewählte Eintrag galt wieder, sobald die Adresse zu ihrem Stand vor der Wahl zurückkehrte. Jetzt gilt dann allein die Adresse.

Eine App, die die Adresse selbst mit `history.replaceState(null, …)` nachgereicht hat, kann das entfernen.
