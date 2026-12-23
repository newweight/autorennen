// ============================================================
// Krasse Tasten im Motorrad-Spiel: was die acht Tasten bewirken. Tabelle, Kraft, Tasten: krassKern.js · Anzeige: krassUI.js. Lädt nach allen Spaß-Modulen.
//   Hüpfer/Flügel  normaler Flug aus track/schanze.js vom Boden aus; dreht sanft mit der Straße. Nur wenn bis zur Landung nichts Störendes kommt (X.raum).
//   Trick          dieselbe Eingabe wie Trick-Taste + Pfeil (spassTricks.js zählt Tastendrücke) · Rakete  Tempo und Beschleunigung nur für den einen Fahrschritt höher
//   Riese/Mini     R.SpassZauber (Größe, Masse, Anzeige) · Magnet  größerer Fangkreis für Goldstücke, auch in der Luft
//   Bestzeit-Geist Eine Runde mit krasser Taste wird nicht als Geist gespeichert (sonst wäre er ohne Tasten unschlagbar).
// ============================================================
(function () {
  const R = window.Rennspiel, X = R && R.Krass;
  if (!X || X.MONSTER || window.MOTORRAD !== true || !R.Schanzen || !R.Vehicle) return;
  const S = R.Schanzen, W = X.W, klemme = (x, a, b) => Math.max(a, Math.min(b, x));
  const STUFEN = [[1, 2], [0.75, 2], [0.67, 1], [0.55, 1], [0.38, 0]];      // Anteil der Absprungkraft und wie viel Platz dafür nötig ist (hoehe in X.raum)
  const HUPF = 9, TRICK_MIN = 6, MAGNET = 9, MAGNET_R = 13;      // m/s Absprung · mindestens für einen ganzen Trick · s · m
  const melden = (sp, i, t, d) => { if (sp.fahrzeuge[i].istSpieler) sp._meldung(i, t, d || 1100); };

  // ---------- Abheben ----------
  const gStrecke = (st) => { const k = st.katalog && st.katalog.schwerkraft, c = R.config.stunt && R.config.stunt.schanze; return ((c && c.g) || 9.81) * (k > 0 ? k : 1); };
  const stuerzt = (f) => !!(f.motoZ && f.motoZ.purzel && f.motoZ.purzel.aktiv);
  /** Steht das Motorrad normal auf der Straße (kein Flug, keine Rampe, kein Looping, keine Röhre, kein Sturz)? */
  const amBoden = (f) => !!(f.flug && f.nah && !f.flug.aktiv && !f.flug.rampe && !f.vehicle.imFlug && !f.vehicle.imLooping && !(f.looping && (f.looping.aktiv || f.looping.fallen)) && !(f.flug.z && f.flug.z.mag) && !stuerzt(f));
  /** Mond-Zeit gilt in diesem Flug, wenn auch für den doppelt so langen Flug Platz ist (Schanze kurz vor einem Looping: normale Schwerkraft). */
  function mondFlug(fz, v, st) { if (fz.mondFlug === undefined || fz.t === 0) fz.mondFlug = X.raum(st, st.abfrage(v.x, v.z, fz.index).s + 14, v.vLaengs * 2 * Math.max(1, fz.vy) / (gStrecke(st) * W.mondG), 1); return fz.mondFlug; }
  /** Abheben mit der größten passenden Kraft (höchstens vy, mindestens min, m/s). segeln = Flugzeit-Faktor der Flügel. Liefert die Steiggeschwindigkeit oder 0. */
  function abheben(sp, i, vy, min, segeln) {
    const f = sp.fahrzeuge[i], st = sp.strecke, v = f.vehicle; if (!amBoden(f) || v.vLaengs < 3) return 0;
    const faktor = (st.katalog && st.katalog.trampolinFaktor) || 1, g = gStrecke(st) * (sp._krass.mond > 0 ? W.mondG : 1);
    for (const [anteil, hoehe] of STUFEN) {
      const w = vy * anteil * faktor; if (vy * anteil < (min || 0) || !X.raum(st, f.nah.s, v.vLaengs * (2 * w / g) * (segeln || 1), hoehe)) continue;
      const fz = f.flug, y0 = st.hoeheAn(v.x, v.z, f.nah.index);
      Object.assign(fz, { index: f.nah.index, vy: w, y: y0, yVorher: y0, t: 0, aktiv: true, rampe: null, rampenH: 0, startX: v.x, startZ: v.z, sprungGemeldet: true, nicken: 0, nickenVorher: 0, krass: 1 });
      fz.fluege++; v.imFlug = true; return w;
    }
    return 0;
  }
  const sonderflug = (fz) => !!(fz.kanone || fz.gleit || fz.schiene || fz.pipe);
  const flugSchritt = S.flugSchritt, abbrechen = S.abbrechen;
  S.flugSchritt = function (fz, v, st, steuerung, dt) {
    if (!fz || !fz.aktiv || sonderflug(fz) || !(fz.krass || v._kMond || v._kFluegel > 0)) return flugSchritt.apply(this, arguments);
    const mond = v._kMond && mondFlug(fz, v, st);
    if (fz.krass || mond) {      // mit der Straße drehen und zur Mitte ziehen, damit man auf der Straße landet
      const n = st.abfrage(v.x, v.z, fz.index), p = st.spline.punktBei(n.s), k = klemme(n.seitenabstand * 0.05, -0.4, 0.4), ziel = R.headingAus(p.tx - p.nx * k, p.tz - p.nz * k);
      v.heading += klemme(R.Vehicle.winkelDiff(ziel, v.heading) * 4.5, -1.5, 1.5) * dt;
    }
    let trag = mond ? 1 - W.mondG : 0; if (v._kFluegel > 0 && fz.vy < 3) trag = Math.max(trag, 1 - W.fluegelG);
    fz.vy += gStrecke(st) * trag * dt; if (v._kFluegel > 0 && fz.vy < -4) fz.vy = -4;
    if (v._kRakete > 0) v.vLaengs = Math.max(v.vLaengs, Math.min(v.daten.vMax * (1 + (W.raketeV - 1) * X.schub(v)), v.vLaengs + 16 * dt));
    const e = flugSchritt.apply(this, arguments); if (!fz.aktiv) { fz.krass = 0; fz.mondFlug = undefined; v._kFluegel = 0; } return e;
  };
  S.abbrechen = function (fz, v) { if (fz) fz.krass = 0; if (v) v._kFluegel = 0; return abbrechen.apply(this, arguments); };

  // ---------- Rakete, Riese ----------
  const schritt = R.Vehicle.prototype.schritt;
  R.Vehicle.prototype.schritt = function () {
    if (this._kRiese && (this.untergrund === 'oel' || this.untergrund === 'sandFleck')) this.untergrund = 'strasse';      // Riesenräder: Öl und Sandflecken merkt er nicht
    if (!(this._kRakete > 0)) return schritt.apply(this, arguments);
    const d = this.daten, a = d.vMax, b = d.beschleunigung, q = X.schub(this); d.vMax = a * (1 + (W.raketeV - 1) * q); d.beschleunigung = b * (1 + (W.raketeB - 1) * q);
    try { return schritt.apply(this, arguments); } finally { d.vMax = a; d.beschleunigung = b; }
  };
  // Äste, Baustellen, Bälle, Tiere … tun dem Riesen nichts: Für diesen einen Aufruf gilt er als „im Flug“ (Muster: Mini in spassZauber.js)
  function verschonen(wo, name) {
    const alt = wo && wo[name]; if (!alt) return;
    wo[name] = function (liste) {
      const t = []; for (const e of liste || []) { const v = e && e.vehicle; if (v && v._kRiese && !v.imFlug) { t.push(v); v.imFlug = true; } }
      try { return alt.apply(this, arguments); } finally { for (const v of t) v.imFlug = false; }
    };
  }
  verschonen(R.Kollisionen, 'hindernisse'); verschonen(R.Dynamik && R.Dynamik.prototype, 'kollisionen'); verschonen(R.Tiere && R.Tiere.prototype, 'kollisionen');
  const zauberDa = (sp) => !!R.SpassZauber.zauberVon(sp.strecke);
  function riesenSchieben(sp, i) {
    const v = sp.fahrzeuge[i].vehicle;
    sp.fahrzeuge.forEach((o, j) => {
      const b = o.vehicle; if (j === i || o.ausgeschieden || b.imFlug || b.imLooping || b.verkehr) return;
      const dx = b.x - v.x, dz = b.z - v.z, d = Math.hypot(dx, dz) || 0.001, r = (v.daten.laenge + b.daten.laenge) * 0.5; if (d >= r) return;
      const m = Math.min((r - d) * 0.3, 0.09); b.x += dx / d * m; b.z += dz / d * m;
    });
  }

  // ---------- Tricks ----------
  const FOLGE = ['bremse', 'gas', 'links'];      // Backflip, Superman, Handstand
  function trick(sp, i, k) {
    const f = sp.fahrzeuge[i], T = R.SpassTricks, I = T && T._intern, q = sp._t3 && sp._t3.fz[i]; if (!I || !f.flug.aktiv || sonderflug(f.flug) || (q && q.trick)) return false;
    const fz = f.flug, v = f.vehicle, h = fz.y - sp.strecke.hoeheAn(v.x, v.z, f.index), rest = T.restFlug(fz, fz.y - h);
    if (!(rest > 0.95)) {      // so würde er bis zur Landung nicht fertig: kurz nach dem Absprung einmal je Flug Auftrieb für 1,15 s geben
      if (fz.t > 0.5 || fz.auftrieb === fz.fluege || !X.raum(sp.strecke, sp.strecke.abfrage(v.x, v.z, fz.index).s + 14, v.vLaengs * 1.2, 1)) return false;
      fz.auftrieb = fz.fluege; fz.krass = 1; fz.vy = 1.15 * gStrecke(sp.strecke) / 2 - Math.max(0, h) / 1.15;
    }
    [R.config.motoStunts.taste[f.spielerNr], R.config.tasten.spieler[f.spielerNr][FOLGE[k.folge++ % FOLGE.length]]].forEach((c) => { I.ZAEHL[c] = (I.ZAEHL[c] || 0) + 1; }); return true;
  }

  // ---------- Goldstücke ----------
  const gutschrift = (sp, i, n) => {
    const f = sp.fahrzeuge[i], t = sp.rennen.teilnehmer[i], m = sp.muenzen, h = sp.huds[f.spielerNr];
    if (R.Garage && t) R.Garage.gutschreiben(t.name, n); if (m && h && h.muenzenSetzen) h.muenzenSetzen(m.anzahlVon(i), n); if (m) m.ton();
  };
  function schenken(sp, i, n) { if (sp.muenzen) sp.muenzen.gesammelt[i] = (sp.muenzen.gesammelt[i] || 0) + n; gutschrift(sp, i, n); }
  function magnetZiehen(sp, i) {
    const m = sp.muenzen, f = sp.fahrzeuge[i], v = f.vehicle, l = sp.fahrzeuge.map(() => null), r = m.radius; let n = 0;
    l[i] = { vehicle: { x: v.x, z: v.z, y: sp.strecke.hoeheAn(v.x, v.z, f.index) } }; m.radius = MAGNET_R; try { n = m.schritt(0, l).length; } finally { m.radius = r; } if (n) gutschrift(sp, i, n);
  }

  // ---------- Die acht Tasten ----------
  const rakete = (sp, i, s, q) => X.rakete(sp.fahrzeuge[i].vehicle, s, q);
  const UEBER = {
    geld(sp, i) { schenken(sp, i, 10); melden(sp, i, '🪙 Geldregen! +10', 1600); },
    mini(sp, i) { R.SpassZauber.wirkungSetzen(sp.fahrzeuge[i], 'mini'); },
    mond(sp, i) { sp._krass.mond = W.mond; abheben(sp, i, HUPF * 0.7); sp.kameras.forEach((_, j) => sp._meldung(j, '🌙 Mond-Zeit! Alle fliegen weiter', 1800)); },
    kaenguru(sp, i, k) { k.kaenguru = 5; k.kWarte = 0; melden(sp, i, '🦘 Känguru! 5 Hüpfer', 1600); },
    party(sp, i, k) { k.party = W.party; k.kraft = 130; melden(sp, i, '🎉 Party! Kraft voll', 1600); },      // 130 − Preis 30 = voll
    doppel(sp, i) { rakete(sp, i, 5); melden(sp, i, '🚀🚀 Doppel-Rakete!', 1600); },
    pups(sp, i) { rakete(sp, i, 3); sp.fahrzeuge[i].vehicle._kPups = 3; melden(sp, i, '💨 Pups-Antrieb!', 1600); },
  };
  const tun = {
    hupf(sp, i) { const y = abheben(sp, i, HUPF); if (y) melden(sp, i, '🦘 Hüpf!', 700); return !!y; },
    trick(sp, i, k) { if (sp.fahrzeuge[i].flug.aktiv) return trick(sp, i, k); if (!abheben(sp, i, HUPF, TRICK_MIN)) return false; k.trickIn = 0.16; return true; },
    rakete(sp, i) { rakete(sp, i, W.rakete); melden(sp, i, '🚀 Rakete!', 900); return true; },
    riese(sp, i) { const f = sp.fahrzeuge[i]; if (f.flug.z && f.flug.z.riese > 0) return false; R.SpassZauber.wirkungSetzen(f, 'riese'); return true; },
    fluegel(sp, i) {
      const f = sp.fahrzeuge[i], v = f.vehicle, fz = f.flug; if (v._kFluegel > 0) return false;
      if (fz.aktiv) { if (sonderflug(fz) || !X.raum(sp.strecke, sp.strecke.abfrage(v.x, v.z, fz.index).s, v.vLaengs * W.fluegel, 2)) return false; fz.krass = 1; } else if (!abheben(sp, i, HUPF, TRICK_MIN, 2.6)) return false;
      v._kFluegel = W.fluegel; melden(sp, i, '🪽 Flieg!', 900); return true;
    },
    magnet(sp, i, k) { if (!sp.muenzen || k.magnet > 0) return false; k.magnet = MAGNET; melden(sp, i, '🧲 Gold-Magnet!', 1000); return true; },
    beben(sp, i) {
      const a = sp.fahrzeuge[i].vehicle; let n = 0;
      sp.fahrzeuge.forEach((f, j) => { const v = f.vehicle; if (j === i || f.ausgeschieden || v.verkehr || Math.hypot(v.x - a.x, v.z - a.z) > W.beben || !abheben(sp, j, 5 + (j % 3))) return; v.vLaengs *= 0.68; n++; melden(sp, j, '🌋 Hoppla!', 900); });
      melden(sp, i, n ? '🌋 Erdbeben! ' + n + (n === 1 ? ' hüpft' : ' hüpfen') : '🌋 Erdbeben! Keiner in der Nähe', 1300); return true;
    },
    zufall: (sp, i, k) => X.ueberraschen(sp, i, k, UEBER),
  };

  X.spiel = {
    tun, melden, UEBER, abheben,
    moeglich: (sp) => !(sp._s4Modus && sp._s4Modus.art === 'kurz') && !!R.SpassZauber,      // Kurz-Level: Sterne nach Zeit
    darf(sp, i) { const f = sp.fahrzeuge[i], t = sp.rennen.teilnehmer[i]; return !!f.flug && !f.ausgeschieden && !(t && t.imZiel) && !stuerzt(f); },
    inLuft: (sp, i) => !!(sp.fahrzeuge[i].flug && sp.fahrzeuge[i].flug.aktiv),
    zuLangsam: (sp, i) => sp.fahrzeuge[i].vehicle.vLaengs < 3,
    vor(sp, Q, dt, los) {
      if (!los) return null;
      sp.fahrzeuge.forEach((f, i) => {
        const v = f.vehicle, k = Q.fz[i]; if (!k || v.verkehr || !f.flug || f.ausgeschieden) return;
        if (k.kaenguru > 0 && amBoden(f)) { k.kWarte += dt; if (k.kWarte > 0.12 && abheben(sp, i, 5)) { k.kaenguru--; k.kWarte = 0; } else if (k.kWarte > 6) k.kaenguru = 0; }
        if (f.istSpieler) { if (k.trickIn > 0) { k.trickIn -= dt; if (k.trickIn <= 0) trick(sp, i, k); } else if (k.halten && f.flug.aktiv && f.flug.t > 0.2) X.tu(sp, i, 'trick', true); return; }
        k.ki -= dt; if (k.ki > 0 || f.polizei) return; k.ki = 20 + Math.random() * 30; if (Math.random() < 0.6) abheben(sp, i, 7.5); else rakete(sp, i, 1.4, 0.5);      // Computer: ab und zu
      });
      return null;
    },
    nach(sp, Q) {
      const DT = 1 / 60, Z = R.SpassZauber, fremd = zauberDa(sp), g = sp.spass && sp.spass.geist;
      sp.fahrzeuge.forEach((f, i) => {
        const v = f.vehicle, k = Q.fz[i], fz = f.flug; if (!k || !fz) return;
        if (fz.z && !fremd) { Z.zeitAblauf(f, (R.config.physik && R.config.physik.schritt) || DT); const q = fz.spassE; while (q && q.length) sp.spassEreignis(i, q.shift()); }      // ohne Fahr-Zauber auf der Strecke läuft die Größen-Uhr hier
        v._kRiese = !!(fz.z && fz.z.riese > 0); if (v._kRiese && !fremd) riesenSchieben(sp, i);
        if (!f.istSpieler) return;
        if (k.magnet > 0 && sp.muenzen) magnetZiehen(sp, i);
        const gold = sp.muenzen ? sp.muenzen.anzahlVon(i) : 0; if (gold > (k.gold || 0)) X.laden(k, 5 * Math.min(6, gold - (k.gold || 0))); k.gold = gold;
        const s = sp.stunt && sp.stunt.fz[i], p = (s && s.punkte) || 0; if (p > (k.punkte || 0)) X.laden(k, Math.min(25, (p - (k.punkte || 0)) / 25)); k.punkte = p;
        if (g && g.i === i && k.runde !== g.runden) { k.runde = g.runden; k.benutzt = !!(v._kRakete > 0 || v._kFluegel > 0 || v._kMond || k.kaenguru > 0 || (fz.z && (fz.z.riese > 0 || fz.z.mini > 0))); }      // neue Runde: wieder sauber
      });
    },
  };
  // Eigene Hüpfer nicht in Zeitlupe zeigen: Sonst bremst jeder Tastendruck das Spiel, zu zweit auch das des anderen. Große Schanzensprünge behalten sie.
  const P = R.Spiel.prototype, gross = P.spassGrosserSprung;
  if (gross) P.spassGrosserSprung = function (i) { const f = this.fahrzeuge[i]; return f && f.flug && f.flug.krass ? undefined : gross.apply(this, arguments); };
  const G = R.SpassGeist, besser = G && G.besser;
  if (besser) G.besser = function () { const sp = R.spiel, g = sp && sp.spass && sp.spass.geist, k = g && sp._krass && sp._krass.fz[g.i]; return k && k.benutzt ? false : besser.apply(this, arguments); };
})();
