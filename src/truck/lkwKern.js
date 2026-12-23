// ============================================================
// Jonas LKW-Rennen (L1) – Rechenkern: Fahrwerte, heiße Bremsen mit Wasserkühlung, Berg, Kippen, Windschatten, träger Diesel. Ohne Three.js (Node-Tests).
//   Zustand je LKW: vehicle.lkw = Kern.neu(). Der Fahrschritt von vehicle.js bleibt unverändert; Kern.schritt() ruft ihn mit angepassten Werten auf.
//   hitze 0..1 (ab 0,6 bremst der LKW schlechter) · wasser 0..1 · kipp −1,2..1,2 (|kipp| > 1 = zwei Räder in der Luft) · sog 0..1 (Windschatten)
//   Die Computerfahrer planen mit vehicle.umweltBrems – die Bremshitze steckt dort mit drin, sie bremsen also von selbst früher.
// ============================================================
(function () {
  const R = window.Rennspiel, L = (R.LKW = R.LKW || {});
  const W = {
    heizen: 0.0098,          // Hitze je (Bremse × m/s × s)
    kuehlen: 0.012, kuehlenFahrt: 0.00055,      // von selbst, je s bzw. je m/s
    heissAb: 0.6, restBremse: 0.42,             // ab hier lässt die Bremse nach, bei 1,0 bleibt dieser Anteil
    wasserKuehlt: 0.42, wasserVerbrauch: 0.15, wasserRunde: 0.6,
    berg: 6.2,               // m/s² je Steigung 1,0
    kippAb: 0.97, kippTempo: 5.5,               // Anteil der Haftgrenze, ab dem der LKW abhebt; Tempoverlust m/s²
    sogVon: 5, sogBis: 30, sogSeite: 2.4, sogTempo: 0.09, sogSchub: 1.7,
    wind: 1.6,               // hoher Aufbau: Seitenwind wirkt stärker
    gasAn: 2.6, gasAus: 7,   // Turboloch: Gas kommt langsam
  };
  const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
  const bremsKraft = (h) => (h <= W.heissAb ? 1 : 1 - (1 - W.restBremse) * Math.min(1, (h - W.heissAb) / (1 - W.heissAb)));
  const neu = () => ({ hitze: 0, wasser: 1, spritzt: false, kipp: 0, kippV: 0, gas: 0, sog: 0, steigung: 0, leer: false, ereignis: null, kippt: false, kochte: false, _u: {} });

  /** Windschatten: sitzt ein anderer LKW passend davor? 0..1 */
  function sog(v, alle) {
    if (v.vLaengs < 12) return 0;
    const sx = -Math.sin(v.heading), sz = -Math.cos(v.heading); let best = 0;
    for (const a of alle) {
      if (a === v || a.vLaengs < 10 || Math.cos(a.heading - v.heading) < 0.9) continue;
      const dx = a.x - v.x, dz = a.z - v.z, vor = dx * sx + dz * sz, quer = Math.abs(dx * -sz + dz * sx);
      if (vor > W.sogVon && vor < W.sogBis && quer < W.sogSeite) best = Math.max(best, 1 - Math.max(0, vor - 14) / (W.sogBis - 14) * 0.7);
    }
    return best;
  }

  function steigung(st, v, idx) { const sx = -Math.sin(v.heading), sz = -Math.cos(v.heading); return Math.max(-0.2, Math.min(0.2, (st.hoeheAn(v.x + sx * 4, v.z + sz * 4, idx) - st.hoeheAn(v.x - sx * 4, v.z - sz * 4, idx)) / 8)) || 0; }

  /** Ein Fahrschritt: fahren = Original-schritt von Vehicle. ein.wasser = Taste „Wasser“. */
  function schritt(v, dt, s, hilfe, umwelt, fahren, wasserTaste) {
    const k = v.lkw, d = v.daten, vMax = d.vMax, vor = v.vLaengs, u = k._u;
    // Diesel mit Turboloch
    const gas = (s && s.gas) || 0; k.gas += klemm(gas - k.gas, -W.gasAus * dt, W.gasAn * dt);
    const ein = { gas: gas > 0 ? Math.min(gas, 0.35 + 0.65 * k.gas) : 0, bremse: (s && s.bremse) || 0, lenkung: (s && s.lenkung) || 0 };
    // Bremse: heiß = schwächer (über den Wetter-Faktor, damit die Computerfahrer es wissen)
    Object.assign(u, { gripFaktor: 1, bremsFaktor: 1, zugFaktor: 1, windX: 0, windZ: 0, ruettel: 0 }, umwelt || {});
    u.bremsFaktor *= bremsKraft(k.hitze); u.windX *= W.wind; u.windZ *= W.wind;
    // Windschatten und Gefälle verschieben das Höchsttempo
    const g = k.steigung; d.vMax = vMax * (1 + W.sogTempo * k.sog + klemm(-g * 0.9, -0.12, 0.07));
    fahren.call(v, dt, ein, hilfe, u);
    if (v.vLaengs > 1 && k.sog > 0 && ein.gas > 0.5) v.vLaengs = Math.min(d.vMax, v.vLaengs + W.sogSchub * k.sog * dt);
    if (Math.abs(v.vLaengs) > 0.6 || ein.gas > 0) v.vLaengs -= W.berg * g * dt * (v.vLaengs > 6 || g < 0 ? 1 : 0.4);      // am Berg nie stehen bleiben
    d.vMax = vMax;
    // Hitze: gebremst wird, was wirklich an der Bremse ankommt (auch Bremshilfe)
    const br = v.vLaengs > 1 ? (v.letzteSteuerung.bremse || 0) : 0;
    k.hitze += (br * vor * W.heizen - W.kuehlen - Math.abs(vor) * W.kuehlenFahrt) * dt;
    k.spritzt = !!wasserTaste && k.wasser > 0 && k.hitze > 0.02;
    if (k.spritzt) { k.hitze -= W.wasserKuehlt * dt; k.wasser = Math.max(0, k.wasser - W.wasserVerbrauch * dt); }
    k.hitze = klemm(k.hitze, 0, 1);
    if (k.hitze > 0.8 && !k.kochte) { k.kochte = true; k.ereignis = 'heiss'; } else if (k.hitze < 0.5) k.kochte = false;
    // Kippen: der Aufbau legt sich nach außen, über der Grenze heben die inneren Räder ab und der LKW wird langsamer
    const grenze = Math.max(3, v.querBeschleunigungMax(v.vLaengs)), q = v.vLaengs > 5 ? v._querBeschl / grenze : 0, ziel = klemm(q / W.kippAb, -1.5, 1.5) * (Math.abs(q) > W.kippAb ? 1 : 0.85);
    k.kippV += ((ziel - k.kipp) * 26 - k.kippV * 7) * dt; k.kipp = klemm(k.kipp + k.kippV * dt, -1.6, 1.6);
    const ueber = Math.abs(k.kipp) - 1;
    if (ueber > 0) { v.vLaengs = Math.max(6, v.vLaengs - W.kippTempo * Math.min(1, ueber * 3) * dt); if (!k.kippt && ueber > 0.12) { k.kippt = true; k.ereignis = 'kippt'; } } else if (ueber < -0.15) k.kippt = false;
  }
  L.Kern = { W, neu, sog, schritt, bremsKraft,
    runde(k) { k.wasser = Math.min(1, k.wasser + W.wasserRunde); },
    /** Vor jedem Physikschritt: Steigung, Windschatten, Wasser-Taste (taste(f, i, k) → bool). Gleich im Browser und im Server. */
    umgebung(sp, dt, taste) {
      const alle = sp._lkwAlle || (sp._lkwAlle = []); alle.length = 0; sp.fahrzeuge.forEach((f) => { if (f.vehicle.lkw && !f.ausgeschieden) alle.push(f.vehicle); });
      sp.fahrzeuge.forEach((f, i) => { const v = f.vehicle, k = v.lkw; if (!k || f.ausgeschieden) return; k.steigung = steigung(sp.strecke, v, f.index); k.sog += (sog(v, alle) - k.sog) * Math.min(1, dt * 3); k.taste = taste(f, i, k); k.ka = k.kipp; });
    },
    steigung: (st, v, idx) => steigung(st, v, idx),
    /** Computerfahrer: kühlt rechtzeitig, spart aber Wasser. */
    kiWasser: (k) => k.hitze > (k.spritzt ? 0.2 : 0.46) };

  /** Umhüllt den Fahrschritt einmal; nur Fahrzeuge mit vehicle.lkw rechnen anders. */
  L.einhaengen = function () {
    const P = R.Vehicle.prototype, alt = P.schritt; if (P._lkw) return; P._lkw = true;
    P.schritt = function (dt, s, hilfe, umwelt) { return this.lkw ? L.Kern.schritt(this, dt, s, hilfe, umwelt, alt, this.lkw.taste) : alt.call(this, dt, s, hilfe, umwelt); };
  };

  L.FAHRWERTE = { vMax: 158 / 3.6, beschleunigung: 6.2, bremsen: 13, rueckwaertsMax: 5, wendigkeit: 1.3, grip: 0.8, masse: 9000, laenge: 7.6, breite: 2.5 };
  L.WAGEN = [
    { id: 'lkw-kipper', name: 'Kipper', emoji: '🚚', farbe: 0xf2a90f, farbe2: 0x2b2f36, farbeName: 'Gelb', text: 'Schwer und stark: der Kipper lässt sich nicht aus der Ruhe bringen.', f: { beschleunigung: 5.9, wendigkeit: 1.25, grip: 0.82, masse: 11000 } },
    { id: 'lkw-koffer', name: 'Paketwagen', emoji: '📦', farbe: 0x1f6fd6, farbe2: 0xf4f6f8, farbeName: 'Blau', text: 'Der Paketwagen ist der Schnellste – aber hoch, also Vorsicht in Kurven!', f: { vMax: 164 / 3.6, beschleunigung: 6.6, grip: 0.77, masse: 7500 } },
    { id: 'lkw-tank', name: 'Milchlaster', emoji: '🥛', farbe: 0xf4f6f8, farbe2: 0x2f9e57, farbeName: 'Weiß', text: 'Im Milchlaster schwappt die Milch. Er rollt schön leicht.', f: { vMax: 161 / 3.6, beschleunigung: 6.2, bremsen: 12.5 } },
    { id: 'lkw-holz', name: 'Holzlaster', emoji: '🪵', farbe: 0x2c8a3d, farbe2: 0x8a5a2b, farbeName: 'Grün', text: 'Der Holzlaster ist wendig und bringt dicke Stämme aus dem Wald.', f: { wendigkeit: 1.45, beschleunigung: 6.3, bremsen: 14 } },
  ];
})();
