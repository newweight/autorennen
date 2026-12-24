// ============================================================
// Defekte mit Witz (24.12.2026, Autorennen offline, nur mit „Schaden: An“). Zusatz auf physics/schaden.js – das Schadensystem selbst bleibt unverändert.
//   Je Schadens-Stufe (80 · 60 · 40 · 20 %) geht EIN Teil kaputt. Jedes merkt man beim Fahren ein bisschen, keines macht das Auto unfahrbar:
//     reifen eiert (zieht sacht hin und her) · auspuff knattert (Fehlzündungen) · motor hustet (kurz weniger Gas) · hupe klemmt (hupt von selbst) ·
//     bremse quietscht (bremst 20 % schwächer) · radio spielt nur noch Blasmusik · stossstange schleift (Funken)
//   Reparatur (Werkstatt an der Strecke, Abschleppdienst, zweiter Schild) nimmt sie der Reihe nach wieder weg. Opa Schraube und Schorsch vom Abschleppdienst haben immer einen Spruch.
//   Nur Fahrzeuge von Menschen. Zustand: f.defekte = [ids]. Anzeige: kleine Bilder neben dem Herz-Balken, mit Erklärung bei Maus/Finger (ui/hinweise.js).
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R || !R.Spiel && !R.Vehicle || window.MOTORRAD || window.LKW || window.MONSTER) return;
  const D = (R.Defekte = { an: true });
  D.ARTEN = {
    reifen: ['🛞', 'Der Reifen eiert', 'Das Auto zieht ein wenig hin und her. Lenk ruhig dagegen.'],
    auspuff: ['💨', 'Der Auspuff knattert', 'Laut, aber harmlos. Die Zuschauer finden es toll.'],
    motor: ['🤧', 'Der Motor hustet', 'Ab und zu verschluckt er sich und zieht kurz nicht.'],
    hupe: ['📯', 'Die Hupe klemmt', 'Sie hupt, wann sie will. Alle gucken.'],
    bremse: ['🐭', 'Die Bremse quietscht', 'Sie bremst etwas schwächer. Brems früher!'],
    radio: ['📻', 'Das Radio spinnt', 'Es spielt nur noch Blasmusik.'],
    stossstange: ['✨', 'Die Stoßstange schleift', 'Sieht aus wie eine Wunderkerze. Macht dich ein bisschen langsamer.'],
  };
  const KAPUTT = { reifen: ['🛞 Eierreifen! Dein Auto tanzt.', '🛞 Der Reifen eiert – Schunkeln erlaubt!'], auspuff: ['💨 Pott, pott, PENG! Der Auspuff knattert.', '💨 Auspuff kaputt: jetzt hört dich auch Oma.'], motor: ['🤧 Hatschi! Der Motor hat Schnupfen.', '🤧 Der Motor hustet. Hustenbonbon?'],
    hupe: ['📯 Mööp! Die Hupe klemmt.', '📯 Die Hupe hat gute Laune – mööp!'], bremse: ['🐭 Quiiietsch! Wohnt da eine Maus in der Bremse?', '🐭 Die Bremse quietscht. Früher bremsen!'], radio: ['📻 Oh nein – nur noch Blasmusik!', '📻 Das Radio spinnt: Humtata!'], stossstange: ['✨ Die Stoßstange schleift. Hübsche Funken!', '✨ Klirr! Da hängt was hinten runter.'] };
  const HEIL = { reifen: '🛞 Reifen rund wie ein Donut!', auspuff: '💨 Auspuff flüstert wieder.', motor: '🤧 Motor hat ausgeschnupft.', hupe: '📯 Hupe hält den Mund.', bremse: '🐭 Die Maus ist ausgezogen!', radio: '📻 Endlich Ruhe!', stossstange: '✨ Stoßstange sitzt wieder.' };
  const OPA = ['🔧 Opa Schraube: „Das haben wir gleich!“', '🔧 Opa Schraube: „Wer hat denn DA geparkt?“', '🔧 Opa Schraube: „Einmal streicheln, läuft wieder.“', '🔧 Opa Schraube: „Ich brauch Kaffee. Und Kaugummi.“', '🔧 Opa Schraube: „Früher waren die Bäume weicher!“', '🔧 Opa Schraube: „Hammer, bitte. Den großen!“'];
  const FERTIG = ['💯 Wie neu! Fast wie neu. Na ja: fährt!', '💯 Opa Schraube: „Und heil lassen!“', '💯 Blitzblank! Los, ab auf die Straße!'];
  const SCHORSCH = ['🚛 Schorsch: „Na, wieder den Baum geküsst?“', '🚛 Schorsch: „Einsteigen, bitte. Kostet ein Lächeln.“', '🚛 Schorsch: „Ich war grad beim Mittagessen!“', '🚛 Schorsch: „Du schon wieder? Schön dich zu sehen!“'];
  const merk = {}, zieh = (k, l) => { let i = Math.random() * l.length | 0; if (l.length > 1 && i === merk[k]) i = (i + 1) % l.length; merk[k] = i; return l[i]; };      // nie zweimal hintereinander derselbe Spruch
  const klang = (n, o) => { try { return !!(R.Klang && R.Klang.spiel(n, o)); } catch (e) { return false; } };
  const wer = (sp, i) => { const f = sp.fahrzeuge[i]; return f && f.istSpieler && !f.autopilot ? f : null; };
  const soll = (p) => (p >= 80 ? 0 : p >= 60 ? 1 : p >= 40 ? 2 : p >= 20 ? 3 : 4);

  /** Teile an den Zustand angleichen: kaputt (still = ohne Spruch) oder wieder heil. */
  D.abgleichen = function (sp, i, prozent) {
    const f = sp.fahrzeuge[i]; if (!f || !f.istSpieler) return; const l = f.defekte || (f.defekte = []), n = D.an ? soll(prozent) : 0; f.vehicle._defekte = l;
    while (l.length < n) { const frei = Object.keys(D.ARTEN).filter((k) => l.indexOf(k) < 0 && k !== f._defektZuletzt), k = frei[Math.random() * frei.length | 0]; l.push(k); f._defektZuletzt = k; f._defektUhr = 0.4; if (!f.autopilot && prozent > 0) sp._meldung(i, zieh('k' + k, KAPUTT[k]), 2600); }
    let heil = null; while (l.length > n) heil = l.shift(); if (heil && !f.autopilot) sp._meldung(i, HEIL[heil], 1500);
  };

  // Ereignisse des Schadensystems (Aufruf vor/nach der bisherigen Behandlung – die bleibt, wie sie ist)
  const SP = R.Spiel && R.Spiel.prototype; if (!SP || !SP._schadenEreignis) return;
  const ereignis = SP._schadenEreignis;
  SP._schadenEreignis = function (e) {
    const r = ereignis.apply(this, arguments), f = this.fahrzeuge[e.i]; if (!f || !f.istSpieler) return r; const z = this.schaden && this.schaden.zustand ? this.schaden.zustand(e.i) : null, p = e.prozent !== undefined ? e.prozent : z ? z.prozent : 100;
    if (e.art === 'liegengeblieben') { klang('motoraus', { laut: 0.6 }); } else if (e.art === 'abschleppwagen') { if (wer(this, e.i)) this._meldung(e.i, zieh('s', SCHORSCH), 2600); }
    else if (e.art === 'reparatur') { if (p <= 10 && wer(this, e.i)) this._meldung(e.i, zieh('o', OPA), 2800); D.abgleichen(this, e.i, p); } else if (e.art === 'reparaturEnde') { if (e.grund === 'voll' && wer(this, e.i)) this._meldung(e.i, zieh('f', FERTIG), 1900); D.abgleichen(this, e.i, p); }
    else D.abgleichen(this, e.i, p);
    return r;
  };
  if (SP._werkstattEreignis) { const we = SP._werkstattEreignis; SP._werkstattEreignis = function (e) { const r = we.apply(this, arguments); if (wer(this, e.i)) { if (e.art === 'start') this._meldung(e.i, zieh('o', OPA), 2400); else if (e.art === 'voll') this._meldung(e.i, zieh('f', FERTIG), 1900); } return r; }; }

  // Wirkung beim Fahren: nur die Eingabe wird ein wenig verändert (Physik und Grenzen bleiben)
  const schritt = R.Vehicle.prototype.schritt; let uhr = 0;
  R.Vehicle.prototype.schritt = function (dt, s, h, u) {
    const l = this._defekte; if (!l || !l.length || !s || this.imFlug || this.imLooping) return schritt.apply(this, arguments);
    uhr = this._defT = (this._defT || 0) + dt; const v = Math.abs(this.vLaengs), g = Object.assign({}, s);
    if (l.indexOf('reifen') >= 0 && v > 6) g.lenkung = Math.max(-1, Math.min(1, (g.lenkung || 0) + 0.13 * Math.sin(uhr * 5.2) * Math.min(1, v / 25)));
    if (l.indexOf('motor') >= 0 && uhr % 5.5 < 0.38) g.gas = (g.gas || 0) * 0.15;
    if (l.indexOf('bremse') >= 0) g.bremse = (g.bremse || 0) * 0.8;
    if (l.indexOf('stossstange') >= 0) g.gas = (g.gas || 0) * 0.94;
    return schritt.call(this, dt, g, h, u);
  };

  // Töne, Funken, Bilder (je Bild)
  const HUMTATA = [[0, 0.5], [1, 0.75], [1.5, 0.75], [2, 0.6], [3, 0.8], [3.5, 0.8], [4, 0.5], [5, 0.75], [5.5, 1], [6, 0.9], [7, 0.75]];
  function radio() { HUMTATA.forEach(([t, r]) => klang(t % 1 || t % 2 ? 'hupeKurz' : 'troete', { laut: 0.16, rate: r * 1.5, ab: t * 0.24, lp: 1500 })); }
  const zufall = (a, b) => a + Math.random() * (b - a);
  function bild(sp, dt) {
    const anAn = sp.zustand === 'rennen' && !sp.pausiert && sp.schaden && sp.schaden.an;
    sp.fahrzeuge.forEach((f, i) => {
      if (!f.istSpieler) return; const l = f.defekte || [], hd = sp.huds && sp.huds[f.spielerNr], w = anAn ? l.join() : '';
      if (hd && hd.eGesund && hd._defekte !== w) { hd._defekte = w; let e = hd.eGesund.parentNode.querySelector('.hud-defekte'); if (!e) { e = document.createElement('div'); e.className = 'hud-defekte'; hd.eGesund.after(e); } e.innerHTML = w ? l.map((k) => `<span data-defekt="${k}">${D.ARTEN[k][0]}</span>`).join('') : ''; }
      if (!anAn || !l.length || f.autopilot || (sp.rennen && !sp.rennen.gasErlaubt)) return; const v = f.vehicle, tempo = Math.abs(v.vLaengs), ein = v.letzteSteuerung || {}, U = f._defU || (f._defU = {});
      const dran = (k, a, b) => { if (l.indexOf(k) < 0) return false; U[k] = U[k] === undefined ? zufall(0.5, 2) : U[k] - dt; if (U[k] > 0) return false; U[k] = zufall(a, b); return true; };
      if (dran('auspuff', 0.5, 2.6) && ein.gas > 0.2) { klang('knall0', { laut: zufall(0.18, 0.4), rate: zufall(0.8, 1.5) }); try { const E = D.effekte(); if (E) E.ausloesen(sp, 'puff', i, 0.6); } catch (e) { /* nur Optik */ } }
      if (dran('hupe', 7, 16)) { try { R.Klang && R.Klang.hupe('kurz', { laut: 0.6, rate: zufall(0.8, 1.15) }); if (Math.random() < 0.5) R.Klang && R.Klang.hupe('kurz', { laut: 0.6, rate: 0.8, ab: 0.3 }); } catch (e) { /* nur Ton */ } }
      if (dran('motor', 5, 9)) klang('blowoff', { laut: 0.35, rate: 0.7 });
      if (dran('radio', 9, 14)) radio();
      if (l.indexOf('bremse') >= 0 && ein.bremse > 0.4 && tempo > 7) { if ((U.q = (U.q || 0) - dt) <= 0) { U.q = 0.9; klang('stopp', { laut: 0.3, rate: 1.9 }); } }
      if (l.indexOf('stossstange') >= 0 && tempo > 8 && !v.imFlug && (U.f = (U.f || 0) - dt) <= 0) { U.f = 0.16; try { const E = D.effekte(); if (E) E.ausloesen(sp, 'funken', i, 3); } catch (e) { /* nur Optik */ } }
    });
  }
  D.effekte = () => { for (const k of ['Effekte', 'G4']) if (R[k] && R[k].ausloesen) return R[k]; for (const k in R) if (R[k] && R[k].Effekte && R[k].Effekte.ausloesen) return R[k].Effekte; return null; };
  if (R.dach && R.dach.frame) { const alt = R.dach.frame; R.dach.frame = function (sp, dt) { const r = alt.apply(this, arguments); if (sp && sp.fahrzeuge) try { bild(sp, dt || 0); } catch (e) { if (!D.fehler) { D.fehler = e; console.error('Defekte:', e); } } return r; }; }
  if (typeof document !== 'undefined') { const s = document.createElement('style'); s.textContent = '.hud-defekte{display:flex;gap:.25em;font-size:1.05em;line-height:1.15}.hud-defekte:empty{display:none}.hud-defekte span{animation:defektRein .5s}@keyframes defektRein{0%{transform:scale(2.4) rotate(-25deg)}60%{transform:scale(.8) rotate(12deg)}}'; document.head.appendChild(s); }
})();
