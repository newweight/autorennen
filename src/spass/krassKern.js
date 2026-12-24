// ============================================================
// Sondertasten 1–8 – gemeinsamer Kern: Monster Show „Krasse Tasten“ (monster/krassMonster.js) und Motorrad „Stunt-Tasten“ (moto/stuntTasten.js); Anzeige und Menü: krassUI.js. Nur offline.
//   allein       Tasten 1–8          zu zweit   links 1–5, rechts 6–0 (X.ZWEI)
//   Kraft 0–100  nur Monster: jede Funktion kostet; lädt von selbst, schneller durch Fliegen, Tricks und Sammeln/Plattfahren. Einstellung „Aus / An / Unendlich“.
//   Aufteilung   dieses Modul: Tabelle, Einstellung, Kraft, Tasten, Platzprüfung. Das Spiel-Modul meldet sich mit X.anmelden({ tun, darf, melden, … }) an und wirkt auf seine Physik.
//   Zustand      sp._krass = { mond, fz: [je Fahrzeug { kraft, sperre, … }] }, Wirkungen am Vehicle: v._kRakete, _kSchub, _kPups, _kFluegel (Restzeiten s), _kRiese, _kMond.
//   „Aus“ = sp._krass bleibt null, kein Eingriff.
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (!R || !R.Spiel || !(window.MOTORRAD === true || window.MONSTER === true)) return;
  const MONSTER = window.MONSTER === true, KEY = 'rennspiel.krass.' + (MONSTER ? 'monster' : 'motorrad'), P = R.Spiel.prototype;

  const ARTEN = MONSTER ? [
    { id: 'hupf', em: '🦘', name: 'Super-Hüpfer', preis: 15 },
    { id: 'trick', em: '🤸', name: 'Super-Trick', preis: 20 },
    { id: 'rakete', em: '🚀', name: 'Rakete', preis: 30 },
    { id: 'riese', em: '🦍', name: 'Riese', preis: 35 },
    { id: 'fluegel', em: '🪽', name: 'Flügel', preis: 25 },
    { id: 'magnet', em: '🧲', name: 'Schrott-Magnet', preis: 25 },
    { id: 'beben', em: '🌋', name: 'Erdbeben', preis: 40 },
    { id: 'zufall', em: '🎁', name: 'Überraschung', preis: 30 },
    { id: 'feuer', em: '🔥', name: 'Feuer spucken', preis: 25 },      // Waffen: monster/waffen.js
    { id: 'netz', em: '🕸️', name: 'Netz werfen', preis: 25 },
    { id: 'oel', em: '🛢️', name: 'Öl ablassen', preis: 20 },
  ] : [
    { id: 'sprung', em: '⤴️', name: 'Sprung', preis: 0 },
    { id: 'drehung', em: '🌀', name: 'Drehung', preis: 0 },
    { id: 'backflip', em: '🤸', name: 'Backflip', preis: 0 },
    { id: 'superman', em: '🦸', name: 'Superman', preis: 0 },
    { id: 'handstand', em: '🙃', name: 'Handstand', preis: 0 },
    { id: 'wheelie', em: '🏍️', name: 'Wheelie', preis: 0 },
    { id: 'stoppie', em: '🛑', name: 'Stoppie', preis: 0 },
    { id: 'burnout', em: '💨', name: 'Burnout', preis: 0 },
  ];
  // Springen braucht Platz bis zur Landung; diese Tasten werden vorgemerkt, wenn gerade keiner ist
  const SPRUNG = MONSTER ? ['hupf', 'trick', 'fluegel'] : ['sprung', 'drehung', 'backflip', 'superman', 'handstand'];
  const W = {
    start: 60, laden: 5, luft: 9,          // Kraft: am Start, je Sekunde, zusätzlich je Flugsekunde
    luftTrick: 8,                           // Preis eines weiteren Tricks in der Luft
    pause: MONSTER ? 0.35 : 0.12,                            // s zwischen zwei Auslösungen
    vormerken: MONSTER ? 12 : 4,                          // s: gedrückt, aber gerade kein Platz → springt von selbst, sobald es geht (Knopf leuchtet so lange)
    ausklingen: 0.9,                        // s: so lange lässt der Raketenschub am Ende sanft nach
    rakete: 2.5, raketeV: 1.45, raketeB: 2.6,   // Dauer s, Faktor Höchsttempo, Faktor Beschleunigung
    fluegel: 4, fluegelG: 0.3,              // Dauer s, Schwerkraft beim Segeln
    beben: 55,                              // Reichweite m
    mond: 10, mondG: 0.4, party: 8,
  };
  const X = (R.Krass = { ARTEN, W, MONSTER, KRAFT: MONSTER, WAHL: MONSTER ? ['aus', 'an', 'unendlich'] : ['aus', 'an'],
    ZWEI: MONSTER ? ['hupf', 'trick', 'rakete', 'riese', 'zufall', 'feuer', 'netz', 'oel'] : ['sprung', 'drehung', 'backflip', 'superman', 'wheelie'], spiel: null, effekt: null, anzeigeStart: null });
  X.art = (id) => ARTEN.find((a) => a.id === id);

  // ---------- Einstellung ----------
  X.wahl = 'an';
  try { const w = localStorage.getItem(KEY); if (X.WAHL.includes(w)) X.wahl = w; } catch (e) { /* ohne Speicher: An */ }
  X.setzen = (w) => { X.wahl = w; try { localStorage.setItem(KEY, w); } catch (e) { /* gilt bis zum Schließen */ } };
  X.aktiv = (sp) => !!(sp && sp._krass && sp.zustand === 'rennen');

  // ---------- Platz bis zur Landung (Rennstrecken) ----------
  /**
   * Kommt ab s auf den nächsten dist Metern nichts, was einen Flug stört?
   * hoehe 0 = winziger Hüpfer (nur Looping, Schanze, Kanone, Röhren und Schluchten zählen) · 1 = kleiner (dazu Kreuzung, Brücke, Tore) · 2 = hoher Sprung (dazu Tunnel).
   * Gabelungen stören nicht (abfrage() kennt den Ast), Geländer und Wände auch nicht (sie greifen nur am Anfang und nur am Rand).
   */
  X.raum = function (st, s, dist, hoehe) {
    const sp = st.spline, l = [], dazu = (a, b) => l.push([a, b]), x = st.spass || {}, z = x.zauber || {};
    (st.loopings || []).forEach((q) => dazu(q.s0 - 30, q.s1 + 4));
    (st.schanzen || []).forEach((q) => dazu(q.s - 12, q.s + (q.laenge || 10) + 4));
    (x.liste || []).forEach((q) => { if (q.art === 'kanone') dazu(q.s0 - 12, q.s0 + (q.laenge || 10) + 6); });
    (z.magnet || []).forEach((q) => dazu(q.s0 - 12, q.s1 + 4));
    (z.schluchten || []).forEach((q) => dazu(q.sT - 12, q.sL + 6));
    if (z.pipe) dazu(z.pipe.s0 - 6, z.pipe.s1 + 6);
    if (hoehe > 0) {
      (st.kreuzungen || []).forEach((k) => [k.a, k.b].forEach((b) => b && dazu(b.s0 - 6, b.s1 + 6)));
      (st.ueberfuehrungen || []).forEach((u) => { dazu(u.s0 - 6, u.s1 + 6); if (u.unten) dazu(u.unten.s0 - 10, u.unten.s1 + 10); });
      (x.tore || []).forEach((q) => dazu(q.sA - 6, q.sA + 6));
    }
    if (hoehe > 1) (st.tunnel || []).forEach((t) => dazu(t.s0 - 6, t.s1 + 4));
    return !l.some(([a, b]) => sp.differenzS(b, s) > -4 && sp.differenzS(a, s) < dist + 8);      // Ende noch nicht hinter uns und Anfang vor der Landung
  };

  // ---------- Kraft und Auslösen ----------
  const neu = () => ({ kraft: W.start, sperre: 0, folge: 0, vormerk: null, trickIn: 0, halten: false, taste: {}, magnet: 0, party: 0, kaenguru: 0, kWarte: 0, letzte: '', benutzt: false, ki: 14 + Math.random() * 22 });
  X.laden = (k, n) => { k.kraft = Math.min(100, k.kraft + n); };
  X.rakete = (v, s, q) => { v._kRakete = Math.max(v._kRakete || 0, s); v._kSchub = q || 1; };
  /** Schub jetzt, 0…1: am Ende sanft weniger, sonst würde das Tempo ruckartig gekappt. */
  X.schub = (v) => (v._kSchub || 1) * Math.min(1, v._kRakete / W.ausklingen);
  const effekt = (sp, art, i, x) => { if (X.effekt) try { X.effekt(sp, art, i, x); } catch (e) { console.error('Krasse Tasten (Effekt):', e); } };

  /** Sondertaste id für Fahrzeug i. Liefert true, wenn sie gewirkt hat – nur dann kostet sie Kraft. nochmal = Versuch einer vorgemerkten Taste (ohne Meldung). */
  X.tu = function (sp, i, id, nochmal) {
    const S = X.spiel; if (!S || !X.aktiv(sp) || sp.pausiert || !(sp.rennen && sp.rennen.gasErlaubt)) return false;
    const f = sp.fahrzeuge[i], k = sp._krass.fz[i], a = X.art(id); if (!f || !k || !a || k.sperre > 0 || !S.darf(sp, i)) return false;
    if (!nochmal) k.vormerk = null;
    const inLuft = S.inLuft(sp, i), luftTrick = id === 'trick' && inLuft, preis = X.wahl === 'unendlich' ? 0 : luftTrick ? W.luftTrick : a.preis;
    if (X.KRAFT && k.kraft < preis) { if (nochmal) { k.vormerk = null; return false; } S.melden(sp, i, '🔋 Kraft lädt noch …', 700); effekt(sp, 'leer', i); k.sperre = 0.2; return false; }
    if (!S.tun[id](sp, i, k)) {
      if (nochmal) return false;
      if (inLuft || !SPRUNG.includes(id) || (S.keinPlatz && !S.keinPlatz(sp, i))) { effekt(sp, 'nein', i, id); return false; }
      if (S.zuLangsam(sp, i)) S.melden(sp, i, '▶️ Erst losfahren!', 800); else { k.vormerk = { id, t: W.vormerken }; S.melden(sp, i, '⏳ Gleich!', 700); }
      return false;
    }
    k.vormerk = null; k.kraft -= preis; k.sperre = luftTrick ? 0.1 : W.pause; k.benutzt = true; effekt(sp, id, i, k.letzte); return true;
  };
  /** Zufällige Überraschung aus liste { name: fn }, nie zweimal dieselbe hintereinander. */
  X.ueberraschen = function (sp, i, k, liste) { const l = Object.keys(liste).filter((q) => q !== k.letzte), q = l[Math.floor(Math.random() * l.length)]; k.letzte = q; liste[q](sp, i, k); return true; };

  // ---------- Rennen ----------
  const starten = P.rennenStarten;
  P.rennenStarten = function () {
    this._krass = null; const r = starten.apply(this, arguments);
    try {
      if (X.spiel && X.wahl !== 'aus' && this.rennen && this.fahrzeuge && this.zustand === 'rennen' && !(!MONSTER && R.Profil && !R.Profil.erlaubt('tricks')) && X.spiel.moeglich(this)) {
        this._krass = { mond: 0, fz: this.fahrzeuge.map(neu) };
        this.fahrzeuge.forEach((f) => { const v = f.vehicle; v._kRakete = v._kPups = v._kFluegel = 0; v._kMond = v._kRiese = false; });
      }
      if (this._krass && X.spiel.bereit) X.spiel.bereit(this);
      if (X.anzeigeStart) X.anzeigeStart(this);
    } catch (e) { this._krass = null; console.error('Krasse Tasten (Start):', e); }
    return r;
  };
  const einmal = {}, fehler = (wo, e) => { if (!einmal[wo]) { einmal[wo] = 1; console.error('Krasse Tasten (' + wo + '):', e); } };
  const physik = P.physikSchritt;
  P.physikSchritt = function (dt) {
    const Q = this._krass; if (!Q || !X.spiel || this.zustand !== 'rennen' || this.pausiert) return physik.apply(this, arguments);
    let danach = null; const los = !!(this.rennen && this.rennen.gasErlaubt);
    try { uhren(this, Q, dt, los); danach = X.spiel.vor(this, Q, dt, los); } catch (e) { fehler('vorher', e); }
    try { return physik.apply(this, arguments); } finally {
      if (danach) danach();
      if (this._krass === Q) try { X.spiel.nach(this, Q, dt, los); } catch (e) { fehler('nachher', e); }
    }
  };
  function uhren(sp, Q, dt, los) {
    Q.mond = Math.max(0, Q.mond - dt);
    sp.fahrzeuge.forEach((f, i) => {
      const v = f.vehicle, k = Q.fz[i]; if (!k || v.verkehr) return;
      ['_kRakete', '_kPups', '_kFluegel'].forEach((n) => { if (v[n] > 0) v[n] = Math.max(0, v[n] - dt); });
      v._kMond = Q.mond > 0; k.party = Math.max(0, k.party - dt); k.magnet = Math.max(0, k.magnet - dt);
      if (!los) return;
      k.sperre = Math.max(0, k.sperre - dt);
      if (k.vormerk) {      // hebt das Fahrzeug anders ab (Schanze), wird aus Trick oder Flügel gleich einer in der Luft; ein Hüpfer hat sich dann erledigt
        const m = k.vormerk, luft = X.spiel.inLuft(sp, i); m.t -= dt;
        if (m.t <= 0) { k.vormerk = null; X.spiel.melden(sp, i, '✋ Hier geht es gerade nicht', 900); } else if (luft ? m.id === 'hupf' || m.id === 'sprung' : m.luft) k.vormerk = null; else { m.luft = luft; X.tu(sp, i, m.id, true); }
      }
      if (f.istSpieler && X.KRAFT) X.laden(k, (W.laden + (X.spiel.inLuft(sp, i) ? W.luft : 0)) * dt);
    });
  }

  // ---------- Tasten ----------
  const CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'];
  const links = () => (R.config.tasten.zweiLinks === 1 ? 1 : 0);
  /** Beschriftung der Taste n (0…) für Spieler nr. */
  const EXTRA = [[['KeyE', 'E'], ['KeyV', 'V'], ['KeyB', 'B']], [['Minus', 'ß'], ['Equal', '´'], ['Backspace', '⌫']]];      // zu zweit: Waffen links E V B, rechts ß ´ ⌫; allein 9 0 ß
  X.WAFFENTASTEN = EXTRA;
  X.beschriftung = (zwei, nr, n) => MONSTER && zwei && n >= 5 ? EXTRA[nr === links() ? 0 : 1][n - 5][1] : MONSTER && !zwei && n >= 9 ? ['0', 'ß'][n - 9] : String(zwei && nr !== links() ? (n + 6) % 10 : n + 1);
  /** Tastencode → [Fahrzeug-Index, Funktion] oder null. */
  X.taste = function (sp, code) {
    const wer = (nr) => sp.fahrzeuge.findIndex((f) => f.istSpieler && f.spielerNr === nr);
    if (MONSTER) { if (sp.kameras.length < 2) { if (code === 'Minus') return [wer(0), 'oel']; } else for (const s of [0, 1]) { const j = EXTRA[s].findIndex((q) => q[0] === code); if (j >= 0) return [wer(s ? 1 - links() : links()), X.ZWEI[5 + j]]; } }
    const n = CODES.indexOf(code.replace(/^Numpad(?=\d$)/, 'Digit')); if (n < 0) return null;
    if (sp.kameras.length < 2) return n < ARTEN.length ? [wer(0), ARTEN[n].id] : null;
    return n < 5 ? [wer(links()), X.ZWEI[n]] : [wer(1 - links()), X.ZWEI[n - 5]];
  };
  /** Taste gedrückt oder losgelassen merken: Monster hält den Super-Trick, Motorrad Wheelie, Stoppie und Burnout. */
  X.halten = (sp, i, id, an) => { const k = sp && sp._krass && sp._krass.fz[i]; if (!k) return; k.taste[id] = an; if (id === 'trick') k.halten = an; };
  window.addEventListener('keydown', (e) => {
    const sp = R.spiel; if (!X.aktiv(sp) || sp.pausiert || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = X.taste(sp, e.code); if (!t || t[0] < 0) return; e.preventDefault(); if (e.repeat) return;
    X.halten(sp, t[0], t[1], true); X.tu(sp, t[0], t[1]);
  });
  window.addEventListener('keyup', (e) => { const sp = R.spiel; if (!sp || !sp._krass) return; const t = X.taste(sp, e.code); if (t && t[0] >= 0) X.halten(sp, t[0], t[1], false); });
  window.addEventListener('blur', () => { const sp = R.spiel; if (sp && sp._krass) sp._krass.fz.forEach((k) => { k.halten = false; k.taste = {}; }); });
})();
