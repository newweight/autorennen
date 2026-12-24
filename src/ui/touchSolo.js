// ============================================================
// Tablet und Handy sind immer nur für EIN Kind (Wunsch vom 24.12.2026): Solange mit dem Finger gesteuert wird (R.Touch.modus 'touch'), gibt es kein „zu zweit“ –
// die Karten und Knöpfe dafür sind ausgeblendet, und ein gemerktes „zu zweit“ startet als Einzelspiel. Mit Tastatur (auch am Tablet) ist alles wie immer. Online bleibt unberührt.
// Muss nach allen Menü-Modulen geladen werden (umhüllt Menue.zeichnen und Spiel.rennenStarten).
// ============================================================
(function () {
  const R = window.Rennspiel, T = R && R.Touch; if (!T || !T.an || !R.Menue || typeof document === 'undefined') return;
  const s = document.createElement('style');
  s.textContent = 'html.touch-an .menue [data-a="modus:zwei"],html.touch-an .menue [data-a^="spieler:"],html.touch-an .menue [data-a^="zahl:"],html.touch-an .menue [data-art="duell"],html.touch-an .menue [data-jd="zwei"]' + (window.MOTORRAD === true ? ',html.touch-an .menue .jd-menue' : '') + '{display:none!important}';
  document.head.appendChild(s);
  const MP = R.Menue.prototype, mz = MP.zeichnen, SP = R.Spiel.prototype, rs = SP.rennenStarten, solo = (e) => { if (e && e.modus === 'zwei') e.modus = 'solo'; };
  MP.zeichnen = function () { if (T.an()) { solo(this.e); if (R.Monster && R.Monster.art === 'duell') R.Monster.art = 'show'; } return mz.apply(this, arguments); };
  SP.rennenStarten = function (e, ...rest) { if (T.an() && !this.online) { solo(e); solo(this.einstellungen); } return rs.call(this, e, ...rest); };
  R.TouchSolo = { aktiv: () => T.an() };
})();
