// ============================================================
// Monster Show (MT1) – Rechenkern der Arena, OHNE THREE und ohne Zufall (Node-Test: tests/test_monster.js). Nur mit window.MONSTER === true genutzt.
//   Höhenmodell   hoeheHuegel(x,z)  Erdhügel und Rampen (von allen Seiten befahrbar) · hoeheAuto(welt,x,z)  Schrottautos, die beim Drüberfahren flach werden
//   schritt(welt, k, e, dt)         ein Truck: Höhe, Sprung (Ballistik), Nicken/Wanken, Federung, Plattfahren, Tricks, Arenawand
//   Punkte        Auto 100 · Bus 300 · aus der Luft doppelt · Flugzeit · Tricks; Combo ×1…×5 (combo s ohne neue Aktion → zurück auf ×1)
// Koordinaten: Arena-Mitte = (mx, mz) in Weltkoordinaten; Hügel/Autos sind relativ zur Mitte angegeben (X quer, Z längs).
// ============================================================
(function () {
  const R = (window.Rennspiel = window.Rennspiel || {});
  const A = {
    id: 'monsterarena', gerade: 70, radius: 34, breite: 66, mx: 34, mz: -35, halb: 104, wand: 187,      // Wand: Abstand zur Mittelachse (Stadionform)
    dauer: 180, combo: 5, comboMax: 5,
    g: 15, vyMax: 13, hang: 0.55,                                                                       // Schwerkraft (Arcade), höchste Absprung-Geschwindigkeit, Hangabtrieb
    rad: { x: 1.45, z: 1.75 },                                                                          // Radaufstand (halbe Spur, halber Radstand)
    trick: { dauer: 0.85, frueh: 0.08, fertig: 0.8, punkte: 250 },
    neu: { nach: 12, frei: 16, fall: 0.7, hoehe: 16 },                                                  // plattes Auto: nach s ersetzen, wenn kein Truck näher als frei m
    // rampe: steigt über laenge m in Blickrichtung (kopf: 0 = nach −Z), fällt dahinter über hinten m ab · tisch: hoch, flach, runter · huegel: runde Kuppe
    // Spring-Rampen stehen immer paarweise: Absprung → Hindernis → Landung auf dem Rücken der zweiten Rampe (wie bei echten Shows)
    huegel: [
      ['z', 0, 0, 13.5, 16, 12, 3.8], ['x', 0, 0, 13.5, 16, 12, 3.8],                                   // Lavasee: aus allen vier Richtungen
      ['z', 64, 0, 10.5, 16, 20, 3.6], ['z', -64, 0, 9.5, 16, 16, 3.6],                                  // Wassergraben (Ost), Stachelgraben (West)
      ['z', -40, -75, 19, 15, 13, 3.4], ['z', 40, 75, 14.5, 16, 13, 4.0],                                // sechs Autos, zwei Busse
      ['z', 145, 0, 17, 22, 15, 5.2], ['z', -145, 0, 12, 17, 18, 4.0],                                   // 23.12.: Mega-Rampe über sieben Autos (Ost), großer Haigraben (West)
      ['x', 0, -205, 10.5, 16, 16, 3.6],                                                                 // Stachelgraben Nord, quer
    ].flatMap(([achse, x, z, kante, laenge, breite, h]) => { const d = kante + laenge / 2; return [1, -1].map((q) => ({ typ: 'rampe', x: achse === 'x' ? x + q * d : x, z: achse === 'z' ? z + q * d : z, kopf: achse === 'z' ? (q > 0 ? 0 : Math.PI) : q * Math.PI / 2, laenge, hinten: 3, breite, h })); })
      .concat([[-36, 34, 12, 2.8], [36, -34, 12, 2.8], [54, -108, 15, 3.4], [-54, 108, 15, 3.4], [0, 205, 21, 4.6], [112, 128, 13, 3], [-112, -128, 13, 3]].map(([x, z, q, h]) => ({ typ: 'huegel', x, z, r: q, h })),
        [[90, -46], [90, -37], [90, -28], [-90, 46], [-90, 37], [-90, 28]].map(([x, z]) => ({ typ: 'tisch', x, z, kopf: 0, laenge: 7.5, flach: 0.8, breite: 13, h: 1.05 }))),      // Buckelpisten
    typen: { auto: { L: 4.5, B: 1.85, H: 1.48, punkte: 100 }, bus: { L: 11, B: 2.55, H: 3.0, punkte: 300 }, turm: { L: 4.4, B: 4.4, H: 4.2, punkte: 150, bricht: true }, transport: { L: 15, B: 2.7, H: 3.3, punkte: -1000 } },
    autos: [
      ['auto', -40, -62.5, 90], ['auto', -40, -67.5, 90], ['auto', -40, -72.5, 90], ['auto', -40, -77.5, 90], ['auto', -40, -82.5, 90], ['auto', -40, -87.5, 90],
      ['bus', 40, 80, 90], ['bus', 40, 70, 90],
      ['auto', 0, 84, 90], ['auto', 0, 93, 90], ['auto', 0, 107, 90], ['auto', 0, 116, 90],                                                    // in der Feuerstraße
      ['auto', -16, 40, 20], ['auto', 18, 42, -35], ['auto', -17, -44, -15], ['auto', 16, -42, 60], ['auto', 38, 22, 15], ['auto', -38, -22, 75],
      ['auto', 76, 58, 40], ['auto', -78, -56, 10], ['auto', 66, 92, -30], ['auto', -70, -96, 50], ['auto', 82, -78, 80], ['auto', -84, 78, 0],
      ['auto', 14, -84, 30], ['auto', -14, -86, -60], ['bus', 20, 138, 75], ['bus', -20, -146, -75], ['bus', -92, -10, 0], ['bus', 92, 12, 0],
      ['auto', 34, -96, 0], ['auto', -30, 92, 45], ['auto', 26, 58, 10], ['auto', -22, -60, 80],
      // 23.12.: die große Arena
      ...[-13.5, -9, -4.5, 0, 4.5, 9, 13.5].map((z) => ['auto', 145, z, 90]), ['bus', 60, 168, 60], ['bus', -60, -168, 60], ['bus', 150, -125, 10], ['bus', -150, 125, 10],
      ['auto', 112, 30, 30], ['auto', -112, -30, -40], ['auto', 110, -88, 70], ['auto', -110, 88, 15], ['auto', 32, 172, -20], ['auto', -34, -176, 65], ['auto', 90, 196, 40], ['auto', -92, -194, -10], ['auto', -88, 200, 80], ['auto', 88, -200, 0], ['auto', 34, 246, 25], ['auto', -36, 248, -55], ['auto', 40, -250, 10], ['auto', -38, -246, 75], ['auto', 168, 40, 0], ['auto', -168, -44, 20],
      ...[[62, 138], [-62, -138], [118, 98], [-118, -98], [-28, 160], [28, -160], [0, 256], [0, -258], [-165, 60], [165, -62]].map(([x, z]) => ['turm', x, z, 0]),      // Fass-Türme
      ...Array.from({ length: 46 }, () => ['auto', 0, 0, 0, 'lager']), ...Array.from({ length: 6 }, () => ['bus', 0, 0, 0, 'lager']), ['transport', 0, 0, 0, 'lager'], ['transport', 0, 0, 0, 'lager'],      // Vorrat: kommt per Transporter und Hubschrauber (lieferung.js)
    ],
    start: [[4.5, 68, 0], [-4.5, 68, 0], [16, 70, 0], [-16, 70, 0], [28, 72, 0]],
  };
  A.huegel.forEach((H) => { H.weit = H.r || Math.max(H.laenge / 2 + (H.hinten || 0), H.breite / 2 + 2) + 0.5; });
  const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
  const glatt = (t) => t * t * (3 - 2 * t);

  /** Punkt in das Eigensystem drehen: u = in Blickrichtung (Heading wie Vehicle: 0 = −z), w = nach rechts. */
  function lokal(x, z, ox, oz, k) { const dx = x - ox, dz = z - oz, s = Math.sin(k), c = Math.cos(k); return [-dx * s - dz * c, dx * c - dz * s]; }

  function einHuegel(H, x, z) {
    if (H.typ === 'huegel') { const d = Math.hypot(x - H.x, z - H.z) / H.r; return d >= 1 ? 0 : H.h * (0.5 + 0.5 * Math.cos(Math.PI * d)); }
    const [u, w] = lokal(x, z, H.x, H.z, H.kopf), seite = klemm((H.breite / 2 + 1.6 - Math.abs(w)) / 1.6, 0, 1);
    if (seite <= 0) return 0;
    let t;
    if (H.typ === 'tisch') { const lang = (H.laenge - H.flach) / 2; t = klemm((H.laenge / 2 - Math.abs(u)) / lang, 0, 1); }
    else { const s = u + H.laenge / 2; t = s <= H.laenge ? klemm(s / H.laenge, 0, 1) : klemm(1 - (s - H.laenge) / H.hinten, 0, 1); }
    const unten = 0.12;                                                                                 // nur der Fuß ist ausgerundet, oben bleibt die Kante (Absprung)
    return H.h * seite * (t < unten ? t * t / (2 * unten) : t - unten / 2) / (1 - unten / 2);
  }
  /** Höhe der Erdhügel an Weltposition (x, z). */
  function hoeheHuegel(x, z, w) {
    if (w && w.huegel) { let h = 0; for (let i = 0; i < w.huegel.length; i++) { const H = w.huegel[i]; if (Math.abs(x - H.x) < H.weit && Math.abs(z - H.z) < H.weit) h = Math.max(h, einHuegel(H, x, z)); } return h; }      // Strecke: Weltkoordinaten
    const X = x - A.mx, Z = z - A.mz; let h = 0; for (let i = 0; i < A.huegel.length; i++) { const H = A.huegel[i]; if (Math.abs(X - H.x) < H.weit && Math.abs(Z - H.z) < H.weit) h = Math.max(h, einHuegel(H, X, Z)); } return h; }

  function neueWelt(spieler) {
    const autos = A.autos.map((a, nr) => { const t = A.typen[a[0]]; return { nr, typ: a[0], x: A.mx + a[1], z: A.mz + a[2], kopf: a[3] * Math.PI / 180, L: t.L, B: t.B, H: t.H, punkte: t.punkte, p: 0, platt: false, zeit: 0, fall: a[4] ? 1e9 : 0, weg: !!a[4], lager: !!a[4], bricht: !!t.bricht }; });
    return { autos, zeit: 0, rest: A.dauer, vorbei: false, ereignisse: [], trucks: Array.from({ length: spieler }, (_, nr) => neuerTruck(nr)) };
  }
  function neuerTruck(nr) {
    return { nr, y: 0, vy: 0, gH: 0, gA: 0, luft: false, luftT: 0, nick: 0, wank: 0, feder: 0, federV: 0, wackel: 0, trick: null, trickW: 0, tricks: 0,
      punkte: 0, platt: 0, combo: 1, comboT: 0, besterFlug: 0, gewertet: 0 };
  }

  /** Höhe des Schrottautos a (Punkt x,z); Ränder angeschrägt, damit das Rad hinaufrollt. */
  function autoHoehe(a, x, z) {
    if (a.fall > 0) return 0;
    const [u, w] = lokal(x, z, a.x, a.z, a.kopf), m = Math.min(a.L / 2 - Math.abs(u), a.B / 2 - Math.abs(w)) + 0.7;
    return m <= 0 ? 0 : a.H * (1 - 0.8 * a.p) * Math.min(1, m);
  }

  function punkte(w, k, n, art, extra) {
    const alt = k.combo, plus = Math.round(n * k.combo);
    k.punkte += plus; k.comboT = A.combo; k.combo = Math.min(A.comboMax, k.combo + 1);
    w.ereignisse.push(Object.assign({ art, nr: k.nr, punkte: plus, combo: alt }, extra));
  }

  /** Uhr und Schrottautos (einmal je Physikschritt, vor den Trucks). orte = [{x,z}] der Trucks. */
  function weltSchritt(w, orte, laeuft, dt) {
    w.zeit += dt;
    if (laeuft && !w.vorbei) { w.rest = Math.max(0, w.rest - dt); if (w.rest <= 0) { w.vorbei = true; w.ereignisse.push({ art: 'ende' }); } }
    for (const a of w.autos) {
      if (a.weg) continue; if (a.typ === 'transport' && !a.platt) a.p = Math.max(0, a.p - 0.6 * dt);
      if (a.fall > 0) { a.fall = Math.max(0, a.fall - dt); if (a.fall === 0) w.ereignisse.push({ art: 'neu', auto: a.nr }); continue; }
      if (!a.platt) continue;
      a.zeit += dt;
      if (!w.bleibt && a.zeit > A.neu.nach && orte.every((o) => Math.hypot(o.x - a.x, o.z - a.z) > (w.frei || A.neu.frei))) { a.platt = false; a.p = 0; a.zeit = 0; a.fall = A.neu.fall; }
    }
  }

  /**
   * Ein Truck, NACH vehicle.schritt. v = Vehicle (x, z, heading, vLaengs, vQuer werden angepasst), k = Zustand (neuerTruck), taste = { trick, hoch, links, rechts } | null.
   * Liefert k; k.y = Höhe über dem Arenaboden.
   */
  function schritt(w, k, v, taste, dt) {
    const s = Math.sin(v.heading), c = Math.cos(v.heading), rad = w.rad || A.rad, rx = rad.x, rz = rad.z;
    // Punkte unter dem Truck: vorn/hinten je links, Mitte, rechts (Mitte: ein Auto zwischen den Rädern wird auch platt)
    const P = [[-rx, rz], [0, rz], [rx, rz], [-rx, -rz], [0, -rz], [rx, -rz]].map(([q, l]) => [v.x + c * q - s * l, v.z - s * q - c * l]);
    const H = P.map((p) => hoeheHuegel(p[0], p[1], w)), nah = w.autos.filter((a) => Math.hypot(a.x - v.x, a.z - v.z) < a.L / 2 + 4);
    const amBoden = k.y - (k.gH + k.gA) < 0.35, D = [0, 0, 0, 0, 0, 0];
    let drauf = null, hopp = 3.2;
    for (const a of nah) {
      if (a.bricht) { if (!a.platt && !(a.fall > 0) && k.y - k.gH < a.H && P.some((p) => { const q = lokal(p[0], p[1], a.x, a.z, a.kopf); return Math.abs(q[0]) < a.L / 2 + 0.6 && Math.abs(q[1]) < a.B / 2 + 0.3; })) platt(w, k, a, k.luft); continue; }      // zerspringt sofort
      for (let i = 0; i < 6; i++) { const h = autoHoehe(a, P[i][0], P[i][1]); if (h > D[i]) D[i] = h; if (h > 0.15 && a.hart) { hopp = Math.max(hopp, a.hopp); if (!k.luft && !(k.stammT > w.zeit)) { k.stammT = w.zeit + 1.2; w.ereignisse.push({ art: 'stamm', nr: k.nr, auto: a.nr }); } } else if (h > 0.15 && !a.platt) { (drauf = drauf || new Set()).add(a); } }
    }
    const gH = (H[0] + H[2] + H[3] + H[5]) / 4, vornA = Math.max(D[0], D[1], D[2]), hintA = Math.max(D[3], D[4], D[5]);
    const gA = k.gA + ((vornA + hintA) / 2 - k.gA) * (1 - Math.exp(-dt / 0.05));
    const vB = klemm((gH - k.gH) / dt, -40, A.vyMax) + klemm((gA - k.gA) / dt, -8, hopp), g = gH + gA;     // Autos geben nur einen kleinen Hüpfer, Rampen echte Sprünge
    k.gH = gH; k.gA = gA;
    k.vy -= A.g * dt; k.y += k.vy * dt;
    let stoss = 0;
    if (k.y <= g) {
      stoss = vB - k.vy; k.y = g; k.vy = vB;
      if (k.luft) landen(w, k, v, stoss, drauf);
      k.luft = false; k.luftT = 0;
    } else if (k.luft || k.y - g > 0.3) { k.luft = true; k.luftT += dt; }

    // Plattfahren
    if (drauf && (amBoden || stoss > 0)) for (const a of drauf) {
      a.p = Math.min(1, a.p + dt * (a.typ === 'transport' ? 3 + Math.abs(v.vLaengs) * 0.2 : 4.5 + Math.abs(v.vLaengs) * 0.45));      // Transporter: kurz streifen ist noch kein Plattfahren
      v.vLaengs *= 1 - 0.7 * dt;
      if (a.p >= 1) platt(w, k, a, false);
    }

    // Nicken/Wanken: am Boden nach den Rädern, in der Luft nach der Flugbahn
    const hv = (H[0] + H[2]) / 2 + vornA, hh = (H[3] + H[5]) / 2 + hintA, hl = (H[0] + H[3]) / 2 + (D[0] + D[3]) / 2, hr = (H[2] + H[5]) / 2 + (D[2] + D[5]) / 2;
    const zn = k.luft ? klemm(Math.atan2(k.vy, Math.max(8, Math.abs(v.vLaengs))) * 0.6 * (v.vLaengs < 0 ? -1 : 1), -0.45, 0.5) : Math.atan2(hv - hh, 2 * rz), zw = k.luft ? 0 : Math.atan2(hr - hl, 2 * rx);
    const f = 1 - Math.exp(-dt / (k.luft ? 0.3 : 0.05));
    k.nick += (zn - k.nick) * f; k.wank += (klemm(zw, -0.6, 0.6) - k.wank) * f;
    if (Math.abs(k.nick) < 0.004 && H[0] + H[2] + H[3] + H[5] < 1e-9 && vornA + hintA === 0) k.nick = 0;      // sonst bleibt ein winziger Rest: der Truck käme aus dem Stand nie rückwärts weg
    if (!k.luft) { v.vLaengs -= A.g * A.hang * Math.sin(k.nick) * dt; v.vLaengs = klemm(v.vLaengs, -v.daten.rueckwaertsMax, v.daten.vMax * 1.15); }

    // Federung (nur Optik): Karosserie schwingt nach
    k.federV += (-k.feder * 130 - k.federV * 7) * dt - klemm(stoss, 0, 16) * (stoss > 1.5 ? 0.16 : 0);
    k.feder = klemm(k.feder + k.federV * dt, -0.5, 0.45);
    k.wackel = Math.max(0, k.wackel - dt);

    // Tricks
    const T = A.trick;
    if (taste && taste.trick && k.luft && k.luftT > T.frueh && !k.trick) k.trick = { art: taste.links ? 'rolleL' : taste.rechts ? 'rolleR' : taste.hoch ? 'vor' : 'back', t: 0 };
    if (k.trick) { k.trick.t += dt; if (k.trick.t >= T.dauer) { k.tricks++; k.trickArt = k.trick.art; k.trick = null; } }
    k.trickW = k.trick ? glatt(Math.min(1, k.trick.t / T.dauer)) * 2 * Math.PI : 0;

    if (k.comboT > 0) { k.comboT = Math.max(0, k.comboT - dt); if (k.comboT === 0) k.combo = 1; }
    if (!w.frei) wand(w, k, v);
    return k;
  }

  function platt(w, k, a, luft) {
    a.p = 1; a.platt = true; a.zeit = 0;
    if (a.typ === 'transport') { if (!w.vorbei) { k.punkte -= 1000; k.combo = 1; k.comboT = 0; w.ereignisse.push({ art: 'transporter', nr: k.nr, auto: a.nr, minus: 1000 }); } return; }      // die bringen neue Autos!
    if (a.typ !== 'turm') k.platt++;
    if (!w.vorbei) punkte(w, k, a.punkte * (luft ? 2 : 1), 'platt', { auto: a.nr, luft });
  }

  function landen(w, k, v, stoss, drauf) {
    const T = A.trick, zeit = k.luftT;
    if (k.trick) {
      if (k.trick.t / T.dauer >= T.fertig) { k.tricks++; k.trickArt = k.trick.art; }
      else { k.wackel = 0.7; v.vLaengs *= 0.55; w.ereignisse.push({ art: 'verpatzt', nr: k.nr }); }
      k.trick = null;
    }
    if (drauf && zeit > 0.35) drauf.forEach((a) => platt(w, k, a, true));
    if (k.tricks && !w.vorbei) punkte(w, k, T.punkte * k.tricks * (k.tricks > 1 ? 1.5 : 1), 'trick', { trick: k.trickArt, anzahl: k.tricks });
    else if (zeit > 0.9 && !w.vorbei) punkte(w, k, Math.round(zeit * 10) * 10, 'flug', { zeit });
    k.tricks = 0; k.besterFlug = Math.max(k.besterFlug, zeit);
    if (zeit > 0.25) w.ereignisse.push({ art: 'landung', nr: k.nr, stoss, zeit });
  }

  /** Arenawand (Stadionform): nicht hinaus, sanft zurückprallen. */
  function wand(w, k, v) {
    const ax = A.mx, az = klemm(v.z, A.mz - A.halb, A.mz + A.halb), dx = v.x - ax, dz = v.z - az, d = Math.hypot(dx, dz), rand = A.wand - 2.4;
    if (d <= rand) return;
    const nx = dx / d, nz = dz / d;
    v.x = ax + nx * rand; v.z = az + nz * rand;
    const g = v.weltGeschwindigkeit(), raus = g.x * nx + g.z * nz;
    if (raus > 0) { v.weltGeschwindigkeitSetzen(g.x - nx * raus * 1.35, g.z - nz * raus * 1.35); if (raus > 3) w.ereignisse.push({ art: 'wand', nr: k.nr, stoss: raus }); }
  }

  /** Mittellinie des Grundovals für das Streckensystem (unsichtbar unter dem Arenaboden; Licht, Nebel, Kamera und Rennuhr kommen von dort). */
  function streckenPunkte() {
    const p = [], r = A.radius, L = A.gerade;
    for (let i = 0; i < 3; i++) p.push([0, 0, -i * L / 3]);
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 9) * Math.PI; p.push([r + r * Math.cos(a), 0, -L + r * Math.sin(a)]); }
    for (let i = 0; i < 3; i++) p.push([2 * r, 0, -L + i * L / 3]);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI; p.push([r + r * Math.cos(a), 0, r * Math.sin(a)]); }
    return p.map((q) => q.map((x) => Math.round(x * 10) / 10));
  }
  R.Monster = Object.assign(R.Monster || {}, { arena: A, neueWelt, neuerTruck, weltSchritt, schritt, plattfahren: platt, hoeheHuegel, einHuegel, autoHoehe, streckenPunkte, lokal });
})();
