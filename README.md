# Passungen

Web-App für Toleranzen und Passungen nach **DIN EN ISO 286-1 und -2** (Ausgabe 2019-09, EN ISO 286:2010 + AC:2013).
Gestaltung und Technik wie [ShaftCheck](https://github.com/OttoElle/ShaftCheck): React, Vite, TypeScript, Vitest.

| Ansicht | Inhalt |
| --- | --- |
| **Passungsübersicht** (Start) | Nennmaß und IT für Bohrung und Welle eingeben: alle Toleranzfelder A … ZC und a … zc im gleichen Maßstab, mit Tabelle; Bohrung und Welle per Klick wählen. Darunter die Passung: Maßstäbliches Bild der Toleranzfelder mit Höchst-/Mindestspiel bzw. -übermaß, Passungsart, Passtoleranz, Grenzmaße, Toleranzmitte fürs CAD, Zeichnungsangabe zum Kopieren (optional mit Hüllbedingung Ⓔ), typische Anwendung. Überblick über alle bewährten Passungen zur gewählten Basis (Bild 12/13), per Klick übernehmbar. |
| **Passung finden** | Aus zulässigem kleinstem und größtem Spiel (negativ = Übermaß) alle Passungen, die vollständig im Bereich liegen (Anhang B.4), sortiert nach bevorzugten Passungen, Toleranzklassen erster Wahl und Ausnutzung der Spanne. |
| **Toleranzklassen** | Lage aller Toleranzfelder für allgemeine Zwecke (Bild 10/11) für ein Nennmaß, mit Tabelle der Abmaße und Grenzmaße. |

Alle Eingaben stehen in der URL, ein Link führt also wieder zur selben Ansicht.

## Rechenkern

`src/norm/` berechnet die Grenzabmaße aus den Tabellen 1 bis 5 von ISO 286-1 (Grundtoleranzen, Grundabmaße, Δ-Werte,
Sonderfälle wie M6 über 250 bis 315 mm). Der Test vergleicht das Ergebnis mit 5 492 Tabellenwerten aus ISO 286-2
(`src/norm/testdaten/iso286-2.json`, aus dem Normtext ausgelesen) sowie den Beispielen der Norm.

Bekannte Abweichung: ISO 286-2, Tabelle 31, nennt für za11 über 225 bis 250 mm ES = +1 100 µm; nach ISO 286-1 ergibt sich
820 + 290 = +1 110 µm. Das Tool rechnet nach Teil 1.

Die Anwendungshinweise zu den Passungen sind Richtwerte aus der Konstruktionspraxis und nicht Teil der Norm.

## Entwicklung

```
npm install
npm run dev      # Entwicklungsserver
npm test         # Tests
npm run build    # Build nach dist/
```

Pushes auf `main` werden über GitHub Actions auf GitHub Pages veröffentlicht (Pages-Quelle: „GitHub Actions“).
