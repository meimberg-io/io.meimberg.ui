---
"@meimberg/ui": minor
---

Tastatur und Command-Palette (`S-05`, `R-24`): Jeder Seitentyp bringt seine festen Kürzel mit, und `AppShell` bindet eine Command-Palette und eine Übersicht der Kürzel ein.

- **Command-Palette.** `CommandPalette` auf `cmdk` öffnet mit Cmd+K oder Strg+K. Sie zeigt zuletzt geöffnete Datensätze (`recent`), die Aktionen vor dem Fokus (offener Eintrag oder Eintrag unter dem Fokus, Auswahl, Liste, Seite), die Navigation der `AppSidebar` und die Datensätze, die die Suche der Anwendung findet (`search: (query, {signal}) => Promise<CommandRecord[]>`, verzögert und abbrechbar, mit Laden, keinem Treffer und Fehler). Unteraktionen öffnen als eigene Seite. `AppShell commandPalette={{search, recent}}` reicht die Suche durch; `commandPalette={false}` lässt Palette und Übersicht weg.
- **Feste Kürzel.** `/` fokussiert die Suche, `F` öffnet den Filter, `C` führt die Aktion im Seitenkopf mit dem neuen `Action.create` aus, `J` und `K` gehen zum nächsten und vorherigen Eintrag (mit offenem Detail öffnen sie ihn, auf der Datensatzseite blättern sie), `X` wählt aus, Escape schließt das Detail, `?` zeigt die Übersicht. Eingabe, Cmd+Eingabe, Escape auf der Datensatzseite und Cmd+S im Formular bleiben, wie sie waren, und laufen jetzt über dieselbe Ablage.
- **Eigene Aktionen.** Eine Aktion mit `shortcut` im Seitenkopf, in `toolbarActions`, in `bulkActions` (solange etwas ausgewählt ist), als Zeilenaktion des Eintrags unter dem Fokus oder des offenen, im `DetailPanel` und im `FormDialog` läuft auf ihre Taste, über ihren Knopf, wo einer steht. Deaktivierte und versteckte Aktionen laufen nicht.
- **Wann eine Taste gilt.** Eine Taste gehört der Seite vorne; ein Dialog oder Popover davor behält seine Tasten. Eine Taste ohne Cmd, Strg oder Alt gilt nicht, solange der Fokus in einem Textfeld, einer Auswahlliste oder einem Menü steht; ein eigenes Kürzel bestimmt das mit `whileTyping`.
- **Seitenleiste.** Cmd+B oder Strg+B schaltet die Seitenleiste nicht mehr, solange der Fokus in einem Textfeld oder im Editor steht; dort setzt die Taste fett. `SidebarProvider` nimmt dafür `keyboardShortcut`, `AppShell` setzt es auf `false` und meldet die Taste selbst an.
- **Neu exportiert:** `CommandPalette`, `ShortcutOverview`, `Kbd`, `useShortcuts`, `useActionShortcuts`, `matchesShortcut`, `parseShortcut`, `isPlainShortcut`, `isTypingTarget`, `shortcutKeys`, `formatShortcut`, `ariaKeyShortcuts`, `isMacPlatform` und die Typen dazu; Texte unter `commandPalette`, `shortcutOverview` und `shortcuts`, auf Deutsch im Sprachpaket.
- **Sichtbar geändert:** Die Kürzel neben den Aktionen des `DetailPanel` stehen als Tastenkappen (`Kbd`). `ActionButton` trägt `data-action-id`.
- **Neue Abhängigkeit:** `cmdk`.
