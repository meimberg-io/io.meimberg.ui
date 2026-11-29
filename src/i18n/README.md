---
validity: living
---

# i18n

Die Texte der Bibliothek. Jede Komponente mit Text bringt englische Vorgaben mit; `messages.ts` ist der Typ aller Texte, `context.tsx` reicht sie über `UiProviders` an die Komponenten.

- `areas/`: je Bereich ein Interface mit den Schlüsseln seiner Komponenten.
- `de/`: das deutsche Sprachpaket `@meimberg/ui/i18n/de`, eine Datei je Komponente; `de/areas/` setzt sie je Bereich zusammen.

Ändern: Eine Komponente mit neuem Text trägt ihren Schlüssel im Interface ihres Bereichs ein und bekommt ihre deutsche Datei unter `de/`. Der Typ-Check meldet jeden Schlüssel, der im deutschen Paket fehlt.
