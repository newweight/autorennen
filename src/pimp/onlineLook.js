// ============================================================
// Werkstatt online (24.12.2026), alle vier Spiele: schickt das eigene Aussehen beim Erstellen, Beitreten und Umwählen mit (Feld look = { gruppe: 'teil', nr }).
//   Der Server prüft und reicht es weiter (server.js lookAus), online.js baut es bei allen an (R.Pimp.onlineAnbauen). Nur Optik; Fahrwerte regelt weiter der Raum-Schalter „Tuning“.
// ============================================================
(function () {
  const R = window.Rennspiel, P = R && R.Pimp;
  if (!P || !P.look || !R.Online || !R.Online.Bildschirm) return;
  const B = R.Online.Bildschirm.prototype, T = R.SpassTuning, meineWahl = B.meineWahl;
  /** Aussehen für Fahrer + Fahrzeug, {} = nichts gebaut. */
  const look = (name, id) => { const l = Object.assign({}, window.MONSTER ? P.look(name, id, 'frei') : P.renn(name, id).l); delete l.t; return l; };
  B.meineWahl = function () { const w = meineWahl.apply(this, arguments); try { const e = this.spiel.einstellungen; w.look = look(w.fahrer || e.fahrer[0], w.auto || e.autoIds[0]); } catch (e) { /* ohne Aussehen */ } return w; };
  /** Lobby: anderes Fahrzeug oder anderer Fahrer → Aussehen (und Stufen) dazu mitschicken. */
  B.wahlZusatz = function (zeile, k) {
    const ich = this.ichLobby() || {}, name = zeile === 'fahrer' ? k : ich.fahrer, id = zeile === 'auto' ? k : ich.auto, z = { look: look(name, id) };
    if (T && !window.MONSTER && !window.LKW) z.tuning = T.alsListe(T.stufen(name, id)); return z;
  };
})();
