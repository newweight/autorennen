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

## 22.12.2026 (nachmittags) – Laden, großes Stadion, Wetter
- Laden: Server packt die Skripte (gzip), der Browser behält sie (Kennung ?v=). Im Netz-Nachbau erstes Öffnen 6,8 → 4,4 s, danach 6,7 → 2,9 s (Messung mit dem neuen, größeren Stadion). Ladeanzeige in allen drei Spielen.
- Jonas Stadion dreimal so viel Fläche: stadion.js (Ränge, Dach, Publikum, Videowände), gefahr.js (Rechenkern der Gefahren), gefahrWelt.js (Optik). Kraft 100, 3 Leben, Computer-Trucks (allein 3, zu zweit 2), 3 Minuten.
- Alter Fehler behoben: stehender Truck kam nach einem Hügel manchmal nicht mehr rückwärts weg.
- Wetter: neuer zugFaktor (Beschleunigung), stärkere Werte für Kurve/Bremse, Wind schiebt/bremst, Hagel rüttelt. Computerfahrer planen erstmals mit Wetter (vorher fuhren sie bei Schnee so schnell wie im Trockenen). Monster: Wetterwahl im Menü (Taste R).
- Tests: 16 Testdateien grün, neu test_monster_gefahr.js (32 Prüfungen). Nicht geprüft: Ton, echte Bildrate, Touch.
- Zweig monster = 35501f6. Offen: Werkstatt für alle drei Spiele (teile.js und halle.js geschrieben, Oberfläche fehlt), LKW-Rennen (PLAN_LKW_2026-12-22.md), Ruckeln zu zweit am M2 Max.

## 22.12.2026 – Nachtrag
- Stand 5680e0c: neue Schrottautos und Busse in echten Maßen, Arztkoffer wirkt immer (Heilung + Schutzblase).
- Werkbank-Weg eingerichtet: Claude spielt Updates jetzt selbst auf den Mac mini (Vorlage: bruecke/cowork/spiel_update_vorlage.txt).
- Stand 01fbc0b: Jonas Werkstatt für Autos, Motorräder und Monstertrucks (Lack, Muster, Glanz, Felgen, Neon, Aufsätze, Heck, Turbo-Spur, Schilder, Tuning; „Alles frei“ oder „Verdienen“). Eingespielt 14:10 Uhr, alle drei Seiten antworten.
- Nächster Schritt: LKW-Rennen Stufe L1.

## 22.12.2026 – LKW-Rennen Stufe L1 gebaut
- Eigene Seite LKW.html (Karte „LKW-Rennen“ im Autospiel, Taste L). Vier LKW: Kipper, Paketwagen, Milchlaster, Holzlaster. Strecken: Wiese, Wald, Wüste, Alpen, Dino.
- Anders fahren: Bremsen werden heiß (Leertaste/E = Wasser, Tank füllt sich je Runde), Kippen in zu schnellen Kurven, Berge, Windschatten, Turboloch, Hupe (Tiere rennen weg).
- Übernommen: Strecken, Menü, Grafikstufen, Wetter, Gegner, Pokal, zu zweit, Werkstatt. Neu nur src/truck/* (4 Dateien) und src/cars/bau.js (Baukasten, vorher in Monster).
- Geprüft: test_lkw 14/14, Rennen auf allen fünf Strecken ohne Hänger. Nicht geprüft: Ton, echte Bildrate, Touch.
- Nächster Schritt: L2 Ladung verlieren.

## 22.12.2026 – Schaltung, Crash-Roboter, Autolack
- Handschaltung in allen vier Spielen (src/physics/schaltung.js), je Spieler wählbar, Automatik unverändert.
- tests/crash_roboter.py fährt gegen alles; behoben: Kühe, Laternen/Schilder/Startbogen seitlich, Ecken bei LKW/Monster, Warnschilder, Wegweiser Motorrad.
- Autolack/Scheiben/Chrom spiegeln (src/grafik/grafik.js), nur Schön und Ultra. Zurück: git-Stand 2b21348.

## 22.12.2026 – Liste Punkte 2 bis 5
- LKW-Ladung/Ladehof/Aufträge (src/truck/ladung.js), Sattelzug (src/truck/sattel.js).
- Räuber und Polizei + Trick-Duell (src/spass/jagd.js), Monster-Turnier/Duell (src/monster/turnier.js, Taste B im Menü).
- Zeitlupe (src/spass/zeitlupe.js, Taste V auf der Ergebnistafel), Startseite Spiele.html, gemeinsames Gold (src/ui/goldkonto.js; alte Stände bleiben als Sicherung im Browser).
- Zurück auf den Stand davor: git 0341081.

## 22.12.2026 abends – Finger-Lenkrad und Online
- Finger-Lenkrad: src/ui/touchLenken.js, alle vier Spiele (eingespielt, git fd2120c).
- Online: LKW (server/lkwSim.js, src/truck/lkwOnline.js), Monster (server/monsterSim.js, src/monster/monsterOnline.js), Handschaltung (src/physics/schaltung.js). Test: tests/test_lkw_netz.js. Stand git 9e4064f.
- Der Mac mini war beim Einspielen nicht erreichbar (ab ca. 17:00).
- 18:00: nach Tailscale-Neustart eingespielt, Server meldet lkw/monster/hs = true. Sicherung: Zweig stand-final-2026-12-22.

## 23.12.2026 – Grafik für Motorräder, Monstertrucks und LKW
- Neuer Formen-Baukasten src/cars/form.js; Motorräder und Fahrer src/moto/motoForm.js; Monstertrucks src/monster/trucks.js; LKW src/truck/lkwModell.js; Lack und Stadion-Spiegelung src/grafik/grafik.js.
- Maße, Fahrverhalten und Werkstatt-Teile unverändert. Dreiecke je Fahrzeug deutlich mehr als vorher (Motorrad ca. 20.000, Monster/LKW ca. 32.000 bis 50.000): Bildrate zu zweit auf M2 Max und iPad noch zu prüfen.
- Eingespielt, git c6c35ad. Zurück auf den Stand davor: 9e4064f (Zweig stand-final-2026-12-22).

## 23.12.2026 – Die ganze Welt schöner
- Pflanzen/Felsen: src/grafik/natur.js (nah Blätter, fern einfache Form); Boden und Wasser: src/grafik/boden.js; Tiere: src/world/tierform.js; Zuschauer: src/world/leute.js; Stadion (Logen, Banden, Geländer): src/monster/stadion.js.
- Fahren und Zusammenstöße unverändert (Kasten-Kühe bleiben unsichtbar als Stoßkörper). Referenz tests/golden für Strecken neu geschrieben, nur Zeichen-Werte.
- Pflanzen, Boden, Wasser, Hügel nur in Schön und Ultra; Tiere, Zuschauer und Stadion in allen Stufen.
- Eingespielt, git 2e4405d. Zurück: c6c35ad (nur Fahrzeuge neu) oder 9e4064f (alles alt).
- Offen: Bildrate auf M2 Max zu zweit und iPad; Mond und Unterwasser kaum verändert.

23.12.2026: Welt schoener 3 (35679fa) und Klangwelt eingespielt; Pruefungen gruen, Hoerprobe Hoerprobe_Klangwelt.mp3.

23.12.2026: Klang 2 (b6931b8) eingespielt und gesichert.

23.12.2026 07:34: Klang & Film (1803868) eingespielt und gesichert.

23.12.2026 abends: Cockpits (478959a) eingespielt. LKW-Werkstatt (49f176e) gebaut und geprüft: 31 Node-Testdateien, Browsertests, Online-Test mit zwei Seiten, 51 von 51 Computer-Rennen im Ziel, Wetter/Wind in allen vier Spielen gemessen. Rücksprung: 478959a.

23.12.2026 19:21: Große Arena und Ultra-Voreinstellung (fa5cdcf) eingespielt. Geprüft: Kern-Test 24 Punkte, alle Node-Tests, Online mit zwei Seiten 60 s gleich, zu zweit in Normal und Schön, solo in Ultra. Nicht prüfbar: echte Bildrate, iPad, Ton. Rücksprung: 9154122.
