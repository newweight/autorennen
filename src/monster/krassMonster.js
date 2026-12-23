// ============================================================
// Krasse Tasten in der Monster Show: was die acht Tasten bewirken, im Jonas Stadion (M.show) und im Rennen auf den Strecken (M.bahn). Tabelle, Kraft, Tasten: spass/krassKern.js · Anzeige: spass/krassUI.js.
//   Hüpfer, Flügel, Mond   wirken auf k.vy (arena.js zieht je Schritt A.g ab; hier kommt der Auftrieb vorher dazu) · mit Flügeln darf man in der Luft lenken
//   Trick                  startet k.trick direkt, nur wenn er bis zur Landung fertig wird · Rakete  Höchsttempo für den ganzen Schritt höher (auch die Grenze in arena.js)
//   Riese                  1,65-mal so groß: macht alles in der Nähe platt, stößt andere weg, im Stadion mit Schutzschild. In Lava und Gräben fällt auch er.
//   Schrott-Magnet         zieht heile Autos her · Erdbeben  andere hüpfen, bis zu sechs Autos in der Nähe werden platt
//   Autotransporter bleiben von Riese, Magnet und Erdbeben verschont (Plattfahren kostet 1000 Punkte, das soll nur aus eigener Schuld passieren).
//   Rekorde                mit krassen Tasten zählt ein eigener Rekord, bei „Unendlich“ noch einer.
// ============================================================
(function () {
  const R = window.Rennspiel, X = R && R.Krass, M = R && R.Monster;
  if (!X || !X.MONSTER || !M || !M.ui || !M.gefahrSchritt) return;
  const A = M.arena, GS = M.gefahrSchritt, W = X.W, klemme = (x, a, b) => Math.max(a, Math.min(b, x));
  const STUFEN = [[1, 2], [0.75, 1], [0.5, 1], [0.36, 0]];      // Anteil der Absprungkraft und wie viel Platz auf der Strecke dafür nötig ist (hoehe in X.raum)
  const HUPF = 11.5, TRICK_MIN = 8.5, RIESE = 7, GROSS = 1.65, NAH = 5.4, MAGNET = 7, MAGNET_R = 34, BEBEN_AUTOS = 6, BEBEN_R = 30, REGEN = 6;
  X.GROSS = GROSS; Object.assign(W, { laden: 4 });
  const welt = () => M.show || M.bahn, bahn = () => !M.show && !!M.bahn, truck = (i) => { const w = welt(); return w && w.trucks[i]; };
  const melden = (sp, i, t) => { if (i < sp.kameras.length) M.ui.blase(i, t, 1); };
  const gestoppt = (k) => !!(k.ko || k.raus || k.sturz);
  const g = (sp) => A.g * (sp._krass.mond > 0 ? W.mondG : 1);

  // ---------- Abheben ----------
  /** Abheben mit der größten passenden Kraft (höchstens vy, mindestens min, m/s). segeln = Flugzeit-Faktor der Flügel. Liefert die Steiggeschwindigkeit oder 0. Im Stadion ist überall Platz. */
  function abheben(sp, i, vy, min, segeln) {
    const f = sp.fahrzeuge[i], k = truck(i), v = f.vehicle; if (!k || k.luft || gestoppt(k) || v.imLooping || (f.looping && (f.looping.aktiv || f.looping.fallen))) return 0;
    for (const [anteil, hoehe] of STUFEN) {
      const y = vy * anteil; if (y < (min || 0) || (bahn() && !(f.nah && X.raum(sp.strecke, f.nah.s, Math.abs(v.vLaengs) * (2 * y / g(sp)) * (segeln || 1), hoehe)))) continue;
      k.vy = Math.max(k.vy, 0) + y; k.y += 0.05; k.luft = true; k.luftT = 0.01; return y;
    }
    return 0;
  }
  // ---------- Tricks ----------
  const FOLGE = ['back', 'rolleL', 'vor', 'rolleR'];
  /** Zeit bis zum Boden auf der jetzigen Höhe; für Hügel davor hat trick() 0,15 s Reserve. */
  function restFlug(sp, i) { const k = truck(i), v = sp.fahrzeuge[i].vehicle, q = v._kFluegel > 0 ? Math.min(g(sp), A.g * W.fluegelG) : g(sp), h = Math.max(0, k.y - k.gH - k.gA); return (k.vy + Math.sqrt(Math.max(0, k.vy * k.vy + 2 * q * h))) / q; }
  function trick(sp, i, q) { const k = truck(i); if (!k.luft || k.trick || gestoppt(k)) return false;
    if (restFlug(sp, i) < A.trick.dauer + 0.15) {      // zu kurz: kurz nach dem Absprung einmal je Flug Auftrieb geben, damit er fertig wird
      if (k.luftT > 0.5 || q.auftrieb) return false; const t = A.trick.dauer + 0.25; q.auftrieb = true; k.vy = Math.max(k.vy, t * g(sp) / 2 - Math.max(0, k.y - k.gH - k.gA) / t);
    }
    k.trick = { art: FOLGE[q.folge++ % FOLGE.length], t: 0 }; return true; }

  // ---------- Autos plattmachen, herziehen, regnen lassen ----------
  const zaehlt = (a) => !a.weg && !a.platt && !(a.fall > 0) && a.typ !== 'transport' && !a.hart;
  const abstand = (a, v) => Math.hypot(a.x - v.x, a.z - v.z);
  function neuZeichnen(a) { a._st = null; }      // Strecke zeichnet ein Auto nur neu, wenn sich sein Stand ändert
  function magnetZiehen(sp, i, dt) {
    const w = welt(), v = sp.fahrzeuge[i].vehicle, st = sp.strecke;
    w.autos.forEach((a) => {
      if (!zaehlt(a) || (a.typ !== 'auto' && a.typ !== 'bus')) return; const d = abstand(a, v); if (d > MAGNET_R || d < 1.2) return;
      const s = Math.min(d - 1, 30 * dt), x = a.x + (v.x - a.x) / d * s, z = a.z + (v.z - a.z) / d * s;
      if (!bahn() && (GS.grubeBei(x - A.mx, z - A.mz, 1.5) || M.hoeheHuegel(x, z) > 0.1)) return;      // nicht in Gräben und Hügel hinein
      a.x = x; a.z = z; a.kopf += dt * 2.5; if (bahn()) { a.y = st.hoeheAn(x, z, sp.fahrzeuge[i].index); neuZeichnen(a); }
    });
  }
  function autoregen(sp, i) {
    const w = welt(), v = sp.fahrzeuge[i].vehicle, s = -Math.sin(v.heading), c = -Math.cos(v.heading), st = sp.strecke; let n = 0;
    const kandidaten = w.autos.filter((a) => (a.typ === 'auto') && (a.weg ? a.lager : a.platt)).sort((p, q) => (q.weg ? 1 : 0) - (p.weg ? 1 : 0) || abstand(q, v) - abstand(p, v));
    for (let j = 0; j < 14 && n < REGEN && kandidaten.length; j++) {
      let x, z, y = 0, kopf = Math.random() * 6.283, neig = 0;
      if (bahn()) {
        const sp0 = st.spline, q = sp0.wrapS(sp.fahrzeuge[i].nah.s + 26 + j * 7); if (!X.raum(st, q, 0, 2)) continue;
        const p = sp0.punktBei(q), b = (st.breiteBei ? st.breiteBei(q) : st.breite) * 0.3 * (j % 2 ? 1 : -1); x = p.x + p.nx * b; z = p.z + p.nz * b; y = st.hoeheBeiS(q, b); kopf = Math.atan2(-p.tx, -p.tz) + (j % 3 - 1) * 0.7;
        neig = Math.atan2(st.hoeheBeiS(sp0.wrapS(q + 2), b) - st.hoeheBeiS(sp0.wrapS(q - 2), b), 4);
      } else {
        const l = 18 + j * 5, b = (j % 3 - 1) * 7; x = v.x + s * l - c * b; z = v.z + c * l + s * b; const zz = klemme(z, A.mz - A.halb, A.mz + A.halb);
        if (Math.hypot(x - A.mx, z - zz) > A.wand - 8 || GS.grubeBei(x - A.mx, z - A.mz, 3) || M.hoeheHuegel(x, z) > 0.05) continue;
      }
      if (w.autos.some((a) => !a.weg && !a.platt && Math.hypot(a.x - x, a.z - z) < 5)) continue;
      const a = kandidaten.shift(); Object.assign(a, { x, z, kopf, p: 0, platt: false, zeit: 0, weg: false, fall: A.neu.fall + n * 0.12, art: 'regen', her: null, dauer: A.neu.fall }); if (bahn()) Object.assign(a, { y, neig, dreh: 0 }); neuZeichnen(a); n++;
    }
    if (w.lv !== undefined) w.lv += n; return n;
  }
  function riese(sp, i, dt) {
    const w = welt(), k = truck(i), v = sp.fahrzeuge[i].vehicle, q = sp._krass.fz[i]; v._kRieseT -= dt; if (v._kRieseT <= 0 || gestoppt(k)) { v._kRiese = false; v._kRieseT = 0; melden(sp, i, 'Wieder normal groß'); return; }
    if (k.y - k.gH < 3) w.autos.forEach((a) => { if (zaehlt(a) && abstand(a, v) < NAH + (a.typ === 'bus' ? 2.5 : 0)) { M.plattfahren(w, k, a, false); neuZeichnen(a); } });
    q.schubs = q.schubs || {};
    sp.fahrzeuge.forEach((o, j) => {
      const b = w.trucks[j]; if (j === i || !b || gestoppt(b) || o.ausgeschieden || o.vehicle._kRiese) return;
      const dx = o.vehicle.x - v.x, dz = o.vehicle.z - v.z, d = Math.hypot(dx, dz) || 0.001; q.schubs[j] = Math.max(0, (q.schubs[j] || 0) - dt); if (d > 6.6 || Math.abs(b.y - k.y) > 4 || q.schubs[j] > 0) return;
      q.schubs[j] = 1.2; const u = o.vehicle.weltGeschwindigkeit(); o.vehicle.weltGeschwindigkeitSetzen(u.x + dx / d * 9, u.z + dz / d * 9); if (abheben(sp, j, 5)) melden(sp, j, '🦍 Weggeschubst!'); if (!bahn()) GS.schaden(w, b, 14, 'rammen', i);
    });
  }

  // ---------- Die acht Tasten ----------
  const rakete = (sp, i, s, q) => X.rakete(sp.fahrzeuge[i].vehicle, s, q);
  const UEBER = {
    regen(sp, i) { const n = autoregen(sp, i); if (n) melden(sp, i, '🚗🚗 Autoregen!'); else UEBER.doppel(sp, i); },
    mond(sp, i) { sp._krass.mond = W.mond; abheben(sp, i, HUPF * 0.6); sp.kameras.forEach((_, j) => melden(sp, j, '🌙 Mond-Zeit! Alle fliegen weiter')); },
    kaenguru(sp, i, k) { k.kaenguru = 5; k.kWarte = 0; melden(sp, i, '🦘 Känguru! 5 Hüpfer'); },
    party(sp, i, k) { k.party = W.party; k.kraft = 130; melden(sp, i, '🎉 Party! Kraft voll, Combo ×5'); },      // 130 − Preis 30 = voll
    doppel(sp, i) { rakete(sp, i, 5); melden(sp, i, '🚀🚀 Doppel-Rakete!'); },
    pups(sp, i) { rakete(sp, i, 3); sp.fahrzeuge[i].vehicle._kPups = 3; melden(sp, i, '💨 Pups-Antrieb!'); },
    beben(sp, i, k) { tun.beben(sp, i, k); if (X.effekt) X.effekt(sp, 'beben', i); },
    gesund(sp, i, k) { const t = truck(i); if (bahn()) return UEBER.doppel(sp, i, k); t.kraft = GS_KRAFT; t.schild = 9; t.brennt = 0; melden(sp, i, '💖 Volle Kraft + Schutzblase!'); return undefined; },
  };
  const GS_KRAFT = M.gefahr.kraft;
  const tun = {
    hupf(sp, i) { const y = abheben(sp, i, HUPF); if (y) melden(sp, i, '🦘 Hüpf!'); return !!y; },
    trick(sp, i, q) { if (truck(i).luft) return trick(sp, i, q); if (!abheben(sp, i, HUPF, TRICK_MIN)) return false; q.trickIn = 0.1; return true; },
    rakete(sp, i) { rakete(sp, i, W.rakete); melden(sp, i, '🚀 Rakete!'); return true; },
    riese(sp, i) { const v = sp.fahrzeuge[i].vehicle, k = truck(i); if (v._kRiese) return false; v._kRiese = true; v._kRieseT = RIESE; if (k.schild !== undefined) k.schild = Math.max(k.schild, RIESE); melden(sp, i, '🦍 MEGA-TRUCK!'); return true; },
    fluegel(sp, i) {
      const f = sp.fahrzeuge[i], v = f.vehicle, k = truck(i); if (v._kFluegel > 0) return false;
      if (k.luft) { if (bahn() && !(f.nah && X.raum(sp.strecke, f.nah.s, v.vLaengs * W.fluegel, 2))) return false; } else if (!abheben(sp, i, HUPF, TRICK_MIN, 2.4)) return false;
      v._kFluegel = W.fluegel; melden(sp, i, '🪽 Flieg! Du kannst lenken'); return true;
    },
    magnet(sp, i, q) { if (q.magnet > 0) return false; q.magnet = MAGNET; melden(sp, i, '🧲 Schrott-Magnet!'); return true; },
    beben(sp, i) {
      const w = welt(), k = truck(i), a = sp.fahrzeuge[i].vehicle; let n = 0;
      sp.fahrzeuge.forEach((f, j) => { const v = f.vehicle, b = w.trucks[j]; if (j === i || !b || f.ausgeschieden || Math.hypot(v.x - a.x, v.z - a.z) > W.beben || !abheben(sp, j, 7 + (j % 3))) return; v.vLaengs *= 0.6; n++; melden(sp, j, '🌋 Hoppla!'); if (!bahn()) GS.schaden(w, b, 10, 'rammen', i); });
      const l = w.autos.filter((q) => zaehlt(q) && abstand(q, a) < BEBEN_R).sort((p, q) => abstand(p, a) - abstand(q, a)).slice(0, BEBEN_AUTOS); l.forEach((q) => { M.plattfahren(w, k, q, false); neuZeichnen(q); });
      melden(sp, i, '🌋 ERDBEBEN!' + (n || l.length ? '' : ' Keiner in der Nähe')); return true;
    },
    zufall: (sp, i, q) => X.ueberraschen(sp, i, q, UEBER),
  };

  // ---------- Je Physikschritt ----------
  function vor(sp, Q, dt, los) {
    const w = welt(); if (!w) return null; const zurueck = [];
    sp.fahrzeuge.forEach((f, i) => {
      const v = f.vehicle, k = w.trucks[i], q = Q.fz[i]; if (!k || !q) return; if (gestoppt(k)) { v._kRakete = v._kPups = v._kFluegel = 0; q.trickIn = q.kaenguru = 0; return; }
      if (v._kRakete > 0) {      // gilt für Fahrschritt UND arena.js, danach wieder die echten Werte
        const d = v.daten, a = d.vMax, b = d.beschleunigung, s = X.schub(v); zurueck.push(() => { d.vMax = a; d.beschleunigung = b; });
        d.vMax = a * (1 + (W.raketeV - 1) * s); d.beschleunigung = b * (1 + (W.raketeB - 1) * s); if (k.luft) v.vLaengs = Math.max(v.vLaengs, Math.min(d.vMax, v.vLaengs + 16 * dt));
      }
      if (!k.luft) q.auftrieb = false;
      if (k.luft) {
        let trag = v._kMond ? 1 - W.mondG : 0; if (v._kFluegel > 0 && k.vy < 3) trag = Math.max(trag, 1 - W.fluegelG);
        k.vy += A.g * trag * dt; if (v._kFluegel > 0) { if (k.vy < -4) k.vy = -4; if (f.istSpieler && !bahn()) v.heading -= (k.roh || 0) * 1.3 * dt; }
      } else if (v._kFluegel > 0 && v._kFluegel < W.fluegel - 0.2) v._kFluegel = 0;      // gelandet
      if (!los || w.vorbei) return;
      if (q.kaenguru > 0 && !k.luft) { q.kWarte += dt; if (q.kWarte > 0.12 && abheben(sp, i, 7)) { q.kaenguru--; q.kWarte = 0; } else if (q.kWarte > 6) q.kaenguru = 0; }
      if (f.istSpieler) {
        if (q.trickIn > 0) { q.trickIn -= dt; if (q.trickIn <= 0) trick(sp, i, q); } else if (q.halten && k.luft && k.luftT > 0.2) X.tu(sp, i, 'trick', true);
        if (q.party > 0) { k.combo = A.comboMax; k.comboT = A.combo; }
        if (q.magnet > 0) magnetZiehen(sp, i, dt);
      } else if ((q.ki -= dt) <= 0) { q.ki = 20 + Math.random() * 30; computer(sp, i); }
    });
    return () => zurueck.forEach((z) => z());
  }
  // Lenken mit Flügeln im Stadion: steuer() nimmt in der Luft die Lenkung weg, darum hier vorher merken (Tastatur und Finger)
  const steuer = GS.steuer; GS.steuer = function (w, k, s) { k.roh = s.lenkung; return steuer.apply(this, arguments); };
  /** Computer-Trucks hüpfen oder zünden ab und zu, aber nicht in einen Graben. */
  function computer(sp, i) {
    const v = sp.fahrzeuge[i].vehicle; if (Math.random() < 0.4 && bahn()) { rakete(sp, i, 1.4, 0.5); return; }
    const y = 8, l = v.vLaengs * 2 * y / g(sp), x = v.x - Math.sin(v.heading) * l - A.mx, z = v.z - Math.cos(v.heading) * l - A.mz; if (bahn() || (!GS.grubeBei(x, z, 6) && !GS.grubeBei(v.x - A.mx, v.z - A.mz, 6))) abheben(sp, i, y);
  }

  X.spiel = {
    tun, melden, UEBER, abheben, autoregen, restFlug,
    moeglich: () => !!(welt() && welt().trucks.length),
    darf(sp, i) { const w = welt(), k = truck(i), f = sp.fahrzeuge[i], t = sp.rennen.teilnehmer[i]; return !!k && !w.vorbei && !gestoppt(k) && !f.ausgeschieden && !(bahn() && t && t.imZiel) && !(f.looping && (f.looping.aktiv || f.looping.fallen)); },
    inLuft: (sp, i) => { const k = truck(i); return !!(k && k.luft && !gestoppt(k)); },
    zuLangsam: () => false,
    vor,
    nach(sp, Q, dt) {
      const w = welt(); if (!w) return;
      sp.fahrzeuge.forEach((f, i) => {
        const k = w.trucks[i], q = Q.fz[i], v = f.vehicle; if (!k || !q) return; if (v._kRiese) riese(sp, i, dt); if (!f.istSpieler) return;
        const p = k.punkte; if (p > (q.punkte || 0)) X.laden(q, Math.min(12, (p - (q.punkte || 0)) / 60)); q.punkte = p;      // Plattfahren und Tricks laden Kraft
      });
    },
  };
  M.rekordArt = (sp) => (sp._krass ? (X.wahl === 'unendlich' ? '.unendlich' : '.krass') : '');
})();
