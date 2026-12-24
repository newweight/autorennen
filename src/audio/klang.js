// ============================================================
// Klangwelt (23.12.2026): spielt die Aufnahmen aus klangDsp.js – Motoren, Bremsen, Hupen, Unfälle, Stadion, Tiere, Wetter, Umgebung, Signale.
//   Zusatz-Baustein: R.Audio (engine.js) bleibt; hier werden nur seine Methoden überlagert. Ist ein Klang noch nicht fertig gerechnet (erste Sekunden nach dem
//   ersten Klick) oder steht config.sound.klang auf 'alt', läuft der bisherige einfache Ton.
//   R.Klang.spiel(name, { laut, rate, pan, hall, ab, lp })  einmaliger Klang      .schleife(name, id, { laut, rate, pan, lp, weich })  Dauerklang (laut 0 = aus)
//   .fahrt(nr, d)  Reifen, Fahrtwind, Quietschen je Spieler      .umgebung(spiel, dt, stumm)  Vögel, Grillen, Blasen …, Tierrufe      .stadion(jubel, stumm)
//   .fertig()  alles sofort rechnen (Tests, Hörprobe)      .ort(x, z)  → { pan, d } gegenüber dem nächsten Spieler
//   Weg: Quelle → (Tiefpass) → Links/Rechts → Effekte-/Motor-Summe → Master; dazu ein Hall-Weg (Landschaft oder Stadion).
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R || !R.AudioKlasse || !R.KlangDsp) return;
  const T = R.AudioKlasse.prototype, A0 = {}, kl = (x, a, b) => (x < a ? a : x > b ? b : x), za = Math.random, dB = (n) => { try { return R.config && R.config.sound && R.config.sound.klang === 'alt'; } catch (e) { return false; } };
  const K = R.Klang = { puffer: {}, motoren: {}, dran: {}, warte: [], loops: {}, zahl: 0, ort };
  const MOTO = window.MOTORRAD === true, LKW = window.LKW === true, MON = window.MONSTER === true;
  const MAX = 40;      // so viele Einmal-Klänge gleichzeitig
  let A = null, C = null, dsp = null, arb = null, hall = null, hallE = null, hallM = null, lauf = false;

  // ------------------------------------------------------------------ Regler (0…1 je Gruppe; Fenster dazu: audio/regler.js)
  K.regler = { motor: 0.8, effekte: 0.8, umgebung: 0.8, musik: 0.6 };
  const kurveLaut = (x) => (x <= 0.01 ? 0 : Math.pow(x / 0.8, 1.6));      // 80 % = bisherige Lautstärke
  K.reglerSetzen = (n, x) => { K.regler[n] = kl(+x || 0, 0, 1); if (K.weg && C) K.weg[n].gain.setTargetAtTime(kurveLaut(K.regler[n]), A._jetzt(), 0.04); };
  const UMG = /^(welt_|wetter|wind$|regen|hagel|donner|menge|jubel|ohh|troete|pfiff|klatschen|kuh|schaf|reh|baer|dino|langhals|flug$|hund|katze|hase|papagei|wal$|huhn)/, bus = (n) => (/^musik_/.test(n) ? K.weg.musik : UMG.test(n) ? A._umgBus : A._effekte);
  // ------------------------------------------------------------------ Rechnen im Hintergrund
  const aus = () => dB(), VOR = ['hallFrei', 'crashKlein0', 'crashMittel0', 'crashKlein1', 'quietsch', 'rollen', 'fahrtwind', 'kies', 'klick', 'piep', 'los', 'muenze', 'runde', 'kratzen', 'hupe', 'crashMittel1', 'crashGross0', 'crashKlein2', 'crashMittel2', 'crashGross1', 'knall0', 'knall1', 'knall2', 'blowoff', 'zisch', 'druckluft', 'holz0', 'weich0', 'weich1', 'holz1', 'platsch', 'menge', 'jubel', 'jubelstoss', 'ohh', 'pfiff', 'explosion0', 'explosion1', 'feuer0', 'feuer1', 'rakete', 'motoraus', 'sieg', 'platz', 'schade', 'troete', 'martinshorn', 'stopp', 'crashGross2', 'regen', 'wind', 'hagel', 'kuh', 'reh', 'baer'];
  /** rate: der Hall braucht genau die Rate des Ausgabegeräts (44,1/48 kHz), alles andere rechnet der Browser selbst um. */
  function puffer(x, rate) { let l = Array.isArray(x) ? x : [x]; if (rate && rate !== 32000) l = l.map((d) => { const n = Math.floor(d.length * rate / 32000), o = new Float32Array(n), f = 32000 / rate, g = Math.sqrt(f); for (let i = 0; i < n; i++) { const p = i * f, a = p | 0; o[i] = (d[a] + ((d[a + 1] || 0) - d[a]) * (p - a)) * g; } return o; }); const b = C.createBuffer(l.length, l[0].length, rate || 32000); l.forEach((d, i) => { if (b.copyToChannel) b.copyToChannel(d, i); else b.getChannelData(i).set(d); }); return b; }
  function fertig(art, n, x) { if (!C || !x) return; if (art === 'm') { const f = (q) => q.map((s) => ({ rpm: s.rpm, b: puffer(s.d) })); K.motoren[n] = { last: f(x.last), schub: f(x.schub) }; } else { K.puffer[n] = puffer(x, /^hall/.test(n) ? C.sampleRate : 0); if (n === 'hallFrei' || n === 'hallStadion') hallSetzen(); } }
  function auftrag(art, n, p) { const id = art + n; if (K.dran[id] || !C || aus()) return; K.dran[id] = 1; const a = { art, n, p }; if (K.sofort) { eben(a); return; } if (arb) arb.postMessage(a); else { K.warte.push(a); pumpen(); } }
  function eben(a) { try { dsp = dsp || R.KlangDsp(); fertig(a.art, a.n, a.art === 'm' ? dsp.motor(a.p) : dsp.bauen(a.n)); } catch (e) { /* einfacher Ton bleibt */ } }
  function pumpen() { if (lauf) return; lauf = true; const s = () => { const a = K.warte.shift(); if (!a) { lauf = false; return; } eben(a); setTimeout(s, 25); }; setTimeout(s, 60); }
  function arbeiter() {
    try { const u = URL.createObjectURL(new Blob(['const D=(' + R.KlangDsp.toString() + ')();onmessage=(e)=>{const a=e.data;let x=null;try{x=a.art==="m"?D.motor(a.p):D.bauen(a.n);}catch(f){}const t=[];if(x)(a.art==="m"?x.last.concat(x.schub).map((q)=>q.d):Array.isArray(x)?x:[x]).forEach((d)=>t.push(d.buffer));postMessage({art:a.art,n:a.n,x},t);};'], { type: 'text/javascript' })), w = new Worker(u); w.onmessage = (e) => { const d = e.data; if (d.x) fertig(d.art, d.n, d.x); }; w.onerror = () => { arb = null; K.dran = {}; Object.keys(K.puffer).forEach((n) => { K.dran['k' + n] = 1; }); Object.keys(K.motoren).forEach((n) => { K.dran['m' + n] = 1; }); VOR.forEach((n) => auftrag('k', n)); }; return w; } catch (e) { return null; }
  }
  const hole = (n) => { if (aus()) return null; const b = K.puffer[n]; if (!b) auftrag('k', n); return b || null; };
  K.rechnet = (...l) => !aus() && !!arb && l.some((n) => !K.puffer[n] && K.dran['k' + n] && !(K.start0 && performance.now() - K.start0 > 15000));
  K.hole = hole; K.da = (n) => !!hole(n);
  /** Motoren mit gleichen Klangdaten teilen sich die Schleifen (Motorrad-Farben, Polizei = Passat …). */
  const FELDER = ['zyl', 'leerlauf', 'rpmMax', 'hubraum', 'klopf', 'knallen', 'ansaug', 'pfeif'], schl = new WeakMap();
  function motorId(p) { let s = schl.get(p); if (!s) { s = FELDER.map((f) => p[f] || 0).join('/') + '/' + (p.bauart || '') + '/' + (p.lp ? p.lp[1] : 0) + '/' + (p.k ? JSON.stringify(p.k) : '') + '/' + p.formant.hz + '/' + p.formant.db; schl.set(p, s); } return s; }
  const motorHolen = (p) => { if (aus()) return null; const s = motorId(p), m = K.motoren[s]; if (!m) auftrag('m', s, { id: s, zyl: p.zyl, leerlauf: p.leerlauf, rpmMax: p.rpmMax, hubraum: p.hubraum, klopf: p.klopf, knallen: p.knallen, ansaug: p.ansaug, pfeif: p.pfeif, bauart: p.bauart, lp: p.k && p.k.hell ? [300, p.k.hell] : p.lp, formant: { hz: (p.k && p.k.hz) || p.formant.hz, db: (p.k && p.k.db) || p.formant.db, q: (p.k && p.k.q) || p.formant.q }, versatz: p.k && p.k.versatz, takt2: p.k && p.k.takt2 }); return m || null; };
  K.fertig = function (profile) { K.sofort = true; VOR.concat(profile && profile.klaenge || []).forEach((n) => { if (!K.puffer[n]) { K.dran['k' + n] = 0; auftrag('k', n); } }); (profile && profile.motoren || []).forEach((p) => { K.dran['m' + motorId(p)] = 0; motorHolen(p); }); };

  // ------------------------------------------------------------------ Aufbau: Hall, sauberer Master
  const alt = (n, f) => { A0[n] = T[n]; T[n] = f; };
  alt('_aufbauen', function () {
    A0._aufbauen.call(this); if (this !== R.Audio && !this._offline) return; A = this; C = this._ctx;
    { const V = K.regler, r = K.weg = {}; ['motor', 'effekte', 'umgebung', 'musik'].forEach((n) => { r[n] = this._gain(kurveLaut(V[n])); r[n].connect(this._master); }); this._motorBus.disconnect(); this._motorBus.connect(r.motor); this._effekte.disconnect(); this._effekte.connect(r.effekte); this._umgBus = this._gain(0.7); this._umgBus.connect(r.umgebung); }      // vier Regler (audio/regler.js)
    K.puffer = {}; K.motoren = {}; K.dran = {}; K.loops = {}; hall = null; if (aus()) return;
    try {
      const k = this._komp; k.threshold.value = -12; k.knee.value = 14; k.ratio.value = 3.2; k.attack.value = 0.006; k.release.value = 0.18; const g = this._gain(1.12), b = this._n(C.createDynamicsCompressor()); b.threshold.value = -3; b.knee.value = 2; b.ratio.value = 20; b.attack.value = 0.001; b.release.value = 0.08; k.disconnect(); k.connect(g); g.connect(b); b.connect(C.destination);      // sanft verdichten, Spitzen abfangen
      hallE = this._gain(0.2); hallM = this._gain(0.07); K.weg.effekte.connect(hallE); K.weg.umgebung.connect(hallE); K.weg.motor.connect(hallM);
      if (this._offline) K.sofort = true; else if (!arb) arb = arbeiter(); K.start0 = performance.now(); VOR.slice(0, K.sofort ? 0 : VOR.length).forEach((n) => auftrag('k', n));
      if (!this._offline && R.spiel && R.spiel.fahrzeuge) R.spiel.fahrzeuge.forEach((f) => { if (f.auto) motorHolen(this._profilFuer(f.auto)); });
    } catch (e) { /* einfacher Ton bleibt */ }
  });
  function hallSetzen() {
    const n = K.raum === 'stadion' ? 'hallStadion' : 'hallFrei', b = hole(n); if (!b || !C || (hall && hall._n === n)) return; const h = C.createConvolver(), g = C.createGain(); h.normalize = false; h.buffer = b; h._n = n; h._g = g; h.connect(g); g.connect(A._master); g.gain.value = 0; g.gain.setTargetAtTime(n === 'hallStadion' ? 0.8 : 1, C.currentTime, 0.2); hallE.connect(h); hallM.connect(h);
    const o = hall; hall = h; if (o) { o._g.gain.setTargetAtTime(0, C.currentTime, 0.2); setTimeout(() => { try { hallE.disconnect(o); hallM.disconnect(o); o._g.disconnect(); } catch (e) { /* egal */ } }, 1500); }
  }
  K.raumSetzen = (r) => { if (K.raum !== r) { K.raum = r; hallSetzen(); } };

  // ------------------------------------------------------------------ Einmal-Klänge und Dauerklänge
  const bereit = () => !!A && !!C && A._bereit();
  const ausgang = (pan) => { if (!C.createStereoPanner) return null; const p = A._n(C.createStereoPanner()); p.pan.value = kl(pan || 0, -1, 1); return p; };
  K.spiel = function (n, o) {
    if (!bereit()) return false; const b = hole(n); if (!b) return false; o = o || {}; const laut = o.laut === undefined ? 1 : o.laut; if (laut < 0.004 || K.zahl >= MAX) return true;
    const t = A._jetzt() + (o.ab || 0), q = A._n(C.createBufferSource()), g = A._gain(laut), l = [q, g]; q.buffer = b; q.playbackRate.value = kl(o.rate || 1, 0.25, 4); let z = q; if (o.lp) { const f = A._n(C.createBiquadFilter()); f.type = 'lowpass'; f.frequency.value = o.lp; q.connect(f); z = f; l.push(f); } z.connect(g); const p = o.pan ? ausgang(o.pan) : null; if (p) { g.connect(p); l.push(p); } (p || g).connect(bus(n));
    if (o.hall && hall && hallE) { const s = A._gain(o.hall); (p || g).connect(s); s.connect(hall); l.push(s); } q.start(t); K.zahl++; q.onended = () => { K.zahl--; l.forEach((x) => { try { x.disconnect(); } catch (e) { /* egal */ } }); A._aktiv -= l.length; }; return true;
  };
  const wahl = (n, k) => n + (za() * k | 0);
  K.schleife = function (n, id, o) {
    if (!bereit()) return false; let s = K.loops[id]; const laut = o.laut || 0; if (!s && laut < 0.003) return true; const b = s && s.n === n ? s.b : hole(n); if (!b) return false; const t = A._jetzt();
    if (s && s.n !== n) { stop(s, t); s = null; } if (!s) { const q = A._n(C.createBufferSource()), g = A._gain(0), f = A._n(C.createBiquadFilter()), p = ausgang(o.pan); q.buffer = b; q.loop = true; f.type = 'lowpass'; f.frequency.value = o.lp || 15000; q.playbackRate.value = o.rate || 1; q.connect(f); f.connect(g); if (p) { g.connect(p); p.connect(bus(n)); } else g.connect(bus(n)); q.start(t, o.vorn ? 0 : za() * b.duration * 0.9); s = K.loops[id] = { n, b, q, g, f, p, l: -1, r: o.rate || 1, pa: o.pan || 0, lp: o.lp || 15000, still: 0 }; }
    const w = o.weich || 0.07; if (Math.abs(laut - s.l) > 0.004 || (laut === 0 && s.l !== 0)) { s.l = laut; s.g.gain.setTargetAtTime(laut, t, w); } if (o.rate && Math.abs(o.rate - s.r) > 0.008) { s.r = o.rate; s.q.playbackRate.setTargetAtTime(o.rate, t, 0.06); } if (s.p && o.pan !== undefined && Math.abs(o.pan - s.pa) > 0.03) { s.pa = o.pan; s.p.pan.setTargetAtTime(kl(o.pan, -1, 1), t, 0.08); } if (o.lp && Math.abs(o.lp - s.lp) > 60) { s.lp = o.lp; s.f.frequency.setTargetAtTime(o.lp, t, 0.08); }
    if (laut > 0) s.still = 0; else if (!s.still) s.still = t; else if (t - s.still > 3) { stop(s, t); delete K.loops[id]; } return true;
  };
  const istWetter = (id) => /^(wetter_|musik)/.test(id);
  function stop(s, t) { try { s.g.gain.setTargetAtTime(0, t, 0.08); s.q.stop(t + 0.6); s.q.onended = () => { [s.q, s.g, s.f, s.p].forEach((x) => { if (x) { A._aktiv--; try { x.disconnect(); } catch (e) { /* egal */ } } }); }; } catch (e) { /* egal */ } }
  K.schweigen = () => { if (C) Object.keys(K.loops).forEach((id) => { if (istWetter(id)) return; const s = K.loops[id]; if (s.l !== 0) { s.l = 0; s.g.gain.setTargetAtTime(0, A._jetzt(), 0.08); } }); };
  /** Richtung und Abstand eines Punktes gegenüber dem nächsten Spieler-Auto. */
  function ort(x, z) { const sp = R.spiel, l = (sp && sp.fahrzeuge) || []; let d = 1e9, v = null; for (let i = 0; i < l.length; i++) { if (!l[i].istSpieler) continue; const w = l[i].vehicle, q = Math.hypot(x - w.x, z - w.z); if (q < d) { d = q; v = w; } } if (!v) return { d, pan: 0 }; const fx = -Math.sin(v.heading), fz = -Math.cos(v.heading); return { d, v, pan: d < 0.5 ? 0 : kl(((x - v.x) * -fz + (z - v.z) * fx) / d * Math.min(1, d / 6) * 0.85, -0.9, 0.9) }; }

  // ------------------------------------------------------------------ Motoren
  alt('motorAnlegen', function (id, o) { const r = A0.motorAnlegen.call(this, id, o); if (C && this === A) { const v = this._stimmen.get(id); if (v) motorHolen(v.profil); } return r; });
  function bauen(k, m, voll, v) {      // alle Schleifen starten im selben Augenblick bei Zylinder 1 und laufen mit derselben Kurbelwelle
    const t = A._jetzt() + 0.01, idx = voll ? [0, 1, 2, 3, 4, 5] : [0, 2, 4, 5], P = k.probe = { m, voll, l: [], aus: A._gain(0), f: A._n(C.createBiquadFilter()), rate: 0, g: -1, x: -1 }; P.f.type = 'lowpass'; P.f.frequency.value = 14000; if (v && v.auspuff) { const b = P.bass = A._n(C.createBiquadFilter()); b.type = 'lowshelf'; b.frequency.value = 190; b.gain.value = v.auspuff.bass; P.f.connect(b); b.connect(P.aus); } else P.f.connect(P.aus); P.aus.connect(k.pan || A._motorBus);
    idx.forEach((i) => [['last', 1], ['schub', 0]].forEach(([a, la]) => { if (!voll && !la) return; const q = A._n(C.createBufferSource()), g = A._gain(0), s = m[a][i]; q.buffer = s.b; q.loop = true; q.connect(g); g.connect(P.f); q.start(t); P.l.push({ q, g, rpm: s.rpm, la, w: 0 }); })); P.stufen = idx.map((i) => Math.log(m.last[i].rpm)); return P;
  }
  function abbauen(k) { const P = k.probe; if (!P) return; k.probe = null; const t = A._jetzt(); P.aus.gain.setTargetAtTime(0, t, 0.03); P.l.forEach((s) => { try { s.q.stop(t + 0.3); } catch (e) { /* egal */ } }); if (P.l[0]) P.l[0].q.onended = () => { P.l.forEach((s) => { try { s.q.disconnect(); s.g.disconnect(); } catch (e) { /* egal */ } }); try { P.f.disconnect(); if (P.bass) P.bass.disconnect(); P.aus.disconnect(); } catch (e) { /* egal */ } A._aktiv -= P.l.length * 2 + 2; }; }
  /** Von motorUpdate je Bild gerufen: Schleifen stimmen und mischen. true = die Aufnahmen spielen, die alten Generatoren sind stumm. */
  T._motorKlang = function (v, k, p, d, w, dt) {
    if (this !== A || aus()) return false; const m = motorHolen(p), voll = !!v.spieler; if (!m) { if (k.probe) abbauen(k); return false; } if (!k.probe || k.probe.m !== m || k.probe.voll !== voll || k.probe.ap !== v.auspuff) { abbauen(k); bauen(k, m, voll, v); k.probe.ap = v.auspuff; v.lfd = 0; }
    const P = k.probe, t = this._jetzt(), ap = v.auspuff, dopp = d.doppler || 1, zit = 1 + (w.rn < 0.12 ? 0.012 : 0.003) * (Math.sin(t * 7.3 + v.stimmung * 50) + 0.7 * Math.sin(t * 17.9)), rpm = w.rpmT * v.stimmung * dopp * zit * (K.zeit || 1) * (ap ? ap.ton : 1);
    if (Math.abs(rpm - P.rate) > P.rate * 0.0025) { P.rate = rpm; P.l.forEach((s) => s.q.playbackRate.setTargetAtTime(rpm / s.rpm, t, 0.022)); }
    const x = Math.log(kl(w.rpmT, 100, 20000)), S = P.stufen, g = kl(0.12 + 0.95 * v.gasG - 0.5 * v.schubG, 0, 1); if (Math.abs(x - P.x) > 0.012 || Math.abs(g - P.g) > 0.02) { P.x = x; P.g = g; const N = S.length, ga = voll ? Math.sin(g * Math.PI / 2) : 1, gs = Math.cos(g * Math.PI / 2); let i = 0; while (i < N - 2 && x > S[i + 1]) i++; const u = kl((x - S[i]) / (S[i + 1] - S[i]), 0, 1), je = voll ? 2 : 1; P.l.forEach((s, j) => { const h = j / je | 0, a = h === i ? Math.cos(u * Math.PI / 2) : h === i + 1 ? Math.sin(u * Math.PI / 2) : 0, z = a * (s.la ? ga : gs); if (Math.abs(z - s.w) > 0.004) { s.w = z; s.g.gain.setTargetAtTime(z, t, 0.03); } }); }
    const laut = w.pegel * w.dip * (0.42 + 0.26 * w.rn + 0.5 * v.gasG * (0.45 + 0.55 * w.rn)) * (1 - 0.18 * v.schubG) * (voll ? 0.92 : 1.25) * (p.klopf > 1 ? (LKW ? 0.78 : 0.66) : 1) * (0.86 + 0.26 * w.tempo) * (ap ? ap.laut : 1);      // Diesel zurückhaltend; schneller = etwas kräftiger
    if (Math.abs(laut - (P.lt || 0)) > 0.004) { P.lt = laut; P.aus.gain.setTargetAtTime(laut, t, 0.035); }
    const lp = voll ? 14000 : 900 + 11000 * w.nah * w.nah; if (Math.abs(lp - (P.lp || 14000)) > 120) { P.lp = lp; P.f.frequency.setTargetAtTime(lp, t, 0.06); } if (k.pan && d.pan !== undefined && Math.abs(d.pan - (k.panW || 0)) > 0.03) { k.panW = d.pan; k.pan.pan.setTargetAtTime(d.pan, t, 0.05); } void dt; return true;
  };
  alt('_slotLoesen', function (v) { if (v.slot && v.slot.k.probe) abbauen(v.slot.k); A0._slotLoesen.call(this, v); });
  alt('_gasWeg', function (p, v, rn, t) { if (this !== A || !K.da('knall0')) return A0._gasWeg.call(this, p, v, rn, t); const s = R.config && R.config.sound && R.config.sound.motor; if (t - (v.letztesKnallen || -9) < 1.1) return; v.letztesKnallen = t; const kn = (p.knallen || 0) + (v.auspuff ? v.auspuff.knall : 0); if (kn > 0 && !(s && s.knallen === false)) { let o = 0.05; const n = 2 + (za() * 3.4 * kn | 0); for (let i = 0; i < n; i++) { K.spiel(wahl('knall', 3), { laut: 0.34 * Math.min(1.4, kn) * (0.45 + za() * 0.55) * (0.6 + 0.4 * rn), rate: 0.8 + za() * 0.45, ab: o, hall: 0.15 }); o += 0.05 + za() * za() * 0.22; } } if (p.turbo > 0.3 && v.boost > 0.45 && !(s && s.turbo === false)) K.spiel('blowoff', { laut: 0.16 * p.turbo, rate: 0.9 + za() * 0.25, ab: 0.02 }); });

  // ------------------------------------------------------------------ Fahren: Reifen, Wind, Untergrund, Quietschen
  const QU = MOTO ? 'quietschMoto' : LKW || MON ? 'quietschLkw' : 'quietsch';
  K.fahrt = function (nr, v, gebremst, dt, zwei) {
    const S = K.fz || (K.fz = {}), s = S[nr] || (S[nr] = { q: 0, luft: 0 }), t = v.tempo || 0, u = v.untergrund, m = zwei ? 0.7 : 1, pan = zwei ? (nr ? 0.35 : -0.35) : 0, th = K.thema, luftleer = th === 'mond', nass = K.nass || 0, boden = v.imFlug ? 0 : 1;
    const hart = u === 'strasse' || u === 'rand' || !u, sch = Math.abs(v.vQuer || 0), schlupf = boden && hart && t > 4 ? kl((sch - 2.2) / 5, 0, 1) : 0, br = boden && gebremst && hart && t > 9 ? kl(t / 30, 0.25, 0.8) : 0, z = Math.max(schlupf, br * (LKW ? 0.55 : 0.75)) * (1 - 0.75 * nass); s.q += (z - s.q) * Math.min(1, dt * (z > s.q ? 12 : 7));
    K.schleife(QU, 'q' + nr, { laut: s.q * 0.3 * m, rate: 0.86 + 0.24 * kl(t / 45, 0, 1) + s.q * 0.08, pan });
    K.schleife('rollen', 'r' + nr, { laut: boden * (hart ? 0.26 : 0.1) * Math.pow(kl(t / 55, 0, 1), 0.8) * m, rate: 0.72 + t / 90, pan, lp: 1500 + t * 110 });
    K.schleife('kies', 'k' + nr, { laut: boden * (hart ? 0 : (u === 'sand' ? 0.34 : 0.26) * kl(t / 14, 0, 1)) * m, rate: (u === 'gras' ? 0.62 : 0.85) + t / 110, pan, lp: u === 'gras' ? 2600 : 7000 });
    K.schleife('fahrtwind', 'w' + nr, { laut: luftleer ? 0 : (MOTO ? 0.4 : 0.24) * Math.pow(kl(t / 62, 0, 1), 1.8) * m, rate: 0.75 + t / 100, pan });
  };
  alt('bremsen', function (an, st) { if (this === A && K.da(QU) && K.fahrtAn) { A0.bremsen.call(this, false); return; } A0.bremsen.call(this, an, st); });

  // ------------------------------------------------------------------ Unfälle
  alt('kollision', function (st, art) {
    if (!this._bereit()) return; if (this !== A || !K.da('crashKlein0') || !K.da('crashMittel0')) return A0.kollision.call(this, st); const t = this._jetzt(), s = kl(+st || 0, 0, 14); if (t - this._letzteKollision < 0.09 || s < 0.4) return; this._letzteKollision = t; const ra = (MON || LKW ? 0.8 : MOTO ? 1.12 : 1) * (0.92 + za() * 0.17);
    if (art === 'baum') { K.spiel(wahl('holz', 2), { laut: 0.35 + s * 0.055, rate: 0.9 + za() * 0.2, hall: 0.2 }); if (s > 5) K.spiel(wahl('crashMittel', 3), { laut: 0.03 * s, rate: ra }); return; } if (art === 'weich') { K.spiel(wahl('weich', 2), { laut: 0.35 + s * 0.05, rate: 0.9 + za() * 0.25 }); return; } if (art === 'wasser') { K.spiel('platsch', { laut: 0.7, rate: 0.85 + za() * 0.25 }); return; } if (art === 'landung') { K.spiel(wahl('weich', 2), { laut: 0.3 + s * 0.07, rate: 0.62 + za() * 0.1 }); K.spiel(QU, { laut: 0.05 * Math.min(3, s), rate: 1.2 }); if (s > 3.5) K.spiel(wahl('crashKlein', 3), { laut: 0.03 * s, rate: ra * 0.85 }); return; }
    if (s < 3.4) K.spiel(wahl('crashKlein', 3), { laut: 0.16 + s * 0.12, rate: ra, hall: 0.08 }); else if (s < 7.5) { K.spiel(wahl('crashMittel', K.da('crashMittel2') ? 3 : 1), { laut: 0.38 + (s - 3.4) * 0.085, rate: ra, hall: 0.14 }); } else { if (!K.spiel(wahl('crashGross', 2), { laut: 0.72 + (s - 7.5) * 0.04, rate: ra, hall: 0.25 })) K.spiel('crashMittel0', { laut: 0.8, rate: ra * 0.9 }); }
    K.nachKrach(s);
  });
  /** Zuschauer erschrecken bei großen Unfällen („Ohhh!“). */
  K.nachKrach = (s) => { const t = A._jetzt(); if (s < 7.5 || t - (K.ohT || -9) < 5) return; let l = MON ? 0.5 : 0; if (R.Publikum && R.Publikum._stimmen) R.Publikum._stimmen.forEach((v) => { l = Math.max(l, (v.laut || 0) * 0.55); }); if (l > 0.06) { K.ohT = t; K.spiel('ohh', { laut: l, ab: 0.22, hall: 0.3, rate: 0.95 + za() * 0.1 }); } };
  alt('bande', function (st) { if (!this._bereit()) return; if (this !== A || !K.da('kratzen')) return A0.bande.call(this, st); const s = kl(st === undefined ? 0.6 : +st, 0.15, 1), t = this._jetzt(); K.schleife('kratzen', 'bande', { laut: 0.34 * s, rate: 0.72 + 0.5 * s, weich: 0.02 }); const q = K.loops.bande; if (q) { q.g.gain.setTargetAtTime(0, t + 0.12, 0.05); q.l = 0; q.still = 0; } if (t - this._letzteBande > 0.9) K.spiel(wahl('crashKlein', 3), { laut: 0.3 * s, rate: 1.1 + za() * 0.2 }); this._letzteBande = t; });
  alt('schadenTreffer', function (s) { if (this !== A || !K.spiel(wahl('crashMittel', 3), { laut: 0.3 + 0.07 * kl(+s || 0, 0, 5), rate: 1.22 - 0.07 * kl(+s || 0, 0, 5), hall: 0.1 })) A0.schadenTreffer.call(this, s); });
  alt('liegengeblieben', function () { if (this !== A || !K.spiel('motoraus', { laut: 0.6 })) return A0.liegengeblieben.call(this); K.spiel('druckluft', { laut: 0.2, ab: 1, rate: 0.7 }); });

  // ------------------------------------------------------------------ Hupen, Sirenen
  K.hupe = function (art, o) { o = o || {}; const n = { lkw: 'hupeLkw', monster: 'hupeMonster', moto: 'hupeMoto', kurz: 'hupeKurz' }[art] || 'hupe'; return K.spiel(n, Object.assign({ hall: 0.3 }, o, { laut: (o.laut === undefined ? 1 : o.laut) * 0.72 })); };
  alt('abschleppen', function () { if (this !== A || !K.hupe('lkw', { laut: 0.7, rate: 1.25 })) A0.abschleppen.call(this); else K.spiel('druckluft', { laut: 0.18, ab: 1.3 }); });
  alt('sirene', function (an, laut) { if (this !== A || !K.da('martinshorn')) return A0.sirene.call(this, an, laut); if (this._sirene) A0.sirene.call(this, false); K.schleife('martinshorn', 'polizei', { laut: an ? 0.5 * kl(laut === undefined ? 1 : +laut, 0, 1) : 0, lp: 1300 + 9000 * kl(+laut || 0, 0, 1), weich: 0.12 }); });
  K.krankenwagen = (an, laut) => { if (!K.da('martinshorn')) return false; return K.schleife('martinshorn', 'kranken', { laut: an ? 0.44 * laut : 0, rate: 1.09, lp: 1300 + 9000 * laut, weich: 0.12 }); };
  alt('polizeiStopp', function () { if (this !== A || !K.spiel('stopp', { laut: 0.4, hall: 0.25 })) A0.polizeiStopp.call(this); });

  // ------------------------------------------------------------------ Tiere und Ereignisse
  const RUF = { kuh: ['kuh', 0.6, 1], reh: ['reh', 0.42, 1], baer: ['baer', 0.75, 1], steinbock: ['schaf', 0.4, 0.85], dino: ['dino', 0.5, 1.35], kamel: ['kuh', 0.5, 0.78], einhorn: ['zauberpferd', 0.35, 1], schaf: ['schaf', 0.45, 1] };
  K.tier = function (art, o) { const q = RUF[art]; if (!q) return false; o = o || {}; const n = q[0] === 'zauberpferd' ? 'katze' : q[0]; return K.spiel(n, { laut: 0.5 * q[1] * (o.laut === undefined ? 1 : o.laut), rate: (q[0] === 'zauberpferd' ? 0.62 : q[2]) * (0.92 + za() * 0.16), pan: o.pan, lp: o.lp, hall: 0.12 }); };
  const ruf = (m, n, g, ra) => alt(m, function (l, a) { const q = typeof n === 'function' ? n(a) : n; if (this !== A || !K.spiel(q, { laut: g * kl(l === undefined ? 1 : +l, 0, 1), rate: (ra || 1) * (0.93 + za() * 0.14), hall: 0.3 })) A0[m].call(this, l, a); });
  ruf('dinoBruellen', (a) => (a === 'langhals' ? 'langhals' : 'dino'), 0.42); ruf('flugsaurierSchrei', 'flug', 0.25); ruf('baerBrummen', 'baer', 0.37); ruf('rehRuf', 'reh', 0.21);      // 24.12.: alle Tierstimmen halb so laut
  ruf('einschlag', 'explosion0', 0.85); alt('grollen', function (d) { if (this !== A || !K.spiel('donner', { laut: 0.9, rate: 0.7, hall: 0.2 })) A0.grollen.call(this, d); });

  // ------------------------------------------------------------------ Signale und Musik
  const sig = (m, n, g) => alt(m, function (a) { const q = typeof n === 'function' ? n(a) : n; if (!this._bereit()) return; if (this !== A || !K.spiel(q, { laut: g, hall: 0.12 })) A0[m].call(this, a); });
  sig('countdown', (n) => (n > 0 ? 'piep' : 'los'), 0.55); sig('runde', 'runde', 0.45); sig('menueKlick', 'klick', 0.4);
  alt('ziel', function (p) { if (!this._bereit()) return; if (this !== A || !K.spiel(p === 1 ? 'sieg' : p === 2 || p === 3 ? 'platz' : 'schade', { laut: 0.6, hall: 0.25 })) return A0.ziel.call(this, p); if (p <= 3) { K.spiel('jubelstoss', { laut: p === 1 ? 0.5 : 0.3, ab: 0.35, hall: 0.3 }); if (p === 1) K.spiel('troete', { laut: 0.2, ab: 1.7, pan: 0.5, hall: 0.4 }); } });
  if (T.muenze) alt('muenze', function () { if (this !== A || !K.spiel('muenze', { laut: 0.3 })) A0.muenze.call(this); });
  /** Die übrigen kleinen Spaß-Töne: gleiche Melodie, aber zwei leicht verstimmte Stimmen, weicher Tiefpass statt nacktem Rechteck. */
  alt('_ton', function (f0, f1, d, typ, g, ab) {
    if (this !== A || aus() || typ === 'sine') return A0._ton.call(this, f0, f1, d, typ, g, ab); const t = this._jetzt() + (ab || 0), hart = typ === 'square' || typ === 'sawtooth', f = this._n(C.createBiquadFilter()), h = this._n(C.createGain()), l = [f, h]; f.type = 'lowpass'; f.Q.value = 0.8; const fm = Math.max(f0, f1), c = kl(fm * (hart ? 4.5 : 7), 700, 9000); f.frequency.setValueAtTime(c, t); f.frequency.exponentialRampToValueAtTime(Math.max(300, c * 0.35), t + d);
    h.gain.setValueAtTime(0.0001, t); h.gain.linearRampToValueAtTime(g * 0.62, t + 0.01); h.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.05); f.connect(h); h.connect(this._effekte); let e = null; [-5, 6].forEach((c2) => { const o = this._n(C.createOscillator()); o.type = typ; o.detune.value = c2; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(f); o.start(t); o.stop(t + d + 0.08); l.push(o); e = o; }); this._aufraeumen(e, l);
  });

  // ------------------------------------------------------------------ Wetter
  const WET = { regen: ['regen', 0.34], hagel: ['hagel', 0.42], wind: ['wind', 0.42], schnee: ['wind', 0.13] };
  alt('wetter', function (art, an, st) { const q = WET[art], s = kl(st === undefined ? 1 : +st, 0, 1); if (art === 'regen') K.nass = an ? Math.min(1, s * 1.5) : 0; K.offen = K.offen || {}; delete K.offen[art]; if (this !== A || !q || !K.da(q[0])) { if (q && an) K.offen[art] = s; return A0.wetter.call(this, art, an, st); } if (this._wetterTon[art]) A0.wetter.call(this, art, false); K.wet = K.wet || {}; K.wet[art] = an ? q[1] * s : 0; K.schleife(q[0], 'wetter_' + art, { laut: K.wet[art], weich: 0.5 }); });
  alt('wetterAlleAus', function () { Object.keys(K.wet || {}).forEach((a) => { K.wet[a] = 0; K.schleife(WET[a][0], 'wetter_' + a, { laut: 0, weich: 0.3 }); }); K.nass = 0; A0.wetterAlleAus.call(this); });

  // ------------------------------------------------------------------ Umgebung je Strecke
  const WELT = { wiese: 'wiese', wald: 'wald', alpen: 'alpen', wueste: 'wueste', dino: 'dino', ozean: 'ozean', mond: 'mond', fantasie: 'zauber', regenbogen: 'zauber' };
  K.umgebung = function (sp, dt, stumm) {
    if (!bereit()) return; const st = sp.strecke, th = st && st.daten && st.daten.thema; K.thema = th; const arena = MON && sp.monsterWelt; K.raumSetzen(arena ? 'stadion' : 'frei'); const tz = sp.einstellungen && sp.einstellungen.tageszeit, n = arena ? null : (tz === 'nacht' && /wiese|wald|alpen|wueste/.test(th || '') ? 'nacht' : WELT[th]), w = 'welt_' + n;
    if (K.welt !== w) { if (K.welt && K.loops.welt) { stop(K.loops.welt, A._jetzt()); delete K.loops.welt; } K.welt = w; } if (n) K.schleife(w, 'welt', { laut: stumm ? 0 : (n === 'ozean' || n === 'mond' ? 0.6 : 0.42), weich: 0.6 });
    if (stumm || !n) return; K.rufT = (K.rufT === undefined ? 3 : K.rufT) - dt; if (K.rufT > 0) return; K.rufT = 3.5 + za() * 6; const l = sp.tiere && sp.tiere.tiere || []; let best = null; l.forEach((q) => { const s = sp.tiere.slots && sp.tiere.slots[q.slot]; if (!s) return; const o = ort(s.x, s.z); if (o.d < 75 && (!best || o.d < best.o.d)) best = { q, o }; });
    if (best) K.tier(best.q.art, { laut: Math.pow(1 - best.o.d / 80, 1.3), pan: best.o.pan, lp: 1500 + 8000 * (1 - best.o.d / 80) }); else if ((th === 'wiese' || th === 'alpen') && tz !== 'nacht') K.tier(za() < 0.75 ? 'kuh' : 'schaf', { laut: 0.16 + za() * 0.16, pan: za() * 1.6 - 0.8, lp: 1700 });
  };
  /** Monster-Stadion: Stimmengewirr, Jubel, Tröten (jubel = W.jubel aus monster/welt.js). */
  K.stadion = function (jubel, stumm, dt) {
    if (!MON || !bereit()) return; const j = kl(jubel / 2.2, 0, 1), a = K.jub || 0; K.schleife('menge', 'arena', { laut: stumm ? 0 : 0.3 + 0.12 * j, weich: 0.4 }); K.schleife('jubel', 'arenaJ', { laut: stumm ? 0 : 0.5 * j, weich: j > a ? 0.12 : 0.6 });
    if (!stumm) { if (jubel > (K.jubW || 0) + 0.9) { K.spiel('jubelstoss', { laut: 0.3 + 0.3 * j, rate: 0.95 + za() * 0.12, pan: za() * 0.8 - 0.4, hall: 0.35 }); if (za() < 0.45) K.spiel('troete', { laut: 0.17, ab: 0.5 + za(), pan: za() * 1.6 - 0.8, rate: 0.9 + za() * 0.3, hall: 0.5 }); } K.trT = (K.trT || 6) - dt; if (K.trT <= 0) { K.trT = 7 + za() * 12; K.spiel(za() < 0.5 ? 'troete' : 'pfiff', { laut: 0.08, pan: za() * 1.8 - 0.9, rate: 0.85 + za() * 0.35, hall: 0.5 }); } } K.jub = j; K.jubW = jubel;
  };

  // ------------------------------------------------------------------ Ein Aufruf je Bild (main.js, tonAktualisieren)
  K.bild = function (sp, dt, stumm) {
    if (K.musikBild) K.musikBild(sp);
    if (aus() || !A) return; try { if (K.offen) for (const a in K.offen) if (K.puffer[WET[a][0]]) A.wetter(a, true, K.offen[a]);      // Klang inzwischen fertig → umschalten
      K.umgebung(sp, dt, stumm); if (MON) K.stadion(sp.monsterWelt ? sp.monsterWelt.jubel : 0, stumm || !sp.monsterWelt, dt); const l = sp.fahrzeuge || []; if (stumm) { if (!K.still) { K.still = true; K.schweigen(); } K.fahrtAn = false; return; } K.still = false; K.fahrtAn = true; let n = 0, k = 0; for (let i = 0; i < l.length; i++) if (l[i].istSpieler) n++; for (let i = 0; i < l.length && k < 2; i++) if (l[i].istSpieler && !l[i].ausgeschieden) K.fahrt(k++, l[i].vehicle, l[i].bremst, dt, n > 1); } catch (e) { if (!K.fehler) { K.fehler = String(e && e.stack || e); } }
  };
})();
