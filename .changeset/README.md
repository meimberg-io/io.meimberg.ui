# Changesets

Versionierung + Changelog für `@meimberg/ui`. Ablauf pro Änderung:

1. `pnpm changeset` — Änderung beschreiben, Bump-Level wählen (patch/minor/major).
2. Changeset mit der Änderung per PR nach `main` bringen.

Nach dem Merge laufen die Prüfungen in `ci.yml`; sind sie grün, macht der Job `publish`
aus allen offenen Changesets eine Version: Er hebt `package.json`, schreibt
`CHANGELOG.md`, pusht Commit und Tag `v<version>` und veröffentlicht `@meimberg-io/ui`
auf GitHub Packages, eine Vorab-Version unter dem dist-tag `next`. Ein Merge ohne
Changeset veröffentlicht nichts. Von Hand geht es weiter mit `pnpm release:version`,
Commit, Tag und Push; auch dann veröffentlicht der Job das Tag. Ist nur das
Veröffentlichen gescheitert, startet man den Workflow `CI` von Hand auf dem Tag.

GitHub verlangt den Namen des Kontos als Scope; deshalb setzt ihn
der Job erst beim Veröffentlichen. Im Repository und in den Anwendungen heißt die
Bibliothek `@meimberg/ui`.

Doku: https://github.com/changesets/changesets
