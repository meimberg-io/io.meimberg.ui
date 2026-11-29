---
"@meimberg/ui": major
---

Aktionszonen, Zeilen und Kacheln (`S-07`, `E-08`): Leisten, Köpfe, Füße, Zeilen und Kacheln nehmen Aktionen und Teile als Daten und geben jedem Eintrag Größe, Form und Abstand.

**Kacheln:** `renderTile` gibt `TileParts` zurück (`title`, `leading`, `meta`, `body`, `footer`). Leading, Meta und das Zeilenmenü stehen in der ersten Zeile des Kopfs, der Titel darunter über die ganze Breite, höchstens zwei Zeilen, als Überschrift eine Ebene unter der Gruppe; ohne Leading und Meta steht er in der ersten Zeile. Ein langes Datum oder das Menü verdrängen den Titel nicht mehr. Im Fluss nimmt `renderTile` `title`, `leading` und `meta`. `minTileWidth` hat die Vorgabe `18rem`. Bruch.

**Zeilen:** `renderRow` an `CollectionList` und `RowList` gibt `RowParts` zurück (`title`, `leading`, `description`, `meta`). Die Zeile richtet sich nach ihrer eigenen Breite: ab 28rem Titel und Meta in einer Zeile, schmaler Meta unter dem Titel und der Titel in bis zu zwei Zeilen. Bruch.

**Aktionen an Zeile und Kachel:** Das Menü hält alle Aktionen, die direkte zuerst; ihr Knopf steht nur in einer breiten Zeile oder Kachel, eine schmale zeigt das Menü allein.

**Rückfrage:** `Action.confirm` (`true` oder `{title, description, confirmLabel}`) fragt vor `run`, mit demselben Dialog in Seitenkopf, Menüs, Kontextmenü, Auswahlleiste, Detail, Dialogen, auf der Taste und in der Palette. `UiProviders` stellt ihn, `ActionConfirmHostProvider` ist für eigene Provider-Bäume exportiert. Neue Labels `actionConfirm`.

**Seitenkopf:** `Page.actions` nimmt nur `Action[]`. `PageHeader` hat `actions` und `linkComponent` statt `children`, `actionLabel`, `actionIcon` und `onAction`. Bruch.

**Dialog:** `FormDialog.footerActions` nimmt `Action[]`, `footerInfo` Text. Statt freier Werte nimmt der Dialog Stufen: `size` (`sm`, `md`, `lg`, `xl`) statt `maxWidth`, `purpose` (`create`, `save`) für Beschriftung und Icon des Speichern-Knopfs, `icon` mit `iconTone`. `submitIcon` entfällt, `submitTone` kennt nur `destructive`, `submitLabel` ist Text. Neues Label `formDialog.create`. Bruch.

**Kopfleiste:** `AppShell` hat statt `headerEnd` die Zone `headerActions` (Icon-Knöpfe in der Größe der Leiste, in der Palette) und die Ausgänge `themeToggle` und `userMenu`. Neues Label `appShell.appActions`. `ThemeToggle` und `SegmentedControl` haben die Größe `sm`. Bruch.

**Weitere Zonen:** `SectionCardHeader` nimmt `actions: Action[]` statt `action`, `CardActions` nimmt `actions: RowActions` statt freier Kinder, `EmptyState` nimmt `action: Action` statt `actionLabel`, `onAction` und eines freien Elements und nennt eine Aktion, die nichts tut, während der Entwicklung in der Konsole. `Badge` gibt `leading` die Größe vor. Der Gruppenkopf gibt einem eigenen `groupLabel` eine Zeile und Icons in Schriftgröße. Bruch.

**Lint:** neue Regeln `meimberg/no-own-buttons-in-zones` (eigene Knöpfe in Zeilen, Kacheln und passiven Teilen von Köpfen) und `meimberg/no-badge-beside-chip-fields` (rohe Badges neben `RecordFields layout="chips"`), in `recommended` als `warn`, mit `zoneRules(files)` als `error`. `meimberg/no-server-icon-props` prüft nur noch `icon`.
