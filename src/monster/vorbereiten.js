// ============================================================
// Monster Show (MT1) – läuft VOR main.js: Strecke 'monsterarena' (unsichtbares Grundoval), eigene Speicherschlüssel, Kamera, abgeschaltete Extras.
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.MONSTER !== true || !R || !R.Monster) return;
  const M = R.Monster, A = M.arena, C = R.config;
  const AUS = { hindernisse: false, wracks: false, strohballen: false, spuren: false, schanzen: false, baelle: false, wasserstrahlen: false, boost: false, schild: false, loopings: false, kleber: false, dinos: false };
  R.trackCatalog.unshift({ id: A.id, name: 'Monster-Arena', emoji: '🏟️', thema: 'wiese', beschreibung: '', schwierigkeit: 'leicht', breite: A.breite, randBreite: 1.5, zaunAbstand: 34, checkpointAbstand: 120, zielRundenzeit: 60,
    abseitsUntergrund: 'gras', weltStandard: 'klassisch', welten: { klassisch: AUS }, huegel: [], stuntBereich: true, motoFelder: [], punkte: M.streckenPunkte() });
  /** Einstellungen, die in der Arena immer gelten. */
  M.EINST = { streckeId: A.id, welt: '', variante: '', gegner: 0, runden: 10, spielart: 'rennen', fahrhilfe: ['aus', 'aus'], schaden: false, polizei: false, tiere: false, krankenwagen: false, abschleppwagen: false, geisterfahrer: false, verkehr: 'aus',
    zufall: false, spass: false, geist: false, tempoKlasse: 'schnell', jahreszeit: 'sommer', wetter: 'klar', windStaerke: 0, tageszeit: 'tag', nurRennautos: false, rempeln: 'sanft' };
  [C.ui, C.garage, C.pokal].forEach((c) => { if (c && typeof c.speicherSchluessel === 'string') c.speicherSchluessel += '.monster'; });
  C.titel = 'Jonas Monster Show'; if (C.cockpit) { C.cockpit.an = false; if (C.cockpit.spiegel) C.cockpit.spiegel.an = false; }
  Object.assign(C.kamera.verfolger, { abstand: 11, abstandSchnell: 13.5, hoehe: 5.4, hoeheSchnell: 6.2, vorausblick: 6, vorausblickSchnell: 10 });
  Object.assign(C.kamera.weit, { abstand: 23, abstandSchnell: 26, hoehe: 12, hoeheSchnell: 13 });
  Object.assign(C.kamera.cockpit, { hoehe: 3.9, vor: 1.2 });
  if (C.tempoKlassen && C.tempoKlassen.schnell) C.tempoKlassen = { schnell: Object.assign({}, C.tempoKlassen.schnell, { vMax: 1, beschleunigung: 1, bremsen: 1 }) };
})();
