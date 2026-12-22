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
  M.EINST = { streckeId: A.id, welt: '', variante: '', gegner: 3, runden: 10, spielart: 'rennen', fahrhilfe: ['aus', 'aus'], schaden: false, polizei: false, tiere: false, krankenwagen: false, abschleppwagen: false, geisterfahrer: false, verkehr: 'aus',
    zufall: false, spass: false, geist: false, tempoKlasse: 'schnell', jahreszeit: 'sommer', wetter: 'klar', windStaerke: 0, tageszeit: 'daemmerung', nurRennautos: false, rempeln: 'sanft' };
  [C.ui, C.garage, C.pokal].forEach((c) => { if (c && typeof c.speicherSchluessel === 'string') c.speicherSchluessel += '.monster'; });
  C.titel = 'Jonas Monster Show'; if (C.cockpit) { C.cockpit.an = false; if (C.cockpit.spiegel) C.cockpit.spiegel.an = false; }
  // ---------- Rennen auf den Strecken: gleiche Straßen, aber nur Monster-Hindernisse (strecken.js) ----------
  M.BAHN_MASS = 0.7;
  R.trackCatalog.forEach((d) => { if (d.id === A.id) return; d.welten = Object.assign({}, d.welten, { monster: Object.assign({}, AUS, { loopings: true, boost: true, dinos: true }) }); });
  // Wetter für Stadion und Strecken (Menü, Taste R): wirkt über die gemeinsame Fahrphysik auf Bremsen, Kurven, Beschleunigung
  M.WETTER = [['klar', '☀️', 'Sonne', 'sommer', 0], ['regen', '🌧️', 'Regen', 'herbst', 1], ['schnee', '❄️', 'Schnee', 'winter', 1], ['hagel', '🌨️', 'Hagel', 'winter', 2], ['sturm', '💨', 'Sturm', 'sommer', 5]];
  M.wetterWahl = 'klar'; try { const w = localStorage.getItem('monster.wetter'); if (M.WETTER.some((x) => x[0] === w)) M.wetterWahl = w; } catch (e) { /* egal */ }
  M.wetterEinst = () => { const w = M.WETTER.find((x) => x[0] === M.wetterWahl) || M.WETTER[0]; return { wetter: w[0] === 'sturm' ? 'klar' : w[0], jahreszeit: w[3], windStaerke: w[4] }; };
  const einst0 = (id) => (id === A.id ? M.EINST : Object.assign({}, M.EINST, { streckeId: id, welt: 'monster', tageszeit: 'tag', gegner: 3, runden: id === 'fantasie' ? 2 : 1, schwierigkeit: 'leicht', fahrhilfe: [C.fahrhilfeStandard, C.fahrhilfeStandard] }));
  M.einst = (id) => Object.assign({}, einst0(id), M.wetterEinst());
  const KAM = { arena: [{ abstand: 11, abstandSchnell: 13.5, hoehe: 5.4, hoeheSchnell: 6.2, vorausblick: 6, vorausblickSchnell: 10 }, { hoehe: 3.9, vor: 1.2 }], bahn: [{ abstand: 7.2, abstandSchnell: 8.8, hoehe: 3.8, hoeheSchnell: 4.4, vorausblick: 6, vorausblickSchnell: 11 }, { hoehe: 2.75, vor: 0.85 }] };
  /** Kamera und Truck-Maße für Arena oder Strecke einstellen (vor dem Szenenaufbau). */
  M.modus = (id) => { const a = id === A.id; Object.assign(C.kamera.verfolger, KAM[a ? 'arena' : 'bahn'][0]); Object.assign(C.kamera.cockpit, KAM[a ? 'arena' : 'bahn'][1]);
    R.carCatalog.forEach((t) => { if (t.karosserie === 'monster') Object.assign(t.fahrwerte, a ? { laenge: M.fahrwerte.laenge, breite: M.fahrwerte.breite } : { laenge: 4.8, breite: 2.6 }); }); };
  R.carCatalog.gegnerAutos = (n, o) => { const alle = R.carCatalog.filter((t) => t.karosserie === 'monster'), frei = alle.filter((t) => !((o && o.spielerIds) || []).includes(t.id)); return Array.from({ length: n }, (_, i) => frei[i % frei.length]); };
  Object.assign(C.kamera.verfolger, { abstand: 11, abstandSchnell: 13.5, hoehe: 5.4, hoeheSchnell: 6.2, vorausblick: 6, vorausblickSchnell: 10 });
  Object.assign(C.kamera.weit, { abstand: 23, abstandSchnell: 26, hoehe: 12, hoeheSchnell: 13 });
  Object.assign(C.kamera.cockpit, { hoehe: 3.9, vor: 1.2 });
  if (C.tempoKlassen && C.tempoKlassen.schnell) C.tempoKlassen = { schnell: Object.assign({}, C.tempoKlassen.schnell, { vMax: 1, beschleunigung: 1, bremsen: 1 }) };
})();
