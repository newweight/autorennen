// ============================================================
// „Heute auf der Strecke“ (24.12.2026): Polizei, Krankenwagen, Abschleppwagen, Geisterfahrer und der Tier-Wandertag gibt es schon lange – aber alles stand auf „Aus“ und keiner hat es gesehen.
//   Jetzt würfelt das Spiel vor jedem Einzelrennen selbst: Lebendig (ab Werk) = ein Ereignis, Verrückt = drei auf einmal, Ruhig = wie früher nur, was im Menü an ist.
//   Klug gemischt: ein Kartenstapel – nichts kommt zweimal, bevor nicht alles dran war. Was im Menü schon an ist, bleibt an. Nicht im Pokal, K.-o., Kurz-Level, Verfolgungsjagd und online.
//   Technik: nur die Übergabe an streckeAufbauen wird ergänzt, die gespeicherten Einstellungen bleiben unberührt. Wahl in localStorage „jhsw_heute“.
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R || !R.Spiel || window.MONSTER) return;
  const WAHL = ['ruhig', 'lebendig', 'verrueckt'], TEXT = { ruhig: 'Ruhig', lebendig: 'Lebendig', verrueckt: 'Verrückt' }, H = (R.Heute = { WAHL });
  H.EREIGNISSE = {
    polizei: ['🚓', ['🚓 Wachtmeister Blitz ist heute unterwegs. Lass dich nicht schnappen!', '🚓 Wachtmeister Blitz hatte noch kein Frühstück. Vorsicht!']],
    krankenwagen: ['🚑', ['🚑 Dr. Pflaster hat es eilig: Sein Kakao wird kalt!', '🚑 Tatütata! Dr. Pflaster saust über die Strecke.']],
    abschleppwagen: ['🛻', ['🛻 Schorsch tuckert gemütlich vor dir her. Überholen!', '🛻 Schorsch sucht Kundschaft. Bleib lieber heil!']],
    geisterfahrer: ['👻', ['👻 Opa Herbert fährt heute falsch herum. „Lauter Geisterfahrer!“', '👻 Achtung: Opa Herbert hat die Karte verkehrt herum!']],
    tiere: ['🐾', ['🐾 Wandertag! Die Tiere haben heute frei.', '🐾 Die Tiere wollen alle auf die andere Seite. Warum? Darum!']],
  };
  const liste = () => (window.LKW || window.MOTORRAD ? ['polizei', 'tiere'] : Object.keys(H.EREIGNISSE)), lies = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }, merke = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* egal */ } };
  H.wahl = WAHL.includes(lies('jhsw_heute')) ? lies('jhsw_heute') : 'lebendig'; H.setzen = (w) => { if (WAHL.includes(w)) { H.wahl = w; merke('jhsw_heute', w); } };
  /** n Ereignisse vom Stapel ziehen (gemischt; neuer Stapel erst, wenn alles dran war). */
  H.ziehen = function (n) {
    const alle = liste(), aus = []; let st = lies('jhsw_heute_stapel', '').split(',').filter((k) => alle.includes(k));
    while (aus.length < Math.min(n, alle.length)) { if (!st.length) st = alle.filter((k) => !aus.includes(k)).map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); const k = st.shift(); if (!aus.includes(k)) aus.push(k); }
    merke('jhsw_heute_stapel', st.join(',')); return aus;
  };
  const S = R.Spiel.prototype, start = S.rennenStarten, bau = S.streckeAufbauen, tierStd = R.config.tierverkehr && R.config.tierverkehr.abstand; let offen = null;
  S.rennenStarten = function (e, opt) {
    const E = Object.assign({}, this.einstellungen, e || {}), normal = (!E.spielart || E.spielart === 'rennen') && !(opt && opt.temporaer) && !this.pokal && !E.spassModus && !(this.menue && this.menue.e && this.menue.e.spassModus);
    offen = normal && H.wahl !== 'ruhig' && !H.pause ? H.ziehen(H.wahl === 'verrueckt' ? 3 : 1) : []; this._heute = offen.slice(); this._heuteT = 0;
    try { return start.apply(this, arguments); } finally { offen = null; }
  };
  S.streckeAufbauen = function (id, o) {
    if (R.config.tierverkehr) { if (offen && offen.includes('tiere')) R.config.tierverkehr.abstand = [14, 26]; else if (tierStd === undefined) delete R.config.tierverkehr.abstand; else R.config.tierverkehr.abstand = tierStd; }
    if (offen && offen.length && o) { o = Object.assign({}, o); offen.forEach((k) => { o[k] = true; }); return bau.call(this, id, o); } return bau.apply(this, arguments);
  };
  /** Ansage kurz nach dem Start (der Countdown gehört den anderen Hinweisen). */
  if (R.dach && R.dach.frame) { const alt = R.dach.frame; R.dach.frame = function (sp, dt) { const r = alt.apply(this, arguments);
    if (sp && sp._heute && sp._heute.length && sp.zustand === 'rennen' && sp.rennen && sp.rennen.gasErlaubt && (sp._heuteT += dt || 0) > 2.6) { const l = sp._heute; sp._heute = []; const z = (k) => { const t = H.EREIGNISSE[k][1]; return t[Math.random() * t.length | 0]; }, t = l.length > 1 ? '🤪 Heute ist hier alles los: ' + l.map((k) => H.EREIGNISSE[k][0]).join(' ') : z(l[0]); sp.fahrzeuge.forEach((f, i) => f.istSpieler && sp._meldung(i, t, 3600)); }
    return r; }; }

  // Menü: Knopf neben „LOS GEHT'S!“ (Klick, Finger, ← →)
  if (!R.Menue) return; const MP = R.Menue.prototype, HILFE = 'Heute auf der Strecke: Ruhig = nur, was du selbst einschaltest. Lebendig = in jedem Rennen passiert etwas anderes. Verrückt = drei Sachen auf einmal.', zeilen = MP.zeilen, wert = MP.zeilenWert, setzen = MP.wertSetzen, html = MP.htmlStart; if (!html) return;
  MP.zeilen = function () { const z = zeilen.apply(this, arguments), i = z.indexOf('start'); if (i >= 0) z.splice(i, 0, 'heute'); return z; };
  MP.zeilenWert = function (z, dx) { if (z !== 'heute') return wert.apply(this, arguments); if (dx) H.setzen(WAHL[Math.max(0, Math.min(2, WAHL.indexOf(H.wahl) + (dx > 0 ? 1 : -1)))]); return undefined; };
  MP.wertSetzen = function (z, k) { if (z !== 'heute') return setzen.apply(this, arguments); H.setzen(k); return undefined; };
  MP.htmlStart = function () {
    const h = html.apply(this, arguments), z = this.zeilen(), i = h.indexOf('<div class="m-aktionen">'); if (i < 0) return h; const e = h.indexOf('</div></div>', i) + 6;
    return h.slice(0, e) + `<div class="knopf klein ton m-heute${z[this.fokus] === 'heute' ? ' fokus' : ''}" data-a="wert:heute:${WAHL[(WAHL.indexOf(H.wahl) + 1) % 3]}" title="${HILFE}">🎉 Strecke heute: ${TEXT[H.wahl]}</div>` + h.slice(e);
  };
})();
