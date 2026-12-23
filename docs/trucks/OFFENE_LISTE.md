# Offene Liste – alle vier Spiele (Stand 22.12.2026)
- [x] Werkstatt für Autos, Motorräder, Monstertrucks, LKW
- [x] LKW-Rennen Stufe L1 (Fahren)
- [x] Handschaltung (je Spieler wählbar, Taste K im Menü; X hoch, Y runter; zu zweit rechts . und ,) – nur offline
- [x] 1. Fehler-Test: tests/crash_roboter.py, alle vier Spiele, alle Strecken außer Megastrecke; 35 von 36 Läufen sauber (Rest: dünner Pfosten im Motorrad-Wald)
- [x] 2. Autos schöner: Lack, Scheiben, Chrom; BMW, AMG, Audi und Mini neu geformt
- [x] 3. LKW: Ladung, Ladehof, Diesel, Hindernisse, Aufträge, Sattelzug mit einknickendem Anhänger
- [x] 4. Monster-Turnier und Duell, Räuber und Polizei, Trick-Duell
- [x] 5. Zeitlupe (Taste V), Startseite Spiele.html, gemeinsames Goldkonto
- [ ] 6. Ruckeln zu zweit auf dem M2 Max (Rückmeldung steht aus); Bildrate auf den echten Macs messen
- [x] 7a. Monster und LKW auf iPad/Handy (Trick-Knopf, Wasser, Hupe)
- [x] 7c. Lenken mit dem Finger (Lenkrad unter dem Daumen, Gas und Bremse rechts) in allen vier Spielen
- [x] 7b. Online: LKW, Monster (Jonas Stadion) und Handschaltung – eingespielt 22.12. 18:00 (git 9e4064f)
- [x] 8. Grafik Motorräder, Monstertrucks und LKW auf Auto-Niveau – eingespielt 23.12. (git c6c35ad); Bildrate auf M2 Max/iPad noch prüfen
- [x] 9. Welt schöner: Bäume, Tiere, Boden, Wasser, Zuschauer, Stadion – eingespielt 23.12. (git 2e4405d); offen: Mond, Unterwasser, Bildrate

## 10. Welten und Klangwelt (23.12.2026)
- Erledigt: Unterwasser, Mond, Regenbogenland neu (git 35679fa). Klangwelt fuer alle vier Spiele (Zweig klangwelt): Motoren, Reifen, Bremsen, Hupen, Unfaelle, Stadion, Tiere, Umgebung, Wetter, Hall. Zurueck zum alten Ton: src/config.js sound.klang = alt.
- Offen: Urteil nach Gehoer (Lautstaerken, Motorklang), Bildrate zu zweit auf M2 Max, iPad.

## 11. Klang 2 (23.12.2026, git b6931b8, eingespielt)
- Ton und Tacho aus einem Getriebe, Diesel leiser, eigener Motor je Motorrad/LKW/Monstertruck/Auto. Sicherung: GitHub Zweig klangwelt + Ordner Sicherung hier.
- Offen: Urteil nach Gehoer, Bildrate zu zweit (M2 Max), iPad.

## 12. Klang & Film, automatische Grafik (23.12.2026, git 1803868, eingespielt)
- Vier Regler, Musik je Spiel + Siegerstueck, Zeitlupe ohne Ruckeln, Film nach dem Rennen von selbst, Grafik Auto je Rechner. Sicherung: GitHub Zweig zeitlupe + Ordner Sicherung.
- Offen: Urteil nach Gehoer (Musik), Bildrate M2 Max zu zweit, iPad.

## 13. Cockpits, von oben, LKW-Werkstatt (23.12.2026 abends)
- [x] Innenräume je Modell in 3D, Spiegel, Wischer, Ansicht „von oben“ in allen vier Spielen – 478959a, eingespielt 17:16
- [x] LKW: Zustand, Werkstatt-LKW mit Team (Enter / V), zwei Ladehöfe, Beladen in Prozent, Gesamtwertung mit Treppchen – 49f176e, auf GitHub
- [x] Fehler behoben: Ladehof stand in den Alpen manchmal quer auf der anderen Straße (alle LKW hingen bei 2140 m)
- [x] 49f176e auf dem Mini eingespielt 18:30
- [x] Unterwasser: unter dem Glasdach keine Fische, kein Regen – 9154122, eingespielt 18:34
- [x] Große Monster-Arena: dreifache Fläche, platte Autos bleiben platt, Autotransporter (plattfahren = −1000) und Hubschrauber liefern neue, 11 Aufgaben, Mega-Rampe, zweiter Haigraben, Sprungfedern, Turbostreifen, Tore, Fass-Türme; auch zu zweit und online – fa5cdcf, eingespielt 19:21
- [x] Grafik-Voreinstellung überall Ultra („Auto“ bleibt wählbar) – fa5cdcf
- [x] GitHub: main auf fa5cdcf gebracht, alter Stand als Zweig stand-main-alt-2026-12-23 gesichert. Gespielt wird immer vom Mini.
