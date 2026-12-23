# PLAN „Monstertrucks“ (Arbeitstitel „Jonas Monster Show“) – 22.12.2026 – ENTWURF, noch nicht freigegeben
Wunsch Sebastian (21.10. / 22.12.2026): eigenes Spiel aus denselben Bausteinen wie Autorennen/Motorrad.
Name, Trucks und Farben sind eigene Erfindungen („Hot Wheels“ ist eine Marke von Mattel).

## Spielidee
Riesige Trucks in einer Arena: Autos plattfahren, springen, Tricks, Punkte-Combo. Kaputt gehen Schrottautos und Kisten, nie Menschen. Umkippen = Rolle und sofort weiter.
Modi: 1) Show (2 Minuten, wer sammelt mehr Punkte) · 2) Plattmachen (wer zerdrückt mehr Autos) · 3) Rennen auf den vorhandenen Strecken · später 4) Boss (Riesen-Dino aus Schrott)

## Was der Code schon hat (Zweig motorrad)
| Baustein | Datei | Nutzung |
|---|---|---|
| Eigenes Spiel über Schalter + eigene Startseite | Motorrad.html, src/moto/* | Muster 1:1: Monster.html, window.MONSTER, src/monster/* |
| Erlaubt-Liste je Spiel | spiele.json, src/kern/profil.js | neues Profil „monster“ |
| Auto-Arena mit Schanzen und Halfpipe | src/spass/spassArena.js | Grundlage der Show-Arena |
| Fassrolle, Schraube, Punkte, Combo, Computer-Tricks | src/spass/spassTricks.js | übernehmen, Backflip für Trucks neu |
| Eigene Fahrzeugmodelle | R.sonderbauten, src/moto/motoTypen.js | 4 Trucks als Sonderbau |
| Zwei Spieler, Garage, Sticker, Foto, Raketenstart | vorhanden | ohne Umbau |

## Wirklich neu
- Autos plattfahren: drüberrollen, Auto wird flach, Truck hüpft, Punkte. Heute prallt man an Fahrzeugen und Wracks ab. Größter und riskantester Teil.
- Fahrgefühl: hoher Schwerpunkt, weiche Federung, große Räder rollen über Hindernisse (Optik: Karosserie wippt)
- 4 Trucks (Vorschlag): Dino, Hai, Feuerwehr, Drache
- Tiefer Motorsound, Druckluft-Hupe, Schrott-Geräusche, Publikum

## Stufen (jede einzeln spielbar, mit Tests, Sicherung, Verlauf)
- [ ] MT1 spielbar: Monster.html, 2 Trucks, Arena, Autos plattfahren, allein und zu zweit
- [ ] MT2 Show: Punkte, Combo, Backflip, 2-Minuten-Uhr, Computer-Gegner
- [ ] MT3 alle 4 Trucks, Modi Plattmachen und Rennen, Garage, Geräusche
- [ ] MT4 Karte im Spieleportal, online über den Mini
- [ ] später Boss
Regel: Autorennen und Motorrad bleiben bitgleich (test_physik, test_kern_golden, test_moto*).

## Offen für Sebastian
1. Welche vier Trucks wollen die Kinder?
2. Zuerst Arena-Show (Vorschlag) oder zuerst Rennen?
