// ============================================================
// Automatische Grafik (23.12.2026): sucht je Rechner die schönste Stufe, die flüssig läuft (Standard AUS: überall Ultra; Knopf „✨ Grafik“ schaltet Auto → Normal → Schön → Ultra).
//   Runter: läuft das Rennen 6 s lang unter 40 Bildern/s (und hilft die feinere Auflösungs-Regelung aus main.js nicht mehr) → sofort eine Stufe einfacher.
//   Rauf: nur zwischen zwei Rennen, wenn das ganze letzte Rennen flüssig war (≥ 55 Bilder/s) und die nächste Stufe hier noch nicht zu langsam war.
//   Gemerkt wird je Rechner, Spiel und Spielerzahl (zu zweit wird doppelt gezeichnet) in localStorage 'spiel.grafikauto.v2'. Gemessen wird echte Zeit (Zeitlupe stört nicht).
// ============================================================
(function () {
  const R = window.Rennspiel, G = R && R.Grafik; if (!G || !G.setzen || !R.Spiel) return;
  const KEY = 'spiel.grafikauto.v2', SPIEL = window.MONSTER ? 'monster' : window.LKW ? 'lkw' : window.MOTORRAD ? 'motorrad' : 'auto', F = 3, SPERRE = 14 * 86400e3, P = R.Spiel.prototype, S = G.STUFEN;
  let D = { an: false, l: {} };      // 23.12. (Wunsch): Voreinstellung ist überall die höchste Stufe, „Auto“ nur auf Wunsch
  try { const w = JSON.parse(localStorage.getItem(KEY) || 'null'); if (w && typeof w === 'object') D = { an: w.an === true, l: w.l || {} }; } catch (e) { /* egal */ }
  const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* egal */ } }, platz = (zwei) => { const k = SPIEL + (zwei ? '2' : '1'); return D.l[k] || (D.l[k] = { stufe: null, zu: {} }); };
  const M = (G.auto = { get an() { return D.an; }, daten: D, neu: messung });
  function messung() { return { t: 0, z: [], fenster: [], schlecht: 0, letzte: 0 }; }
  let m = messung();
  /** Reine Auswertung (Test): Liste der Bilddauern in ms → { fps, ruhig }. */
  M.werten = (z) => { const s = z.slice().sort((a, b) => a - b), n = s.length; let u = 0; for (let i = 0; i < n; i++) u += s[i]; return { fps: n ? 1000 * n / u : 0, ruhig: n ? s[Math.floor(n * 0.9)] / s[n >> 1] < 1.12 : false }; };
  /** Reine Entscheidung (Test): 'runter' | null nach einem 3-s-Fenster. feinFertig = die Auflösungs-Regelung ist ausgeschöpft. */
  M.fensterUrteil = (w, z, feinFertig) => { if (w.fps >= 40 || (w.ruhig && w.fps > 28 && w.fps < 31.5)) { z.schlecht = 0; return null; } z.schlecht++; return z.schlecht >= 2 && (feinFertig || w.fps < 28) ? 'runter' : null; };      // genau 30 ruhig = Stromspar-Bremse des Geräts, keine Überlast
  /** Reine Entscheidung (Test): nächste Stufe nach einem Rennen. */
  M.nachRennen = (fe, stufe, zu, jetzt) => { const i = S.indexOf(stufe), n = S[i + 1]; if (!n || fe.length < 8 || (zu[n] && jetzt - zu[n] < SPERRE)) return stufe; const s = fe.map((f) => f.fps).sort((a, b) => a - b); return s[s.length >> 1] >= 55 && s[Math.floor(s.length * 0.1)] >= 48 ? n : stufe; };
  const melden = (sp, t) => { try { for (let i = 0; i < sp.kameras.length; i++) sp._meldung(i, t, 2200); } catch (e) { /* nur Hinweis */ } };
  const alt = P._qualitaetAnpassen; P._qualitaetAnpassen = function () {
    const r = alt.apply(this, arguments), j = performance.now(), dt = j - m.letzte; m.letzte = j; if (!D.an || (this.zustand !== 'rennen' && this.zustand !== 'online') || this.pausiert || !(dt > 0) || dt > 250 || document.hidden) return r;
    m.t += dt; if (m.t < 5000) return r; m.z.push(dt); m.s = (m.s || 0) + dt; if (m.s < F * 1000) return r; const w = M.werten(m.z); m.z.length = 0; m.s = 0; m.fenster.push(w);
    const q = this.qualitaet, max = R.config.grafik.qualitaetsStufen.length - 1 - this._startStufe(), i = S.indexOf(G.stufe); if (M.fensterUrteil(w, m, !q || q.stufe >= Math.min(2, max)) === 'runter' && i > 0) { const pl = platz(this.kameras.length > 1); pl.zu[S[i]] = Date.now(); pl.stufe = S[i - 1]; sichern(); R.Grafik.setzen(S[i - 1]); m = messung(); m.letzte = performance.now(); m.t = 2000; melden(this, '✨ Grafik: ' + G.NAMEN[S[i - 1]] + ' – läuft flüssiger'); } return r;
  };
  function auswerten() { if (!D.an || !m.fenster.length) return; const pl = platz(m.zwei), n = M.nachRennen(m.fenster, G.stufe, pl.zu, Date.now()); pl.stufe = n; m = messung(); sichern(); }
  const start = P.rennenStarten; P.rennenStarten = function (e) {
    auswerten(); const ein = e || this.einstellungen || {}, zwei = ein.modus === 'zwei', pl = platz(zwei); let neu = null; if (D.an && pl.stufe && S.includes(pl.stufe) && pl.stufe !== G.stufe) { neu = S.indexOf(pl.stufe) > S.indexOf(G.stufe) ? pl.stufe : null; G.stufe = pl.stufe; }      // vor dem Aufbau: keine doppelte Arbeit
    const r = start.apply(this, arguments); m = messung(); m.zwei = this.kameras.length > 1; if (neu) melden(this, '✨ Grafik: ' + G.NAMEN[neu]); return r;
  };
  const menue = P.zumMenue; if (menue) P.zumMenue = function () { auswerten(); return menue.apply(this, arguments); };
  /** Wahl von Hand: 'auto' | Stufe. Von Hand gewählte Stufen bleiben, bis wieder „Auto“ gewählt wird. */
  G.waehlen = (w) => { if (w === 'auto') { D.an = true; D.l = M.daten.l = {}; sichern(); return G.stufe; } D.an = false; sichern(); return R.Grafik.setzen(w); };
  G.weiter = () => { if (D.an) return G.waehlen(S[0]); const i = S.indexOf(G.stufe); return i + 1 < S.length ? G.waehlen(S[i + 1]) : G.waehlen('auto'); };
})();
