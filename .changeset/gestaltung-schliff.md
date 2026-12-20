---
'@meimberg/ui': major
---

Gestaltungsrichtlinie (`docs/gestaltung.md`) und ihr Schliff über die ganze Bibliothek.

- **Schrift:** Modulare Skala 14 × 1,2ⁿ: 12 · 14 · 17 · 20 · 24 · 29 · 35 px, neu `page-title` (29) und `figure` (35); `micro` (10) und `nano` (8) nur für Initialen in Marken. Die Stufe 13 px (`body-sm`) entfällt: Werte, Felder, Menüeinträge und Bedienelemente ab 32 px lesen in `body`, Bezeichnungen, Metadaten, Chips und 28-px-Bedienelemente in `caption`. Die Klasse `body-sm` bleibt als Alias von `caption`; `Text variant="body-sm"` entfällt (**Bruch**).
- **Raster:** Abstände auf 2 · 4 · 6 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px. Kachel zu Kachel 16, Karte zu Karte 24, Bereich zu Bereich 32 (`Stack`/`Grid` `gap="2xl"`, neu). Feste Höhen: Bedienelemente 28/32/40, Chips 24/28/32 (vorher 26), Tabellenzeile 44, Eigenschaftszeile 32.
- **Radien:** 4 · 8 · 12 · 16 · rund, abgeleitet aus `--radius`.
- **Flächenleiter** in gleichen Schritten der Wahrnehmung (L\*), hell und dunkel: Karte, Hover, Kopf, Seite, gedrückt. Neue Rolle `--surface-selected`: Auswahl und offene Zeile tragen die Akzentfarbe, Hover ist die leiseste Stufe.
- **Ordnung der Seite:** Kartenkopf in `heading-3` (17 px) auf einem getönten Band mit Haarlinie; eine Tabelle in einer Karte läuft randlos, ihr Kopf bleibt weiß.
- **Liste und Detail:** Ohne `panelWidth` nimmt das Detail 38,2 % der Zeile (goldener Schnitt), zwischen 360 und 560 px (**Bruch**: vorher eine feste Breite).
- **`ContextTile`:** Größen 16 · 24 · 28 · 40, Standard 24 (**Bruch**: `size={22}` entfällt).
- **Lint:** neue Regel `meimberg/no-off-scale` mit dem Block `scaleRules` meldet Abstände, Schriftgrößen und Radien außerhalb der Skalen; nicht in `recommended`.
- **Kanten:** Der Rand eines Feldes und eines Kontrollkästchens steht mit mindestens 3:1 gegen Feld und Karte, hell, dunkel und im Demo-Theme; der Umriss-Knopf trägt die Haarlinie `--border`. Die Aktion und die Zahl eines Eintrags der Seitenleiste in Größe `lg` stehen mittig.
