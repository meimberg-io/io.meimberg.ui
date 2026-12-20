---
validity: living
---

# Gestaltungsrichtlinie

Diese Richtlinie ist die führende Quelle für das Aussehen von `@meimberg/ui`. Jeder Wert in `src/tokens/` folgt aus
einer Regel hier; ein Wert, der aus keiner Regel folgt, ist ein Fehler. Wer einen Baustein gestaltet, wählt aus den
Skalen dieser Seite und erfindet keine Zwischenwerte.

Die Bildsprache (Formgrammatik, Druckskala, Kontextfarben) steht im [v4-Konzept](v4-konzept.md) unter `E-11` und im
Storybook unter „01 Tokens/Bildsprache". Diese Seite regelt Maß, Rhythmus und Rangordnung, auf denen sie aufsetzt.

## Grundsätze

1. **Wenige Werte, jeder mit einer Aufgabe.** Harmonie entsteht nicht aus besonderen Zahlen, sondern daraus, dass es
   nur wenige gibt und jede überall dasselbe bedeutet. Sieben Schriftgrößen, drei Schriftstärken, ein Abstandsraster,
   fünf Radien, drei Schattenstufen.
2. **Alles aus einer Regel.** Schriftgrößen folgen einem festen Verhältnis, Abstände einem Raster, Radien der
   Verschachtelung. Wer einen Wert ändern will, ändert die Regel und damit alle Werte zugleich.
3. **Nähe zeigt Zusammengehörigkeit.** Der Abstand innerhalb einer Gruppe ist immer deutlich kleiner als der Abstand zur
   nächsten Gruppe, mindestens um eine Stufe des Rasters, zwischen Abschnitten um zwei.
4. **Eine Hauptsache je Fläche.** Jede Seite, jede Karte, jede Zeile hat genau ein Element, das zuerst gelesen wird.
   Rang entsteht der Reihe nach aus Größe, Stärke und Farbe; Rahmen und Flächen sind das letzte Mittel.
5. **Farbe trägt Bedeutung.** Die Oberfläche ist neutral. Farbe erscheint nur, wo sie etwas sagt: Fokus und Auswahl,
   Zustand, Druck, Kontext. Die Hauptaktion ist dunkel, nicht bunt.
6. **Ruhe vor Dichte, Dichte vor Leere.** Eine Arbeitsoberfläche zeigt viel auf einmal. Sie gewinnt Ruhe durch klare
   Fluchten und gleichmäßigen Rhythmus, nicht durch große Abstände.

## Schrift

### Die Skala

Die Schriftgrößen bilden eine modulare Skala mit dem Verhältnis **1,2** (kleine Terz) auf der Grundgröße **14 px**:
Größe = 14 × 1,2ⁿ, auf ganze Pixel gerundet.

Der goldene Schnitt (1,618) wäre als Verhältnis zu steil: 14 → 23 → 37 px lässt zwischen Text und Überschrift keine
brauchbare Stufe. Ein Verhältnis zwischen 1,125 und 1,25 ist für Oberflächen üblich; 1,2 gibt genug Abstand, dass zwei
benachbarte Stufen sicher unterscheidbar sind, und genug Stufen für eine Arbeitsoberfläche.

| n | Größe | Zeilenhöhe | Stärke | Laufweite | Rolle | Wofür |
| --- | --- | --- | --- | --- | --- | --- |
| −3 | 8 px | 8 px | 500 | 0 | `nano` | nur Initialen in einer Marke von 16 px |
| −2 | 10 px | 12 px | 500 | 0 | `micro` | nur Initialen in einer Marke von 20 bis 24 px |
| −1 | 12 px | 16 px | 400 / 500 | 0 | `caption` | Metadaten, Hilfetexte, Tabellenkopf, Zähler, Pillen |
| 0 | 14 px | 20 px | 400 / 500 | −0,006 em | `body` | jeder Text der Oberfläche: Zellen, Felder, Knöpfe, Menüs |
| 1 | 17 px | 24 px | 600 | −0,01 em | `heading-3` | Titel einer Karte oder eines Abschnitts |
| 2 | 20 px | 28 px | 600 | −0,015 em | `heading-2` | Titel eines Dialogs, eines Seitenbereichs |
| 3 | 24 px | 32 px | 600 | −0,02 em | `heading-1` | Titel eines Datensatzes |
| 4 | 29 px | 36 px | 600 | −0,022 em | `page-title` | Titel einer Seite |
| 5 | 35 px | 40 px | 600 | −0,03 em | `figure` | Kennzahl; immer mit gleich breiten Ziffern |

`eyebrow` ist `caption` in Stärke 500 und gedämpft: die Beschriftung einer Gruppe.

### Regeln

- **Keine Größe außerhalb der Skala.** Die frühere Stufe 13 px (`body-sm`) entfällt: Sie lag zu nah an 12 und 14, um
  einen Rang auszudrücken, und machte die Rangordnung unscharf. Wo sie Text zurücknahm, nimmt jetzt die Farbe
  (`text-muted-foreground`) ihn zurück; wo sie verkleinerte, steht `caption`. Die Bibliothek nutzt `body-sm` nicht mehr;
  die Klasse bleibt als Alias von `caption` stehen, damit eine Anwendung beim Umstieg nicht ohne Schrift dasteht.
- **Die Stufen unter 12 px** (`micro`, `nano`) sind keine Textgrößen, sondern zeichnen Initialen in Marken (Kachel,
  Avatar, Ereignismarke). Laufender Text ist nie kleiner als 12 px.
- **`body` oder `caption`:** Was man liest, bearbeitet oder wählt, steht in `body`: Werte, Felder und ihre Auslöser,
  Menüeinträge, Navigation, Bedienelemente ab 32 px. `caption` tragen Bezeichnungen, Metadaten, Hilfe- und
  Fehlertexte, Spaltenköpfe, Chips und Bedienelemente von 28 px. Ein Feld und sein Auslöser lesen in derselben Stufe wie
  `field-shell`.
- **Drei Stärken:** 400 für Text, 500 für Hervorhebung im Text (Namen, Kopfzeilen, Knöpfe), 600 für Überschriften und
  Kennzahlen. Keine 300, keine 700.
- **Zeilenhöhe auf dem 4-px-Raster,** im Verhältnis fallend mit der Größe (von 1,43 bei 14 px auf 1,14 bei 35 px):
  Fließtext braucht Luft, große Schrift steht dicht.
- **Laufweite fallend mit der Größe.** Inter ist für 14 px gezeichnet; größere Schrift läuft optisch auseinander und wird
  enger gesetzt. Kleine Schrift bleibt bei 0.
- **Zahlen mit gleich breiten Ziffern** überall, wo Zahlen untereinander oder nebeneinander stehen: Tabellen, Kennzahlen,
  Summen, Zeiten. Zahlenspalten sind rechtsbündig.
- **Rang durch Farbe vor Größe.** Text hat drei Farbstufen: Vordergrund (Hauptsache), gedämpft (Nebensache), blass
  (Platzhalter, Leeres). Eine Zeile mit Titel und Kennung setzt beide in 14 und 12 px oder beide in 14 px, Titel
  dunkel, Kennung gedämpft.

## Raster und Abstände

### Das Raster

Grundeinheit ist **4 px**, der Rhythmus **8 px**. Die Skala hat zehn Stufen:

| Stufe | Wert | Tailwind | Wofür |
| --- | --- | --- | --- |
| feinst | 2 px | `0.5` | nur im Inneren eines Bedienelements |
| fein | 4 px | `1` | Symbol zu Text in kleinen Elementen, Titel zu Unterzeile |
| fein | 6 px | `1.5` | nur im Inneren eines Bedienelements |
| eng | 8 px | `2` | Symbol zu Text, Elemente einer Leiste, Bezeichnung zu Feld |
| eng | 12 px | `3` | Innenrand eines Bedienelements, Felder eines Formulars |
| mittel | 16 px | `4` | Innenrand einer kleinen Karte, Abstand zwischen Gruppen |
| mittel | 24 px | `6` | Innenrand einer Karte, Abstand zwischen Karten |
| weit | 32 px | `8` | Abstand zwischen Abschnitten, Seitenrand |
| weit | 48 px | `12` | Abstand zwischen großen Seitenbereichen |
| weitest | 64 px | `16` | leere Zustände, Einstieg |

Werte zwischen den Stufen (10, 14, 18, 20, 28, 36, 40 px) gibt es nicht. 2 und 6 px sind Feinmaße für das Innere von
Bedienelementen und stehen nie zwischen zwei Bausteinen.

### Regeln

- **Nähe:** Innerhalb einer Gruppe liegt der Abstand mindestens eine Stufe unter dem Abstand zwischen Gruppen; zwischen
  Abschnitten mindestens zwei. Beispiel Formular: Bezeichnung zu Feld 8, Feld zu Feld 12, Gruppe zu Gruppe 24,
  Abschnitt zu Abschnitt 32.
- **Innen großzügig, außen klar.** Der Innenrand einer Fläche ist mindestens so groß wie der Abstand ihrer Kinder
  untereinander. Eine Karte mit 12 px zwischen den Zeilen hat mindestens 16 px Innenrand.
- **Ein Baustein hat keinen Außenabstand.** Den Abstand zwischen Bausteinen setzt ihr Behälter mit `gap`.
- **Feste Höhen auf dem Raster:** Bedienelemente 28 / 32 / 40 px (`sm` / `md` / `lg`), Chips 24 / 28 / 32 px auf
  denselben Stufen, Tabellenzeile 44 px, Tabellenkopf 40 px, Eigenschaftszeile 32 px. Symbole 14 / 16 / 20 px. Eine Höhe
  dazwischen (26, 30 px) gibt es nicht.
- **Zeilenrhythmus:** In einer Liste aus Bezeichnung und Wert hat jede Zeile dieselbe Höhe, und jeder Wert sitzt auf
  derselben Mittellinie. Ein Element mit Fläche oder Rahmen in einer Zeile (Chip, Tag, Knopf) ist höchstens Zeilenhöhe
  minus 8 px hoch, in der 32-px-Zeile also 24 px. Sonst rückt es optisch an die Nachbarzeilen heran, obwohl der
  Abstand rechnerisch stimmt. Bricht eine Zeile um, liegen ihre Zeilen 8 px auseinander, sodass der Rhythmus bleibt.

### Umstellung bestehender Werte

Ein Wert zwischen zwei Stufen geht auf die nächste Stufe; liegt er genau in der Mitte, geht ein Innenrand (`p-*`) auf
die größere Stufe und ein Abstand zwischen Elementen (`gap-*`, `space-*`, `m-*`) auf die kleinere. Innen wird es eher
luftiger, zwischen Elementen eher enger, beides stärkt die Gruppen.

## Formen

### Radien

Fünf Radien, aus der Markengröße `--radius` (8 px) abgeleitet, sodass ein Theme alle zugleich weicher oder härter macht:

| Radius | Wert | Wofür |
| --- | --- | --- |
| `rounded-sm` | 4 px | Kontrollkästchen, kleine Marken im Inneren eines Elements |
| `rounded-md` | 8 px | Bedienelemente: Knöpfe, Felder, Auswahlen, Menüeinträge |
| `rounded-lg` | 12 px | Karten, Werkzeugleisten, Popover, Menüs |
| `rounded-xl` | 16 px | Dialoge, Seitenblätter, große Flächen |
| `rounded-full` | rund | Pillen, Tags, Avatare, Zähler, Schalter |

**Verschachtelung:** Liegt eine gerundete Fläche in einer anderen, ist der äußere Radius der innere plus der Abstand
dazwischen. Ein Segment mit 6 px Radius in einer Spur mit 2 px Innenrand gibt der Spur 8 px. Sonst entstehen ungleich
breite Ränder in den Ecken, das sichtbarste Zeichen für zusammengesetzte Gestaltung.

### Linien und Höhe

- **Haarlinie** (`--border`) trennt, sie rahmt nicht. Eine Karte hat eine Haarlinie und einen weichen Schatten; eine
  Zeile hat nur die Haarlinie unten.
- **Drei Höhenstufen:** Karte (ruht auf der Seite), schwebend (Menü, Popover), Dialog. Schatten sind weich und breit,
  nie hart und dunkel; im Dunkeln entsteht Höhe über hellere Flächen, nicht über Schatten.

## Farbe

- **Flächenleiter in gleichen Schritten der Wahrnehmung:** Karte → Hover → Kopf und eingelassene Fläche → Seitengrund
  → gedrückt, in Schritten von 2 Punkten wahrgenommener Helligkeit (L\* 100 · 98 · 96 · 94 · 92), alle leicht warm.
  Gleiche Prozent in HSL sind nicht gleich sichtbar: Nahe Weiß wirkt derselbe Schritt kleiner, deshalb wird die Leiter
  in L\* gemessen. Zwei Rollen mit fast gleichem Ton gibt es nicht. Die Seitenleiste steht auf Kartenweiß mit einer
  Haarlinie.
- **Im Dunkeln** kehrt sich die Leiter um, heller ist höher: Grund → Karte → Hover → Kopf → gedrückt, L\* 4,5 · 11 ·
  15 · 19 · 23, fast farblos (ein warmer Stich wirkt auf dunklem Grund braun). Nahe Schwarz sind 2 Punkte nicht zu
  sehen, deshalb 4; die Karte steht 6,5 über dem Grund, weil dort kein Schatten sie abhebt, und trägt eine kräftigere
  Kante.
- **Kanten, die ein Bedienelement erkennbar machen,** stehen mit mindestens 3:1 gegen Feld und Karte (WCAG 1.4.11):
  der Rand eines Feldes (`--input`) und eines Kontrollkästchens (`--control-line`), unter dem Zeiger kräftiger. Ein
  Knopf ist an seiner Beschriftung erkennbar und behält die Haarlinie `--border`.
- **Struktur vor Zustand.** Ein Zustand darf eine Struktur nicht überstimmen: Hover ist die leiseste Stufe, leiser als
  jeder Kopf. Auswahl und die geöffnete Zeile sind keine Grautöne, sondern tragen die Akzentfarbe als Hauch
  (`--surface-selected`, 7 % Blau auf Kartenweiß), denn Auswahl ist Bedeutung, und Bedeutung trägt Farbe.
- **60 – 30 – 10:** Neutrale Flächen tragen den größten Teil, Text und Linien den zweiten, Farbe den kleinsten.
- **Eine Akzentfarbe** (Blau) für Fokus, Auswahl und Verweise. Die Hauptaktion ist fast schwarz (`--action`); ein Theme
  darf ihr seinen Akzent geben.
- **Zustand, Druck und Kontext** haben je ihre eigenen Farben (siehe Bildsprache) und erscheinen als weiche Pillen oder
  Punkte, nie als große gefüllte Flächen.
- **Kontrast:** Text mindestens 4,5 : 1, große Schrift und Bedienelemente mindestens 3 : 1.

## Ordnung der Seite

Eine Seite wird zuerst überflogen, dann gelesen. Beim Überfliegen springt das Auge von Anker zu Anker und baut daraus
das Inhaltsverzeichnis der Seite; erst dann liest es eine Karte. Jede Ebene hat deshalb genau einen Rang, und der Rang
entsteht aus Schrift, Abstand und Fläche zugleich.

| Ebene | Schrift | Abstand davor | Fläche |
| --- | --- | --- | --- |
| Seite: Titel, Kennzahlen | `page-title` 29, `figure` 35 | Seitenrand 32 | Seitengrund |
| Bereich: Überschrift über Karten | `heading-2` 20 | 32 | keine, steht auf dem Seitengrund |
| Karte: Kopf | `heading-3` 17 | 24 zur Nachbarkarte | getönter Kopf (L\* 96), Haarlinie darunter |
| Inhalt: Bezeichnung und Wert | `caption` 12 gedämpft, `body` 14 | 12 bis 16 | Kartenweiß |

- **Kein Rang teilt sich eine Stufe.** Der Kartentitel steht eine Stufe über dem Inhalt; stünde er in Inhaltsgröße,
  wäre er nur durch die Stärke unterscheidbar und beim Überfliegen nicht zu finden.
- **Der Kartenkopf ist der Anker.** Liest man nur die Köpfe von oben nach unten, ergibt sich die Gliederung der Seite.
  Er ist die eine getönte Zone der Karte; eine Tabelle in der Karte hält ihren Kopf auf Kartenweiß, damit nie zwei
  Bänder übereinander liegen. Eine eigenständige Tabelle und ein Detailbereich neben der Liste sind selbst Karten und tönen ihren Kopf.
- **Ein Kopf gehört zu seinem Inhalt.** Der Abstand zwischen Karten (24) ist größer als jeder Abstand in einer Karte,
  sodass ein Kopf nie näher an der Karte darüber liegt als an seinem eigenen Inhalt.
- **Kacheln haben keinen Kopf.** Eine Kennzahl ist selbst der Anker; ihre Bezeichnung ist `caption`.
- **Fuß ohne Fläche.** Der Fuß einer Karte oder Tabelle steht auf Kartenweiß mit einer Haarlinie darüber; die Summe
  einer Tabelle unterscheidet sich durch Stärke.

## Aufteilung

- **Seitenränder** 32 px ab `md`, 16 px darunter. Seitenkopf zu Inhalt 32 px, Bereich zu Bereich 32 px, Karte zu
  Karte 24 px, Kachel zu Kachel 16 px. Im Layout heißen die Stufen `2xl`, `xl` und `lg` (`Stack`, `Grid`).
- **Liste neben Detail** im goldenen Schnitt: Das Detail nimmt 38,2 % der Breite, zwischen 360 und 560 px; die Liste
  den Rest. Eine Anwendung kann mit `panelWidth` eine feste Breite setzen.
- **Fluchten:** Innerhalb einer Karte beginnen Titel, Text, Bezeichnungen und Tabelleninhalt an derselben Kante, dem
  Innenrand der Karte (16 px). Ein Element, das um wenige Pixel versetzt ist, wirkt als Fehler, nicht als Absicht.
- **Tabelle in einer Karte** läuft von Kante zu Kante der Karte, ohne eigenen Rahmen; ihre erste Zelle hält den
  Innenrand der Karte, sodass der Inhalt mit dem Titel fluchtet. Ein Tabellenkopf, der schmaler ist als die Karte,
  wirkt wie ein eingeklebtes Fremdteil.

## Durchsetzung

- Die Werte stehen in `src/tokens/system.css` (Schrift, Maße) und `src/tokens/brand.css` (Farben, `--radius`,
  Schatten). Die Stories unter „01 Tokens" lesen sie von dort, die Musterseite „01 Tokens/Musterseite" zeigt das System
  im Ganzen.
- Schrift nur über die Rollen; Abstände nur auf der Skala; Radien nur aus den fünf Stufen. `meimberg/no-off-scale`
  (Block `scaleRules`) meldet Abstände zwischen den Stufen (`px-2.5`, `gap-5`, `py-7`), Tailwinds Schriftgrößen
  (`text-sm`), freie Schriftgrößen (`text-[13px]`) und freie Radien (`rounded-[5px]`). Im Repository gilt sie als
  Fehler für `src/`.
