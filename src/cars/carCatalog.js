// ============================================================
// Auto-Katalog: datengetriebene Liste aller wählbaren Autos.
// Jedes Auto hat Fahrwerte (für Vehicle), eine Karosserie-Form (für den
// carBuilder) und kindgerechte Texte. Neue Autos = nur hier einen Eintrag ergänzen.
//
// Felder je Auto:
//   id, name (Anzeige), marke, modell, generischerName (ohne Markenname),
//   farbe (Hauptfarbe, hex), farbe2 (optional: zweite Farbe, z. B. Dach/Oberteil),
//   farbeName, karosserie (siehe KAROSSERIEN), variante (optional, Feinform),
//   fahrwerte { vMax m/s (Runde 3: 220–270 km/h, als km/h / 3.6 notiert), beschleunigung m/s², bremsen m/s², rueckwaertsMax m/s,
//               wendigkeit rad/s, grip 0..1, masse kg, laenge m, breite m },
//   beschreibung (ein kindgerechter Satz)
//   waehlbar (optional): false = nicht im Spielermenü und NICHT als Computer-Gegner verteilen
//                        (z. B. der Streifenwagen, den nur das Spiel selbst einsetzt). Fehlt das Feld = wählbar.
//   abmessungen { laenge, breite, hoehe, radstand, ueberhangVorn (m), radRadius (+radRadiusHinten),
//                 radBreite (+radBreiteHinten), felgeZoll (+felgeZollHinten) } – echte Maße, nur für die Optik
//                 (die Physik nutzt weiter fahrwerte.laenge/breite)
//   optionen (optional) { dach: 'offen'|'zu', lack: <Schlüssel aus lackVarianten> } – Standardwerte je Auto; wirken über carBuilder.bauen(auto, opt)
//                 (opt überschreibt auto.optionen). Für Gegner: Object.assign({}, auto, { optionen: { dach: 'zu', lack: 'gulf' } }) – den
//                 Katalogeintrag selbst nie verändern. Derzeit nur 'troc-cabrio' (Verdeck + Lackvarianten blau/gulf, siehe src/cars/dach.js).
//   lackVarianten (optional) { <name>: { farbe, farbeName, form: { … nur überschriebene Felder } } } – '{}' = Katalogfarbe
//   form { … } – Silhouetten-Merkmale für den carBuilder (siehe TYP_STANDARD in carBuilder.js):
//                 Höhen als Anteil von hoehe, Längspositionen als Anteil von laenge (0 = Front, 1 = Heck),
//                 x-Lagen als Anteil der halben Breite, Detailgrößen (b, h) in Metern
//
// Balance: Der Formel-Renner ist das schnellste Auto (280 km/h, extreme Haftung), der Porsche der
// schnellste Straßenwagen, aber rutschiger; der Multivan ist langsam, aber sehr stabil. Kein Auto ist hoffnungslos – wer sauber fährt,
// gewinnt mit jedem (Computergegner werden über tempoFaktor/Gummiband angepasst).
// ============================================================
window.Rennspiel = window.Rennspiel || {};

(function () {
  const R = window.Rennspiel;

  /** Erlaubte Karosserie-Typen (Reihenfolge nur zur Anzeige). */
  const KAROSSERIEN = ['cabrio', 'van', 'limousine', 'sportwagen', 'coupe', 'kombi', 'kleinwagen', 'suv', 'formel'];

  const katalog = [
    {
      id: 'troc-cabrio',
      name: 'VW T-Roc Cabrio',
      marke: 'Volkswagen', modell: 'T-Roc Cabriolet R-Line Edition Blue',
      farbe: 0x4d6fe0, farbeName: 'Mattblau',   // Facelift ab 2022, „Edition Blue“: mattes Blau (Lambert-Material = matt), schwarze 19-Zoll-Felgen
      karosserie: 'cabrio',
      // Quelle Maße: auto-data.net (T-Roc I Cabriolet): 4268 × 1811 × 1522 mm, Radstand 2630 (meinauto.de: „4,27 m“, Räder 17/18/19 Zoll);
      // R-Line Edition: 19 Zoll mit 235/40 R19 → Reifenradius ≈ 0,335 m
      abmessungen: { laenge: 4.268, breite: 1.811, hoehe: 1.522, radstand: 2.630, ueberhangVorn: 0.87,
        radRadius: 0.335, radBreite: 0.235, felgeZoll: 19 },
      // Optionen (auto.optionen = { dach, lack } oder carBuilder.bauen(auto, { dach, lack })):
      //   dach: 'offen' (Standard) | 'zu'  – Anfangszustand des Stoffverdecks (umschalten im Spiel: src/cars/dach.js)
      //   lack: 'blau' (Standard, Mattblau) | 'gulf' (hellblau mit orangen Streifen, siehe lackVarianten)
      optionen: { dach: 'offen', lack: 'blau' },
      // Lackvarianten: überschreiben farbe/farbeName und mischen form-Felder dazu (nur diese Felder, Rest bleibt)
      lackVarianten: {
        blau: {},
        gulf: { farbe: 0x95d9f2, farbeName: 'Gulf-Hellblau mit orangen Streifen', form: { gulfStreifen: 0xffa02a } },
      },
      // Merkmale (Facelift): SUV-Höhe, hohe Gürtellinie, schmale LED-Scheinwerfer mit LED-Leiste durch den Grill, R-Line-Front mit großen
      // Lufteinlässen, 2 Türen, kurze Heckklappe mit Lippe, durchgehend rote Rückleuchten, Diffusor + Trapez-Endrohre, Überrollbügel,
      // schwarzes Stoff-Klappverdeck (Dach: Zustand „zu“), schwarze 19-Zoll-Felgen, schwarze Sitze
      form: {
        sill: 0.165, nase: 0.56, haubeH: 0.655, guertel: 0.67, deck: 0.66, heckH: 0.645,
        scheibeUnten: 0.335, dachVorn: 0.445, dachHoehe: 0.975, verdeck: [0.80, 0.93], verdeckFlach: 0.55,
        frontNeigung: 0.12, heckNeigung: 0.12, eckVorn: 0.30, eckHinten: 0.24, kotfluegel: 0.07, wolbung: 0.03,
        tueren: 2, verkleidung: true, spiegelFarbe: 'schwarz', felgeFarbe: 0x1a1b1e, felgeSpeichen: 10,
        licht: { form: 'schmal', x: 0.72, y: 0.545, b: 0.36, h: 0.075 }, tfl: 'leiste', grill: 'leiste', grillChrom: false, tflH: 0.02, tflVor: 0.034, tflN: 10, einlass: 'rline', nebel: false,
        logo: { y: 0.0, r: 0.065 }, logoHeck: { y: 0.60, r: 0.05 },
        rueck: { form: 'eckig', y: 0.585, h: 0.095, x0: 0.16, x1: 0.96, verbinder: true }, spoiler: 'lippe', lippe: { dy: 0.008, dick: 0.02, tief: 0.09, neig: -0.07 },
        diffusor: true, diffusorX: 0.80, diffusorH: 0.12, endrohre: { n: 2, form: 'trapez', x: 0.70, r: 0.05 },
        kennzeichenY: 0.275, kennzeichenHY: 0.40, sitzFarbe: 0x2a2c32, ueberrollbuegel: true,
        // Verdeck (geschlossen): schwarzer Stoff, kleine Heckscheibe, Türscheiben + Seitenscheibe hinten
        dach: { hinten: 0.79, ende: 0.935, abfall: 0.03, fenster: [[0.0, 0.60], [0.645, 0.775]], heckGlasAb: 0.50, heckVerjuengung: 0.05 },
      },
      fahrwerte: {
        vMax: 230 / 3.6, beschleunigung: 4.8, bremsen: 20, rueckwaertsMax: 8,
        wendigkeit: 2.0, grip: 0.85, masse: 1400, laenge: 4.27, breite: 1.83,
      },
      beschreibung: 'Ohne Dach fährt es sich am schönsten – und er ist ein Allrounder.',
      generischerName: 'Blaues Cabrio',
    },
    {
      id: 'multivan',
      name: 'VW Multivan 6.1',
      marke: 'Volkswagen', modell: 'T6.1 Multivan Edition',
      farbe: 0xcb975e, farbe2: 0x15171a, farbeName: 'Kupferbronze, Dach schwarz',   // Kupferbronze Metallic, Dach + Dachkante schwarz (Edition)
      karosserie: 'van',
      // Quelle Maße: ultimatespecs.com T6.1 L1H1: 4904 × 1904 × 1970 mm, Radstand 3000, Spur 1624/1630; Reifen 215/60 R17
      // (Edition: schwarz glänzende 18/19-Zoll-Felgen → hier 19 Zoll, Reifenradius 0,35 m)
      abmessungen: { laenge: 4.904, breite: 1.904, hoehe: 1.970, radstand: 3.000, ueberhangVorn: 0.99,
        radRadius: 0.35, radBreite: 0.235, felgeZoll: 19 },
      // Merkmale: Kasten, kurze schräge Haube, riesige steile Frontscheibe, flaches schwarzes Dach, Fenster (Fahrertür, B-Säule,
      // Schiebetür, hinten) mit schwarzen Säulen, Schiebetür-Schiene, T6.1-Front (Chrom-Lamellen + Chromspange bis zu den Scheinwerfern,
      // großes VW-Logo, schwarzer Stoßfänger mit Nebelscheinwerfern), steile Heckklappe mit großer Scheibe, hohe Rückleuchten,
      // MULTIVAN-Schriftzug, schwarze Dekorleisten (rot abgesetzt) hinten und seitlich
      form: {
        sill: 0.175, nase: 0.53, haubeH: 0.60, guertel: 0.64, deck: 0.58, heckH: 0.63,
        scheibeUnten: 0.19, dachVorn: 0.335, dachHinten: 0.975, heckscheibeEnde: 0.996, heckTyp: 'steil',
        frontNeigung: 0.12, heckNeigung: 0.04, eckVorn: 0.30, eckHinten: 0.14, tumble: 0.07, wolbung: 0.03,
        kotfluegel: 0.06, kontrastdach: true, schiebetuer: 0.726, tueren: 2, spiegelFarbe: 'schwarz',
        fenster: [[0.275, 0.455], [0.487, 0.715], [0.738, 0.915]], tuerFugen: [0.298, 0.471, 0.726],
        felgeFarbe: 0x30333a, felgeSpeichen: 10,
        scheibenRand: true, schiebetuerGriffVorn: true, seitenDeko: { h: 0.095 }, seitenLinie: { y: 0.43, z0: 0.31, z1: 0.94, n: 8 }, seitenBlinker: { y: 0.455 },
        // Front: Scheinwerfer mit Tagfahrlicht, oben 4 Chrom-Lamellen + Chromrahmen, dicke Chromspange bis unter die Scheinwerfer,
        // unteres breites Grillfeld, großes VW-Logo, schwarzer Stoßfänger mit Nebelscheinwerfern
        licht: { form: 'eckig', x: 0.77, y: 0.475, b: 0.37, h: 0.115, blende: 0.4 }, tfl: 'linie', grill: 'van', nebel: true, nebelX: 0.86,
        grillHoehe: 0.17, grillLeisten: 4, grillRahmen: true, chromSpange: { x: 0.85, y: -0.098, d: 0.03 },
        grillUnten: { y: -0.22, h: 0.18, b: 1.36, n: 4, seg: 4 }, logo: { y: -0.045, r: 0.085 },
        stossBreite: 1.78, stossHoehe: 0.27, stossY: 0.03, stossForm: 'seiten', stossInnen: 0.58,
        // Heck: hohe LED-Rückleuchten, große Scheibe mit Lackrahmen + Wischer + dritte Bremsleuchte, VW-Logo, MULTIVAN-Schriftzug,
        // Kennzeichenmulde, Griffleiste, schwarze Dekorleiste mit rotem Strich + EDITION, Reflektoren
        rueck: { form: 'hoch', y: 0.44, h: 0.36, x0: 0.80, x1: 0.96, balken: 2 }, endrohre: { n: 0 }, spoiler: null,
        heckGlas: { oben: 0.2, wischer: { x: 0, y: 0.67, l: 0.58 }, bremsleuchte: { y: 0.955, b: 0.36 } },
        logoHeck: { y: 0.553, r: 0.075 }, schriftzug: { text: 'MULTIVAN', x: -0.66, y: 0.513, h: 0.033, b: 0.26, farbe: 0xa9adb3 },
        heckMulde: { y: 0.42, h: 0.28, bo: 1.30, bu: 1.10 }, heckGriff: { y: 0.292, b: 0.28, h: 0.06 },
        heckDeko: { y: 0.221, h: 0.045, x: 0.79, n: 6 }, schriftzug2: { text: 'EDITION', x: 0.56, y: 0.221, h: 0.02, b: 0.22, farbe: 0xa9adb3 },
        reflektoren: { x: 0.88, y: 0.231 },
        kennzeichenY: 0.235, kennzeichenHY: 0.44, leistenSeg: 0.14,
      },
      fahrwerte: {
        vMax: 220 / 3.6, beschleunigung: 4.4, bremsen: 18, rueckwaertsMax: 7,
        wendigkeit: 1.6, grip: 0.84, masse: 2200, laenge: 4.90, breite: 1.90,
      },
      beschreibung: 'Groß, schwer und kaum aus der Spur zu bringen – der Bus für die ganze Familie.',
      generischerName: 'Bronzefarbener Familienbus',
    },
    {
      id: 'passat',
      name: 'VW Passat Variant',
      marke: 'Volkswagen', modell: 'Passat B8 Variant Facelift',
      farbe: 0x212429, farbeName: 'Schwarz',   // Deep Black Perleffekt (dunkel, leichter Glanz über hellere Tornadolinie)
      karosserie: 'kombi',
      // Quelle Maße: angurten.de (Passat B8 Variant Facelift ab 2019): 4882 × 1832 (2083 mit Spiegeln) × 1477 mm (mit Dachreling),
      // Radstand 2791, Spur 1584/1568; Reifen 235/45 R18
      abmessungen: { laenge: 4.882, breite: 1.832, hoehe: 1.477, radstand: 2.791, ueberhangVorn: 0.92,
        radRadius: 0.334, radBreite: 0.235, felgeZoll: 18 },
      // Merkmale: langes Kombi-Dach mit steiler Heckklappe, Alu-Dachreling, Chrom-Fensterrahmen inkl. drittem Seitenfenster,
      // Tornadolinie, Chrom-Schwellerleiste, Front mit LED-Leiste zwischen schmalen Scheinwerfern + Chromgrill + VW-Emblem,
      // Einlässe mit Chromrahmen, geteilte Rückleuchten, PASSAT-Schriftzug, 2 trapezförmige Endrohre, 10-Speichen-Alu
      form: {
        sill: 0.135, nase: 0.545, haubeH: 0.645, guertel: 0.655, deck: 0.70, heckH: 0.69, dachHoehe: 0.97,
        scheibeUnten: 0.305, dachVorn: 0.47, scheibeWoelb: 0.08, dachHinten: 0.885, heckscheibeEnde: 0.985, heckTyp: 'steil', dachAbfall: 0.06,
        frontNeigung: 0.15, heckNeigung: 0.15, eckVorn: 0.27, eckHinten: 0.30, kotfluegel: 0.05, tumble: 0.16, tornado: true,
        leistenSeg: 0.2, fensterleiste: 'chrom', fensterRahmen: 'chrom', schwellerLeiste: true, spiegelBlinker: true,
        fenster: [[0.318, 0.527], [0.549, 0.712], [0.732, 0.925]], felgeFarbe: 0xcfd3d8, felgeSpeichen: 10,
        dachreling: true, relingFarbe: 0xb9bfc7, relingEnden: [0.05, -0.01],
        licht: { form: 'schmal', x: 0.69, y: 0.48, b: 0.40, h: 0.08 }, tfl: 'leiste', tflY: 0.045,
        grill: 'quer', grillLeisten: 5, grillHoehe: 0.17, grillY: -0.045, grillRahmen: true, logo: { y: -0.04, r: 0.062 },
        einlass: 'chromrahmen', nebel: false,
        rueck: { form: 'geteilt', y: 0.625, h: 0.085, x0: 0.36, xm: 0.70, xf: 0.73, x1: 0.95 },
        logoHeck: { y: 0.635, r: 0.056 }, schriftzug: { text: 'PASSAT', y: 0.575, h: 0.04, b: 0.42 },
        heckLeiste: { x: 0.80, y: 0.30 }, dachBremsleuchte: true,
        endrohre: { n: 2, form: 'trapez', x: 0.62 }, diffusor: 'glatt',
        kennzeichenY: 0.275, kennzeichenHY: 0.46,
      },
      fahrwerte: {
        vMax: 240 / 3.6, beschleunigung: 5.3, bremsen: 21, rueckwaertsMax: 8,
        wendigkeit: 1.9, grip: 0.87, masse: 1550, laenge: 4.88, breite: 1.83,
      },
      beschreibung: 'Der ruhige Alleskönner: nicht der Schnellste, aber immer sicher unterwegs.',
      generischerName: 'Schwarzer Kombi',
    },
    {
      id: 'porsche-911',
      name: 'Porsche 911 Carrera',
      marke: 'Porsche', modell: '911 Carrera (992.2)',
      farbe: 0x4a66d6, farbeName: 'Enzianblau',
      karosserie: 'sportwagen', variante: 'heckmotor',
      // Quelle Maße (Porsche-Datenblatt 992.2 Carrera Coupé, ab 2024): 4542 × 1852 (2033 mit Spiegeln) × 1298 mm, Radstand 2450, Spur 1591/1557;
      // Mischbereifung 235/40 ZR19 vorn / 295/35 ZR20 hinten. Motor (nur Doku): 3,0-l-Boxer-Biturbo, 394 PS, 450 Nm, 294 km/h, 0–100 in 4,1 s.
      abmessungen: { laenge: 4.542, breite: 1.852, hoehe: 1.298, radstand: 2.450, ueberhangVorn: 0.98,
        radRadius: 0.335, radRadiusHinten: 0.357, radBreite: 0.235, radBreiteHinten: 0.295, felgeZoll: 19, felgeZollHinten: 20 },
      // Merkmale: flache Haube zwischen hochstehenden Kotflügeln mit runden LED-Scheinwerfern, Fließheck, breite Hüften, durchgehendes
      // rotes Leuchtband mit PORSCHE-Schriftzug, Lamellen-Motordeckel mit integriertem Spoiler, 2 trapezförmige Endrohre, 5 Doppelspeichen
      form: {
        sill: 0.14, nase: 0.385, haubeH: 0.70, guertel: 0.715, deck: 0.70, heckH: 0.64,
        scheibeUnten: 0.335, dachVorn: 0.50, dachHinten: 0.62, heckscheibeEnde: 0.915, heckTyp: 'fliess', dachAbfall: 0.03,
        frontNeigung: 0.10, heckNeigung: 0.06, eckVorn: 0.50, eckHinten: 0.34, huefteV: 0.03, huefteH: 0.095, huefteHBreite: 1.45,
        kotfluegel: 0.14, kotfluegelH: 0.15, schulterX: 0.85, tumble: 0.24, heckVerjuengung: 0.25, haubenBuckel: -0.05, spiegelForm: 'sport', tueren: 2,
        fenster: [[0.385, 0.625], [0.633, 0.73]], fensterRahmen: 'schwarz',
        felgeFarbe: 0xc6cad1, felgeSpeichen: 'doppel',
        licht: { form: 'rund', vier: true, x: 0.78, y: 0.54, b: 0.23, z: 0.5 }, tfl: 'ring', grill: 'keiner', einlass: '992',
        lippeB: 0.6, radSpalt: 0.035, einlassY: 0.235, einlassX: 0.64, einlassB: 0.32, einlassH: 0.18, kennzeichenY: 0.235,
        logo: { stil: 'porsche', y: -0.1, r: 0.036 }, haubenFugen: { z0: 0.9, x0: 0.42, x1: 0.58 },
        seitenBlinker: { y: 0.48, z: 0.30, l: 0.18, h: 0.018, farbe: 0xe8ecf0, schild: false },
        rueck: { form: 'band', y: 0.58, h: 0.075, x0: 0.34, x1: 0.85, rot: 0.02 },
        schriftzug: { text: 'PORSCHE', y: 0.567, h: 0.03, b: 0.62, luecke: 12, vor: 0.022 },
        schriftzug2: { text: '911', y: 0.43, h: 0.05, b: 0.2, luecke: 0.8 },
        motorgitter: true, motorgitterB: 0.5, motorgitterN: 8, motorgitterBremse: true, motorgitterZ1: 0.2, spoiler: 'integriert',
        diffusor: 'glatt', diffusorY: 0.205, diffusorH: 0.2, diffusorX: 0.68,
        reflektoren: { x: 0.82, y: 0.275, b: 0.08, h: 0.025, farbe: 0xff8a1a },
        endrohre: { n: 2, form: 'trapez', x: 0.50, r: 0.05 }, kennzeichenHY: 0.36,
      },
      fahrwerte: {
        vMax: 270 / 3.6, beschleunigung: 7.4, bremsen: 25, rueckwaertsMax: 9,
        wendigkeit: 2.1, grip: 0.88, masse: 1450, laenge: 4.54, breite: 1.85,
      },
      beschreibung: 'Das schnellste Auto von allen – aber in den Kurven rutscht es gern mal.',
      generischerName: 'Blauer Sportwagen',
    },
    {
      id: 'bmw-m4',
      name: 'BMW M4',
      marke: 'BMW', modell: 'M4 Coupé',
      farbe: 0xffc400, farbe2: 0x2a2c30, farbeName: 'Gelb',
      karosserie: 'coupe',
      // Quelle Maße: vehiclesizes.com / BMW Presse (M4 Coupé G82): 4794 × 1887 × 1393 mm, Radstand 2857; 275/35 R19 / 285/30 R20
      abmessungen: { laenge: 4.794, breite: 1.887, hoehe: 1.393, radstand: 2.857, ueberhangVorn: 0.84,
        radRadius: 0.338, radRadiusHinten: 0.340, radBreite: 0.275, radBreiteHinten: 0.285, felgeZoll: 19, felgeZollHinten: 20 },
      // Merkmale: Coupé mit langer Haube, hoher zweiteiliger dunkler Grill (generisch), breite Kotflügel, dunkles Dach, 4 Endrohre
      form: {
        sill: 0.12, nase: 0.565, haubeH: 0.675, guertel: 0.68, deck: 0.70, heckH: 0.68,
        scheibeUnten: 0.355, dachVorn: 0.485, dachHinten: 0.665, heckscheibeEnde: 0.855, heckTyp: 'stufe',
        frontNeigung: 0.07, heckNeigung: 0.08, eckVorn: 0.20, eckHinten: 0.28, huefteV: 0.035, huefteH: 0.045,
        kotfluegel: 0.0, tumble: 0.17, haubenBuckel: 0.03, radSpalt: 0.03, kontrastdach: true, tueren: 2,
        fenster: [[0.365, 0.645], [0.657, 0.775]], felgeFarbe: 0x8d939b, felgeSpeichen: 'doppel',
        licht: { form: 'schmal', x: 0.68, y: 0.50, b: 0.33, h: 0.085 }, tfl: 'L', grill: 'doppelt', einlass: 'gross',
        seitenKieme: true, rueck: { form: 'geteilt', y: 0.585, h: 0.075, x0: 0.40, xm: 0.66, xf: 0.685, x1: 0.90 },
        endrohre: { n: 4, form: 'rund', x: 0.58 }, diffusor: 'glatt', diffusorY: 0.19, diffusorH: 0.19, diffusorX: 0.72, spoiler: 'lippe', schriftzug: { text: 'M4', y: 0.50, h: 0.045, b: 0.16 },
        kennzeichenY: 0.24, kennzeichenHY: 0.43,
      },
      fahrwerte: {
        vMax: 260 / 3.6, beschleunigung: 7.1, bremsen: 24, rueckwaertsMax: 9,
        wendigkeit: 2.2, grip: 0.89, masse: 1650, laenge: 4.79, breite: 1.88,
      },
      beschreibung: 'Das gelbe Coupé ist flink und kräftig – ein Renner mit zwei Türen.',
      generischerName: 'Gelbes Coupé',
    },
    {
      id: 'amg-gt',
      name: 'Mercedes-AMG GT',
      marke: 'Mercedes-AMG', modell: 'GT',
      farbe: 0xc4cad3, farbeName: 'Silber',
      karosserie: 'sportwagen', variante: 'langehaube',
      // Quelle Maße: carexpert.com.au / vehiclesizes.com (AMG GT C190): 4546 × 1939 × 1288 mm, Radstand 2630; 255/35 R19 / 295/30 R20
      abmessungen: { laenge: 4.546, breite: 1.939, hoehe: 1.288, radstand: 2.630, ueberhangVorn: 0.90,
        radRadius: 0.331, radRadiusHinten: 0.343, radBreite: 0.255, radBreiteHinten: 0.295, felgeZoll: 19, felgeZollHinten: 20 },
      // Merkmale: sehr lange Haube, Kabine weit hinten, breiter Grill mit senkrechten Streben, kurzes Fließheck
      form: {
        sill: 0.115, nase: 0.565, haubeH: 0.70, guertel: 0.705, deck: 0.72, heckH: 0.68,
        scheibeUnten: 0.455, dachVorn: 0.565, dachHinten: 0.655, heckscheibeEnde: 0.90, heckTyp: 'fliess',
        frontNeigung: 0.09, heckNeigung: 0.05, eckVorn: 0.24, eckHinten: 0.30, huefteV: 0.03, huefteH: 0.05,
        kotfluegel: 0.015, radSpalt: 0.03, schulterX: 0.88, tumble: 0.22, tueren: 2, fensterleiste: 'chrom',
        fenster: [[0.47, 0.715]], felgeFarbe: 0x9aa0a8, felgeSpeichen: 'doppel',
        licht: { form: 'schmal', x: 0.66, y: 0.53, b: 0.32, h: 0.085 }, tfl: 'linie', grill: 'senkrecht', einlass: 'gross',
        seitenKieme: true, rueck: { form: 'geteilt', y: 0.60, h: 0.055, x0: 0.36, xm: 0.64, xf: 0.665, x1: 0.89 },
        endrohre: { n: 4, form: 'trapez', x: 0.60 }, diffusor: 'glatt', diffusorY: 0.19, diffusorH: 0.2, diffusorX: 0.74, spoiler: 'lippe', schriftzug: { text: 'AMG', y: 0.53, h: 0.045, b: 0.26 },
        kennzeichenY: 0.235, kennzeichenHY: 0.45,
      },
      fahrwerte: {
        vMax: 265 / 3.6, beschleunigung: 7.3, bremsen: 24, rueckwaertsMax: 9,
        wendigkeit: 2.0, grip: 0.9, masse: 1600, laenge: 4.55, breite: 1.94,
      },
      beschreibung: 'Mit der langen Schnauze sieht er aus wie ein Pfeil – und fühlt sich auch so an.',
      generischerName: 'Silberner Rennpfeil',
    },
    {
      id: 'audi-rs6',
      name: 'Audi RS6 Avant',
      marke: 'Audi', modell: 'RS6 Avant',
      farbe: 0x7f858b, farbeName: 'Grau',
      karosserie: 'kombi',
      // Quelle Maße: carexpert.com.au (RS 6 Avant C8): 4995 × 1951 × 1460 mm, Radstand 2929; Reifen 275/35 R21
      abmessungen: { laenge: 4.995, breite: 1.951, hoehe: 1.460, radstand: 2.929, ueberhangVorn: 0.93,
        radRadius: 0.363, radBreite: 0.275, felgeZoll: 21 },
      // Merkmale: langer Kombi, kastige breite Radhäuser, großer dunkler Wabengrill, Dachreling, ovale Endrohre, Dachspoiler
      form: {
        sill: 0.12, nase: 0.575, haubeH: 0.67, guertel: 0.69, deck: 0.70, heckH: 0.70, dachHoehe: 0.97,
        scheibeUnten: 0.305, dachVorn: 0.44, dachHinten: 0.905, heckscheibeEnde: 0.985, heckTyp: 'steil', dachAbfall: 0.06,
        frontNeigung: 0.07, heckNeigung: 0.14, eckVorn: 0.19, eckHinten: 0.20, huefteV: 0.05, huefteH: 0.05,
        kotfluegel: 0.0, radSpalt: 0.03, tumble: 0.16, dachreling: true, fensterleiste: 'schwarz',
        fenster: [[0.315, 0.515], [0.537, 0.745], [0.765, 0.905]], felgeFarbe: 0x9298a0, felgeSpeichen: 10,
        licht: { form: 'schmal', x: 0.69, y: 0.515, b: 0.34, h: 0.085 }, tfl: 'linie', grill: 'waben', einlass: 'gross',
        rueck: { form: 'geteilt', y: 0.60, h: 0.07, x0: 0.34, xm: 0.68, xf: 0.70, x1: 0.92 }, endrohre: { n: 2, form: 'oval', x: 0.62, r: 0.06 },
        diffusor: 'glatt', diffusorY: 0.18, diffusorH: 0.17, diffusorX: 0.74, dachBremsleuchte: true, spoiler: 'dach', schriftzug: { text: 'RS6', y: 0.525, h: 0.04, b: 0.24 }, kennzeichenY: 0.245, kennzeichenHY: 0.425,
      },
      fahrwerte: {
        vMax: 255 / 3.6, beschleunigung: 6.8, bremsen: 23, rueckwaertsMax: 8,
        wendigkeit: 1.8, grip: 0.9, masse: 2000, laenge: 4.99, breite: 1.95,
      },
      beschreibung: 'Ein Kombi mit Rennmotor: viel Platz und trotzdem richtig flott.',
      generischerName: 'Grauer Rennkombi',
    },
    {
      id: 'mini-cooper',
      name: 'Mini Cooper',
      marke: 'Mini', modell: 'Cooper',
      farbe: 0x14a64a, farbe2: 0xffffff, farbeName: 'Grün mit weißem Dach',
      karosserie: 'kleinwagen',
      // Quelle Maße: carexpert.com.au (Mini Cooper 3-Türer F56): 3821 × 1727 × 1414 mm, Radstand 2495; Reifen 195/55 R16
      abmessungen: { laenge: 3.821, breite: 1.727, hoehe: 1.414, radstand: 2.495, ueberhangVorn: 0.72,
        radRadius: 0.310, radBreite: 0.195, felgeZoll: 16 },
      // Merkmale: große runde Scheinwerfer, aufrechte Front, weißes „schwebendes" Dach mit schwarzen Säulen, kurze Überhänge, steiles Heck
      form: {
        sill: 0.135, nase: 0.62, haubeH: 0.695, guertel: 0.695, deck: 0.70, heckH: 0.70,
        scheibeUnten: 0.29, dachVorn: 0.41, dachHinten: 0.93, heckscheibeEnde: 0.99, heckTyp: 'steil',
        frontNeigung: 0.05, heckNeigung: 0.08, eckVorn: 0.22, eckHinten: 0.26, tumble: 0.13, wolbung: 0.035,
        verkleidung: true, kontrastdach: true, schwarzeSaeulen: true, spiegelFarbe: 'dach', streifen: true,
        tueren: 2, fensterleiste: 'chrom', griffFarbe: 'chrom', fenster: [[0.30, 0.64], [0.655, 0.92]],
        licht: { form: 'rund', x: 0.66, y: 0.545, b: 0.24 }, tfl: 'ring', grill: 'sechseck', nebel: true,
        rueck: { form: 'senkrecht', y: 0.57, h: 0.2, x0: 0.62, x1: 0.86 }, endrohre: { n: 2, form: 'rund', x: 0.07, mitte: true },
        kennzeichenY: 0.28, kennzeichenHY: 0.45,
      },
      fahrwerte: {
        vMax: 235 / 3.6, beschleunigung: 5.0, bremsen: 20, rueckwaertsMax: 7,
        wendigkeit: 2.3, grip: 0.9, masse: 1100, laenge: 3.86, breite: 1.73,
      },
      beschreibung: 'Klein und superwendig – durch enge Kurven flitzt er wie ein Floh.',
      generischerName: 'Grüner Flitzer mit weißem Dach',
    },
    {
      id: 'formel',
      name: 'Formel-Renner',
      marke: 'Rennwagen', modell: 'Formel-Monoposto',
      farbe: 0x16337e, farbe2: 0xf4f6f8, farbeName: 'Dunkelblau-Weiß',
      karosserie: 'formel',
      // Generischer Monoposto (keine Teamfarben, keine Sponsoren): Maße angelehnt an aktuelle Formel-Autos
      // (ca. 5,5 × 2,0 × 0,95 m, Radstand 3,6 m); Räder vorn kleiner als hinten, breite Slicks ohne Radhäuser.
      abmessungen: { laenge: 5.5, breite: 2.0, hoehe: 0.95, radstand: 3.6, ueberhangVorn: 1.0,
        radRadius: 0.33, radRadiusHinten: 0.36, radBreite: 0.30, radBreiteHinten: 0.40, felgeZoll: 18 },
      // Merkmale für den Baukasten (siehe baueFormel in carBuilder.js): Startnummer 1 (generisch), gelber Helm
      form: { nummer: 1, helm: 0xffcc1a, felgeFarbe: 0x2a2d33 },
      fahrwerte: {
        vMax: 280 / 3.6, beschleunigung: 12, bremsen: 26, rueckwaertsMax: 8,
        wendigkeit: 2.3, grip: 0.97, masse: 800, laenge: 5.5, breite: 2.0,
      },
      beschreibung: 'Ein echter Rennwagen mit Flügeln: superschnell und klebt in den Kurven wie Kaugummi!',
      generischerName: 'Blau-weißer Formel-Renner',
    },
  ];

  // 14.10. (v20): Streifenwagen = Passat Variant (Geometrie des Katalogeintrags 'passat') in Polizei-Lackierung + Lichtbalken.
  // Nichts am Passat-Eintrag wird verändert: Kopie mit eigener id, Fahrwerte wie der bisherige Streifenwagen (schneller, wendiger).
  //   optionen { lack: 'polizei', lichtbalken: true }  → carBuilder: lackVarianten.polizei (silber-weiße Grundfarbe, blaue Flächen,
  //   form.polizeiDekor = Schriftzug „POLIZEI“ als Canvas-Textur auf Seiten, Haube und Heck) + Lichtbalken mit Blaulicht auf dem Dach.
  //   carBuilder.bauen(auto, { lichtbalken: false, lack: null }) baut ihn ohne Lack und Balken (= Passat-Optik, Fahrwerte der Polizei).
  //   Weitere Optionen: optionen.farbe (hex) ersetzt den Hauptlack – für Gegner (siehe gegnerAutos unten).
  (function () {
    const passat = katalog.find((a) => a.id === 'passat');
    katalog.push(Object.assign({}, passat, {
      id: 'polizei',
      name: 'Streifenwagen',
      marke: 'Einsatzwagen', modell: 'Passat B8 Variant Streifenwagen',
      farbe: 0xe8eaed, farbe2: 0x1d4fb0, farbeName: 'Silber-Weiß mit blauen Flächen',
      waehlbar: false,                 // nicht im Spielermenü, kein Computer-Gegner – setzt nur das Spiel ein
      abmessungen: Object.assign({}, passat.abmessungen),
      optionen: { lack: 'polizei', lichtbalken: true },
      lackVarianten: {
        polizei: {
          farbe: 0xe8eaed, farbe2: 0x1d4fb0, farbeName: 'Silber-Weiß mit blauen Flächen',
          // Basis = Passat-Form; überschrieben: Seitenstreifen (Ring-Segment 2 blau, 3 silbergrau), Dekor, Fensterrahmen schwarz, kein PASSAT-Schriftzug
          form: { flankenStreifen: { 1: 'farbe2', 2: 'farbe2' }, polizeiDekor: true, schriftzug: null, fensterRahmen: 'schwarz', fensterleiste: 'schwarz',
            felgeFarbe: 0xc2c7cd, dachreling: false },
        },
      },
      fahrwerte: {
        vMax: 62, beschleunigung: 9.5, bremsen: 22, rueckwaertsMax: 8,
        wendigkeit: 2.0, grip: 0.9, masse: 1700, laenge: 4.88, breite: 1.83,
      },
      beschreibung: 'Mit Blaulicht auf dem Dach passt der Streifenwagen auf, dass alle fair fahren.',
      generischerName: 'Streifenwagen',
    }));
  })();

  // 15.10. (v25): Krankenwagen (Rettungswagen) = Multivan-Geometrie (Katalogeintrag 'multivan' bleibt unverändert), weiß mit roter Flanke,
  // leuchtgelb-roter Warnmarkierung (Battenburg-Muster, DIN-Stil), „RETTUNGSDIENST“-Schriftzug (Canvas-Textur) und Blaulicht-Balken; Dach etwas höher.
  //   form.rettungDekor: Battenburg-Streifen in die Karosserie (Seiten + Heck), form.dekorText: Schriftzug-Text des Dekor-Meshes.
  // Nicht wählbar, kein Computer-Gegner – setzt nur das Spiel ein (world/verkehr.js).
  (function () {
    const mv = katalog.find((a) => a.id === 'multivan');
    katalog.push(Object.assign({}, mv, {
      id: 'krankenwagen',
      name: 'Krankenwagen',
      marke: 'Einsatzwagen', modell: 'Rettungswagen (Multivan-Basis)',
      farbe: 0xf4f5f2, farbe2: 0xd4141c, farbeName: 'Weiß mit roter Flanke und Warnmarkierung',
      waehlbar: false,
      abmessungen: Object.assign({}, mv.abmessungen, { hoehe: 2.12 }),      // leicht höheres Dach (Multivan 1,97 m)
      optionen: { lichtbalken: true },
      form: Object.assign({}, mv.form, {
        kontrastdach: false, schriftzug: null, schriftzug2: null, heckDeko: null, seitenDeko: null, seitenLinie: null,
        flankenStreifen: { 2: 'farbe2' }, fensterRahmen: 'schwarz', felgeFarbe: 0xc2c7cd,
        rettungDekor: true, dekorText: 'RETTUNGSDIENST', polizeiDekor: true, blaulicht: true,
      }),
      // Fahrwerte wie der Multivan (Wertebereiche der Katalog-Tests), nur schwerer (Ausrüstung) und etwas kräftiger – das Tempo im Spiel regelt
      // world/verkehr.js (config.verkehr.krankenwagen.tempo), nicht die Höchstgeschwindigkeit.
      fahrwerte: {
        vMax: 220 / 3.6, beschleunigung: 5.0, bremsen: 18, rueckwaertsMax: 7,
        wendigkeit: 1.6, grip: 0.85, masse: 2450, laenge: 4.90, breite: 1.90,
      },
      beschreibung: 'Der Krankenwagen hat Blaulicht und Vorfahrt – Vorsicht, wer ihn berührt!',
      generischerName: 'Krankenwagen',
    }));
  })();

  // 14.10. (v20): Computer-Gegner nur aus den 4 Modellen mit der guten Optik (Passat, Multivan, 911, T-Roc), bunt gemischt:
  //   R.carCatalog.gegnerAutos(anzahl, { seed, spielerIds }) → Array abgeleiteter Katalogeinträge (Katalogeintrag selbst unverändert):
  //   Object.assign({}, auto, { optionen: { dach, lack, farbe } }) – gleiche id/Fahrwerte, nur Optik (carBuilder.bauen liest auto.optionen).
  //   Deterministisch: gleicher seed (Text) → gleiches Feld. Modelle reihum in gemischter Reihenfolge, Farben ohne Doppel je Modell
  //   (solange die Palette reicht) und nie die Standardfarbe eines gleichen Spielerautos; T-Roc: dach 'offen'/'zu' und lack 'blau'/'gulf' gemischt.
  const GEGNER_MODELLE = ['passat', 'multivan', 'porsche-911', 'troc-cabrio'];
  const GEGNER_FARBEN = {   // Hauptlack-Alternativen je Modell (hex); null = Katalogfarbe
    passat: [null, 0xb9bec6, 0x8f1d2c, 0x2a5b9e, 0xf0f0ec],
    multivan: [null, 0x2f6b4f, 0xc7ccd2, 0x2a4f8a, 0x9c2b2b],
    'porsche-911': [null, 0xf2c200, 0xd7d9dc, 0xc01f24, 0x2f7d4f],
  };
  function hashText(t) { let h = 2166136261 >>> 0; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  function zufall(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gegnerAutos(anzahl, opt) {
    opt = opt || {};
    const rnd = zufall(hashText(String(opt.seed === undefined ? 'rennen' : opt.seed)));
    const spielerIds = opt.spielerIds || [];
    const modelle = GEGNER_MODELLE.map((id) => katalog.find((a) => a.id === id)).filter(Boolean);
    const benutzt = {}, liste = [];
    let reihe = [];
    for (let j = 0; j < anzahl; j++) {
      if (!reihe.length) { reihe = modelle.slice(); for (let i = reihe.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); const t = reihe[i]; reihe[i] = reihe[k]; reihe[k] = t; } }
      const auto = reihe.shift();
      const o = Object.assign({}, auto.optionen || {});
      if (auto.id === 'troc-cabrio') {
        o.dach = rnd() < 0.5 ? 'offen' : 'zu';
        o.lack = rnd() < 0.5 ? 'blau' : 'gulf';
      } else if (GEGNER_FARBEN[auto.id]) {
        const pal = GEGNER_FARBEN[auto.id], zaehler = benutzt[auto.id] || (benutzt[auto.id] = {});
        // frei = noch nicht vergeben (Standardfarbe nur, wenn kein Spieler dasselbe Modell fährt), sonst die am seltensten vergebene
        let best = -1, bestN = Infinity;
        const start = Math.floor(rnd() * pal.length);
        for (let q = 0; q < pal.length; q++) {
          const i = (start + q) % pal.length;
          if (pal[i] === null && spielerIds.includes(auto.id)) continue;
          const n = zaehler[i] || 0;
          if (n < bestN) { bestN = n; best = i; }
        }
        zaehler[best] = (zaehler[best] || 0) + 1;
        if (pal[best] !== null) o.farbe = pal[best];
      }
      liste.push(Object.assign({}, auto, { optionen: o }));
    }
    return liste;
  }

  // 17.10. (v29, F3) Modus „Nur Rennautos“ (Formel-1-Strecke): alle Teilnehmer fahren den Formel-Renner, jeder in einer eigenen Teamfarbe.
  //   FORMEL_FARBEN = 8 kräftige, gut unterscheidbare Farben (dieselben nutzt world/formel1.js für die Boxen).
  //   formelFeld({ spieler: [Autoeinträge], gegner: n, seed, belegt: [hex|null je Spieler] }) → { spieler: [Einträge], gegner: [Einträge] }:
  //   Gegner = abgeleitete Einträge des Katalogautos 'formel' (Katalogeintrag selbst unverändert) mit optionen.farbe aus der Palette,
  //   deterministisch je seed, nie eine Farbe, die ein Spieler-Formel schon trägt; fährt Spieler 2 denselben Lack wie Spieler 1, bekommt er eine Palettenfarbe.
  //   Spieler, die ein anderes Auto gewählt haben, behalten es (spieler[i] unverändert).
  const FORMEL_FARBEN = [0xd7261e, 0x1e5bd8, 0xf6c20a, 0x1fa84f, 0xff7a00, 0x7a3cc8, 0x00b3b8, 0xf0409a];
  const FORMEL_FARBNAMEN = ['Rot', 'Blau', 'Gelb', 'Grün', 'Orange', 'Lila', 'Türkis', 'Pink'];
  function farbNah(a, b) {
    const dr = ((a >> 16) & 255) - ((b >> 16) & 255), dg = ((a >> 8) & 255) - ((b >> 8) & 255), db = (a & 255) - (b & 255);
    return Math.sqrt(dr * dr + dg * dg + db * db) < 70;
  }
  function formelFeld(opt) {
    opt = opt || {};
    const formel = katalog.find((a) => a.id === 'formel');
    const spieler = (opt.spieler || []).slice();
    const n = Math.max(0, opt.gegner | 0);
    if (!formel) return { spieler, gegner: [] };
    const rnd = zufall(hashText('formel|' + String(opt.seed === undefined ? 'rennen' : opt.seed)));
    const reihe = FORMEL_FARBEN.slice();
    for (let i = reihe.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); const t = reihe[i]; reihe[i] = reihe[k]; reihe[k] = t; }
    const belegt = [];
    spieler.forEach((a, i) => {
      if (!a || a.id !== 'formel') return;
      let f = opt.belegt && opt.belegt[i] !== undefined && opt.belegt[i] !== null ? (opt.belegt[i] >>> 0) : ((a.optionen && a.optionen.farbe !== undefined) ? a.optionen.farbe >>> 0 : formel.farbe);
      if (belegt.some((b) => farbNah(b, f))) {              // zweiter Spieler mit gleichem Lack: eigene Teamfarbe
        const frei = reihe.find((h) => !belegt.some((b) => farbNah(b, h)));
        if (frei !== undefined) { f = frei; spieler[i] = Object.assign({}, a, { optionen: Object.assign({}, a.optionen || {}, { farbe: f }) }); }
      }
      belegt.push(f);
    });
    let pool = reihe.filter((h) => !belegt.some((b) => farbNah(b, h)));
    if (!pool.length) pool = reihe.slice();
    const gegner = [];
    for (let j = 0; j < n; j++) {
      const f = pool[j % pool.length];                       // bis 8 Gegner lauter verschiedene Farben
      gegner.push(Object.assign({}, formel, { optionen: Object.assign({}, formel.optionen || {}, { farbe: f }) }));
    }
    return { spieler, gegner };
  }

  /** Auto per id holen (oder undefined). */
  function finde(id) {
    return katalog.find((a) => a.id === id);
  }

  /** Nur die für Spieler (und Computer-Gegner) wählbaren Autos (waehlbar !== false). */
  function waehlbare() {
    return katalog.filter((a) => a.waehlbar !== false);
  }

  R.carCatalog = katalog;
  R.carCatalog.KAROSSERIEN = KAROSSERIEN;
  R.carCatalog.finde = finde;
  R.carCatalog.waehlbare = waehlbare;
  R.carCatalog.gegnerAutos = gegnerAutos;
  /** Ist der Modus „Nur Rennautos“ aktiv? e.nurRennautos: true/false = Wahl, null/undefined = Standard der Strecke (daten.nurRennautosStandard). */
  R.carCatalog.nurRennautos = function (e, daten) {
    if (e && typeof e.nurRennautos === 'boolean') return e.nurRennautos;
    return !!(daten && daten.nurRennautosStandard);
  };
  R.carCatalog.formelFeld = formelFeld;          // v29 F3
  R.carCatalog.FORMEL_FARBEN = FORMEL_FARBEN;
  R.carCatalog.FORMEL_FARBNAMEN = FORMEL_FARBNAMEN;
  R.carCatalog.GEGNER_MODELLE = GEGNER_MODELLE;
})();
