---
validity: living
---

# next

Der Adapter für Next.js unter `@meimberg/ui/next`: `useUrlCollection`, `useUrlDetail` und `useGuardedRouter`. Er ist der einzige Ort mit Importen aus `next` und `next/*`; `eslint.config.mjs` sperrt sie im übrigen `src/`.

Ändern: Alles, was ohne Next auskommt, gehört in die Bibliothek selbst; hier steht nur die Verbindung zu Router und Adresse.
