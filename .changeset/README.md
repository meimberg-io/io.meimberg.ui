# Changesets

Versionierung + Changelog für `@meimberg/ui`. Ablauf pro Änderung:

1. `pnpm changeset` — Änderung beschreiben, Bump-Level wählen (patch/minor/major).
2. `pnpm release:version` — sammelt offene Changesets, bumpt `package.json`,
   schreibt `CHANGELOG.md`.
3. Commit + Tag (`git tag v<version>`), push.

Der Tag löst in `ci.yml` den Job `publish` aus: Sind alle Prüfungen grün, erscheint
die Version als Paket `@meimberg-io/ui` auf GitHub Packages, eine Vorab-Version unter
dem dist-tag `next`. GitHub verlangt den Namen des Kontos als Scope; deshalb setzt ihn
der Job erst beim Veröffentlichen. Im Repository und in den Anwendungen heißt die
Bibliothek `@meimberg/ui`.

Doku: https://github.com/changesets/changesets
