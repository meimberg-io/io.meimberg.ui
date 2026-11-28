.PHONY: help install storybook storybook-build typecheck lint test check-stories check visual visual-update visual-a11y-update changeset release-version

help: ## Show this help
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-22s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	pnpm install

# --- Storybook ---

storybook: ## Start DS Storybook dev server (http://localhost:6007)
	pnpm run storybook

storybook-build: ## Build DS Storybook as static site (storybook-static/)
	pnpm run build-storybook

# --- Checks ---

typecheck: ## Run TypeScript typecheck
	pnpm run typecheck

lint: ## Run ESLint
	pnpm run lint

test: ## Run unit tests (vitest)
	pnpm run test

check-stories: ## Verify every component has a sibling <Component>.stories.tsx
	pnpm run check:stories

check: typecheck lint check-stories test ## Run all checks (typecheck, lint, story coverage, tests)

# --- Visual comparison ---
# Runs in the Playwright container so that local and CI renders are identical.
# The image tag must match the @playwright/test version in package.json.

PLAYWRIGHT_IMAGE := mcr.microsoft.com/playwright:v1.65.1-noble
VISUAL_DOCKER := docker run --rm --ipc=host -v "$(CURDIR)":/work -w /work
VISUAL_TEST := npx playwright test -c tests/visual/playwright.config.ts

# VISUAL_ARGS passes extra arguments to Playwright, e.g. VISUAL_ARGS="--shard=1/4".
visual: storybook-build ## Compare every story with its baseline screenshot and run axe (needs Docker)
	$(VISUAL_DOCKER) $(PLAYWRIGHT_IMAGE) $(VISUAL_TEST) $(VISUAL_ARGS)

visual-update: storybook-build ## Rewrite the baseline screenshots after an intended change
	$(VISUAL_DOCKER) $(PLAYWRIGHT_IMAGE) $(VISUAL_TEST) --grep-invert "a11y (light|dark)$$" --update-snapshots

visual-a11y-update: storybook-build ## Rewrite the list of known accessibility findings (it may only shrink; ALLOW_NEW=1 admits new findings)
	node tests/visual/merge-a11y.mjs --reset
	$(VISUAL_DOCKER) -e A11Y_UPDATE=1 $(PLAYWRIGHT_IMAGE) $(VISUAL_TEST) --grep "a11y (light|dark)$$"
	node tests/visual/merge-a11y.mjs $(if $(ALLOW_NEW),--allow-new)

# --- Release ---

changeset: ## Add a changeset for the pending change
	pnpm run changeset

release-version: ## Consume changesets: bump version + CHANGELOG (then commit, tag, push)
	pnpm run release:version
