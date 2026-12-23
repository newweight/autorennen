// ============================================================
// Jonas LKW-Rennen – Sattelzug mit einknickendem Anhänger. Läuft nach lkwKern.js und VOR main.js (Kern, Katalogeintrag); die Verdrahtung hängt sich nach main.js über L.sattelStart ein.
//   Anhänger = Schleppkurve: die Achse folgt dem Sattelpunkt im festen Abstand (gilt auch rückwärts). Bei Vollbremsung in der Kurve, Glätte oder an der Haftgrenze schwingt das Heck aus.
//   Zustand: vehicle.lkw.anh = { x, z (Achse), phi (Knickwinkel), s (seitliches Rutschen), drin (Ereignis) }
//   Nie liegenbleiben: der Knickwinkel ist begrenzt, Bäume/Zaun/andere LKW schieben nur den Anhänger beiseite, nie die Zugmaschine fest.
// ============================================================
(function () {
  const R = window.Rennspiel, L = R.LKW; if (!L || !L.WAGEN) return;
  const H = { hinten: 1.3, lang: 5.2, max: 1.15, warn: 0.5, kreise: [4.0, 6.0], r: 1.3, heck: 6.9 }, klemm = (x, a, b) => Math.max(a, Math.min(b, x)), wink = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const sattel = (v) => { const s = Math.sin(v.heading), c = Math.cos(v.heading); return [v.x + s * H.hinten, v.z + c * H.hinten]; };
  const gerade = (v) => { const h = sattel(v); return { x: h[0] + Math.sin(v.heading) * H.lang, z: h[1] + Math.cos(v.heading) * H.lang, phi: 0, s: 0, aus: false, ereignis: null }; };
  /** Ein Schritt nach dem Fahrschritt der Zugmaschine. glatt 0..1 = nasse/rutschige Straße. */
  function schritt(v, dt, glatt) {
    const k = v.lkw; let a = k.anh || (k.anh = gerade(v)); const h = sattel(v), ab = Math.hypot(h[0] - a.x, h[1] - a.z); if (!(Math.abs(ab - H.lang) < 3)) { a = k.anh = gerade(v); return a; }
    const grenze = Math.max(3, v.querBeschleunigungMax ? v.querBeschleunigungMax(v.vLaengs) : 8), q = v.vLaengs > 8 ? (v._querBeschl || 0) / grenze : 0, br = v.vLaengs > 8 ? (v.letzteSteuerung && v.letzteSteuerung.bremse) || 0 : 0;
    // Heck schwingt nach außen: an der Haftgrenze, stärker beim Bremsen in der Kurve und auf Glätte
    const drang = Math.max(0, Math.abs(q) * (1 + 0.55 * br + 0.35 * (glatt || 0)) - 0.86); a.s += (Math.sign(q) * drang * v.vLaengs * 1.35 - a.s) * 2.8 * dt; a.s = klemm(a.s, -16, 16);
    const psi0 = Math.atan2(a.x - h[0], a.z - h[1]); a.x += -Math.cos(psi0) * a.s * dt; a.z += Math.sin(psi0) * a.s * dt;
    richten(v, a, h);
    if (Math.abs(a.phi) > H.warn && v.vLaengs > 9) { v.vLaengs -= 5 * dt * Math.min(1, (Math.abs(a.phi) - H.warn) * 3); if (!a.aus) { a.aus = true; a.ereignis = 'aus'; } } else if (Math.abs(a.phi) < H.warn * 0.6) a.aus = false;
    return a;
  }
  /** Achse wieder auf festen Abstand, Knick begrenzen. */
  function richten(v, a, h) { h = h || sattel(v); let psi = Math.atan2(a.x - h[0], a.z - h[1]); a.phi = wink(psi - v.heading); if (Math.abs(a.phi) > H.max) { a.phi = Math.sign(a.phi) * H.max; psi = v.heading + a.phi; } a.x = h[0] + Math.sin(psi) * H.lang; a.z = h[1] + Math.cos(psi) * H.lang; }
  const punkt = (v, a, d) => { const h = sattel(v), p = v.heading + a.phi; return [h[0] + Math.sin(p) * d, h[1] + Math.cos(p) * d]; };
  /** Anhänger an der Stelle d um (dx,dz) wegschieben. */
  const schieben = (v, a, d, dx, dz) => { const f = H.lang / d; a.x += dx * f; a.z += dz * f; richten(v, a); };
  /** Sitzt an diesem Wagen ein Mensch, der Meldungen bekommt? Online (Server) = jeder Spieler. */
  const ich = (sp, i) => i >= 0 && (i < sp.kameras.length || (!!sp.netzLkw && !!sp.fahrzeuge[i].istSpieler));
  L.ich = ich;
  L.Sattel = { H, schritt, richten, punkt, schieben, gerade };
  L.WAGEN.push({ id: 'lkw-sattel', name: 'Sattelzug', emoji: '🚛', farbe: 0x12939a, farbe2: 0xf4f6f8, farbeName: 'Türkis', text: 'Der Größte von allen! In Kurven sanft bremsen, sonst schwingt der Anhänger aus.', f: { vMax: 160 / 3.6, beschleunigung: 5.7, bremsen: 12.5, wendigkeit: 1.2, grip: 0.8, masse: 14000 } });

  L.sattelStart = function () {
    const P = R.Spiel.prototype, zw = (a, b) => a + Math.random() * (b - a), alt = P.physikSchritt, ton = (fn) => { try { const A = R.Audio; if (A && A._bereit && A._bereit()) fn(A); } catch (e) { /* nur Ton */ } };
    const zuege = (sp) => sp.fahrzeuge.filter((f) => f.auto && f.auto.id === 'lkw-sattel' && f.vehicle.lkw && !f.ausgeschieden);
    P.physikSchritt = function (dt) {
      const r = alt.apply(this, arguments); if (this.zustand !== 'rennen' || !this.strecke) return r; const st = this.strecke, W = L.fracht && L.fracht.welt && L.fracht.welt(), z = zuege(this); if (!z.length) return r;
      z.forEach((f) => {
        const v = f.vehicle, k = v.lkw, i = this.fahrzeuge.indexOf(f), vor = k.anh ? k.anh.phi : 0, a = schritt(v, dt, klemm(1 - (v.umweltGrip || 1), 0, 1)); a.alt = vor;
        // Bäume, Säulen: nur der Anhänger weicht aus
        k.anhT = (k.anhT || 0) - dt; if (k.anhT <= 0) { k.anhT = 0.3; k.anhNah = [].concat(st.saeulen || [], (st.pflanzenKollider || []).filter((q) => q.art === 'fest')).filter((q) => Math.hypot(q.x - v.x, q.z - v.z) < 26); }
        H.kreise.forEach((d) => { k.anhNah.forEach((q) => { const p = punkt(v, a, d), dx = p[0] - q.x, dz = p[1] - q.z, m = Math.hypot(dx, dz) || 1e-3, t = H.r + q.r - m; if (t > 0) schieben(v, a, d, dx / m * t, dz / m * t); }); });
        // Zaun
        const p = punkt(v, a, H.heck - 0.4), n = st.abfrage ? st.abfrage(p[0], p[1], f.index) : null; if (n && isFinite(n.seitenabstand)) { const g = st.grenzeBei(n.s) - 1.3, zu = Math.abs(n.seitenabstand) - g; if (zu > 0 && zu < 8) { const q = st.spline.punktBei(n.s), w = -Math.sign(n.seitenabstand) * zu; schieben(v, a, H.heck, q.nx * w, q.nz * w); } }
        // andere LKW: werden sanft weggedrückt
        this.fahrzeuge.forEach((g, j) => { if (g === f || g.ausgeschieden || (g.vehicle.lkw && (g.vehicle.lkw.rep >= 0 || g.vehicle.lkw.geist > 0)) || k.rep >= 0) return; const o = g.vehicle, hl = o.daten.laenge / 2, hb = o.daten.breite / 2; if (Math.hypot(o.x - v.x, o.z - v.z) > 18) return; H.kreise.forEach((d) => { const c = punkt(v, a, d), ri = o.richtung(), re = o.rechts(), dx = c[0] - o.x, dz = c[1] - o.z, l = klemm(dx * ri.x + dz * ri.z, -hl, hl), s = klemm(dx * re.x + dz * re.z, -hb, hb), nx = dx - ri.x * l - re.x * s, nz = dz - ri.z * l - re.z * s, m = Math.hypot(nx, nz); let t = H.r - m, ex, ez; if (t <= 0) return; if (m > 1e-3) { ex = nx / m; ez = nz / m; } else { const w = dx * re.x + dz * re.z > 0 ? 1 : -1; ex = re.x * w; ez = re.z * w; t = H.r; } t = Math.min(t, 0.25); o.x -= ex * t * 0.6; o.z -= ez * t * 0.6; schieben(v, a, d, ex * t * 0.4, ez * t * 0.4); if (!(g._anhT > performance.now())) { g._anhT = performance.now() + 700; if (ich(this, i) || ich(this, j)) ton((A) => A.kollision(4)); } }); });
        // Zug am Bahnübergang: der Anhänger wird vom Gleis geschubst
        const B = W && W.bahn; if (B && B.x > -900 && B.x > -B.br - 3 && B.x - B.lang < B.br + 3 && f.nah && !(f._zug > W.zeit)) { const d = st.spline.differenzS(f.nah.s, B.s); if (d > 3.5 && d < 9.5) { f._zug = W.zeit + 3; v.vLaengs = Math.max(v.vLaengs, 13); a.s = (Math.random() < 0.5 ? -1 : 1) * 6; L.fracht.fallen(this, i, 3); if (ich(this, i)) { this._meldung(i, '🚂 Anhänger gestreift!', 1400); if (this.kameras[i]) this.kameras[i].wackeln(8); ton((A) => A.kollision(10)); } } }
        if (a.ereignis) { a.ereignis = null; if (ich(this, i)) { this._meldung(i, '🚛 Anhänger bricht aus!', 1200); ton((A) => { if (!R.Klang || !R.Klang.spiel('quietschLkw', { laut: 0.35, rate: 0.9 })) A._stoss(0.6, 0.35, 'bandpass', 1400, 700, 2); }); } if (L.fracht && L.fracht.fallen && !(k.anhF > (W ? W.zeit : 0))) { k.anhF = (W ? W.zeit : 0) + 5; L.fracht.fallen(this, i, 1); } }
      });
      return r;
    };
    // ---------- Pose des Anhängers ----------
    if (!R.dach || !R.dach.frame) return;      // Server: nur Physik
    const df = R.dach.frame; R.dach.frame = function (sp, dt) {
      df.call(R.dach, sp, dt); if (sp.zustand === 'menue' || !sp.strecke) return; const al = sp.zustand === 'rennen' && !sp.pausiert ? Math.min(1, sp.uhr.rest / R.config.physik.schritt) : 1;
      zuege(sp).forEach((f) => { const U = f.mesh.userData, A = U.anhaenger, a = f.vehicle.lkw.anh; if (!A || !a) return; const p0 = a.alt === undefined ? a.phi : a.alt; A.rotation.y = p0 + (a.phi - p0) * al; const h = sattel(f.vehicle), y1 = sp.strecke.hoeheAn(h[0], h[1], f.index), y2 = sp.strecke.hoeheAn(a.x, a.z, f.index), n = isFinite(y1) && isFinite(y2) ? klemm(Math.atan2(y1 - y2, H.lang), -0.25, 0.25) : 0; A.rotation.x += (klemm(n - f.mesh.rotation.x, -0.3, 0.3) - A.rotation.x) * 0.25; U.anhKasten.rotation.z = U.wiege.rotation.z * 1.2; });
    };
    // ---------- Kamera weiter weg, damit der Anhänger nicht die Sicht nimmt ----------
    const K = R.FahrzeugKamera; if (K && K.prototype.update) { const up = K.prototype.update, C = R.config.kamera; K.prototype.update = function (dt) { const z = this.ziel; if (!z || !z.lkw || !z.lkw.anh) return up.call(this, dt); const war = ['verfolger', 'weit'].map((n) => Object.assign({}, C[n])); [[6.5, 3], [5, 2.5]].forEach((q, i) => { const e = C[['verfolger', 'weit'][i]]; e.abstand += q[0]; e.abstandSchnell += q[0]; e.hoehe += q[1]; e.hoeheSchnell += q[1]; }); try { return up.call(this, dt); } finally { Object.assign(C.verfolger, war[0]); Object.assign(C.weit, war[1]); } }; } else console.error('Sattelzug: Kamera nicht gefunden');
    void zw;
  };
})();
