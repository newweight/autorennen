// ============================================================
// Monster Show – große Arena (23.12.2026): Nachschub, neue Attraktionen und Aufgaben. OHNE THREE, ohne Math.random; läuft gleich im Browser und im Server (nach gefahr.js).
//   Platte Autos bleiben platt. Neue kommen aus dem Vorrat (A.autos mit 'lager'):
//   Transporter  fährt rückwärts durch ein Tor herein, lädt vier Autos über die Rampe ab, fährt hinaus. Plattmachen kostet 1000 Punkte (arena.js platt). Er wartet, wenn ein Truck im Weg steht.
//   Hubschrauber setzt ein Auto (selten einen Bus) am Seil auf einem freien Platz ab.
//   Attraktionen Sprungfedern, Turbostreifen, Tore · Fass-Türme stehen als Typ 'turm' in arena.js
//   Aufgaben     alle bekommen dieselbe, jeder zählt für sich; geschafft = 1000 Punkte
//   Zustand: w.lief = { lkw: [{ nr, zone, t, n, ph, warte, pause }], heli: [{ nr, t, w, pause }] } · w.auf = { i, rest, pause, stand: [], fertig: [], nr }
// ============================================================
(function () {
  const R = (window.Rennspiel = window.Rennspiel || {}), M = R.Monster, A = M && M.arena; if (!A || !M.gefahr) return; const G = M.gefahr, PI = Math.PI;
  const kante = (g, seite) => { const a = g * PI / 180, c = Math.cos(a), s = Math.sin(a), h = seite * A.halb; return { x: c * A.wand, z: h + s * A.wand, dx: -c, dz: -s }; };
  // Tore in der Wand: Fußpunkt und Richtung nach innen
  const ZONEN = [{ x: A.wand, z: 92, dx: -1, dz: 0 }, { x: -A.wand, z: -92, dx: 1, dz: 0 }, { x: A.wand, z: -96, dx: -1, dz: 0 }, { x: -A.wand, z: 96, dx: 1, dz: 0 }, kante(58, 1), kante(122, 1), kante(-58, -1), kante(-122, -1)];
  const T = { rein: 5.5, je: 1.7, raus: 4.6, tief: 27, vor: -15, stueck: 4, platt: 12, pause: [4, 9] }, HE = { an: 5.5, ab: 2.6, weg: 5, pause: [5, 10], hoch: 26 };
  const FEDERN = [[118, 66], [-118, -66], [72, 150], [-72, -150], [-30, 200], [34, -196]], TURBO = [[145, 62, 0], [145, -62, PI], [-145, 52, 0], [-145, -52, PI], [100, 0, 0], [-100, 0, PI], [30, 218, PI / 2], [-46, -205, -PI / 2]];
  const TORE = [[90, 158, 0.75], [-90, 158, -0.75], [-172, 20, 0], [-90, -164, 0.75], [90, -164, -0.75], [172, 16, 0], [0, 150, PI / 2], [0, -160, PI / 2]];
  const AUFGABEN = [
    { id: 'platt', ziel: 5, zeit: 40, em: '🚗', text: 'Mach 5 Autos platt' }, { id: 'feder', ziel: 2, zeit: 40, em: '🌀', text: 'Hüpf auf 2 Sprungfedern' }, { id: 'flug', ziel: 2, zeit: 45, em: '✈️', text: 'Flieg zweimal länger als 1 Sekunde' },
    { id: 'turm', ziel: 2, zeit: 45, em: '🛢️', text: 'Wirf 2 Fass-Türme um' }, { id: 'ring', ziel: 1, zeit: 45, em: '🔥', text: 'Spring durch einen Feuerring' }, { id: 'tor', ziel: 3, zeit: 50, em: '🥅', text: 'Fahr durch 3 verschiedene Tore' },
    { id: 'trick', ziel: 1, zeit: 45, em: '🤸', text: 'Schaff einen Trick in der Luft' }, { id: 'bus', ziel: 1, zeit: 45, em: '🚌', text: 'Mach einen Bus platt' }, { id: 'koffer', ziel: 1, zeit: 40, em: '🩺', text: 'Hol dir einen Arztkoffer' },
    { id: 'dino', ziel: 1, zeit: 45, em: '🦖', text: 'Ramm den Robo-Dino' }, { id: 'neu', ziel: 2, zeit: 50, em: '🚁', text: 'Mach 2 frisch gelieferte Autos platt' }];
  const LOHN = 1000, zu = (w, a, b) => a + M.zufall(w) * (b - a), glatt = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

  /** Freie Plätze für den Hubschrauber (einmal ausgerechnet): eben, keine Grube, kein Hügel, nichts Festes. */
  let plaetze = null; function frei() { if (plaetze) return plaetze; plaetze = []; for (let x = -160; x <= 160; x += 16) for (let z = -260; z <= 260; z += 16) { const X = x + ((z / 16) % 2 ? 6 : 0); if (Math.hypot(X, Math.max(0, Math.abs(z) - A.halb)) > A.wand - 32) continue; let ok = !M.gefahrSchritt.grubeBei(X, z, 6) && Math.hypot(X - G.dino.x, z - G.dino.z) > 34 && !G.birnen.some((b) => Math.hypot(X - b.x, z - b.z) < 14) && !(Math.abs(X) < 16 && z > 56 && z < 130) && !FEDERN.concat(TURBO, TORE).some((q) => Math.hypot(X - q[0], z - q[1]) < 10); for (let a = 0; ok && a < 8; a++) if (M.hoeheHuegel(A.mx + X + Math.cos(a * PI / 4) * 5, A.mz + z + Math.sin(a * PI / 4) * 5) > 0.02) ok = false; if (ok) plaetze.push([X, z]); } return plaetze; }
  const besetzt = (w, x, z, r) => w.autos.some((a) => !a.weg && Math.hypot(a.x - A.mx - x, a.z - A.mz - z) < r + (a.L > 6 ? 4 : 0));
  /** Auto aus dem Vorrat; ist er leer, das älteste platte aus einer früheren Lieferung. */
  function ausLager(w, typ) { let a = w.autos.find((q) => q.lager && q.weg && q.typ === typ); if (!a) { const l = w.autos.filter((q) => q.lager && q.typ === typ && q.platt).sort((p, q) => q.zeit - p.zeit); a = l[0]; } return a || null; }
  function stellen(w, a, x, z, kopf, fall, art, her) { Object.assign(a, { x: A.mx + x, z: A.mz + z, kopf, p: 0, platt: false, zeit: 0, weg: false, fall, art, her: her || null, dauer: fall }); w.lv++; }

  function vorbereiten(w) {
    w.bleibt = true; w.lv = 0; const l = w.autos.filter((a) => a.typ === 'transport'); w.lief = { lkw: l.map((a, i) => ({ nr: a.nr, zone: i * 3, t: 0, n: 0, ph: 0, warte: 0, pause: 3 + i * 9 })), heli: [0, 1].map((i) => ({ nr: -1, t: 0, w: 0, pause: 6 + i * 6 })) };
    w.auf = { i: -1, rest: 0, pause: 5, stand: w.trucks.map(() => 0), fertig: w.trucks.map(() => false), nr: 0, alt: [] };
  }
  /** Lage des Transporters: Tiefe entlang der Torachse (Mitte des Wagens). ph 1 herein, 2 abladen, 3 hinaus. */
  function tiefe(q) { return q.ph === 1 ? T.vor + (T.tief - T.vor) * glatt(q.t / T.rein) : q.ph === 2 ? T.tief : T.tief + (T.vor - T.tief) * Math.pow(Math.min(1, q.t / T.raus), 1.7); }
  function lkwOrt(q) { const Z = ZONEN[q.zone], d = tiefe(q); return { x: Z.x + Z.dx * d, z: Z.z + Z.dz * d, kopf: Math.atan2(Z.dx, Z.dz) }; }      // Bug zeigt nach draußen
  function lkwSetzen(w, q) { const a = w.autos[q.nr], o = lkwOrt(q); a.x = A.mx + o.x; a.z = A.mz + o.z; a.kopf = o.kopf; }

  /** Sprungfeder und Turbostreifen: auch die Online-Vorhersage rechnet sie so (monsterOnline.js). */
  function antrieb(k, v, x, z, dt, s, melde) {
    if (!k.luft && k.y < 1 && !(s.feder > 0)) for (let j = 0; j < FEDERN.length; j++) if (Math.hypot(x - FEDERN[j][0], z - FEDERN[j][1]) < 3.8) { s.feder = 1; k.vy = 12.6; k.y += 0.05; k.luft = true; k.luftT = 0.01; melde({ art: 'feder', nr: k.nr, feder: j }); return; }
    if (!k.luft && v.vLaengs > 3) for (let j = 0; j < TURBO.length; j++) { const q = M.lokal(x, z, TURBO[j][0], TURBO[j][1], TURBO[j][2]); if (Math.abs(q[0]) < 6.5 && Math.abs(q[1]) < 3.6) { v.vLaengs = Math.min(v.daten.vMax * 1.15, v.vLaengs + 34 * dt); if (!(s.turbo > 0)) { s.turbo = 2; melde({ art: 'turbo', nr: k.nr, turbo: j }); } } }
  }
  function schritt(w, vs, laeuft, dt) {
    const F = w.lief, X = vs.map((v) => [v.x - A.mx, v.z - A.mz]), S0 = w.trucks;
    F.lkw.forEach((q, qi) => {
      const a = w.autos[q.nr], Z = ZONEN[q.zone];
      if (q.ph === 0) { if (!laeuft || w.vorbei) return; q.pause -= dt; if (q.pause > 0) return; let z; do { z = Math.floor(M.zufall(w) * ZONEN.length); } while (F.lkw.some((o, j) => j !== qi && o.zone === z)); if (X.some((p) => Math.hypot(p[0] - ZONEN[z].x, p[1] - ZONEN[z].z) < 45)) { q.pause = 1; return; } Object.assign(q, { zone: z, ph: 1, t: 0, n: 0, warte: 0 }); Object.assign(a, { weg: false, fall: 0, p: 0, platt: false }); lkwSetzen(w, q); w.ereignisse.push({ art: 'lieferung', zone: z }); return; }
      if (a.platt) { q.t2 = (q.t2 || 0) + dt; if (q.t2 > T.platt) { q.t2 = 0; q.ph = 0; q.pause = zu(w, 6, 10); a.weg = true; a.fall = 1e9; a.platt = false; a.p = 0; } return; }
      // im Weg? Beim Fahren warten und hupen
      if (q.ph !== 2) { const o = lkwOrt(q), r = q.ph === 1 ? 1 : -1; if (X.some((p, i) => { if (S0[i].raus) return false; const l = (p[0] - o.x) * Z.dx * r + (p[1] - o.z) * Z.dz * r, s = Math.abs((p[0] - o.x) * -Z.dz + (p[1] - o.z) * Z.dx); return l > -8 && l < 15 && s < 4.6; })) { q.warte -= dt; if (q.warte <= 0) { q.warte = 2.2; w.ereignisse.push({ art: 'lkwHupe', x: A.mx + o.x, z: A.mz + o.z }); } return; } q.warte = 0; }
      q.t += dt;
      if (q.ph === 1 && q.t >= T.rein) { q.ph = 2; q.t = 0; }
      else if (q.ph === 2) { if (q.n < T.stueck && q.t > (q.n + 0.4) * T.je) { q.n++; const h = T.tief + A.typen.transport.L / 2, c = ausLager(w, 'auto'); let ort = null; for (const [l, s] of [[11, -4], [11, 4], [11, -12], [11, 12], [18, -4], [18, 4], [18, -12], [18, 12], [25, 0], [25, -9], [25, 9], [32, 0]]) { const x = Z.x + Z.dx * (h + l) - Z.dz * s, z = Z.z + Z.dz * (h + l) + Z.dx * s; if (!besetzt(w, x, z, 5.2) && M.hoeheHuegel(A.mx + x, A.mz + z) < 0.02 && !M.gefahrSchritt.grubeBei(x, z, 4)) { ort = [x, z]; break; } }
          if (c && ort) stellen(w, c, ort[0], ort[1], Math.atan2(-Z.dx, -Z.dz) + zu(w, -0.5, 0.5), 1.5, 'rampe', [Z.x + Z.dx * (h - 3), Z.z + Z.dz * (h - 3)]); }
        if (q.t > (T.stueck + 0.9) * T.je) { q.ph = 3; q.t = 0; } }
      else if (q.ph === 3 && q.t >= T.raus) { q.ph = 0; q.pause = zu(w, T.pause[0], T.pause[1]); a.weg = true; a.fall = 1e9; a.p = 0; return; }
      lkwSetzen(w, q);
    });
    F.heli.forEach((q) => {
      if (q.nr < 0) { if (!laeuft || w.vorbei) return; q.pause -= dt; if (q.pause > 0) return; const typ = M.zufall(w) < 0.2 ? 'bus' : 'auto', c = ausLager(w, typ), P = frei(); let o = null; for (let i = 0; i < 12 && !o; i++) { const p = P[Math.floor(M.zufall(w) * P.length)]; if (!besetzt(w, p[0], p[1], 8) && !X.some((t) => Math.hypot(t[0] - p[0], t[1] - p[1]) < 18)) o = p; } if (!c || !o) { q.pause = 2; return; }
        q.nr = c.nr; q.t = 0; q.w = zu(w, 0, 2 * PI); stellen(w, c, o[0], o[1], zu(w, -PI, PI), HE.an + HE.ab, 'heli'); w.ereignisse.push({ art: 'heli', auto: c.nr }); return; }
      q.t += dt; if (q.t > HE.an + HE.ab + HE.weg) { q.nr = -1; q.pause = zu(w, HE.pause[0], HE.pause[1]); }
    });
    // Attraktionen
    w.trucks.forEach((k, i) => { if (k.ko || k.raus || k.sturz) { k.torAlt = null; return; } const [x, z] = X[i], v = vs[i], s = k.sperre;
      antrieb(k, v, x, z, dt, s, (e) => w.ereignisse.push(e));
      if (k.y < 7) for (let j = 0; j < TORE.length; j++) { const q = M.lokal(x, z, TORE[j][0], TORE[j][1], TORE[j][2]); if (Math.abs(q[1]) < 6.2 && Math.abs(q[0]) < 2 && !s['t' + j]) { s['t' + j] = 6; if (!w.vorbei) k.punkte += 100; w.ereignisse.push({ art: 'tor', nr: k.nr, tor: j, punkte: 100 }); } }
    });
  }
  /** Umwege der Computer-Trucks: Transporter und ihre Einfahrt. */
  const meide = (w) => w.lief.lkw.filter((q) => q.ph).map((q) => { const o = lkwOrt(q); return [o.x, o.z, 9.5]; });

  /** Aufgaben: zählt aus den Ereignissen dieses Schritts. */
  function aufgaben(w, laeuft, dt) {
    const U = w.auf; if (w.evL !== w.ereignisse) { w.evL = w.ereignisse; w.evN = 0; } const l = w.ereignisse.slice(w.evN); w.evN = w.ereignisse.length; if (!laeuft || w.vorbei) return;
    if (U.i < 0) { U.pause -= dt; if (U.pause > 0) return; let i; do { i = Math.floor(M.zufall(w) * AUFGABEN.length); } while (U.alt.includes(i) || (AUFGABEN[i].id === 'dino' && w.gef.dino.tot > 0) || (AUFGABEN[i].id === 'turm' && w.autos.filter((a) => a.typ === 'turm' && !a.platt).length < 3) || (AUFGABEN[i].id === 'bus' && !w.autos.some((a) => a.typ === 'bus' && !a.platt && !(a.fall > 0))) || (AUFGABEN[i].id === 'neu' && w.lv < 4) || w.rest < 15 && false); U.alt.push(i); if (U.alt.length > 6) U.alt.shift(); Object.assign(U, { i, rest: AUFGABEN[i].zeit, stand: w.trucks.map(() => 0), fertig: w.trucks.map(() => false), nr: U.nr + 1, tore: w.trucks.map(() => []) }); w.ereignisse.push({ art: 'aufgabeNeu', was: i }); w.evN = w.ereignisse.length; return; }
    const q = AUFGABEN[U.i]; U.rest = Math.max(0, U.rest - dt);
    l.forEach((e) => { const i = e.nr; if (i === undefined || !w.trucks[i] || U.fertig[i]) return; const a = e.auto !== undefined ? w.autos[e.auto] : null; let n = 0;
      switch (q.id) { case 'platt': n = e.art === 'platt' && a.typ !== 'turm'; break; case 'bus': n = e.art === 'platt' && a.typ === 'bus'; break; case 'turm': n = e.art === 'platt' && a.typ === 'turm'; break; case 'neu': n = e.art === 'platt' && a.lager; break; case 'feder': n = e.art === 'feder'; break; case 'flug': n = e.art === 'landung' && e.zeit > 1; break; case 'ring': n = e.art === 'ring'; break; case 'trick': n = e.art === 'trick'; break; case 'koffer': n = e.art === 'repariert'; break; case 'dino': n = e.art === 'dinoTreffer'; break; case 'tor': n = e.art === 'tor' && !U.tore[i].includes(e.tor); if (n) U.tore[i].push(e.tor); break; default: }
      if (!n) return; U.stand[i]++; if (U.stand[i] >= q.ziel) { U.fertig[i] = true; w.trucks[i].punkte += LOHN; w.trucks[i].aufgaben = (w.trucks[i].aufgaben || 0) + 1; w.ereignisse.push({ art: 'aufgabeFertig', nr: i, punkte: LOHN }); } });
    w.evN = w.ereignisse.length; const da = w.trucks.filter((k) => !k.raus && k.nr < w.menschen);
    if (U.rest <= 0 || (da.length && da.every((k) => U.fertig[k.nr]))) { if (U.rest <= 0) da.forEach((k) => { if (!U.fertig[k.nr]) w.ereignisse.push({ art: 'aufgabeVorbei', nr: k.nr }); }); w.evN = w.ereignisse.length; U.i = -1; U.pause = 4; }
  }
  M.lieferung = { antrieb, ZONEN, T, HE, FEDERN, TURBO, TORE, AUFGABEN, LOHN, vorbereiten, schritt, aufgaben, meide, lkwOrt, tiefe, frei, glatt };
})();
