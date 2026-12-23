// ============================================================
// Innenräume (23.12.2026) – Daten je Modell. Gebaut wird in innenBau.js, gezeigt in innenraum.js. Eigene, vereinfachte Formen ohne Markenzeichen.
//   Maße in Metern vom Auge des Fahrers aus: x nach rechts, y nach oben, −z nach vorn. cx = Fahrzeugmitte (Linkslenker: positiv).
//   art 'auto' | 'lkw' | 'monster' | 'formel' | 'moto'
//   dash: Farbe oben, dash2: unten, zier: Zierleiste [Farbe, glänzend], licht: Ambiente-Leiste, anz: Anzeige-Stil, schirm: 'frei' (stehender Bildschirm) | 'bogen' (durchgehend) | 'rund' | 'ein' (eingebaut)
//   duese: 'schmal' | 'rund' | 'eckig'; rad: Lenkrad-Form; haube: { vorn, hinten (Höhe), kotfluegel, sicke (Mittelwölbung), linien, streifen }
// ============================================================
(function () {
  const R = window.Rennspiel;
  const A = (o) => Object.assign({ art: 'auto', cx: 0.36, auge: [-0.36, 1.13, 0.12], halb: 0.72, dash: 0x23262b, dash2: 0x15171a, zier: [0x8f979f, 1], licht: null, anz: 'vw', schirm: 'frei', duese: 'schmal', rad: 'sport', naht: 0x777d85, himmel: 0xb9b6ae, saeule: 0x2a2c30, scheibe: 0, haube: {} }, o);
  const D = {
    passat: A({ dash: 0x24272c, dash2: 0x1a1c20, zier: [0xa9afb5, 1], licht: 0x4aa8ff, anz: 'vw', schirm: 'frei', rad: 'kombi', haube: { vorn: -0.285, linien: 1 } }),
    polizei: A({ dash: 0x24272c, dash2: 0x1a1c20, zier: [0xa9afb5, 1], anz: 'vw', schirm: 'frei', rad: 'kombi', funk: 1, haube: { vorn: -0.285, linien: 1 } }),
    multivan: A({ auge: [-0.4, 1.5, -0.35], cx: 0.42, halb: 0.82, scheibe: 0.12, dash: 0x3a3f45, dash2: 0xb9b2a4, zier: [0xd8c7a4, 0], licht: 0x9fd4ff, anz: 'vw', schirm: 'frei', rad: 'kombi', himmel: 0xd6d2c8, haube: { vorn: -0.44, hinten: -0.25, kurz: 1 }, wischer: 'gegen' }),
    krankenwagen: A({ auge: [-0.4, 1.5, -0.35], cx: 0.42, halb: 0.82, scheibe: 0.12, dash: 0x33373c, dash2: 0x22252a, zier: [0xd63a2c, 1], anz: 'vw', schirm: 'frei', rad: 'kombi', funk: 1, haube: { vorn: -0.44, hinten: -0.25, kurz: 1 }, wischer: 'gegen' }),
    'troc-cabrio': A({ auge: [-0.36, 1.2, 0.05], offen: 1, dash: 0x23262b, dash2: 0x1a1c20, zier: ['lack', 1], licht: 0xffffff, anz: 'vw', schirm: 'ein', rad: 'kombi', naht: 0xc8ccd2, haube: { vorn: -0.29, sicke: 0.012 } }),
    'porsche-911': A({ auge: [-0.34, 1.0, 0.1], cx: 0.34, halb: 0.68, dash: 0x1d1e20, dash2: 0x5a2f22, zier: [0x3a3d42, 1], anz: 'porsche', schirm: 'ein', duese: 'schmal', rad: 'rund', naht: 0xd9c9a8, uhr: 1, haube: { vorn: -0.36, hinten: -0.2, kotfluegel: 0.085, linien: 0 } }),
    'bmw-m4': A({ auge: [-0.36, 1.06, 0.15], dash: 0x1b1d21, dash2: 0x20242b, zier: [0x2b2f36, 1], karbon: 1, licht: 0x3b7bff, anz: 'bmw', schirm: 'bogen', duese: 'schmal', rad: 'm', naht: 0x4f8fe8, haube: { vorn: -0.275, sicke: 0.03, linien: 2 } }),
    'amg-gt': A({ auge: [-0.36, 0.98, 0.42], dash: 0x17181a, dash2: 0x8c1f22, zier: [0x24272c, 1], karbon: 1, licht: 0xff3b4a, anz: 'amg', schirm: 'hoch', duese: 'rund', rad: 'amg', naht: 0xd23a3a, haube: { vorn: -0.25, sicke: 0.045, linien: 2, lang: 1 } }),
    'audi-rs6': A({ dash: 0x1a1c1f, dash2: 0x15171a, zier: [0x9aa0a6, 1], licht: 0xff2a2a, anz: 'audi', schirm: 'doppelt', duese: 'schmal', rad: 'flach', naht: 0xd62828, haube: { vorn: -0.27, sicke: 0.02, linien: 2 } }),
    'mini-cooper': A({ auge: [-0.34, 1.13, 0.05], cx: 0.34, halb: 0.67, scheibe: 0.06, dash: 0x26282c, dash2: 0x34373c, zier: ['lack', 1], licht: 0xffb03a, anz: 'mini', schirm: 'rund', duese: 'rund', rad: 'mini', naht: 0xe8e0d0, baumel: 'wuerfel', haube: { vorn: -0.3, hinten: -0.18, kotfluegel: 0.035, streifen: 1, kurz: 1 } }),
    formel: A({ art: 'formel', cx: 0, auge: [0, 0.86, 0.35], halb: 0.34, anz: 'formel', rad: 'formel' }),
  };
  const L = (o) => Object.assign({ art: 'lkw', cx: 0.62, auge: [-0.62, 2.62, -3.1], halb: 1.12, dash: 0x3a3d42, dash2: 0x26282c, zier: [0x8a6a45, 0], anz: 'lkw', rad: 'lkw', naht: 0x9aa0a8, licht: null, name: 'JONAS', baumel: 'baum', wischer: 'drei' }, o);
  D['lkw-kipper'] = L({ dash: 0x4a4d50, dash2: 0x2c2e31, zier: [0xf2b21c, 1], baumel: 'helm' });
  D['lkw-koffer'] = L({ dash: 0x34383f, dash2: 0x23262b, zier: [0xb4bac2, 1], licht: 0x58b4ff });
  D['lkw-tank'] = L({ dash: 0x2f3340, dash2: 0xb7b1a5, zier: [0xdfe4ea, 1], licht: 0xc58bff, baumel: 'kuh' });
  D['lkw-holz'] = L({ dash: 0x3b322a, dash2: 0x251f1a, zier: [0x9a6232, 0], holz: 1, baumel: 'baum' });
  D['lkw-sattel'] = L({ dash: 0x2a2d33, dash2: 0x1a1c20, zier: [0x7a4a26, 1], holz: 1, licht: 0xff8a2a, anz: 'lkw', baumel: 'wuerfel', chrom: 1 });
  D.lkw = D['lkw-koffer'];
  const M = (o) => Object.assign({ art: 'monster', cx: 0, auge: [0, 3.15, -0.15], halb: 0.8, dash: 0x202226, dash2: 0x141518, zier: [0xc9ced6, 1], anz: 'monster', rad: 'renn', kaefig: 0xe8e8ec, naht: 0xff5a1f, baumel: 'wuerfel', wischer: 'gegen' }, o);
  D['monster-dino'] = M({ kaefig: 0x7be04a, haut: 0x2f9a2c, tier: 'dino', naht: 0x7be04a }); D['monster-hai'] = M({ kaefig: 0x9fd8ff, haut: 0x2c78b8, tier: 'hai', naht: 0x5ac8ff });
  D['monster-feuerwehr'] = M({ kaefig: 0xffffff, haut: 0xd12a22, tier: 'feuerwehr', naht: 0xffd23a }); D['monster-drache'] = M({ kaefig: 0xffb03a, haut: 0xd8701c, tier: 'drache', naht: 0xffa31a }); D.monster = M({ haut: 0x8a4bd0, tier: 'glatt' });
  const B = (o) => Object.assign({ art: 'moto', cx: 0, auge: [0, 1.72, 0], anz: 'cross', lenker: 'cross', spiegel: 'rund' }, o);
  D.crossmaschine = B({}); D.superbike = B({ lenker: 'stummel', anz: 'superbike', spiegel: 'eckig' }); D.chopper = B({ lenker: 'hoch', anz: 'chopper', chrom: 1 }); D.roller = B({ lenker: 'roller', anz: 'roller' }); D.quad = B({ lenker: 'quad', anz: 'quad', spiegel: 'eckig' });
  /** Innenraum zu einem Fahrzeug: genaue Kennung → Kennung ohne Farbe → passende Grundform der Spielart. */
  R.innenDaten = (auto) => { const id = (auto && auto.id) || '', n = Object.keys(D).filter((k) => id === k || id.indexOf(k + '-') === 0).sort((a, b) => b.length - a.length)[0]; if (n) return D[n]; if (window.MOTORRAD) return D[auto && D[auto.typ] ? auto.typ : 'crossmaschine']; if (/^monster/.test(id)) return D.monster; if (/^lkw/.test(id)) return D.lkw; return D.passat; };
  R.innenDaten.alle = D;
})();
