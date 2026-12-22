# Verlauf Monster Show
- 22.12.2026 MT1 fertig (Zweig monster, Basis fix-zuzweit bd3d203). Dateien: Monster.html, src/monster/{arena,trucks,welt,vorbereiten,monsterMenue,monsterStart}.js, tests/test_monster.js.
  Tests: test_monster 15/15 (u. a. 2064 Startlagen, nirgends hängen), Profil 76/76, Golden 7/7 (Auto + Motorrad bitgleich), Physik, Autos, Kollisionen, Motorrad, Netz grün. Browser mit echten Tasten: Menü, Trick, Pause, Nochmal, 0 JS-Fehler, kein Speicherzuwachs über 4 Shows.
  Zeichenaufwand zu zweit: 32 Draw-Calls (Autorennen Wiese zu zweit: 186).
  Nicht geprüft: Ton nach Gehör, Bildrate auf echtem Mac, Handy/Touch.

## 22.12.2026 – Grafikstufen Normal / Schön / Ultra
- Neu `src/monster/monsterGrafik.js`: hängt sich hinter G1/G2/G4 (`R.Grafik.haken`). Schatten für die ganze Arena, Erde mit Körnung, Reifenspuren, Staub, Funken beim Plattfahren, Feueratem (Drache), Blaulicht (Feuerwehr), Konfetti nach Tricks.
- Drei Knöpfe im Menü, Taste G im Menü und während der Show. Standard „Schön“, eigener Speicher `monster.grafik.v1` (Auto/Motorrad behalten ihre Stufe).
- `src/grafik/grafik.js`: Schlüssel/Standard/Spiegelung nur bei `window.MONSTER` anders; `effekte.js`: neue Funktion `G.Effekte.teilchen`.
- Truck-Farben (Gummi, Chrom, Glas) minimal auf die Materialklassen von G1 gelegt.
- Zeichenschritte zu zweit (inkl. Schatten): Normal 36, Schön 90, Ultra 92. Bildrate auf echtem Mac NICHT gemessen.

## 22.12.2026 – Jonas-Stadion: Schilder, Flugzeug, Feuerwerk
- Neu `src/monster/fest.js` (reine Optik, alle Grafikstufen): vier Tafeln „JONAS STADION“, Doppeldecker mit Fahne „JONAS“ (von beiden Seiten lesbar), Feuerwerk beim Start, bei Tricks, bei platten Bussen, alle 11–17 s; Finale mit „JONAS“ aus Funken.
- `monsterStart.js`: Ergebniskarte erst 4,6 s nach Schluss (vorher 1,6 s), damit man das Finale sieht.
- Name steht einmal oben in fest.js (`NAME`).
