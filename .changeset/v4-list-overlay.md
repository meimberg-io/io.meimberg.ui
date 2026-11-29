---
"@meimberg/ui": minor
---

**Überlagerung im Inhalt der Listenseite (Lücke 131):** `ListPage overlay` stellt ein Element der Anwendung mittig über den unteren Rand des Inhalts, etwa eine Ablage während des Ziehens. Es scrollt nicht mit, nimmt keinen Platz und fängt nur selbst Zeiger ab. Der Inhalt steht dafür in einem neuen Rahmen (`data-slot="content-frame"`), damit Inhalt und Scrollstand erhalten bleiben, wenn die Überlagerung erscheint.

**Avatar neben einem Namen:** `Avatar decorative` ist für Hilfstechnik ausgeblendet und zeichnet seine Initialen, statt sie als Text zu schreiben. Personen in Zellen, Feldern und Auswahlen nutzen das; ihr Text ist damit nur noch der Name, und der Name eines Knopfs, der die Person zeigt, enthält seinen sichtbaren Text (WCAG 2.5.3).
