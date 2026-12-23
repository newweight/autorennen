// ============================================================
// Monster Show (MT1) – die vier Trucks (eigene Erfindungen): Dino, Hai, Feuerwehr, Drache. Nur mit window.MONSTER === true.
//   Katalog: R.carCatalog bekommt die Trucks vorn, alle Autos werden waehlbar:false. Modell über R.sonderbauten.monster (carBuilder.js unverändert).
//   Je Truck: 1 Mesh Aufbau (Vertex-Farben, federt), 1 Mesh Fahrgestell, 4 Räder, Schatten = 7 Draw-Calls. Geometrien werden je Truck einmal gebaut und geteilt.
//   Front = −z, Ursprung = Bodenmitte (wie carBuilder). userData.aufbau = federnder Teil, userData.kippe = Gruppe für Tricks (Drehpunkt in Truck-Mitte).
//   R.Monster.Bau = kleiner Geometrie-Sammler (auch für welt.js)
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.MONSTER !== true || !R || !R.carCatalog) return;
  const M = R.Monster;
  const FW = { vMax: 30, beschleunigung: 11, bremsen: 24, rueckwaertsMax: 10, wendigkeit: 2.1, grip: 0.85, masse: 5000, laenge: 5.4, breite: 3.7 };
  const MASS = { laenge: 7.4, breite: 3.9, hoehe: 4.6, radstand: 3.5, radRadius: 0.98, radBreite: 0.95 };
  const TRUCKS = [
    { id: 'monster-dino', name: 'Dino', emoji: '🦖', farbe: 0x3fae3a, farbe2: 0xffd23a, text: 'Zähne vorn, Stacheln hinten' },
    { id: 'monster-hai', name: 'Hai', emoji: '🦈', farbe: 0x2f7fc4, farbe2: 0xf2f6fa, text: 'Beißt sich durch jedes Auto' },
    { id: 'monster-feuerwehr', name: 'Feuerwehr', emoji: '🚒', farbe: 0xd8201c, farbe2: 0xffffff, text: 'Blaulicht an und drüber' },
    { id: 'monster-drache', name: 'Drache', emoji: '🐉', farbe: 0xf08a1c, farbe2: 0x8e1b22, text: 'Mit Flügeln und Feuer' },
  ];
  const kat = R.carCatalog;
  kat.forEach((a) => { a.waehlbar = false; });
  kat.unshift.apply(kat, TRUCKS.map((t) => ({
    id: t.id, name: t.name, emoji: t.emoji, marke: 'Monster', modell: t.name, generischerName: t.name, farbe: t.farbe, farbe2: t.farbe2, farbeName: t.name, karosserie: 'monster', sonderbau: 'monster',
    abmessungen: Object.assign({}, MASS), optionen: {}, fahrwerte: Object.assign({}, FW), beschreibung: t.text, waehlbar: true,
  })));
  kat.nurRennautos = () => false;
  M.trucks = TRUCKS; M.fahrwerte = FW;

  // Klang: tiefer V8, auf Basis des Lkw-Profils
  if (R.MotorProfile && R.MotorProfile.profile) {
    const P = R.MotorProfile.profile, b = P['amg-gt'] || P['bmw-m4'] || P.abschleppwagen || P.passat;
    TRUCKS.forEach((t, i) => { P[t.id] = Object.assign({}, b, { id: t.id, name: 'Monstertruck ' + t.name, leerlauf: 700, rpmMax: 5600, rpmVmax: 5000, startRpm: 2600 + i * 100, hoch: 3000, hochVoll: 5000, runter: 1500, halb: 0.75, sub: 0.7, knallen: 0.6, lp: [300, 1500 + i * 80], hubraum: 7200 + (i * 1300) % 3900, ansaug: 0.5 + (i % 3) * 0.25, pfeif: i % 2 ? 1 : 0 /* Kompressor singt */, leerlauf: 620 + (i * 70) % 260, rpmMax: 5000 + (i * 450) % 1500, k: [{ hz: 150, hell: 1500, db: 9 }, { hz: 420, hell: 2300, db: 7 }, { hz: 260, hell: 1800, db: 8 }, { hz: 560, hell: 2600, db: 8, q: 1.8 }, { hz: 200, hell: 2100, db: 7 }][i % 5] }); });
  }

  // ---------- Geometrie-Sammler ----------
  const Bau = R.Bau;      // Baukasten: src/cars/bau.js (gemeinsam mit den LKW)
  M.Bau = Bau;

  const WEISS = 0xffffff, SCHWARZ = 0x17181a, GLAS = 0x2c3c4c, CHROM = 0xc9ced6, GUMMI = 0x23262d; void GUMMI;
  const ZAHN = 0xfff8e6, STAHL = 0x80868d, GELB = 0xffc21a;
  /** Auge mit Iris, Pupille, Lichtpunkt und Lid (Lid = Farbe des Trucks, böse nach innen geneigt). */
  function augen(b, x, y, z, r, iris, lid) {
    b.paar((s) => {
      b.glanz(0.0, 0.08, () => { b.kugel(WEISS, r, s * x, y, z); b.kugel(iris || 0x2a7de1, r * 0.62, s * x * 1.02, y, z - r * 0.48); b.kugel(0x0a0a0c, r * 0.36, s * x * 1.02, y, z - r * 0.8); b.kugel(WEISS, r * 0.1, s * x * 1.02 - r * 0.16, y + r * 0.2, z - r * 1.08); });
      if (lid) b.haut(lid, [[-r * 1.12, 0, r * 0.5, r * 0.3, r * 0.05, 2.4], [-r * 0.6, 0, r * 1.0, r * 0.7, r * 0.1, 2.2], [r * 0.2, 0, r * 1.15, r * 0.95, r * 0.4, 2], [r * 1.0, 0, r * 0.7, r * 0.6, r * 0.5, 2]].map((q) => q), { seg: 14 });
      if (lid) versetzen(b, s * x, y + r * 0.42, z, s * 0.34);
    });
  }
  /** Den zuletzt angehängten Körper (Lid) drehen und an seinen Platz schieben. */
  function versetzen(b, x, y, z, rz) { const n = 14 * 6 * 2 * 3 + 14 * 2 * 3, p = b.p.length / 3, a = Math.max(0, p - n), c = Math.cos(rz), si = Math.sin(rz); for (let i = a; i < p; i++) { const X = b.p[i * 3], Y = b.p[i * 3 + 1], U = b.n[i * 3], W = b.n[i * 3 + 1]; b.p[i * 3] = X * c - Y * si + x; b.p[i * 3 + 1] = X * si + Y * c + y; b.p[i * 3 + 2] += z; b.n[i * 3] = U * c - W * si; b.n[i * 3 + 1] = U * si + W * c; } }
  /** Zahnreihe entlang eines Kiefers: vorn quer (Breite br bei z) und an den Seiten nach hinten. */
  function zaehne(b, br, y, z, h, runter, seite, n) {
    const r = h * 0.3, z1 = (x, zz, hh) => b.kegel(ZAHN, r, hh, x, y + (runter ? -hh / 2 : hh / 2), zz, runter ? Math.PI : 0, 0, 0, 7);
    b.glanz(0, 0.2, () => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1; z1(u * br, z + 0.16 * u * u, h * (i % 2 ? 0.8 : 1)); } if (seite) b.paar((s) => { for (let i = 0; i < seite[2]; i++) { const t = i / Math.max(1, seite[2] - 1); z1(s * (seite[0] + (seite[1] - seite[0]) * t), z + 0.42 + t * 1.25, h * (i % 2 ? 0.95 : 0.7)); } }); });
  }
  /** Fläche von beiden Seiten sichtbar (Flügel). pkt = Dreiecke [[x,y,z], …] */
  function segel(b, f, dr, x, y, z) { const P = []; dr.forEach((d) => { d.forEach((q) => P.push(q[0], q[1], q[2])); [d[0], d[2], d[1]].forEach((q) => P.push(q[0], q[1], q[2])); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); b.add(g, f, x, y, z); }
  const dunkler = (f, q) => new THREE.Color(f).lerp(new THREE.Color(q < 0 ? 0x000000 : 0xffffff), Math.abs(q)).getHex();
  const AUFBAU = {
    'monster-dino'(b, f, f2) {
      const hell = 0xb7e27a, dunkel = dunkler(f, -0.4);
      b.haut(f, [[-1.5, 2.85, 0.62, 0.6, 0.55], [-0.6, 2.62, 1.08, 0.95, 0.72], [0.55, 2.5, 1.32, 1.06, 0.78], [1.7, 2.45, 1.12, 0.86, 0.62], [2.8, 2.6, 0.66, 0.52, 0.42], [3.9, 2.9, 0.33, 0.28, 0.22], [4.75, 3.3, 0.1, 0.09, 0.08], [4.95, 3.42, 0.01, 0.01, 0.01]], { seg: 24, teil: 4 });
      b.haut(hell, [[-1.35, 2.45, 0.4, 0.2, 0.26], [-0.5, 2.3, 0.85, 0.3, 0.47], [0.55, 2.15, 1.08, 0.3, 0.5], [1.7, 2.18, 0.9, 0.3, 0.42], [2.8, 2.42, 0.5, 0.2, 0.28], [3.6, 2.72, 0.2, 0.1, 0.12]], { seg: 18, teil: 3 });
      // Kopf, Unterkiefer, Maul
      b.haut(f, [[-3.82, 3.0, 0.34, 0.16, 0.12, 2.6], [-3.68, 3.02, 0.6, 0.32, 0.2, 3], [-3.1, 3.06, 0.7, 0.42, 0.26, 3], [-2.5, 3.12, 0.78, 0.55, 0.32, 2.8], [-1.95, 3.18, 0.92, 0.85, 0.5, 2.4], [-1.3, 3.12, 0.9, 0.86, 0.75, 2.2], [-0.6, 2.9, 0.75, 0.7, 0.7, 2]], { seg: 22, teil: 4 });
      b.haut(f, [[-3.52, 2.3, 0.26, 0.1, 0.1, 2.6], [-3.4, 2.28, 0.5, 0.14, 0.17, 3], [-2.6, 2.3, 0.64, 0.16, 0.24, 3], [-1.7, 2.48, 0.7, 0.25, 0.3, 2.6], [-1.2, 2.6, 0.5, 0.2, 0.2, 2.4]], { seg: 18, teil: 3 }); b.haut(hell, [[-3.3, 2.2, 0.36, 0.06, 0.13, 3], [-2.6, 2.2, 0.5, 0.08, 0.2, 3], [-1.7, 2.36, 0.52, 0.1, 0.24, 2.6]], { seg: 14 });
      b.glanz(0, 0.25, () => { b.haut(0x8e1b2a, [[-3.4, 2.6, 0.45, 0.2, 0.18, 3], [-2.6, 2.62, 0.6, 0.22, 0.2, 3], [-1.7, 2.7, 0.66, 0.24, 0.2, 3]], { seg: 12 }); b.haut(0xe8607a, [[-3.3, 2.46, 0.14, 0.05, 0.05, 2.4], [-2.9, 2.52, 0.3, 0.07, 0.06, 2.6], [-2.1, 2.56, 0.32, 0.08, 0.06, 2.6]], { seg: 12 }); });
      zaehne(b, 0.52, 2.9, -3.7, 0.3, true, [0.6, 0.72, 5], 5); zaehne(b, 0.42, 2.38, -3.42, 0.26, false, [0.5, 0.62, 4], 4);
      augen(b, 0.62, 3.78, -2.0, 0.3, 0xffb300, f); b.paar((s) => { b.kugel(dunkel, 0.1, s * 0.26, 3.3, -3.66, 1, 0.8, 0.7); b.haut(dunkel, [[-0.3, 0, 0.02, 0.02, 0.02, 2], [0, 0, 0.02, 0.02, 0.02, 2]].map((q) => [q[0] - 2.9, 3.42, 0.02, 0.02, 0.02, 2]), { seg: 6, hart: true }); });
      // Rückenplatten (doppelt, wechselnd), Flecken, Arme mit Krallen
      for (let i = 0; i < 9; i++) { const z = -1.25 + i * 0.6, h = [0.55, 0.75, 0.9, 0.95, 0.9, 0.75, 0.6, 0.45, 0.3][i], y = [3.78, 3.55, 3.52, 3.53, 3.42, 3.22, 3.1, 3.12, 3.16][i]; b.add(R.Form.platte([[z - h * 0.42, y - 0.14], [z - h * 0.4, y + h * 0.25], [z + h * 0.1, y + h], [z + h * 0.44, y + h * 0.35], [z + h * 0.42, y - 0.14]], 0.16, 0.06), i % 2 ? f2 : 0xff9d2e, 0, 0, 0); }
      b.paar((s) => { [[1.12, 3.0, 0.1, 0.2], [1.2, 2.75, 0.9, 0.26], [0.98, 3.05, 1.4, 0.18], [0.72, 2.85, 2.35, 0.18], [1.0, 2.75, -0.5, 0.16]].forEach((q) => b.kugel(dunkel, q[3], s * q[0], q[1], q[2], 0.55, 0.9, 1.15));
        b.bieg(f, 0.17, [[s * 0.95, 2.75, -0.95], [s * 1.35, 2.5, -1.15], [s * 1.38, 2.25, -1.6]], { seg: 10, laengs: 10 }); b.kugel(f, 0.2, s * 1.38, 2.22, -1.65); [-0.11, 0, 0.11].forEach((d) => b.kegel(ZAHN, 0.05, 0.28, s * 1.38 + d, 2.13, -1.86, -1.9, 0, 0, 6)); });
    },
    'monster-hai'(b, f, f2) {
      const dunkel = dunkler(f, -0.35);
      b.haut(f, [[-4.15, 2.98, 0.08, 0.08, 0.08], [-3.9, 2.98, 0.42, 0.28, 0.26], [-3.2, 2.95, 0.78, 0.52, 0.4], [-2.2, 2.85, 1.02, 0.74, 0.5], [-0.9, 2.7, 1.24, 0.95, 0.65], [0.4, 2.6, 1.26, 0.98, 0.7], [1.6, 2.6, 0.98, 0.78, 0.55], [2.7, 2.7, 0.56, 0.48, 0.38], [3.5, 2.8, 0.26, 0.3, 0.26], [3.85, 2.84, 0.12, 0.22, 0.2]], { seg: 26, teil: 4 });
      b.haut(f2, [[-3.75, 2.86, 0.3, 0.1, 0.18], [-3.0, 2.72, 0.66, 0.14, 0.24], [-2.0, 2.56, 0.88, 0.2, 0.36], [-0.8, 2.36, 1.08, 0.28, 0.47], [0.5, 2.26, 1.1, 0.3, 0.5], [1.7, 2.34, 0.82, 0.25, 0.42], [2.8, 2.54, 0.42, 0.15, 0.3], [3.4, 2.7, 0.18, 0.08, 0.2]], { seg: 20, teil: 3 });
      // Maul: Unterkiefer, roter Rachen, zwei Zahnreihen
      b.haut(f2, [[-3.3, 1.94, 0.2, 0.06, 0.08, 2.6], [-3.15, 1.92, 0.5, 0.1, 0.12, 2.8], [-2.4, 1.95, 0.7, 0.14, 0.18, 2.8], [-1.6, 2.1, 0.8, 0.2, 0.22, 2.6], [-1.0, 2.2, 0.7, 0.2, 0.2, 2.4]], { seg: 18, teil: 3 });
      b.glanz(0, 0.25, () => { b.haut(0x9c1730, [[-3.3, 2.32, 0.4, 0.24, 0.22, 2.8], [-2.5, 2.3, 0.62, 0.3, 0.25, 2.8], [-1.6, 2.3, 0.72, 0.3, 0.2, 2.8]], { seg: 14 }); b.haut(0xe0607a, [[-3.05, 2.12, 0.14, 0.05, 0.05], [-2.6, 2.14, 0.3, 0.08, 0.05], [-1.8, 2.18, 0.34, 0.08, 0.05]], { seg: 12 }); });
      zaehne(b, 0.44, 2.62, -3.4, 0.3, true, [0.54, 0.76, 6], 5); zaehne(b, 0.42, 1.99, -3.2, 0.26, false, [0.52, 0.72, 5], 5); zaehne(b, 0.36, 2.6, -3.22, 0.2, true, null, 5);
      augen(b, 0.82, 3.12, -2.55, 0.23, 0x1f2937, f);
      const flosse = (p, d, x, rz) => b.add(R.Form.platte(p, d, d * 0.45, true), f, x || 0, 0, 0, 0, 0, rz || 0);
      flosse([[-0.55, 3.45], [0.1, 4.2], [0.75, 4.85], [0.98, 4.85], [0.92, 4.3], [1.05, 3.45], [0.3, 3.35]], 0.2); flosse([[3.3, 2.75], [3.85, 3.5], [4.4, 4.35], [4.68, 4.4], [4.55, 3.7], [4.2, 3.0], [4.35, 2.35], [4.4, 1.85], [4.15, 1.9], [3.75, 2.35]], 0.17); flosse([[1.7, 3.25], [2.05, 3.62], [2.25, 3.62], [2.25, 3.05]], 0.12);
      b.paar((s) => { b.haut(f, [[-0.62, 0, 0.05, 0.03, 0.03, 2], [-0.35, 0, 0.42, 0.09, 0.07, 2.4], [0.1, 0, 0.75, 0.08, 0.06, 2.4], [0.5, 0, 0.95, 0.04, 0.03, 2.4]], { seg: 14 }); const n = b.p.length / 3, m = 14 * 6 * 2 * 3 + 14 * 2 * 3 + 0; for (let i = n - m; i < n; i++) if (i >= 0) { const X = b.p[i * 3] * 0.9 + s * 0.55, Y = b.p[i * 3 + 1]; b.p[i * 3] = s * 1.05 + X; b.p[i * 3 + 1] = 2.52 + Y - Math.abs(X + s * 0.1) * 0.28; b.p[i * 3 + 2] += -0.2 + Math.abs(X) * 0.35; }
        for (let i = 0; i < 4; i++) b.bieg(dunkel, 0.035, [[s * (1.0 + i * 0.045), 3.05, -1.75 + i * 0.24], [s * (1.13 + i * 0.045), 2.75, -1.68 + i * 0.24], [s * (1.08 + i * 0.04), 2.45, -1.72 + i * 0.24]], { seg: 5, laengs: 6 }); });
      b.haut(GLAS, [[-1.75, 3.38, 0.35, 0.1, 0.1, 2.4], [-1.3, 3.52, 0.62, 0.17, 0.1, 2.4], [-0.7, 3.62, 0.6, 0.14, 0.1, 2.4], [-0.45, 3.6, 0.4, 0.08, 0.08, 2.4]], { seg: 16 });
    },
    'monster-feuerwehr'(b, f, f2) {
      // Fahrerhaus mit gewölbter Front, Aufbau, Kotflügel
      b.haut(f, [[-2.86, 2.62, 1.12, 0.78, 0.72, 6], [-2.78, 2.62, 1.26, 0.9, 0.78, 7], [-1.9, 2.62, 1.3, 0.96, 0.78, 7], [-0.98, 2.62, 1.3, 0.96, 0.78, 7], [-0.92, 2.62, 1.24, 0.9, 0.74, 6]], { seg: 28, hart: true });
      b.kiste(f, 2.6, 1.4, 3.62, 0, 2.52, 0.98, 0.1); b.kiste(0xd9dde2, 2.5, 0.08, 3.5, 0, 3.24, 0.98, 0.03);
      b.haut(GLAS, [[-2.93, 3.02, 0.98, 0.32, 0.3, 6], [-2.84, 3.02, 1.12, 0.36, 0.34, 7]], { seg: 20, hart: true }); b.paar((s) => { b.kiste(GLAS, 0.06, 0.56, 0.86, s * 1.295, 3.03, -1.88, 0.02); b.kiste(SCHWARZ, 0.03, 0.03, 0.8, s * 0.0 + s * 1.31, 2.7, -1.88); b.box(0x8d1512, 0.02, 1.4, 0.025, s * 1.305, 2.62, -1.38); b.box(0x8d1512, 0.02, 1.4, 0.025, s * 1.305, 2.62, -2.38); b.kiste(CHROM, 0.05, 0.05, 0.2, s * 1.32, 2.55, -1.52);
        b.bogen(f, { r: 1.2, b: 0.42, von: 0.45, bis: 2.7, woelb: 0.1, spitz: 1, spitzVon: 1, seg: 16, quer: 6 }, s * 1.42, 0.92, -1.75); b.bogen(f, { r: 1.2, b: 0.42, von: 0.45, bis: 2.7, woelb: 0.1, spitz: 1, spitzVon: 1, seg: 16, quer: 6 }, s * 1.42, 0.92, 1.75);
        // Rollläden mit Lamellen, Streifen, Spiegel, Haltestangen
        for (let i = 0; i < 3; i++) { const z = -0.12 + i * 1.08; b.kiste(STAHL, 0.05, 0.82, 0.94, s * 1.295, 2.72, z, 0.02); for (let k = 0; k < 8; k++) b.box(CHROM, 0.03, 0.06, 0.88, s * 1.325, 2.36 + k * 0.1, z); b.box(SCHWARZ, 0.04, 0.05, 0.2, s * 1.35, 2.38, z); }
        b.box(f2, 0.03, 0.16, 5.5, s * 1.31, 2.17, 0.0); b.box(GELB, 0.03, 0.07, 5.5, s * 1.312, 2.03, 0.0); b.bieg(SCHWARZ, 0.03, [[s * 1.25, 3.2, -2.6], [s * 1.55, 3.25, -2.75], [s * 1.55, 3.0, -2.78]], { seg: 6 }); b.kiste(SCHWARZ, 0.12, 0.42, 0.24, s * 1.56, 2.85, -2.76, 0.05); b.box(0x9fc4e0, 0.09, 0.34, 0.02, s * 1.56, 2.85, -2.63); b.bieg(CHROM, 0.028, [[s * 1.36, 2.3, -1.12], [s * 1.4, 2.6, -1.12], [s * 1.36, 3.1, -1.12]], { seg: 6 });
        b.rund(CHROM, [[-0.06, 0.2], [-0.02, 0.24], [0.06, 0.23], [0.06, 0.0]], 0, 0, 0, 2); b.add(new THREE.CylinderGeometry(0.24, 0.21, 0.12, 20), CHROM, s * 0.92, 2.3, -2.88, Math.PI / 2); b.glanz(0, 0.05, () => b.kugel(0xfff6cf, 0.19, s * 0.92, 2.3, -2.93, 1, 1, 0.4)); b.kugel(0xff8a1a, 0.09, s * 1.18, 2.02, -2.86, 1, 0.8, 0.6);
        // Blaulicht
        b.rund(CHROM, [[-0.4, 0.05], [-0.4, 0.06], [0.4, 0.06], [0.4, 0.05]], s * 0.7, 3.6, -2.0, 10); b.glanz(0.1, 0.05, () => { b.add(new THREE.CylinderGeometry(0.2, 0.23, 0.26, 20), 0x1b5cff, s * 0.78, 3.76, -2.0); b.kugel(0x3d7bff, 0.2, s * 0.78, 3.88, -2.0, 1, 0.5, 1); }); b.kegel(CHROM, 0.12, 0.6, s * 0.34, 3.7, -2.35, Math.PI / 2, 0, 0, 14); });
      // Front: Stoßstange mit Rammbügel, Kühlergrill
      b.kiste(CHROM, 2.75, 0.42, 0.36, 0, 1.82, -2.92, 0.12); b.kiste(SCHWARZ, 1.3, 0.62, 0.08, 0, 2.36, -2.88, 0.03); for (let i = 0; i < 6; i++) b.kiste(CHROM, 1.24, 0.05, 0.07, 0, 2.12 + i * 0.095, -2.93, 0.02); b.bieg(CHROM, 0.06, [[-0.75, 1.75, -3.05], [-0.72, 2.45, -3.12], [0, 2.52, -3.14], [0.72, 2.45, -3.12], [0.75, 1.75, -3.05]], { seg: 9, laengs: 24 }); b.box(f2, 0.62, 0.15, 0.03, 0, 1.84, -3.11);
      // Leiter auf Drehkranz, Schlauchhaspel, Dachgeländer
      b.add(new THREE.CylinderGeometry(0.62, 0.7, 0.2, 24), STAHL, 0, 3.34, 1.9); b.kiste(f2, 0.8, 0.3, 0.7, 0, 3.55, 1.95, 0.06); b.paar((s) => { b.kiste(0xe6e9ed, 0.09, 0.18, 4.7, s * 0.42, 3.72, 0.0, 0.03, -0.05); b.bieg(CHROM, 0.028, [[s * 1.16, 3.28, -0.6], [s * 1.16, 3.46, -0.5], [s * 1.16, 3.46, 2.5], [s * 1.16, 3.28, 2.6]], { seg: 6, laengs: 12 }); }); for (let i = 0; i < 13; i++) b.rund(CHROM, [[-0.42, 0.03], [0.42, 0.03]], 0, 3.61 + i * 0.0178, -2.15 + i * 0.36, 7);
      b.add(new THREE.TorusGeometry(0.3, 0.12, 10, 22), GELB, 0, 3.02, 2.86); b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 22), STAHL, 0, 3.02, 2.82, Math.PI / 2); b.kiste(CHROM, 2.6, 0.24, 0.3, 0, 1.85, 2.8, 0.08); b.paar((s) => b.kiste(0xd01818, 0.3, 0.2, 0.06, s * 1.02, 2.1, 2.81, 0.03));
      augen(b, 0.52, 3.06, -2.86, 0.26, 0x2a7de1, f);
    },
    'monster-drache'(b, f, f2) {
      const hell = 0xffd96a, dunkel = dunkler(f2, -0.2);
      b.haut(f, [[-1.7, 3.0, 0.5, 0.5, 0.5], [-0.9, 2.72, 0.95, 0.8, 0.7], [0.4, 2.5, 1.28, 0.95, 0.78], [1.7, 2.45, 1.08, 0.78, 0.62], [2.8, 2.55, 0.6, 0.46, 0.4], [3.9, 2.75, 0.3, 0.24, 0.22], [4.7, 3.1, 0.12, 0.1, 0.1]], { seg: 24, teil: 4 });
      for (let i = 0; i < 9; i++) { const t = i / 8, z = -1.25 + t * 3.6, w = [0.62, 0.86, 1.02, 1.14, 1.17, 1.12, 1.0, 0.82, 0.6][i], y = [2.6, 2.32, 2.13, 2.0, 1.95, 1.97, 2.02, 2.12, 2.28][i]; b.haut(hell, [[z - 0.24, y, w * 0.8, 0.3, 0.2, 2.6], [z, y, w, 0.34, 0.26, 2.6], [z + 0.24, y + 0.03, w * 0.85, 0.3, 0.16, 2.6]], { seg: 14 }); }        // Bauchschuppen
      // Kopf: Schnauze, Kiefer, Nüstern, Hörner, Backenstacheln
      b.haut(f, [[-4.0, 3.0, 0.26, 0.14, 0.1, 2.4], [-3.86, 3.02, 0.46, 0.28, 0.16, 2.6], [-3.3, 3.02, 0.5, 0.3, 0.2, 2.8], [-2.75, 3.12, 0.68, 0.5, 0.3, 2.6], [-2.2, 3.22, 0.82, 0.7, 0.55, 2.3], [-1.6, 3.18, 0.75, 0.62, 0.7, 2.1], [-1.0, 2.95, 0.7, 0.6, 0.65, 2]], { seg: 22, teil: 4 });
      b.haut(f, [[-3.72, 2.4, 0.2, 0.08, 0.08, 2.6], [-3.6, 2.38, 0.38, 0.12, 0.14, 2.8], [-2.8, 2.46, 0.5, 0.14, 0.22, 2.8], [-2.0, 2.66, 0.6, 0.2, 0.28, 2.6], [-1.6, 2.75, 0.45, 0.15, 0.2, 2.4]], { seg: 18, teil: 3 }); b.glanz(0, 0.25, () => b.haut(0x8e1b2a, [[-3.55, 2.66, 0.34, 0.2, 0.16, 2.8], [-2.8, 2.7, 0.46, 0.2, 0.16, 2.8], [-2.1, 2.82, 0.55, 0.2, 0.16, 2.8]], { seg: 12 }));
      zaehne(b, 0.36, 2.9, -3.84, 0.26, true, [0.42, 0.58, 5], 4); zaehne(b, 0.3, 2.46, -3.6, 0.22, false, [0.38, 0.5, 4], 4); augen(b, 0.52, 3.66, -2.5, 0.27, 0xe11d1d, f);
      b.paar((s) => { const horn = (p, r, c) => { for (let i = 0; i < p.length - 1; i++) { const a = new THREE.Vector3(...p[i]), e = new THREE.Vector3(...p[i + 1]), d = e.clone().sub(a), l = d.length(), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())), m = a.add(e).multiplyScalar(0.5); b.add(new THREE.CylinderGeometry(r * (1 - (i + 1) / (p.length - 1)) + 0.012, r * (1 - i / (p.length - 1)) + 0.012, l * 1.06, 12), c, m.x, m.y, m.z, q.x, q.y, q.z); } };
        horn([[s * 0.45, 3.75, -1.95], [s * 0.62, 4.1, -1.7], [s * 0.72, 4.35, -1.3], [s * 0.72, 4.5, -0.85], [s * 0.66, 4.7, -0.45]], 0.19, 0xf3e3c0); horn([[s * 0.75, 3.2, -1.75], [s * 1.0, 3.3, -1.45], [s * 1.12, 3.5, -1.1]], 0.11, 0xf3e3c0); horn([[s * 0.72, 2.9, -1.8], [s * 0.95, 2.85, -1.5], [s * 1.05, 2.9, -1.15]], 0.09, 0xf3e3c0);
        b.haut(f, [[-0.12, 0, 0.09, 0.08, 0.06, 2], [0.0, 0, 0.13, 0.12, 0.06, 2], [0.18, 0, 0.08, 0.06, 0.05, 2]].map((q) => [q[0] - 3.72, 3.26, q[2], q[3], q[4], 2]), { seg: 10 }); b.kugel(SCHWARZ, 0.07, s * 0.22, 3.26, -3.92, 1, 0.8, 0.6);
        // Flügel: Arm, drei Finger, geschwungene Haut dazwischen
        const A = [s * 0.75, 3.2, 0.25], E = [s * 1.75, 4.55, -0.15], S1 = [s * 3.1, 4.95, 0.55], S2 = [s * 2.95, 4.2, 1.75], S3 = [s * 2.05, 3.55, 2.35], H = [s * 0.75, 3.05, 1.75], T1 = [s * 2.75, 4.5, 1.05], T2 = [s * 2.35, 3.85, 1.9], T3 = [s * 1.4, 3.3, 2.0];
        segel(b, f2, [[E, S1, T1], [E, T1, S2], [E, S2, T2], [E, T2, S3], [E, S3, T3], [E, T3, H], [E, H, A]], 0, 0, 0); b.bieg(f, 0.11, [A, [s * 1.2, 4.0, -0.05], E], { seg: 9, laengs: 8 }); b.kugel(f, 0.15, E[0], E[1], E[2]); [S1, S2, S3].forEach((q) => b.bieg(f, 0.055, [E, [(E[0] + q[0]) / 2, (E[1] + q[1]) / 2 + 0.12, (E[2] + q[2]) / 2], q], { seg: 7, laengs: 8 })); b.kegel(0xf3e3c0, 0.07, 0.4, E[0], E[1] + 0.28, E[2] - 0.05, -0.2, 0, 0, 8); });
      for (let i = 0; i < 10; i++) { const h = [0.35, 0.5, 0.6, 0.62, 0.6, 0.52, 0.44, 0.36, 0.28, 0.22][i], z = -1.35 + i * 0.58, y = [3.68, 3.52, 3.47, 3.45, 3.38, 3.22, 3.05, 2.98, 2.98, 3.06][i]; b.add(R.Form.platte([[z - h * 0.4, y - 0.12], [z + h * 0.35, y + h], [z + h * 0.45, y - 0.12]], 0.12, 0.045), i % 2 ? dunkel : f2, 0, 0, 0); }
      b.add(R.Form.platte([[4.5, 3.0], [4.75, 3.55], [5.25, 3.6], [4.98, 3.25], [5.1, 2.85]], 0.12, 0.05), f2, 0, 0, 0);
      b.glanz(0, 0.9, () => { b.kegel(0xff5a1f, 0.24, 1.25, 0, 2.68, -4.4, -Math.PI / 2, 0, 0, 14); b.kegel(0xffb52a, 0.17, 0.95, 0, 2.68, -4.26, -Math.PI / 2, 0, 0, 12); b.kegel(0xfff2a0, 0.1, 0.65, 0, 2.7, -4.12, -Math.PI / 2, 0, 0, 10); });
    },
  };
  function fahrgestell() {
    const b = new Bau();
    b.paar((s) => { b.bieg(0xb9bfc8, 0.085, [[s * 0.55, 1.6, -2.45], [s * 0.62, 1.28, -1.75], [s * 0.62, 1.2, 0], [s * 0.62, 1.28, 1.75], [s * 0.55, 1.6, 2.45]], { seg: 9, laengs: 20 }); b.bieg(0xb9bfc8, 0.07, [[s * 0.55, 1.6, -2.45], [s * 0.66, 1.75, -1.2], [s * 0.66, 1.75, 1.2], [s * 0.55, 1.6, 2.45]], { seg: 8, laengs: 14 }); [-1.2, -0.4, 0.4, 1.2].forEach((z, i) => b.bieg(0xb9bfc8, 0.045, [[s * 0.63, 1.24, z], [s * 0.66, 1.75, z + (i % 2 ? 0.4 : -0.4)]], { seg: 6, laengs: 1 })); });
    [-2.45, -1.2, 0, 1.2, 2.45].forEach((z) => b.rund(0xb9bfc8, [[-0.62, 0.05], [0.62, 0.05]], 0, z * z > 4 ? 1.6 : 1.72, z, 8)); b.kiste(SCHWARZ, 0.9, 0.42, 1.5, 0, 1.48, 0, 0.08); b.rund(STAHL, [[-0.16, 0.0], [-0.16, 0.2], [0.16, 0.2], [0.16, 0]], 0, 1.22, 0, 14);
    [-1.75, 1.75].forEach((z) => {
      const v = z < 0 ? -1 : 1; b.rund(STAHL, [[-1.3, 0], [-1.3, 0.2], [-1.05, 0.2], [-1.0, 0.13], [-0.42, 0.13], [-0.3, 0.3], [0, 0.36], [0.3, 0.3], [0.42, 0.13], [1.0, 0.13], [1.05, 0.2], [1.3, 0.2], [1.3, 0]], 0, 0.98, z, 18); b.add(new THREE.SphereGeometry(0.3, 14, 10), GELB, 0, 0.98, z + v * 0.18, 0, 0, 0, 1, 1, 0.7); b.bieg(CHROM, 0.06, [[0, 1.0, z - v * 0.25], [0, 1.2, 0]], { seg: 8, laengs: 1 });
      b.bieg(CHROM, 0.045, [[-0.95, 1.05, z + v * 0.36], [0.95, 1.05, z + v * 0.36]], { seg: 7, laengs: 1 }); b.rund(SCHWARZ, [[-0.3, 0], [-0.3, 0.085], [0.3, 0.085], [0.3, 0]], 0, 1.05, z + v * 0.36, 12);
      b.paar((s) => { b.bieg(GELB, 0.05, [[s * 0.85, 0.92, z], [s * 0.55, 1.18, z * 0.16]], { seg: 7, laengs: 1 }); b.bieg(GELB, 0.045, [[s * 0.7, 1.2, z], [s * 0.4, 1.5, z * 0.3]], { seg: 7, laengs: 1 });
        [0.24, -0.24].forEach((d) => { const A = [s * 0.98, 1.08, z + d], E = [s * 0.68, 2.05, z + d * 0.8], P = []; for (let i = 0; i <= 44; i++) { const t = i / 44, w = t * 7 * 2 * Math.PI; P.push([A[0] + (E[0] - A[0]) * (0.2 + t * 0.6) + Math.cos(w) * 0.12, A[1] + (E[1] - A[1]) * (0.2 + t * 0.6), A[2] + Math.sin(w) * 0.12]); } b.bieg(d > 0 ? 0xffc21a : 0xd8201c, 0.026, P, { seg: 4, laengs: 46 }); b.bieg(CHROM, 0.05, [A, E], { seg: 8, laengs: 1 }); b.bieg(STAHL, 0.075, [[A[0] + (E[0] - A[0]) * 0.58, A[1] + (E[1] - A[1]) * 0.58, A[2]], E], { seg: 9, laengs: 1 }); }); }); });
    return b.geo();
  }
  function rad(felge) {
    const b = new Bau(), r = MASS.radRadius, w = MASS.radBreite, h = w / 2, i = r * 0.58, a = r * 0.93;
    b.rund(0x1b1b1c, [[-h * 0.8, i], [-h * 0.98, i + 0.06], [-h * 1.04, (i + a) / 2], [-h * 0.98, a * 0.93], [-h * 0.8, a * 0.985], [0, a], [h * 0.8, a * 0.985], [h * 0.98, a * 0.93], [h * 1.04, (i + a) / 2], [h * 0.98, i + 0.06], [h * 0.8, i], [-h * 0.8, i]], 0, 0, 0, 26);
    for (let k = 0; k < 16; k++) b.paar((s) => { const q = (k + (s > 0 ? 0.5 : 0)) / 16 * 2 * Math.PI, y = Math.cos(q), z = Math.sin(q); b.add(new THREE.BoxGeometry(h * 0.98, 0.13, 0.15), 0x26292e, s * h * 0.47, y * (r - 0.055), z * (r - 0.055), q, s * -0.5, 0); b.add(new THREE.BoxGeometry(0.1, 0.24, 0.17), 0x26292e, s * h * 0.96, y * (r - 0.15), z * (r - 0.15), q + 0.12, 0, 0); });      // Pfeilstollen wie beim Traktor
    b.paar((s) => {
      b.rund(CHROM, [[h * 0.72, i + 0.015], [h * 0.9, i + 0.02], [h * 0.93, i - 0.03], [h * 0.8, i - 0.06], [h * 0.45, i * 0.86], [h * 0.4, i * 0.5]].map((q) => [s * q[0], q[1]]), 0, 0, 0, 30); if (s < 0) wenden(b, 30 * 5 * 6);
      b.add(new THREE.CylinderGeometry(i * 0.86, i * 0.86, 0.04, 30), felge, s * h * 0.42, 0, 0, 0, 0, Math.PI / 2); for (let k = 0; k < 6; k++) { const q = k / 6 * 2 * Math.PI; b.kiste(felge, 0.14, i * 0.62, 0.17, s * h * 0.5, Math.cos(q) * i * 0.52, Math.sin(q) * i * 0.52, 0.05, q); b.add(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10), 0x131518, s * h * 0.47, Math.cos(q + 0.52) * i * 0.6, Math.sin(q + 0.52) * i * 0.6, 0, 0, Math.PI / 2); }
      b.rund(CHROM, [[0, 0.2], [0.12, 0.19], [0.18, 0.13], [0.2, 0]].map((q) => [s * (h * 0.42 + q[0]), q[1]]), 0, 0, 0, 18); if (s < 0) wenden(b, 18 * 3 * 6); for (let k = 0; k < 10; k++) { const q = k / 10 * 2 * Math.PI; b.add(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6), CHROM, s * h * 0.62, Math.cos(q) * 0.25, Math.sin(q) * 0.25, 0, 0, Math.PI / 2); }
    });
    return b.geo();
  }
  /** Die letzten n Punkte umdrehen (gespiegelter Drehkörper: Vorderseite nach außen). */
  function wenden(b, n) { const t = b.p.length / 3; for (let i = t - n; i < t; i += 3) for (let k = 0; k < 3; k++) [b.p, b.n, b.c].forEach((A) => { const x = A[(i + 1) * 3 + k]; A[(i + 1) * 3 + k] = A[(i + 2) * 3 + k]; A[(i + 2) * 3 + k] = x; }); for (let i = t - n; i < t; i++) for (let k = 0; k < 3; k++) b.n[i * 3 + k] = -b.n[i * 3 + k]; }
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const mat = () => memo('mat', () => new THREE.MeshLambertMaterial({ vertexColors: true }));

  R.sonderbauten = R.sonderbauten || {};
  R.sonderbauten.monster = function (auto) {
    const g = new THREE.Group(), kippe = new THREE.Group(), innen = new THREE.Group(), aufbau = new THREE.Group(), MITTE = 1.9;
    g.name = auto.id; kippe.position.y = MITTE; innen.position.y = -MITTE; kippe.add(innen); g.add(kippe);
    const kar = new THREE.Mesh(memo(auto.id, () => { const b = new Bau(); AUFBAU[auto.id](b, auto.farbe, auto.farbe2); return b.geo(); }), mat()); kar.name = 'karosserie'; aufbau.add(kar); innen.add(aufbau);
    const fg = new THREE.Mesh(memo('fahrgestell', fahrgestell), mat()); fg.name = 'teile'; innen.add(fg);
    const raeder = [], lenk = [], faktor = 0.34 / MASS.radRadius;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([s, l]) => {
      const h = new THREE.Group(); h.name = l < 0 ? 'lenkhalter' : 'radhalter'; h.position.set(s * 1.5, MASS.radRadius, l * MASS.radstand / 2);
      const m = new THREE.Mesh(memo('rad' + auto.farbe2, () => rad(auto.farbe2)), mat()); m.name = 'rad'; h.add(m); innen.add(h);
      const st = { rotation: {} }; Object.defineProperty(st.rotation, 'x', { set(w) { m.rotation.x = w * faktor; }, get() { return m.rotation.x / faktor; } });     // main.js rechnet mit Radradius 0,34 m
      raeder.push(st); lenk.push(l < 0 ? h : (() => { const p = { rotation: {} }; Object.defineProperty(p.rotation, 'y', { set(w) { h.rotation.y = -w * 0.6; }, get() { return -h.rotation.y / 0.6; } }); return p; })());   // Allradlenkung
    });
    const sg = new THREE.CircleGeometry(1, 20); sg.rotateX(-Math.PI / 2); sg.scale(2.1, 1, 3.1);
    const schatten = new THREE.Mesh(sg, memo('schatten', () => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }))); schatten.name = 'schatten'; schatten.position.y = 0.06; g.add(schatten);
    g.userData = { autoId: auto.id, karosserie: 'monster', lackFarbe: auto.farbe, raeder, vorderraeder: [], lenkObjekte: lenk, bremslichter: [], scheinwerfer: [], bremslichtMaterial: memo('brems', () => new THREE.MeshBasicMaterial({ color: 0x5a0000 })), blaulicht: [], dach: null,
      monster: true, kippe, aufbau, schatten };
    return g;
  };
})();
