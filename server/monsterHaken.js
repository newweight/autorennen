// Monster-Kontext des Servers: das, was im Browser src/monster/monsterStart.js an der Physik verdrahtet (ohne Bild und Ton). Läuft nach main.js.
(function () {
  const R = window.Rennspiel, M = R.Monster, A = M.arena, GS = M.gefahrSchritt, P = R.Spiel.prototype;
  const bande = R.Kollisionen.bande; R.Kollisionen.bande = function (v, st) { return st && st.id === A.id ? 0 : bande.apply(this, arguments); };
  P.itemEinsetzen = function () { /* Leertaste ohne Wirkung */ }; P._feststeckenPruefen = function (f) { f.stehZeit = 0; f.resetHinweis = false; f.falschHerum = false; f.falschZeit = 0; };
  const absetzen = function (i) { const f = this.fahrzeuge[i], w = this.monsterShow, k = w && w.trucks[i]; if (!f || !k || k.sturz || k.ko || k.raus) return; GS.absetzen(w, k, f.vehicle); f.vehicle.y = k.y; f.netReset = (f.netReset || 0) + 1; };
  P.zuruecksetzen = absetzen; P.spielerZuruecksetzen = function (nr) { absetzen.call(this, this.fahrzeuge.findIndex((f) => f.istSpieler && f.spielerNr === nr)); };
  const schritt = P.physikSchritt; P.physikSchritt = function (dt) { const r = showSchritt.apply(this, arguments), w = this.monsterShow, S = this._waff; if (w && S && !w.vorbei && this.rennen && this.rennen.gasErlaubt) M.waffen.schritt(this, S, w, dt); return r; };      // Waffen nach dem Schritt der Show
  const showSchritt = function (dt) {
    const w = this.monsterShow; if (!w) return schritt.apply(this, arguments); w.trucks.forEach((k, i) => { this.fahrzeuge[i].vehicle.imFlug = (k.luft && k.y > 2.4) || !!k.sturz; }); schritt.apply(this, arguments);
    GS.alle(w, this.fahrzeuge, !!(this.rennen && this.rennen.gasErlaubt), dt, (i, k) => { const nr = this.fahrzeuge[i].spielerNr, t = nr >= 0 && this.monsterTrick[nr]; if (!t) return null; const s = this.monsterRoh(nr); if (k.luft || k.y < 0.05) this.monsterTrick[nr] = false; return { trick: true, hoch: s.gas > 0.3, links: s.lenkung < -0.3, rechts: s.lenkung > 0.3 }; }, (i, k, f) => { f.netReset = (f.netReset || 0) + 1; });
  };
})();
