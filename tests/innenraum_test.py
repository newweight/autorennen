# Innenräume und Ansicht „von oben“ in allen vier Spielen (23.12.2026): jedes Modell hat einen eigenen Innenraum ohne Fehler, das eigene Fahrzeug bleibt für andere sichtbar,
# Spiegel gefüllt, Wischer nur bei Niederschlag, Physik unverändert, alle Ansichten durchschaltbar und gemerkt, Aufräumen ohne Rest.
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0
def ok(b, t):
    global schlecht
    print(('ok   ' if b else 'FEHL ') + t); schlecht += 0 if b else 1
START = """([i,w,zwei,modus])=>{const R=Rennspiel,S=R.spiel;S.laeuft=false;if(R.Grafik&&R.Grafik.auto)R.Grafik.waehlen('normal');S.rennenStarten(Object.assign({},S.einstellungen,{streckeId:'wiese',gegner:2,modus:zwei?'zwei':'solo',spielart:'rennen',autoIds:[i,i],wetter:w,tageszeit:'tag'}));if(S.autopilot){S.autopilot(0,true);if(zwei)S.autopilot(1,true)}S.kameras.forEach(k=>{k._gemerkt=true;k._motoStart=true;k.modusIndex=R.config.kamera.modi.indexOf(modus);k._erstesMal=true})}"""
LAUF = """n=>{const S=Rennspiel.spiel;window._n=window._n||performance.now();performance.now=()=>window._n;for(let i=0;i<n;i++){S.uhr.letzte=window._n;window._n+=1000/60;S._frameRumpf(window._n)}}"""
with sync_playwright() as p:
    for n in ['Autorennen', 'Motorrad', 'LKW', 'Monster']:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']); c = b.new_context(viewport={'width': 640, 'height': 360}); q = c.new_page(); F = []
        q.on('pageerror', lambda e: F.append(str(e)[:200])); q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel&&Rennspiel.innen"); q.wait_for_timeout(500)
        ids = q.evaluate("()=>{const w=Rennspiel.carCatalog.filter(a=>a.waehlbar!==false).map(a=>a.id);return w.length?w:Rennspiel.carCatalog.map(a=>a.id)}")
        if n == 'Monster': ids = [i for i in ids if i.startswith('monster-')]
        if n == 'Motorrad': ids = [i for i in ids if not i.startswith('crossmaschine-')]
        aus = []; leer = []
        for i in ids:
            q.evaluate(START, [i, 'klar', False, 'cockpit']); q.evaluate(LAUF, 8)
            r = q.evaluate("()=>{const S=Rennspiel.spiel,s=Rennspiel.innen.stand(0);return {f:Rennspiel.innen.fehler,a:Rennspiel.innen.aktiv(S,0),k:s&&s.key,art:s&&s.D.anz,sp:s&&s.W.spiegel.length,rt:s&&s.rt.length,w:s&&s.phase,vis:S.fahrzeuge[0].mesh.visible}}")
            if r['f'] or not r['a'] or not r['k'].startswith(i) or not r['vis']: aus.append((i, r))
            if r['rt'] != r['sp'] or r['w']: leer.append((i, r))
        ok(len(ids) > 0 and not aus, f'{n}: {len(ids)} Fahrzeuge mit Innenraum, eigenes Fahrzeug bleibt sichtbar {aus[:2]}'); ok(not leer, f'{n}: alle Spiegel haben ein Bild, Wischer ruhen bei Sonne {leer[:2]}')
        if True:
            if n == 'Monster': q.evaluate("()=>{Rennspiel.Monster.wetterWahl='regen'}")
            q.evaluate(START, [ids[0], 'regen', False, 'cockpit']); q.evaluate(LAUF, 60); r = q.evaluate("()=>{const s=Rennspiel.innen.stand(0);return [s.phase,s.tropfen.l.length,s.W.scheibe.mesh.visible]}"); ok(r[0] > 0 and r[1] > 5 and r[2], f'{n}: Regen – Tropfen und Wischer laufen {r}')
            if n == 'Monster': q.evaluate("()=>{Rennspiel.Monster.wetterWahl='klar'}")
        q.evaluate(START, [ids[0], 'klar', True, 'cockpit']); q.evaluate(LAUF, 20); r = q.evaluate("()=>[!!Rennspiel.innen.stand(0),!!Rennspiel.innen.stand(1),Rennspiel.innen.fehler]"); ok(r[0] and r[1] and not r[2], f'{n}: zu zweit zwei Innenräume {r}')
        lage = []
        for m in ['cockpit', 'oben', 'verfolger']:
            q.evaluate("()=>{window._n=1e7;performance.now=()=>window._n;const u=Rennspiel.spiel.uhr;for(const k in u)if(typeof u[k]==='number'&&/rest|akku|summe|accu/i.test(k))u[k]=0}")
            q.evaluate("()=>{let z=7;Math.random=()=>{z=(z*16807)%2147483647;return z/2147483647}}"); q.evaluate(START, [ids[0], 'klar', False, m]); q.evaluate("()=>{let z=7;Math.random=()=>{z=(z*16807)%2147483647;return z/2147483647}}"); q.evaluate("()=>{const r=Rennspiel.spiel.renderer;window._r=window._r||r.render;r.render=()=>{}}"); q.evaluate(LAUF, 420); q.evaluate("()=>{Rennspiel.spiel.renderer.render=window._r}"); lage.append(q.evaluate("()=>{const v=Rennspiel.spiel.fahrzeuge[0].vehicle;return [v.x,v.z,v.vLaengs].map(x=>Math.round(x*1000)/1000)}"))
        ok(lage[0][2] > 5 and lage[0] == lage[1] == lage[2], f'{n}: Fahren unabhängig von der Ansicht {lage}')
        r = q.evaluate("()=>{const S=Rennspiel.spiel,k=S.kameras[0],l=[];for(let i=0;i<4;i++){k.naechsterModus();l.push(k.modus)}while(k.modus!=='oben')k.naechsterModus();return [l,localStorage.getItem('spiel.kamera.v1')]}"); ok(len(set(r[0])) == 4 and 'oben' in r[1], f'{n}: vier Ansichten, gemerkt {r}')
        q.evaluate(LAUF, 30); r = q.evaluate("()=>{const S=Rennspiel.spiel,k=S.kameras[0].kamera,v=S.fahrzeuge[0].vehicle;return [k.position.y-v.y,S.kameras[0].modus]}"); ok(r[0] > 15, f'{n}: von oben schaut wirklich von oben {r}')
        ok(not F, f'{n}: keine Fehler im Browser {F[:2]}'); b.close()
print('FEHLER: %d' % schlecht if schlecht else 'ALLES GUT'); sys.exit(1 if schlecht else 0)
