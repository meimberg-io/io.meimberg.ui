---
validity: living
---

# Dokumentation

| Eintrag | Wofür |
| --- | --- |
| [v4-konzept.md](v4-konzept.md) | Konzept für den Ausbau auf v4: Entscheidungen, Ebenen, tragende Bausteine, Umfang je Seitentyp, Durchsetzung mit Lint-Regeln und dem Lauf über Pulse, Scheiben, offene Punkte, Lücken und der Weg für Pulse. |
| [migration-v4.md](migration-v4.md) | Migration einer App von v3.2.0 auf v4.0.0: Abhängigkeiten, Provider, Tokens, Importe, entfallene Bausteine, die Umstellung je Seitentyp, Lint-Regeln, die Brüche nach einem Vorab-Tag und die Abdeckung je Maske in Pulse. |
| [gestaltung.md](gestaltung.md) | Gestaltungsrichtlinie: Schriftskala, Raster und Abstände, Radien, Flächenleiter, Ordnung der Seite, Aufteilung; die führende Quelle für jeden Wert in `src/tokens/`. |
| [patterns/](patterns/README.md) | Pattern-Katalog für Business-Anwendungen: Seitentypen, Zonen, Regeln, und der Abgleich mit bestehenden Anwendungen. |

**Reihenfolge:** Wer eine Anwendung baut, liest den Katalog unter `patterns/` und das README des Repositorys; wer eine Anwendung von v3 umstellt, die Migration; wer an der Bibliothek arbeitet, zuerst das Konzept; wer etwas gestaltet, zuerst die Gestaltungsrichtlinie.

Einbau, Import-Pfade und API-Konventionen stehen im [README](../README.md) des Repositorys. Die Ordner unter `src/`, `eslint/`, `bin/`, `scripts/`, `tests/` und `examples/` haben je ein `README.md`, das sagt, was der Ordner hält und wie man ihn ändert.
