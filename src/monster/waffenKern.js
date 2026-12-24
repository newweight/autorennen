// ============================================================
// Monster Show – Waffen und Schaden, Rechenteil (24.12.2026). Browser (allein, zu zweit) und Server (Stadion online) benutzen dieselbe Datei; Tasten und Bild: waffen.js.
//   🔥 Feuer  1,5 s Flammenstrahl nach vorn: wer drin ist, verliert Kraft und brennt nach; Kisten und Heuballen zerspringen
//   🕸️ Netz   fliegt nach vorn, zielt leicht auf den nächsten Truck: gefangen = 2,4 s fast stehen
//   🛢️ Öl     drei Pfützen hinter dem Truck, 22 s lang: wer darüberfährt, dreht sich einmal um sich selbst (man selbst nach 2 s auch)
//   Schaden   Im Stadion gilt der Kraftbalken mit Leben (gefahr.js). Auf den Rennstrecken hat jeder Truck k.heil 0–100: Rempler, Leitplanken und Waffen kosten;
//             unter 50 langsamer und Rauch, bei 0 Blitz-Reparatur (2,8 s, danach 70 % und kurz geschützt) – niemand bleibt liegen. 🧰 Werkzeugkisten auf der Strecke heilen 45.
//   Computer  benutzen die Waffen auch, wenn jemand passend vor oder hinter ihnen fährt.
//   R.Monster.waffen = { W, start(sp), schritt(sp, S, w, dt), tun, schaden, computer, stand }   sp braucht: fahrzeuge, strecke, rennen, einstellungen; Welt = sp.monsterShow (Server) | M.show | M.bahn
// ============================================================
(function () {
  const R = window.Rennspiel, M = R && R.Monster; if (window.MONSTER !== true || !M || !M.gefahrSchritt) return;
  const GS = M.gefahrSchritt, A = M.arena, kl = (x, a, b) => Math.max(a, Math.min(b, x)), z = Math.random, zw = (a, b) => a + (b - a) * z();
  const W = { feuer: { dauer: 1.5, weit: 18, winkel: 0.34, schaden: 6, takt: 0.25, brennt: 1.8 }, netz: { tempo: 48, weit: 70, dauer: 2.4, r: 3.8, schaden: 8 }, oel: { dauer: 22, r: 2.6, rutsch: 1.15, eigen: 2, schaden: 5, max: 36 },
    stossAb: 4, stoss: 1.5, stossMax: 14, bandeAb: 9, bande: 0.8, bandeMax: 9, pause: 0.7, langsamAb: 50, langsam: 0.72, rep: 2.8, nachRep: 70, schutz: 3, kiste: 45, kisteWieder: 14, kisten: 7, ki: [9, 20] };
  const welt = (sp) => sp.monsterShow || M.show || M.bahn, bahn = (sp) => { const w = welt(sp); return !!w && !w.gef; };
  /** Text über dem Truck: im Browser gleich, auf dem Server als Ereignis an alle. */
  const melden = (sp, i, t) => { if (sp.monsterShow) { if (sp.fahrzeuge[i].istSpieler) sp.monsterShow.ereignisse.push({ art: 'waffe', nr: i, text: t }); } else if (i < sp.kameras.length) M.ui.blase(i, t, 1); };
  const fest = (f) => !!(f.vehicle.imLooping || (f.looping && (f.looping.aktiv || f.looping.fallen)));
  const boden = (sp, x, zz, idx) => (!bahn(sp) ? M.hoeheHuegel(x, zz) : sp.strecke.hoeheAn(x, zz, idx));
  const imZiel = (sp, i) => { const t = bahn(sp) && sp.rennen && sp.rennen.teilnehmer && sp.rennen.teilnehmer[i]; return !!(t && t.imZiel); };
  const weg = (sp, i) => { const w = welt(sp), k = w.trucks[i], f = sp.fahrzeuge[i]; return !k || !f || f.ausgeschieden || k.ko || k.raus || k.sturz || imZiel(sp, i); };
  /** Darf hier etwas auf der Straße liegen / jemand rutschen? Nicht vor Looping, Röhre, Schlucht. */
  const platz = (sp, i) => !bahn(sp) || !!(sp.fahrzeuge[i].nah && R.Krass.raum(sp.strecke, sp.fahrzeuge[i].nah.s, 25, 0));

  // ---------- Schaden ----------
  function schaden(sp, i, n, art, von) {
    const w = welt(sp), k = w && w.trucks[i]; if (!k || weg(sp, i)) return false;
    if (!bahn(sp)) return GS.schaden(w, k, n, art === 'feuer' || art === 'brand' ? art : 'rammen', von);
    if (k.rep > 0 || k.schutzT > 0) return false; const vor = k.heil; k.heil = Math.max(0, k.heil - n);
    if (vor > 30 && k.heil <= 30 && k.heil > 0) melden(sp, i, '🔧 Fast kaputt! Hol dir eine 🧰');
    if (k.heil <= 0) { k.rep = W.rep; k.brand = 0; k.netz = 0; k.rutsch = null; melden(sp, i, '🔧 Kaputt! Blitz-Reparatur …'); if (von !== undefined && von !== i) { w.trucks[von].punkte += 500; melden(sp, von, '💪 Lahmgelegt! +500'); } }
    return true;
  }

  // ---------- Auslösen ----------
  const tun = {
    feuer(sp, i) { const k = welt(sp).trucks[i]; if (k.feuerT > 0 || fest(sp.fahrzeuge[i])) return false; k.feuerT = W.feuer.dauer; melden(sp, i, '🔥 FEUER!'); return true; },
    netz(sp, i) {
      const S = sp._waff, v = sp.fahrzeuge[i].vehicle, k = welt(sp).trucks[i]; if (!S || fest(sp.fahrzeuge[i])) return false; let h = v.heading, best = W.netz.weit;
      sp.fahrzeuge.forEach((f, j) => { if (j === i || weg(sp, j)) return; const dx = f.vehicle.x - v.x, dz = f.vehicle.z - v.z, d = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz), ab = Math.atan2(Math.sin(a - v.heading), Math.cos(a - v.heading)); if (d < best && Math.abs(ab) < 0.42) { best = d; h = v.heading + ab; } });
      const q = Math.max(0, v.vLaengs) + W.netz.tempo; S.netze.push({ x: v.x - Math.sin(v.heading) * 4, z: v.z - Math.cos(v.heading) * 4, y: v.y + 2.4, vx: -Math.sin(h) * q, vz: -Math.cos(h) * q, h, t: 0, max: W.netz.weit / W.netz.tempo, von: i }); void k; melden(sp, i, '🕸️ Netz raus!'); return true;
    },
    oel(sp, i) { const k = welt(sp).trucks[i]; if (k.oelN > 0 || k.luft || fest(sp.fahrzeuge[i]) || !platz(sp, i)) return false; k.oelN = 3; k.oelT = 0; melden(sp, i, '🛢️ Öl auf der Straße!'); return true; },
  };

  // ---------- Rennen ----------
  function kistenLegen(sp) {
    const st = sp.strecke, L = st.spline.laenge, w = M.bahn, l = []; for (let n = 0; n < W.kisten; n++) for (let d = 0; d < 120; d += 8) {
      const s = st.spline.wrapS(70 + (n + 0.5) * (L - 90) / W.kisten + d); if (!R.Krass.raum(st, s, 12, 2)) continue; const b = (st.breiteBei ? st.breiteBei(s) : st.breite) * 0.27 * (n % 2 ? 1 : -1), p = st.spline.punktBei(s), x = p.x + p.nx * b, zz = p.z + p.nz * b;
      if (w.autos.some((a) => Math.hypot(a.x - x, a.z - zz) < 9) || w.huegel.some((h) => Math.hypot(h.x - x, h.z - zz) < 14)) continue; l.push({ x, z: zz, y: st.hoeheBeiS(s, b), t: 0, s }); break; } return l;
  }
  /** Alles auf Anfang. */
  function start(sp) {
    const w = welt(sp), B = bahn(sp), S = { netze: [], oel: [], kisten: B ? kistenLegen(sp) : [], uhr: 0, bild: null };
    w.trucks.forEach((k) => Object.assign(k, { feuerT: 0, feuerTakt: {}, oelN: 0, oelT: 0, netz: 0, rutsch: null, brand: 0, brandT: 0, rep: 0, schutzT: 2, stossP: 0, waffeT: zw(W.ki[0], W.ki[1]), sperreW: {} })); if (B) w.trucks.forEach((k) => { k.heil = 100; }); return S;
  }
  function schritt(sp, S, w, dt) {
    S.uhr += dt; const T = w.trucks, F = sp.fahrzeuge, B = bahn(sp);
    // Rempler und Leitplanken (nur Strecke; im Stadion zählt gefahr.js)
    if (B) { (sp.stoesse || []).forEach((q) => [q.a, q.b].forEach((i, n) => { const k = T[i]; if (k && !(k.stossP > 0) && q.staerke > W.stossAb && schaden(sp, i, Math.min(W.stossMax, (q.staerke - W.stossAb) * W.stoss), 'rammen', n ? q.a : q.b)) k.stossP = W.pause; }));
      T.forEach((k, i) => { const b = (sp._bandeSt && sp._bandeSt[i]) || 0; if (b > W.bandeAb && !(k.stossP > 0) && schaden(sp, i, Math.min(W.bandeMax, (b - W.bandeAb + 1) * W.bande), 'bande')) k.stossP = W.pause; }); }
    F.forEach((f, i) => {
      const k = T[i], v = f.vehicle; if (!k) return; k.stossP = Math.max(0, k.stossP - dt); k.schutzT = Math.max(0, k.schutzT - dt); if (weg(sp, i)) { k.feuerT = k.netz = k.oelN = k.brand = 0; k.rutsch = null; return; }
      const sn = Math.sin(v.heading), cs = Math.cos(v.heading);
      // Feuer
      if (k.feuerT > 0) { k.feuerT = Math.max(0, k.feuerT - dt); F.forEach((g, j) => { if (j === i || weg(sp, j)) return; const o = g.vehicle, dx = o.x - v.x, dz = o.z - v.z, d = Math.hypot(dx, dz), vor = -dx * sn - dz * cs, quer = Math.abs(dx * cs - dz * sn); k.feuerTakt[j] = Math.max(0, (k.feuerTakt[j] || 0) - dt);
          if (vor < 1.5 || d > W.feuer.weit || quer > 2 + vor * W.feuer.winkel || Math.abs(o.y - v.y) > 4.5 || k.feuerTakt[j] > 0) return; k.feuerTakt[j] = W.feuer.takt; if (schaden(sp, j, W.feuer.schaden, 'feuer', i)) { if (B) T[j].brand = Math.max(T[j].brand, W.feuer.brennt); else T[j].brennt = Math.max(T[j].brennt || 0, W.feuer.brennt); if (!(T[j].rufT > S.uhr)) { T[j].rufT = S.uhr + 3; melden(sp, j, '🔥 Du brennst!'); } } });
        w.autos.forEach((a) => { if (!a.bricht || a.platt || a.weg || a.fall > 0) return; const dx = a.x - v.x, dz = a.z - v.z, vor = -dx * sn - dz * cs; if (vor > 2 && vor < W.feuer.weit - 3 && Math.abs(dx * cs - dz * sn) < 1.5 + vor * W.feuer.winkel * 0.7) { M.plattfahren(w, k, a, false); a._st = undefined; } }); }
      if (k.brand > 0) { k.brand = Math.max(0, k.brand - dt); if ((k.brandT += dt) > 0.5) { k.brandT = 0; schaden(sp, i, 2, 'brand'); } }
      // Öl legen
      if (k.oelN > 0 && (k.oelT -= dt) <= 0) { k.oelT = 0.17; k.oelN--; const x = v.x + sn * 5.2 + cs * zw(-1, 1), zz = v.z + cs * 5.2 - sn * zw(-1, 1); if (!(!bahn(sp) && GS.grubeBei(x - A.mx, zz - A.mz, 1))) { S.oel.push({ x, z: zz, y: boden(sp, x, zz, f.index), t: W.oel.dauer, von: i, d: z() * 6, g: zw(0.85, 1.15) }); if (S.oel.length > W.oel.max) S.oel.shift(); S.oelNeu = true; } }
      // Ausrutschen
      if (k.rutsch) { const q = k.rutsch; q.t += dt; if (q.t >= W.oel.rutsch || fest(f) || k.luft) { k.rutsch = null; k.oelSchutz = 1.2; } else { const g = q.g, x = v.weltGeschwindigkeit(); g.x = x.x * 0.35 + g.x * 0.65; g.z = x.z * 0.35 + g.z * 0.65; { const u = q.t / W.oel.rutsch; v.heading = q.h + q.r * Math.PI * 2 * (0.4 * u + 1.2 / Math.PI * (1 - Math.cos(Math.PI * u))) / 1.1639; } const b = Math.exp(-0.45 * dt); g.x *= b; g.z *= b; v.weltGeschwindigkeitSetzen(g.x, g.z); } }
      else { k.oelSchutz = Math.max(0, (k.oelSchutz || 0) - dt); if (!k.luft && !k.oelSchutz && !(k.schutzT > 0) && !v._kRiese && Math.hypot(v.vLaengs, v.vQuer) > 5 && !fest(f)) for (const o of S.oel) if (Math.hypot(o.x - v.x, o.z - v.z) < W.oel.r * o.g + 0.6 && Math.abs(o.y - v.y) < 2.5 && !(o.von === i && W.oel.dauer - o.t < W.oel.eigen) && platz(sp, i)) { const g = v.weltGeschwindigkeit(); k.rutsch = { t: 0, h: v.heading, r: z() < 0.5 ? -1 : 1, g: { x: g.x, z: g.z } }; o.t = Math.min(o.t, 1.2); melden(sp, i, '🛢️ Huiii, ausgerutscht!'); if (o.von !== i) { T[o.von].punkte += 200; melden(sp, o.von, '🛢️ Reingefallen! +200'); } schaden(sp, i, W.oel.schaden, 'rammen', o.von === i ? undefined : o.von); break; } }
      // im Netz, kaputt, angeschlagen: bremsen
      if (k.netz > 0) { k.netz = Math.max(0, k.netz - dt); if (!k.luft && Math.abs(v.vLaengs) > 4) v.vLaengs *= Math.exp(-2.6 * dt); if (k.netz === 0) melden(sp, i, '✂️ Netz ist ab!'); }
      if (B && k.rep > 0) { k.rep = Math.max(0, k.rep - dt); if (!k.luft && !fest(f)) { v.vLaengs *= Math.exp(-4 * dt); if (Math.abs(v.vLaengs) < 0.8) v.vLaengs = 0; } if (k.rep === 0) { k.heil = W.nachRep; k.schutzT = W.schutz; melden(sp, i, '✅ Repariert! Weiter geht’s!'); } }
      else if (B && k.heil < W.langsamAb) { const m = v.daten.vMax * (W.langsam + (1 - W.langsam) * k.heil / W.langsamAb); if (v.vLaengs > m) v.vLaengs = Math.max(m, v.vLaengs - 14 * dt); }
      // Werkzeugkisten
      for (const q of S.kisten) if (q.t <= 0 && Math.hypot(q.x - v.x, q.z - v.z) < 4.2 && Math.abs(q.y - v.y) < 5) { q.t = W.kisteWieder; const voll = k.heil >= 99.5; k.heil = Math.min(100, k.heil + W.kiste); k.brand = 0; k.netz = 0; if (voll) k.punkte += 200; melden(sp, i, voll ? '🧰 Schon heil! +200' : '🧰 Repariert! ' + Math.round(k.heil) + ' %'); }
      if ((!f.istSpieler || f.autopilot) && (sp._krass || sp.monsterShow) && (k.waffeT -= dt) <= 0) { k.waffeT = zw(W.ki[0], W.ki[1]) * ({ leicht: 1.8, mittel: 1.25 }[sp.einstellungen.schwierigkeit] || 1); computer(sp, i, v); }
    });
    // Netze fliegen
    S.netze = S.netze.filter((n) => { n.t += dt; n.x += n.vx * dt; n.z += n.vz * dt; const b = boden(sp, n.x, n.z); n.y += (b + 2.4 - n.y) * Math.min(1, dt * 8); if (n.t > n.max) return false;
      for (let j = 0; j < F.length; j++) { if (j === n.von || weg(sp, j) || T[j].netz > 0) continue; const o = F[j].vehicle; if (Math.hypot(o.x - n.x, o.z - n.z) > W.netz.r || Math.abs(o.y - n.y + 2.4) > 4.5) continue; if (T[j].schutzT > 0 || (T[j].schild || 0) > 0 || fest(F[j])) { melden(sp, n.von, '🛡️ Abgeprallt!'); return false; } T[j].netz = W.netz.dauer; melden(sp, j, '🕸️ Gefangen!'); T[n.von].punkte += 200; melden(sp, n.von, '🕸️ Volltreffer! +200'); schaden(sp, j, W.netz.schaden, 'rammen', n.von); return false; } return true; });
    const vor = S.oel.length; S.oel = S.oel.filter((o) => (o.t -= dt) > 0); if (S.oel.length !== vor) S.oelNeu = true; S.kisten.forEach((q) => { q.t = Math.max(0, q.t - dt); });
  }
  /** Computer: passt gerade einer vor die Haube (Feuer, Netz) oder hängt einer hinten dran (Öl)? */
  function computer(sp, i, v) {
    if (weg(sp, i) || fest(sp.fahrzeuge[i])) return; const s = Math.sin(v.heading), c = Math.cos(v.heading); let was = null;
    sp.fahrzeuge.forEach((f, j) => { if (j === i || was || weg(sp, j)) return; const dx = f.vehicle.x - v.x, dz = f.vehicle.z - v.z, vor = -dx * s - dz * c, q = Math.abs(dx * c - dz * s); if (vor > 3 && vor < 15 && q < 2 + vor * 0.25) was = 'feuer'; else if (vor >= 15 && vor < 50 && q < vor * 0.3) was = 'netz'; else if (vor < -6 && vor > -32 && q < 5) was = 'oel'; });
    if (was) tun[was](sp, i); else welt(sp).trucks[i].waffeT = 0.8;
  }

  M.waffen = { W, start, schritt, tun, schaden, computer, bahn, welt, stand: (sp) => sp._waff };
})();
