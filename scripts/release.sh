#!/usr/bin/env bash
# Called by the job `publish` in .github/workflows/ci.yml. On a tag it checks that tag and version agree;
# on `main` it turns the open changesets into a version and pushes commit and tag.
# Writes `publish=true|false` to $GITHUB_OUTPUT.
set -euo pipefail

version() { node -p "require('./package.json').version"; }
answer() { echo "publish=$1" >> "$GITHUB_OUTPUT"; }

if [[ "$GITHUB_REF" == refs/tags/* ]]; then
  if [ "refs/tags/v$(version)" != "$GITHUB_REF" ]; then
    echo "Tag $GITHUB_REF does not match version $(version) in package.json"
    exit 1
  fi
  answer true
  exit 0
fi

pnpm install --frozen-lockfile
before=$(version)
pnpm run release:version
after=$(version)
if [ "$before" = "$after" ]; then
  echo "No open changeset, nothing to release"
  answer false
  exit 0
fi

git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git add package.json CHANGELOG.md .changeset
git commit -m "Version $after"
git tag "v$after"

# `main` may have moved on while the checks ran. Its newer run then releases these changesets too.
if [ "$(git ls-remote origin refs/heads/main | cut -f1)" != "$GITHUB_SHA" ]; then
  echo "main has moved on, its newer run releases"
  answer false
  exit 0
fi
git push --atomic origin HEAD:refs/heads/main "refs/tags/v$after"
answer true
