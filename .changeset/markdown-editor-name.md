---
'@meimberg/ui': patch
---

Der Schreibbereich des `MarkdownEditor` (und damit des `RichTextField`) behält Rolle und Namen. Bisher setzte ein Effekt `role="textbox"`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `id` und die Mindesthöhe nachträglich auf den Editor; `useEditor` von TipTap stellt seine eigenen Optionen aber bei jedem Render wieder her und warf diese Attribute dabei weg, etwa sobald der Bereich den Fokus bekam. Die Attribute gehen jetzt mit den Optionen von `useEditor`.
