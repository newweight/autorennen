// ============================================================
// Stunt-Tasten 1–8 im Motorrad-Spiel (24.12.2026): echte Motorrad-Stunts, jeder auf einer eigenen Taste. Tabelle, Einstellung, Tasten: spass/krassKern.js · Anzeige: spass/krassUI.js. Nur offline.
//   1 Sprung · 2 Drehung · 3 Backflip · 4 Superman · 5 Handstand     am Boden: erst abspringen, dann der Trick; auf der Schanze: Trick gleich nach dem Absprung; in der Luft: sofort
//   6 Wheelie · 7 Stoppie · 8 Burnout (im Stand) / Drift (in Fahrt)   gehalten
//   Tricks      laufen über die vorhandene Rechnung: Drehung in moto/stunts.js, Backflip/Superman/Handstand in spass/spassTricks.js. Hier wird nur die Eingabe erzeugt.
//   Sturz       zu spät gedrückt (Trick bei der Landung nicht fertig), schief gelandet nach einem Trick, Wheelie außerhalb der Zone länger als KIPPT s
//   Punkte      z.wieder(art): derselbe Stunt zählt unter den letzten fünf immer weniger (WIEDER); Tricks aus eigenem Absprung halb, Wheelie/Stoppie außerhalb der Zonen weniger
//   Belohnung   saubere Landung nach mindestens einem Trick = kurzer Turbo (v._kRakete mit halbem Schub)
//   Bestzeit-Geist: eine Runde mit Stunt-Taste oder Turbo wird nicht als Geist gespeichert
// ============================================================
(function () {
  const R = window.Rennspiel, X = R && R.Krass;
  if (!X || X.MONSTER || window.MOTORRAD !== true || !R.Schanzen || !R.Vehicle || !R.Moto || !R.Moto.stunts || !R.Moto.stuntStart || !R.SpassTricks) return;
  const S = R.Schanzen, St = R.Moto.stunts, T = R.SpassTricks, W = X.W, P = R.Spiel.prototype, klemme = (x, a, b) => Math.max(a, Math.min(b, x));
  const HUPF = 5.6, PAUSE = 4.5, KIPPT = 5, WARNT = 3.5;                       // m/s Absprung des einfachen Sprungs · s zwischen zwei eigenen Absprüngen · Wheelie: s bis zum Umkippen, Warnung
  const WIEDER = [1, 0.7, 0.5, 0.35, 0.25, 0.2], EIGEN = 0.5, FREI = { wheelie: 0.4, stoppie: 0.6 };
  const LUFT = { drehung: 1, salto: 1, backflip: 1, superman: 1, handstand: 1 }, NAME = { drehung: 'Drehung', backflip: 'Backflip', superman: 'Superman', handstand: 'Handstand' };
  const RICHTUNG = { backflip: 'bremse', superman: 'gas', handstand: 'links' };
  const TURBO = { zeit: 1, jeTrick: 0.35, schub: 0.5 }, BURNOUT = { min: 0.8, max: 5, punkte: 90, gier: 0.6 };
  const melden = (sp, i, t, d) => { if (sp.fahrzeuge[i].istSpieler) sp._meldung(i, t, d || 1100); };

  // ---------- Lage ----------
  const gStrecke = (st) => { const k = st.katalog && st.katalog.schwerkraft, c = R.config.stunt && R.config.stunt.schanze; return ((c && c.g) || 9.81) * (k > 0 ? k : 1); };
  const stuerzt = (f) => !!(f.motoZ && f.motoZ.purzel && f.motoZ.purzel.aktiv);
  const sonderflug = (fz) => !!(fz.gleit || fz.schiene || fz.pipe), quad = (f) => !!(f.mesh && f.mesh.userData.kippt === false);      // Quad: kippt nie um
  /** Räder auf der normalen Straße (kein Flug, keine Rampe, kein Looping, keine Röhre, kein Sturz)? */
  const amBoden = (f) => !!(f.flug && f.nah && !f.flug.aktiv && !f.flug.rampe && !f.vehicle.imFlug && !f.vehicle.imLooping && !(f.looping && (f.looping.aktiv || f.looping.fallen)) && !(f.flug.z && f.flug.z.mag) && !stuerzt(f));
  /** Dauer eines Tricks { dauer, min } und Reserve bis zur Landung (s) aus den vorhandenen Tabellen. */
  const zeiten = (art) => { const k = art === 'drehung' ? R.config.motoStunts.trick : T.config().zeit; return k[art]; };
  const RESERVE = 0.15;
  const restFlug = (sp, f) => T.restFlug(f.flug, sp.strecke.hoeheAn(f.vehicle.x, f.vehicle.z, f.index), gStrecke(sp.strecke));

  // ---------- Abspringen ----------
  /** Aus der Fahrt abspringen, hoch genug für dauer s Flug (mindestens min s). Weniger hoch, wenn davor nicht genug Platz ist. */
  function abspringen(sp, i, dauer, min) {
    const f = sp.fahrzeuge[i], st = sp.strecke, v = f.vehicle, k = sp._krass.fz[i]; if (!amBoden(f) || v.vLaengs < 3 || k.pauseSprung > 0) return false;
    const g = gStrecke(st), leicht = (st.katalog && st.katalog.trampolinFaktor) || 1;
    for (let t = dauer; t >= min - 1e-6; t -= Math.max(0.05, (dauer - min) / 3)) {
      const vy = Math.max(g * t / 2, leicht < 1 ? 9.81 * t / 2 * leicht : 0), zeit = 2 * vy / g; if (!X.raum(st, f.nah.s, v.vLaengs * zeit, vy > 6.2 ? 2 : 1)) continue;
      const fz = f.flug, y0 = st.hoeheAn(v.x, v.z, f.nah.index);
      Object.assign(fz, { index: f.nah.index, vy, y: y0, yVorher: y0, t: 0, aktiv: true, rampe: null, rampenH: 0, startX: v.x, startZ: v.z, sprungGemeldet: true, nicken: 0, nickenVorher: 0, krass: 1 });
      fz.fluege++; v.imFlug = true; k.eigen = fz.fluege; k.pauseSprung = PAUSE; return true;
    }
    return false;
  }
  // Eigene Sprünge drehen sanft mit der Straße und ziehen zur Mitte, damit man wieder auf ihr landet; Schanzensprünge bleiben unverändert
  const flugSchritt = S.flugSchritt, abbrechen = S.abbrechen;
  S.flugSchritt = function (fz, v, st, steuerung, dt) {
    if (!fz || !fz.aktiv || !fz.krass || fz.kanone || sonderflug(fz)) return flugSchritt.apply(this, arguments);
    const n = st.abfrage(v.x, v.z, fz.index), p = st.spline.punktBei(n.s), k = klemme(n.seitenabstand * 0.05, -0.4, 0.4), ziel = R.headingAus(p.tx - p.nx * k, p.tz - p.nz * k);
    v.heading += klemme(R.Vehicle.winkelDiff(ziel, v.heading) * 4.5, -1.5, 1.5) * dt;
    const e = flugSchritt.apply(this, arguments); if (!fz.aktiv) fz.krass = 0; return e;
  };
  S.abbrechen = function (fz) { if (fz) fz.krass = 0; return abbrechen.apply(this, arguments); };

  // ---------- Tricks ----------
  const laeuft = (sp, i) => { const z = sp.stunt && sp.stunt.fz[i], q = sp._t3 && sp._t3.fz[i]; return !!((z && (z.trick || z.wartend)) || (q && q.trick)); };
  /** Trick in der Luft beginnen: genug Zeit → normale Eingabe; zu wenig → er beginnt trotzdem und endet mit einem Sturz (nur wenn der Spieler selbst zu spät drückt). */
  function trickStarten(sp, i, art, sicher) {
    const f = sp.fahrzeuge[i], k = sp._krass.fz[i], nr = f.spielerNr, z = sp.stunt && sp.stunt.fz[i], q = sp._t3 && sp._t3.fz[i]; if (!z || !q || sonderflug(f.flug) || k.zuSpaet) return false; k.perTaste = true;
    if (laeuft(sp, i)) { k.naechster = art; return true; }
    const rest = restFlug(sp, f), c = zeiten(art); if (rest === null) return false;      // Kanone: noch im Rohr
    if (rest >= c.min + RESERVE) {
      const taste = R.config.motoStunts.taste[nr];
      if (art === 'drehung') R.Moto.stuntStart.tippZaehlen(taste); else { const I = T._intern.ZAEHL, r = R.config.tasten.spieler[nr][RICHTUNG[art]]; I[taste] = (I[taste] || 0) + 1; I[r] = (I[r] || 0) + 1; }
      return true;
    }
    if (sicher) { melden(sp, i, '💨 Zu kurz für den Trick', 900); return false; } if (rest < 0.2) return false;
    k.zuSpaet = true; if (art === 'drehung') z.trick = { art, t: 0, dauer: 1.6, start: z.flugT, abgekuerzt: false }; else q.trick = { art, t: 0, dauer: 1.6, abgekuerzt: false, verpatzt: true, dir: 1, start: q.flugT, rest };
    return true;
  }
  function stuerzen(sp, i, text) {
    const f = sp.fahrzeuge[i], k = sp._krass.fz[i]; if (quad(f)) return melden(sp, i, '😅 Trick nicht geschafft', 1100); if (f.motoZ) R.Moto.schraeglage.purzelStart(f.motoZ); f.vehicle.vLaengs *= 0.55; f.vehicle._kRakete = 0; k.wheelieT = 0; k.taste = {}; melden(sp, i, text, 1300);
  }

  // ---------- Punkte: Abwechslung lohnt sich ----------
  function wiederFuer(sp, i) {
    return function (art) {
      const k = sp._krass && sp._krass.fz[i], f = sp.fahrzeuge[i]; if (!k || !(LUFT[art] || art === 'wheelie' || art === 'stoppie' || art === 'burnout')) return 1;
      const n = k.letzteArten.filter((a) => a === art).length; k.letzteArten.push(art); if (k.letzteArten.length > 5) k.letzteArten.shift();
      let w = WIEDER[Math.min(n, WIEDER.length - 1)]; if (LUFT[art]) { flugZaehlen(k, f); k.tricks++; if (k.eigen === f.flug.fluege) w *= EIGEN; } else if (FREI[art] && k.mGesamt > 0) { const a = k.mZone / k.mGesamt; w *= a + (1 - a) * FREI[art]; } return w;
    };
  }
  function flugZaehlen(k, f) { if (k.flugNr !== f.flug.fluege) { k.flugNr = f.flug.fluege; k.tricks = 0; k.zuSpaet = k.perTaste = false; } }

  // Wheelie und Stoppie überall: moto/stunts.js rechnet sie nur in den Zonen, also bekommt es beim Halten der Taste die passende Zone
  const stuntSchritt = St.schritt;
  St.schritt = function (z, e) {
    const k = z.tasten; if (!k) return stuntSchritt.apply(this, arguments);
    e.g = k.g; const frei = !e.luft && !e.rampe && !e.sturz && k.boden !== false, weg = e.weg || 0; k.inZone = false;
    if (frei && k.taste.wheelie) { k.inZone = e.zone === 'wheelie'; e.zone = 'wheelie'; e.halten = true; } else if (frei && k.taste.stoppie) { k.inZone = e.zone === 'stoppie'; e.zone = 'stoppie'; e.bremse = true; }
    else if (z.wheelie.aktiv || z.stoppie.aktiv) k.inZone = !!e.zone;
    // Meter in der Zone zählen voll, davor und dahinter weniger (FREI); gewertet wird beim Loslassen
    if (!z.wheelie.aktiv && !z.stoppie.aktiv) k.mGesamt = k.mZone = 0; if (k.inZone || k.taste.wheelie || k.taste.stoppie) { k.mGesamt += weg; if (k.inZone) k.mZone += weg; }
    return stuntSchritt.apply(this, arguments);
  };
  // Stoppie bremst dosiert, Burnout im Stand hält das Motorrad fest
  const steuerung = R.Input.prototype.steuerung;
  R.Input.prototype.steuerung = function (nr) {
    const s = steuerung.apply(this, arguments), sp = R.spiel; if (!X.aktiv(sp)) return s; const i = sp.fahrzeuge.findIndex((f) => f.istSpieler && f.spielerNr === nr), k = i >= 0 && sp._krass.fz[i]; if (!k || !amBoden(sp.fahrzeuge[i])) return s;
    const v = sp.fahrzeuge[i].vehicle.vLaengs;
    if (k.taste.stoppie) return { gas: 0, bremse: v > 1.5 ? 0.45 : 0, lenkung: s.lenkung };
    if (k.taste.burnout && v < 5) return { gas: 0, bremse: v > 0.5 ? 0.5 : 0, lenkung: s.lenkung };
    return s;
  };

  // ---------- Turbo nach sauberer Landung ----------
  const schritt = R.Vehicle.prototype.schritt;
  R.Vehicle.prototype.schritt = function () {
    if (!(this._kRakete > 0)) return schritt.apply(this, arguments);
    const d = this.daten, a = d.vMax, b = d.beschleunigung, q = X.schub(this); d.vMax = a * (1 + (W.raketeV - 1) * q); d.beschleunigung = b * (1 + (W.raketeB - 1) * q);
    try { return schritt.apply(this, arguments); } finally { d.vMax = a; d.beschleunigung = b; }
  };
  const flugEreignis = P._flugEreignis;
  P._flugEreignis = function (i, e) { const k = this._krass && this._krass.fz[i]; if (k && (e === 'landung' || e === 'landungSchraeg')) k.landung = e; return flugEreignis.apply(this, arguments); };
  function landen(sp, i, k, f) {
    const e = k.landung; k.landung = null; k.naechster = null; flugZaehlen(k, f); const spaet = k.zuSpaet, n = k.tricks, selbst = k.perTaste; k.zuSpaet = k.perTaste = false; k.tricks = 0; if (stuerzt(f)) return;
    if (spaet) stuerzen(sp, i, '🤕 Zu spät gedrückt!'); else if (n && selbst && e === 'landungSchraeg') stuerzen(sp, i, '🤕 Schief gelandet!');
    else if (n && e !== 'landungSchraeg') { X.rakete(f.vehicle, TURBO.zeit + TURBO.jeTrick * Math.min(3, n), TURBO.schub); k.benutzt = true; if (X.effekt) X.effekt(sp, 'turbo', i); }
  }

  // ---------- Die acht Tasten ----------
  const trickTaste = (art) => (sp, i, k) => {
    const f = sp.fahrzeuge[i]; if (f.flug.aktiv) return trickStarten(sp, i, art);
    if (f.flug.rampe) { k.warte = { art, t: 3 }; return true; }      // auf der Schanze gedrückt: gleich nach dem Absprung
    const c = zeiten(art); if (!abspringen(sp, i, c.dauer + RESERVE + 0.2, c.min + RESERVE + 0.2)) return false; k.warte = { art, t: 1 }; return true;
  };
  const tun = {
    sprung(sp, i) { return !sp.fahrzeuge[i].flug.aktiv && abspringen(sp, i, 2 * HUPF / 9.81, 0.7); },
    drehung: trickTaste('drehung'), backflip: trickTaste('backflip'), superman: trickTaste('superman'), handstand: trickTaste('handstand'),
    wheelie(sp, i) { const f = sp.fahrzeuge[i]; if (!amBoden(f)) return false; if (f.vehicle.vLaengs < R.config.motoStunts.zonen.minTempo) melden(sp, i, '▶️ Erst schneller fahren!', 900); return true; },
    stoppie(sp, i) { const f = sp.fahrzeuge[i]; if (!amBoden(f)) return false; if (f.vehicle.vLaengs < R.config.motoStunts.zonen.stoppieMinTempo) melden(sp, i, '▶️ Erst schneller fahren!', 900); return true; },
    burnout: (sp, i) => amBoden(sp.fahrzeuge[i]),
  };

  function burnoutRechnen(sp, i, k, f, z, dt) {
    const v = f.vehicle, an = !!k.taste.burnout && amBoden(f) && !k.taste.wheelie && !k.taste.stoppie, l = v.lenkung || 0; if (Math.abs(l) > 0.15) k.driftSeite = l > 0 ? -1 : 1;
    v._kBurnout = an; k.gier = (k.gier || 0) + ((an ? (k.driftSeite || 1) * BURNOUT.gier * (v.vLaengs < 5 ? 0.35 : 1) : 0) - (k.gier || 0)) * (1 - Math.exp(-dt / 0.16));
    if (an) { k.burnT = (k.burnT || 0) + dt; if (v.vLaengs < 5) v.heading -= l * 2.4 * dt; else { v.heading -= l * 0.55 * dt; if (v.vLaengs > v.daten.vMax * 0.45) v.vLaengs -= 6 * dt; } if (v.vLaengs >= 5) k.driftT = (k.driftT || 0) + dt; }
    else if (k.burnT > 0) { const t = k.burnT; if (t >= BURNOUT.min && !stuerzt(f) && !f.flug.aktiv) St.vergeben(z, 'burnout', (k.driftT || 0) > t / 2 ? 'Drift!' : 'Burnout!', Math.round(Math.min(BURNOUT.max, t) * BURNOUT.punkte), sp.stunt.zeit); k.burnT = k.driftT = 0; }
    if (Math.abs(k.gier) > 0.003 && !(sp._t3 && sp._t3.fz[i] && sp._t3.fz[i].trick)) z.pose.gier += k.gier;
  }
  function wheelieRechnen(sp, i, k, z, dt) {
    if (!(z.wheelie.aktiv && k.taste.wheelie && !k.inZone) || quad(sp.fahrzeuge[i])) { k.wheelieT = 0; return; }
    const alt = k.wheelieT || 0, t = (k.wheelieT = alt + dt); if (alt < WARNT && t >= WARNT) melden(sp, i, '⚠️ Loslassen! Du kippst gleich', 1200);
    z.pose.nick += Math.max(0, t - 1.5) * 0.11 + (t > WARNT ? 0.05 * Math.sin(t * 22) : 0); if (t >= KIPPT) stuerzen(sp, i, '🤕 Zu lange! Umgekippt');
  }

  X.spiel = {
    tun, melden, WIEDER, KIPPT, PAUSE, abspringen,
    moeglich(sp) {
      if (sp._s4Modus && sp._s4Modus.art === 'kurz') return false;      // Kurz-Level: Sterne nach Zeit
      return !!(sp.stunt && sp.stunt.fz);
    },
    bereit(sp) { sp.stunt.fz.forEach((z, i) => { const k = sp._krass.fz[i]; Object.assign(k, { letzteArten: [], tricks: 0, pauseSprung: 0, flugNr: -1, eigen: -1, g: gStrecke(sp.strecke) }); if (z && sp.fahrzeuge[i].istSpieler) { z.tasten = k; z.wieder = wiederFuer(sp, i); } sp.fahrzeuge[i].vehicle._kBurnout = false; }); },
    darf(sp, i) { const f = sp.fahrzeuge[i], t = sp.rennen.teilnehmer[i]; return !!f.flug && !f.ausgeschieden && !(t && t.imZiel) && !stuerzt(f); },
    inLuft: (sp, i) => !!(sp.fahrzeuge[i].flug && sp.fahrzeuge[i].flug.aktiv),
    zuLangsam: (sp, i) => sp.fahrzeuge[i].vehicle.vLaengs < 3,
    /** Lohnt sich das Vormerken? Nicht während der Pause zwischen zwei eigenen Sprüngen. */
    keinPlatz: (sp, i) => !(sp._krass.fz[i].pauseSprung > 0),
    gesperrt: (sp, k, id, f) => (f.flug.aktiv && sonderflug(f.flug) && (id === 'sprung' || !!NAME[id])) || k.pauseSprung > 0 && !f.flug.aktiv && !f.flug.rampe && (id === 'sprung' || !!NAME[id]),
    vor(sp, Q, dt) {
      sp.fahrzeuge.forEach((f, i) => {
        const k = Q.fz[i]; if (!f.istSpieler || !k || !f.flug || f.ausgeschieden) return; k.pauseSprung = Math.max(0, k.pauseSprung - dt); if (f.flug.aktiv) flugZaehlen(k, f); k.boden = f.flug.aktiv || amBoden(f);
        if (k.warte) { k.warte.t -= dt; if (k.warte.t <= 0) k.warte = null; else if (f.flug.aktiv && f.flug.t >= 0.12) { trickStarten(sp, i, k.warte.art, true); k.warte = null; } }
        if (k.naechster && f.flug.aktiv && !laeuft(sp, i)) { const a = k.naechster; k.naechster = null; trickStarten(sp, i, a, true); }
      });
      return null;
    },
    nach(sp, Q, dt) {
      const g = sp.spass && sp.spass.geist;
      sp.fahrzeuge.forEach((f, i) => {
        const k = Q.fz[i], z = sp.stunt && sp.stunt.fz[i]; if (!f.istSpieler || !k || !z || !f.flug || f.ausgeschieden) return;
        if (k.landung) landen(sp, i, k, f); wheelieRechnen(sp, i, k, z, dt); burnoutRechnen(sp, i, k, f, z, dt);
        if (g && g.i === i && k.runde !== g.runden) { k.runde = g.runden; k.benutzt = f.vehicle._kRakete > 0 || f.flug.aktiv || Object.keys(k.taste).some((t) => k.taste[t]); }      // neue Runde: wieder sauber
      });
    },
  };

  // Eigene Sprünge nicht in Zeitlupe: Sonst bremst jeder Tastendruck das Spiel, zu zweit auch das des anderen. Große Schanzensprünge behalten sie.
  const gross = P.spassGrosserSprung;
  if (gross) P.spassGrosserSprung = function (i) { const f = this.fahrzeuge[i]; return f && f.flug && f.flug.krass ? undefined : gross.apply(this, arguments); };
  const G = R.SpassGeist, besser = G && G.besser;
  if (besser) G.besser = function () { const sp = R.spiel, g = sp && sp.spass && sp.spass.geist, k = g && sp._krass && sp._krass.fz[g.i]; return k && k.benutzt ? false : besser.apply(this, arguments); };
})();
