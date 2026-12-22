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

## 22.12.2026 – Rennen auf allen Strecken, Maske weg, Looping
- Neu `src/monster/strecken.js`: Monster-Rennen auf Wiese, Wald, Wüste, Fantasie, Dino, Alpen, Formel 1, Mond, Unterwasser, Regenbogenland. Straßen unverändert, alte Hindernisse aus (Welt `monster` in vorbereiten.js), dafür: Schrottautos, Busse, Kistenwände, Baumstämme, Erdrampen, Bodenwellen, Schlamm und je Strecke ein Themen-Hindernis (Heuballen, Holzstapel, Kaktus, Geschenk, Dino-Ei, Schneemann, Reifenstapel, Kristall, Schatzkiste, Lutscher). Grundregel: nichts hält auf; Plattfahren/Tricks geben Turbo.
- `arena.js` `schritt()` rechnet mit eigener Welt (`w.huegel`, `w.rad`, `w.frei`), Arena bitgleich. Trucks auf Strecken 70 % groß. 3 Computer-Trucks (leicht), 1 Runde (Fantasie 2).
- Turbo-Effekte: Drache Feuer, Hai und Feuerwehr Wasser, Dino grüner Dampf (Schön/Ultra). Jonas-Bögen, Flugzeug, Feuerwerk auch auf Strecken.
- Alle Spiele: dunkler Rand + Tempo-Streifen („Maske“) entfernt (`effekte.js`, `RAND = false`).
- Alle Spiele: im Looping fällt niemand mehr herunter (`config.fantasie.looping.nieFallen`, `minTempo` 9 m/s); altes Verhalten per Schalter, beide getestet.
- Tests: `tests/test_monster_strecken.js` neu; alle 10 Strecken mit 4 Computer-Trucks durchgefahren (alle im Ziel, längster Stillstand 0,1 s).

## 22.12.2026 – Monstertrucks in der Auswahl des Autorennens
- Autorennen, Schritt „Modus“: Karte „Monstertrucks“ (Klick oder Taste T) öffnet Monster.html. Dort „Zum Autorennen“ zurück. Motorrad-Menü unverändert.

## 22.12.2026 – Maßstäbe geprüft
- Stunt-Arena (Autorennen): Fahrbahn 40 → 28 m, Kamera nah und straff (nur dort, danach zurück). Auto bei 94 km/h 16 % statt rund 10 % der Bildhöhe breit.
- Monster-Strecken: Kamera 9,5/12,5 → 7,2/8,8 m; Truck 16 % statt 13 %.
- Alle 11 Auto-Strecken: gleicher Maßstab (Auto 1:1, Straße 12–16 m), nichts geändert. Motorrad unverändert (Stunt-Park hat weiter 40 m breite Fahrbahn).
- Nachgeholt: test_r4 und test_spass_s6 waren seit dem Raketenstart rot (gewollte Änderung, nicht Halfpipe/Mini); Tests messen jetzt ohne Raketenstart, beide grün.
