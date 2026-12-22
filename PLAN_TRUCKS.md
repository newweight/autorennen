# PLAN „Trucks“ (Arbeitstitel „Jonas Truck Rennen“) – 23.10.2026
Basis: Kopie Autorennen v33 (eigenes Spiel, eigener Ordner ~/Documents/Trucks-Projekt, Autorennen bleibt unberührt).
Entscheidungen Sebastian: Solo-LKW zuerst (Anhänger später), keine Sprungschanzen/Loopings, ~halb so viele Hindernisse, keine Fantasie- und Formel-1-Strecke.

## Spielidee „Lieferrennen“
- Jeder LKW hat sichtbare Ladung. Wertung = Platz + Ladung im Ziel (Lieferpunkte). Schnell UND vorsichtig fahren lohnt sich.
- Ladung geht verloren bei: zu schnellen Kurven (Querbeschleunigung), Crash, harten Bodenwellen/Schlaglöchern, Vollbremsung. Verlorene Teile fallen sichtbar auf die Straße und werden zu Hindernissen für die anderen.
- „Ladehof“ an der Strecke (wie Boxengasse): reinfahren, anhalten, Kran/Gabelstapler lädt nach (3–5 s), Diesel nachtanken. Taktik: anhalten kostet Zeit, bringt Punkte.
- Diesel: Verbrauch nach Gas und Ladung; leer → nur Schritttempo bis zum Ladehof (nie liegenbleiben – kindgerecht).
- Ladungsarten (wählbar, unterschiedliches Fahrverhalten):
  Kies/Sand (Kipper): schwer, langsam, verliert wenig · Kisten/Pakete: mittel, fallen leicht · Tankwagen Milch: schwappt in Kurven (Masse schiebt) · Baumstämme: rollen bei Schräglage · Eier/Glas: zerbrechlich, doppelte Punkte.
- Spaß-Extras: Hupe (mehrstimmig), Lichthupe, Blinker, Druckluftbremse-Zischen, Rückfahrpiepser, Kippmulde am Ziel kippen.

## Stufen
- [ ] T1 spielbar: Kopie, Strecken/Hindernisse reduzieren, 3–4 Solo-LKW (Kipper, Kastenwagen, Tankwagen, Langholz) mit LKW-Physik (Masse, Beschleunigung, Bremsweg, Wendekreis, Vmax ~90), Cockpit hoch, Dieselsound, KI an LKW angepasst
- [ ] T2 Ladung & Ladehof: Ladungs-Physik, Verlust + Teile auf der Straße, Ladehof mit Nachladen/Tanken, Lieferpunkte, Ergebnis
- [ ] T3 Feinschliff: Garage/Upgrades (Motor, Bremsen, Ladungssicherung), Hupe/Extras, Bildkontrolle, Gegenlesen, Tests
- [ ] T4 Online über den Mini (eigener Bereich im Spielserver)
- [ ] später: Sattelzug mit Anhänger (knickt ein), Lieferaufträge A→B mit Zeitvorgabe
Jede Stufe: Prüfplan (Gegenlesen, Tests, Bildkontrolle), Sicherung, Verlauf.

## Nachtrag 22.12.2026 – Abgleich mit dem Code (Stand: T1 nicht begonnen)
- Basis nicht mehr Kopie von v33, sondern wie das Motorrad: eigene Startseite + src/truck/* im selben Repo (Zweig motorrad). So kommen Grafik, Garage, zu zweit und Fehlerbehebungen automatisch mit.
- Vorhanden: Abschleppwagen-Modell (src/world/abschleppwagen.js, verkehr.js) als Vorlage für den Bau eines LKW; Werkstatt neben der Strecke (src/world/garage.js) mit Platzsuche, Anhalten und Computer-Anfahrt → Vorlage für den Ladehof; Hindernisse, die auf der Straße liegen und denen Computer-Gegner ausweichen → Vorlage für verlorene Ladung.
- Neu: LKW-Fahrwerte und 4 Modelle, Ladung mit Verlust, Diesel, Lieferpunkte.
- Seit 23.10. hinzugekommen und für LKW auszuschalten: Trampolin, Kanone, Tricks, Magnet-Röhre (über das Profil „truck“ in spiele.json).
