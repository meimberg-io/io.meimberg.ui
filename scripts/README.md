---
validity: living
---

# scripts

Werkzeuge für die Arbeit in diesem Repository; sie gehören nicht zum veröffentlichten Paket (das sind die Kommandos unter `bin/`).

- `release.sh`: macht im Job `publish` der CI aus offenen Changesets eine Version mit Commit und Tag; nicht für den Aufruf von Hand.
- `dev-in-app.mjs` (`pnpm dev:app <Pfad der App>`): lässt eine App mit dem Arbeitsstand der Bibliothek laufen und stellt beim Beenden das installierte Release wieder her; Tests in `dev-in-app.test.mjs`.
