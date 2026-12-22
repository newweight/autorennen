// ============================================================
// Gemeinsames Goldkonto (22.12.): alle vier Spiele nutzen dasselbe Konto je Kind (Autorennen-Schlüssel). Beim ersten Start wird das Gold aus Motorrad, Monster Show und LKW dazugezählt, Farben und Looks werden übernommen.
//   Läuft vor main.js, nach den Spiel-Vorbereitungen. Alte Speicherstände bleiben als Sicherung liegen (nur ein Merker „uebernommen“).
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R || !R.config || !R.config.garage) return; const G = R.config.garage, BASIS = 'rennspiel.garage.v1', ART = ['.motorrad', '.monster', '.lkw'], MERK = 'spiele.goldkonto.v1';
  const lies = (s, k) => { try { const o = JSON.parse(s.getItem(k) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
  /** Reine Funktion auf einem Speicher (testbar). */
  function zusammen(s) {
    const m = lies(s, MERK) || {}, neu = []; const o = lies(s, BASIS) || {};
    ART.forEach((a) => { if (m[a]) return; const q = lies(s, BASIS + a); if (!q) return; Object.keys(q).forEach((n) => { const f = q[n]; if (!f || typeof f !== 'object') return; const z = o[n] && typeof o[n] === 'object' ? o[n] : (o[n] = {}); z.muenzen = Math.max(0, Math.floor(+z.muenzen || 0)) + Math.max(0, Math.floor(+f.muenzen || 0)); if (f.autos && typeof f.autos === 'object') z.autos = Object.assign({}, f.autos, z.autos || {}); });
      ['.pimp', '.tuning'].forEach((x) => { const p = lies(s, BASIS + a + x); if (!p) return; const b = lies(s, BASIS + x) || {}; const mische = (ziel, von) => { Object.keys(von).forEach((k) => { if (ziel[k] === undefined) ziel[k] = von[k]; else if (ziel[k] && von[k] && typeof ziel[k] === 'object' && typeof von[k] === 'object' && !Array.isArray(ziel[k])) mische(ziel[k], von[k]); }); }; mische(b, p); s.setItem(BASIS + x, JSON.stringify(b)); }); m[a] = 1; neu.push(a); });
    if (neu.length) { s.setItem(BASIS, JSON.stringify(o)); s.setItem(MERK, JSON.stringify(m)); } return neu;
  }
  R.Goldkonto = { zusammen }; try { if (window.localStorage) zusammen(window.localStorage); } catch (e) { /* ohne Speicher */ }
  G.speicherSchluessel = BASIS;
})();
