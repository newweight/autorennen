// ============================================================
// Jonas LKW-Rennen – Zustand und Werkstatt-LKW (23.12.2026). Rechenteil für Browser UND Server (Bild: werkstattBild.js). Läuft nach lkwKern.js, VOR main.js; L.werkstattStart() nach ladung.js.
//   Zustand je LKW: vehicle.lkw.heil 1..0 (1 = heil). Unfälle, Schlaglöcher, Steinschlag, Zug und glühende Bremsen machen ihn schlechter; unter 60 % wird er langsamer
//   (nie unter 72 % Tempo), er bleibt aber nie liegen. Bei 0 % kommt die Werkstatt von selbst.
//   Reparatur: vehicle.lkw.rep = Sekunden seit dem Ruf (−1 = keine). Der LKW bremst selbst bis zum Stand, das Team arbeitet, danach geht es weiter. Solange er repariert wird, stößt ihn niemand an.
//   Alles hängt nur von heil/rep ab und läuft in Kern.schritt mit → die Online-Vorhersage rechnet dasselbe wie der Server.
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R || !R.LKW || !R.LKW.Kern) return; const L = R.LKW, K = L.Kern, klemm = (x, a, b) => Math.max(a, Math.min(b, x));
  const W = { anfahrt: 3, jeSek: 0.14, abHier: 0.6, tempo: 0.72, zug: 0.8, ruf: 0.97, ki: 0.32, stossAb: 3.5, stoss: 0.014, stossMax: 0.18, bandeAb: 5, bande: 0.009, glut: 0.022 };
  const S = (L.Werkstatt = { W });
  /** Restleistung 1..0 → Faktor für das Höchsttempo. */
  S.faktor = (h) => (h >= W.abHier ? 1 : W.tempo + (1 - W.tempo) * h / W.abHier);
  S.rufen = (k) => { if (k.rep >= 0 || k.heil >= W.ruf) return false; k.rep = 0; k.arbeit = false; return true; };
  S.absagen = (k) => { if (k.rep < 0) return false; k.rep = -1; k.arbeit = false; return true; };
  S.umschalten = (k) => (k.rep >= 0 ? (S.absagen(k), -1) : S.rufen(k) ? 1 : 0);
  /** Schaden nehmen; liefert den wirklichen Verlust. Während der Reparatur passiert nichts. */
  S.schaden = (k, n) => { if (k.rep >= 0 || !(n > 0)) return 0; const a = k.heil; k.heil = Math.max(0, a - n); return a - k.heil; };
  /** Gesamtwertung: Zeit, Zustand und Ladung zählen gleich viel (je 0–100). Zeit: der Schnellste 100, jede Sekunde dahinter −3. l: [{ zeit, heil 0..1, n 0..10, … }] → sortiert, mit pz, ph, pl, ges. */
  S.WERT = { jeSekunde: 3 };
  S.wertung = (l) => { const best = Math.min(...l.map((q) => q.zeit)); l.forEach((q) => { q.pz = Math.round(Math.max(0, 100 - S.WERT.jeSekunde * (q.zeit - best))); q.ph = Math.round(q.heil * 100); q.pl = Math.round(q.n * 10); q.ges = Math.round((q.pz + q.ph + q.pl) / 3); q.sum = q.pz + q.ph + q.pl; }); return l.sort((a, b) => b.sum - a.sum || a.zeit - b.zeit); };
  /** Wertung des laufenden Rennens; wer noch fährt, bekommt seine hochgerechnete Zielzeit. Ordnet rangliste und zielPlatz nach dem Gesamtindex. */
  S.werten = (sp) => {
    const r = sp.rennen, Lg = sp.strecke.spline.laenge * r.runden; if (r._lkwListe) return r._lkwListe;
    const l = S.wertung(r.rangliste.map((t, i) => { const k = sp.fahrzeuge[t.nr].vehicle.lkw || {}, weg = Math.max(50, t.fortschritt); return { t, nr: t.nr, name: t.name, da: i + 1, ziel: t.imZiel, zeit: t.imZiel ? t.zielZeit : Math.max(r.zeit, r.zeit * Lg / weg), heil: k.heil === undefined ? 1 : k.heil, n: k.fr ? k.fr.n : 0 }; }));
    l.forEach((q, i) => { q.platz = i + 1; q.t.platz = i + 1; if (q.t.imZiel) q.t.zielPlatz = i + 1; }); r.rangliste = l.map((q) => q.t); r._lkwListe = l; return l;
  };
  const neu = K.neu; K.neu = () => Object.assign(neu(), { heil: 1, rep: -1, arbeit: false });
  /** Vor dem Fahrschritt: liefert die Steuerung (beim Reparieren: anhalten) und dreht am Tempo. */
  const schritt = K.schritt; K.schritt = function (v, dt, s, hilfe, umwelt, fahren, wasser) {
    const k = v.lkw, vMax = v.daten.vMax; if (k.heil === undefined) return schritt(v, dt, s, hilfe, umwelt, fahren, wasser);
    let e = s, u = umwelt; const f = S.faktor(k.heil);
    if (k.rep >= 0) { k.rep += dt; const t = Math.abs(v.vLaengs); if (t < 1 || v.vLaengs < 0) { v.vLaengs = 0; v.vQuer = 0; if (k.rep >= W.anfahrt) { k.arbeit = true; k.heil = Math.min(1, k.heil + W.jeSek * dt); if (k.heil >= 1) { k.rep = -1; k.arbeit = false; k.fertig = true; } } if (k.rep >= 0) return undefined; } else e = { gas: 0, bremse: 0.85, lenkung: ((s && s.lenkung) || 0) * klemm(t / 6, 0, 1) }; }
    else if (f < 1) u = Object.assign({}, umwelt || {}, { zugFaktor: ((umwelt && umwelt.zugFaktor) || 1) * (W.zug + (1 - W.zug) * (f - W.tempo) / (1 - W.tempo)) });
    if (f < 1) v.daten.vMax = vMax * f; const r = schritt(v, dt, e, hilfe, u, fahren, wasser); v.daten.vMax = vMax; return r;
  };

  L.werkstattStart = function () {
    const P = R.Spiel.prototype, KO = R.Kollisionen; if (P._werkstatt) return; P._werkstatt = true;
    const inRep = (f) => { const k = f && f.vehicle && f.vehicle.lkw; return !!k && (k.rep >= 0 || k.geist > 0); };
    // wer repariert wird, ist für die anderen LKW durchlässig (sonst gäbe es Auffahrunfälle mit dem Team)
    const aa = KO.autoAuto; KO.autoAuto = function (l, o) { if (!l.some(inRep)) return aa.apply(this, arguments); const p = o && o.paarNur; return aa.call(this, l, Object.assign({}, o, { paarNur: (a, b) => !inRep(a) && !inRep(b) && (!p || p(a, b)) })); };
    const ich = (sp, i) => (L.ich ? L.ich(sp, i) : i < sp.kameras.length), TEXT = [[0.6, '🔧 LKW beschädigt! Werkstatt rufen?', 2000], [0.3, '🔧 Fast kaputt! Ruf die Werkstatt!', 2400]];
    /** Schaden an Wagen i (auch von ladung.js gerufen: Schlagloch, Steinschlag, Zug). */
    S.treffer = function (sp, i, n) { const f = sp.fahrzeuge[i], k = f && f.vehicle.lkw; if (!k || f.ausgeschieden) return; const t = sp.rennen && sp.rennen.teilnehmer && sp.rennen.teilnehmer[i]; if (t && t.imZiel) return; const a = k.heil; if (!S.schaden(k, n)) return; if (ich(sp, i)) TEXT.forEach((q) => { if (a > q[0] && k.heil <= q[0]) sp._meldung(i, q[1], q[2]); }); if (k.heil <= 0 && S.rufen(k) && ich(sp, i)) sp._meldung(i, '🚨 Die Werkstatt kommt!', 2000); };
    S.ruf = function (sp, i) { const f = sp.fahrzeuge[i], k = f && f.vehicle.lkw, t = sp.rennen && sp.rennen.teilnehmer && sp.rennen.teilnehmer[i]; if (!k || f.ausgeschieden || !(sp.rennen && sp.rennen.gasErlaubt) || (t && t.imZiel)) return 0; const r = S.umschalten(k); if (ich(sp, i)) sp._meldung(i, r > 0 ? '🔧 Werkstatt kommt – anhalten!' : r < 0 ? '👋 Weiter mit ' + Math.round(k.heil * 100) + ' %' : '👍 Dein LKW ist heil!', 1400); return r; };
    const zu = P.zuruecksetzen; P.zuruecksetzen = function (i) { const r = zu.apply(this, arguments), k = this.fahrzeuge[i] && this.fahrzeuge[i].vehicle.lkw; if (k && k.rep >= 0) S.absagen(k); return r; };
    const ps = P.physikSchritt; P.physikSchritt = function (dt) {
      const r = ps.apply(this, arguments); if (this.zustand !== 'rennen' || !this.strecke || !(this.rennen && this.rennen.gasErlaubt)) return r; const st = {}, auf = (n, s) => { st[n] = Math.max(st[n] || 0, s); };
      (this.stoesse || []).forEach((q) => { auf(q.a, q.staerke); auf(q.b, q.staerke); }); (this.pflanzenStoesse || []).concat(this.hindernisStoesse || []).forEach((q) => { if (q.typ !== 'busch' && q.typ !== 'pylone') auf(q.nr, q.staerke); });
      this.fahrzeuge.forEach((f, i) => { const v = f.vehicle, k = v.lkw; if (!k || k.heil === undefined || f.ausgeschieden) return; const t = this.rennen.teilnehmer && this.rennen.teilnehmer[i], ziel = t && t.imZiel; if (ziel && k.rep >= 0) S.absagen(k);
        k.pause = Math.max(0, (k.pause || 0) - dt);
        // nach der Reparatur bleibt er durchlässig, bis kein anderer LKW mehr in ihm steckt (sonst Stoß → Schaden → nächste Reparatur → …)
        if (k.rep >= 0) k.geist = 0.5; else if (k.geist > 0 && !this.fahrzeuge.some((g) => g !== f && !g.ausgeschieden && Math.hypot(g.vehicle.x - v.x, g.vehicle.z - v.z) < (v.daten.laenge + g.vehicle.daten.laenge) / 2 + 0.8)) k.geist -= dt;
        if (!k.pause && !ziel && !(k.geist > 0)) { const b = (this._bandeSt && this._bandeSt[i]) || 0, n = Math.max(st[i] > W.stossAb ? Math.min(W.stossMax, (st[i] - W.stossAb + 1) * W.stoss) : 0, b > W.bandeAb ? Math.min(W.stossMax, (b - W.bandeAb + 1) * W.bande) : 0); if (n > 0) { k.pause = 0.6; S.treffer(this, i, n); } }
        if (k.hitze > 0.92) S.treffer(this, i, W.glut * dt);
        // Computer-LKW rufen die Werkstatt selbst, auf gerader Strecke und nicht am Bahnübergang
        if ((!f.istSpieler || f.autopilot) && k.heil < W.ki && k.rep < 0 && !ziel && Math.abs(k.kipp) < 0.4) { const B = L.fracht && L.fracht.welt && L.fracht.welt() && L.fracht.welt().bahn; if (!B || !f.nah || Math.abs(this.strecke.spline.differenzS(B.s, f.nah.s)) > 70) S.rufen(k); }
        if (k.fertig) { k.fertig = false; k.hitze = Math.min(k.hitze, 0.15); k.wasser = 1; if (ich(this, i)) this._meldung(i, '✅ Repariert! Gute Fahrt!', 1500); } });
      return r;
    };
  };
})();
