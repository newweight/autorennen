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
    TRUCKS.forEach((t, i) => { P[t.id] = Object.assign({}, b, { id: t.id, name: 'Monstertruck ' + t.name, leerlauf: 700, rpmMax: 5600, rpmVmax: 5000, startRpm: 2600 + i * 100, hoch: 3000, hochVoll: 5000, runter: 1500, halb: 0.75, sub: 0.7, knallen: 0.6, lp: [300, 1500 + i * 80] }); });
  }

  // ---------- Geometrie-Sammler ----------
  class Bau {
    constructor() { this.p = []; this.n = []; this.c = []; }
    /** Geometrie einfärben, drehen (x,y,z rad), skalieren, verschieben und anhängen. */
    add(geo, farbe, x, y, z, rx, ry, rz, sx, sy, sz) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(), m = new THREE.Matrix4();
      m.compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1));
      g.applyMatrix4(m);
      const f = new THREE.Color(farbe), n = g.attributes.position.count;
      Array.prototype.push.apply(this.p, g.attributes.position.array); Array.prototype.push.apply(this.n, g.attributes.normal.array);
      for (let i = 0; i < n; i++) this.c.push(f.r, f.g, f.b);
      return this;
    }
    box(f, b, h, l, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(b, h, l), f, x, y, z, rx, ry, rz); }
    kugel(f, r, x, y, z, sx, sy, sz, rx) { return this.add(new THREE.SphereGeometry(r, 14, 10), f, x, y, z, rx || 0, 0, 0, sx, sy, sz); }
    kegel(f, r, h, x, y, z, rx, ry, rz, n) { return this.add(new THREE.ConeGeometry(r, h, n || 8), f, x, y, z, rx, ry, rz); }
    rohr(f, r, h, x, y, z, rx, ry, rz, n) { return this.add(new THREE.CylinderGeometry(r, r, h, n || 12), f, x, y, z, rx, ry, rz); }
    /** Paar links/rechts: fn(seite) mit seite = −1 / +1. */
    paar(fn) { fn(-1); fn(1); return this; }
    /** Flache Platte aus Punkten [[y,z],…] (Seitenansicht), Dicke d, bei x. */
    platte(f, pkt, d, x, rz) {
      const s = new THREE.Shape(); pkt.forEach((q, i) => (i ? s.lineTo(q[1], q[0]) : s.moveTo(q[1], q[0])));
      const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.rotateY(-Math.PI / 2);      // Form liegt danach in der y-z-Ebene (Formrichtung x → z)
      return this.add(g, f, x || 0, 0, 0, 0, 0, rz || 0);
    }
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.computeBoundingSphere(); return g;
    }
  }
  M.Bau = Bau;

  const WEISS = 0xffffff, SCHWARZ = 0x17181a, GLAS = 0x2c3c4c, CHROM = 0xc9ced6, GUMMI = 0x23262d;
  /** Auge: weiß mit schwarzer Pupille, schaut nach vorn. */
  function augen(b, x, y, z, r, iris) { b.paar((s) => { b.kugel(WEISS, r, s * x, y, z); b.kugel(iris || SCHWARZ, r * 0.55, s * x * 1.04, y + r * 0.05, z - r * 0.66); }); }
  function zaehne(b, n, breite, y, z, h, runter) { for (let i = 0; i < n; i++) b.kegel(WEISS, 0.11, h, -breite / 2 + breite * (i + 0.5) / n, y, z, runter ? Math.PI : 0, 0, 0, 5); }
  /** Pickup-Grundform (Haube vorn, Kabine, Ladefläche). */
  function pickup(b, f, f2) {
    b.box(f, 2.5, 0.75, 5.3, 0, 2.0, 0); b.box(f, 2.36, 0.22, 1.9, 0, 2.47, -1.6);
    b.box(GLAS, 2.1, 0.8, 1.7, 0, 2.75, 0.15); b.box(f, 2.2, 0.16, 1.75, 0, 3.2, 0.15);
    b.paar((s) => { b.box(f, 0.14, 0.8, 0.14, s * 1.05, 2.75, -0.66, 0.0); b.box(f, 0.14, 0.8, 0.16, s * 1.05, 2.75, 1.0); b.box(f2, 0.06, 0.24, 4.6, s * 1.27, 2.05, 0); b.box(f, 0.5, 0.2, 1.5, s * 1.35, 2.45, -1.75); b.box(f, 0.5, 0.2, 1.5, s * 1.35, 2.45, 1.75); });
    b.box(SCHWARZ, 2.0, 0.1, 1.4, 0, 2.4, 1.85);
  }
  const AUFBAU = {
    'monster-dino'(b, f, f2) {
      const hell = 0x7bd05a;
      b.kugel(f, 1.35, 0, 2.35, 0.5, 1.0, 0.82, 1.85); b.kugel(hell, 1.2, 0, 2.05, 0.3, 0.9, 0.7, 1.75);
      b.box(f, 1.7, 0.75, 1.9, 0, 3.05, -2.4); b.kugel(f, 0.95, 0, 3.25, -1.6, 1.05, 0.95, 1.1);                      // Schädel + Schnauze
      b.box(f, 1.55, 0.32, 1.8, 0, 2.25, -2.35, 0.2); b.box(0xb02a3a, 1.35, 0.12, 1.6, 0, 2.47, -2.35, 0.2);            // Unterkiefer, Maul
      zaehne(b, 6, 1.5, 2.6, -3.25, 0.34, true); b.paar((s) => { for (let i = 0; i < 4; i++) b.kegel(WEISS, 0.1, 0.3, s * 0.78, 2.6, -2.9 + i * 0.42, Math.PI, 0, 0, 5); });
      augen(b, 0.68, 3.72, -1.95, 0.34, 0x1b5e20); b.paar((s) => b.kugel(SCHWARZ, 0.09, s * 0.35, 3.35, -3.33));
      for (let i = 0; i < 6; i++) b.kegel(f2, 0.3 - i * 0.02, 0.75 - i * 0.05, 0, 4.0 - i * i * 0.05, -1.1 + i * 0.72, 0.15, 0, 0, 4);
      b.kegel(f, 0.75, 2.6, 0, 2.5, 3.7, Math.PI / 2 - 0.2, 0, 0, 10); b.paar((s) => { b.rohr(f, 0.16, 0.8, s * 1.15, 2.5, -1.0, 0.9, 0, s * 0.4); b.kegel(WEISS, 0.1, 0.25, s * 1.3, 2.25, -1.4, -1.8, 0, 0, 5); });
    },
    'monster-hai'(b, f, f2) {
      b.kugel(f, 1.3, 0, 2.55, 0, 0.98, 0.8, 2.35); b.kugel(f2, 1.24, 0, 2.25, -0.1, 0.92, 0.68, 2.2);
      b.kugel(f, 0.98, 0, 2.86, -2.35, 1.0, 0.62, 1.75, 0.1);                                              // Schnauze
      b.box(0xa3243a, 1.5, 0.34, 1.0, 0, 2.12, -2.62); zaehne(b, 7, 1.5, 2.34, -3.08, 0.36, true); zaehne(b, 6, 1.35, 1.98, -3.08, 0.3, false);
      augen(b, 0.86, 2.98, -2.15, 0.27);
      b.platte(f, [[3.4, -0.6], [4.75, 0.75], [4.6, 1.0], [3.4, 1.05]], 0.22, 0);                                       // Rückenflosse
      b.platte(f, [[2.5, 2.6], [4.4, 4.0], [4.3, 4.35], [2.7, 3.6], [1.75, 4.1], [1.75, 3.8]], 0.2, 0);                 // Schwanzflosse
      b.paar((s) => { b.box(f, 1.0, 0.14, 0.85, s * 1.55, 2.5, -0.1, 0, s * -0.35, s * -0.3); for (let i = 0; i < 3; i++) b.box(0x1c4f80, 0.06, 0.62, 0.09, s * 1.27, 2.62, -1.3 + i * 0.28); });
      b.box(GLAS, 1.2, 0.34, 0.9, 0, 3.36, -1.15, 0.28);
    },
    'monster-feuerwehr'(b, f, f2) {
      b.box(f, 2.6, 1.7, 1.9, 0, 2.6, -1.75); b.box(GLAS, 2.4, 0.75, 0.1, 0, 3.0, -2.71); b.paar((s) => b.box(GLAS, 0.08, 0.7, 1.1, s * 1.31, 3.0, -1.8));
      b.box(f, 2.6, 1.35, 3.4, 0, 2.42, 0.95); b.box(f2, 2.66, 0.24, 5.4, 0, 2.05, 0.05); b.paar((s) => { for (let i = 0; i < 3; i++) b.box(CHROM, 0.06, 0.72, 0.85, s * 1.32, 2.62, -0.1 + i * 1.02); });
      b.box(CHROM, 2.7, 0.42, 0.3, 0, 1.78, -2.8); b.box(CHROM, 1.3, 0.5, 0.08, 0, 2.3, -2.73); b.paar((s) => b.kugel(0xfff3b0, 0.2, s * 0.98, 2.3, -2.72));
      b.box(0x2a6bff, 0.75, 0.26, 0.4, -0.72, 3.6, -1.9); b.box(0x2a6bff, 0.75, 0.26, 0.4, 0.72, 3.6, -1.9); b.box(WEISS, 0.6, 0.2, 0.36, 0, 3.57, -1.9);
      b.paar((s) => b.box(CHROM, 0.13, 0.16, 4.4, s * 0.48, 3.42, 0.8, -0.06)); for (let i = 0; i < 9; i++) b.box(CHROM, 0.9, 0.08, 0.1, 0, 3.32 + i * 0.028, -1.2 + i * 0.5);   // Leiter
      b.rohr(0xffc21a, 0.34, 0.3, 0, 3.25, 2.2, Math.PI / 2, 0, 0); augen(b, 0.62, 3.05, -2.72, 0.27);
    },
    'monster-drache'(b, f, f2) {
      pickup(b, f, f2);
      b.kugel(f, 0.95, 0, 3.0, -2.35, 1.05, 0.85, 1.2); b.box(f, 1.25, 0.6, 1.3, 0, 2.8, -3.2); b.box(f2, 1.1, 0.26, 1.2, 0, 2.38, -3.1, 0.18);
      zaehne(b, 4, 1.1, 2.55, -3.8, 0.3, true); augen(b, 0.55, 3.55, -2.75, 0.3, 0xd81f1f);
      b.paar((s) => { b.kegel(f2, 0.2, 1.1, s * 0.62, 4.0, -1.75, 0.75, 0, s * -0.2, 7); b.kugel(SCHWARZ, 0.09, s * 0.3, 3.02, -3.86);
        // Flügel: Dreiecksfläche, schräg nach oben
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.9, 2.3, 1.5, -0.2, 0, 0, 1.3, 0, 0, 1.3, 2.3, 1.5, -0.2, 1.9, 0.6, 1.6, 0, 0, 1.3, 2.3, 1.5, -0.2, 0, 0, -0.9, 1.9, 0.6, 1.6, 2.3, 1.5, -0.2, 0, 0, 1.3].map((x, i) => (i % 3 === 0 ? x * s : x)), 3)); g.computeVertexNormals();
        b.add(g, f2, s * 1.0, 3.0, 0.7); b.rohr(f, 0.09, 2.75, s * 2.15, 3.75, 0.0, -0.12, 0, s * -0.99); });
      for (let i = 0; i < 4; i++) b.kegel(f2, 0.22, 0.6, 0, 3.55 - i * 0.18, 0.6 + i * 0.62, 0.2, 0, 0, 4);
      b.kegel(f, 0.5, 2.0, 0, 2.5, 3.5, Math.PI / 2 - 0.25, 0, 0, 8); b.kegel(f2, 0.42, 0.7, 0, 2.85, 4.6, Math.PI / 2 - 0.25, 0, 0, 4);
      b.kegel(0xffe04a, 0.34, 1.1, 0, 2.62, -4.35, -Math.PI / 2, 0, 0, 8); b.kegel(0xff5a1f, 0.22, 1.5, 0, 2.62, -4.5, -Math.PI / 2, 0, 0, 8);
    },
  };
  function fahrgestell() {
    const b = new Bau();
    b.box(SCHWARZ, 1.3, 0.28, 4.4, 0, 1.42, 0);
    [-1.75, 1.75].forEach((z) => { b.rohr(CHROM, 0.13, 2.7, 0, 0.98, z, 0, 0, Math.PI / 2); b.kugel(SCHWARZ, 0.3, 0, 0.98, z);
      b.paar((s) => { b.rohr(0xffc21a, 0.11, 1.15, s * 0.78, 1.45, z, 0, 0, s * 0.35); b.rohr(CHROM, 0.06, 1.3, s * 0.78, 1.45, z, 0, 0, s * 0.35); b.box(CHROM, 0.1, 0.1, 1.5, s * 0.5, 1.15, z * 0.55); }); });
    return b.geo();
  }
  function rad(felge) {
    const b = new Bau(), r = MASS.radRadius, w = MASS.radBreite;
    b.rohr(GUMMI, r * 0.93, w, 0, 0, 0, 0, 0, Math.PI / 2, 18);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * Math.PI; b.paar((s) => b.box(0x2c2e33, w * 0.46, 0.2, 0.2, s * w * 0.26, Math.cos(a + s * 0.11) * r * 0.93, Math.sin(a + s * 0.11) * r * 0.93, a + s * 0.11)); }
    b.paar((s) => { b.rohr(felge, r * 0.56, 0.05, s * w * 0.5, 0, 0, 0, 0, Math.PI / 2, 14); b.rohr(CHROM, r * 0.2, 0.12, s * w * 0.53, 0, 0, 0, 0, Math.PI / 2, 8); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * Math.PI; b.box(SCHWARZ, 0.03, 0.26, 0.14, s * w * 0.535, Math.cos(a) * r * 0.37, Math.sin(a) * r * 0.37, a); } });
    return b.geo();
  }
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
