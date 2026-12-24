# 24.12.2026: Tuning-Teile wirken wirklich beim Fahren und die Werkstatt schreibt es dran (pimp/wirkung.js). Aufruf: python3 tests/tuning_wirkung_test.py [Bilderordner]
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B = sys.argv[1] if len(sys.argv) > 1 else '/tmp'; schlecht = 0; src = open(W + '/tests/stunttasten_test.py').read(); HILFE = src.split('HILFE = """')[1].split('"""')[0]
def ok(b, t, i=''):
    global schlecht
    if not b: schlecht += 1
    print(('ok   ' if b else 'FEHL ') + t, i, flush=True)
MESS = """([id,look,spielart])=>{const R=Rennspiel,S=R.spiel,P=R.Pimp;if(R.Heute)R.Heute.pause=true;P.setzen('Jonas',id,'frei',look||{});S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:2,streckeId:'wueste',runden:9,wetter:'klar',spass:false,zauber:false,schaden:false,autoIds:[id,id],fahrer:['Jonas','Emmy'],zufall:false,tiere:false,schwierigkeit:'mittel'},spielart||{}));
  const v=S.fahrzeuge[0].vehicle,d=v.daten,ki=S.fahrzeuge[1].vehicle.daten,o={vMax:d.vMax,z:d.beschleunigung,g:d.grip*(d.halt||1),b:d.bremsen,w:d.wendigkeit,ki:ki.grip*(ki.halt||1)/S.fahrzeuge[1].auto.fahrwerte.grip};
  const F=(s,n,vor)=>{const f=new R.Vehicle(S.fahrzeuge[0].auto.fahrwerte,{tempoKlasse:'normal'});f.daten=Object.assign({},d);f.untergrund='strasse';f.vLaengs=vor||0;for(let i=0;i<n;i++)f.schritt(1/60,s);return f};
  o.top=F({gas:1,bremse:0,lenkung:0},60*60).vLaengs*3.6;let t=0;const a=F({gas:1},0);while(a.vLaengs<27.8&&t<3600){a.schritt(1/60,{gas:1,bremse:0,lenkung:0});t++}o.auf100=t/60;const c=F({},0,27.8),x=c.x,z=c.z;t=0;while(c.vLaengs>0.3&&t++<900)c.schritt(1/60,{gas:0,bremse:1,lenkung:0});o.bremsweg=Math.hypot(c.x-x,c.z-z);const k=F({},0,30);let w=0,al=null;for(let i=0;i<120;i++){k.vLaengs=30;k.schritt(1/60,{gas:0.5,bremse:0,lenkung:1});const g=k.weltGeschwindigkeit(),q=Math.atan2(g.x,g.z);if(al!==null&&i>50){const e=q-al;w+=Math.abs(Math.atan2(Math.sin(e),Math.cos(e)))}al=q}o.kurve=30/(w/(69/60));return o}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    for spiel, autos in (('Autorennen', ['troc-cabrio', 'porsche-911', 'formel']), ('Motorrad', ['superbike', 'crossmaschine'])):
        q = b.new_page(viewport={'width': 1280, 'height': 720}); q.set_default_timeout(280000); F = []; q.on('pageerror', lambda e: F.append(str(e)[:200])); q.on('console', lambda m: F.append(m.text[:200]) if m.type == 'error' else 0)
        q.goto('file://' + W + '/' + spiel + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(1300); q.evaluate("()=>Rennspiel.Grafik.waehlen('normal')"); q.evaluate(HILFE); auto = spiel == 'Autorennen'
        for a in autos:
            s = q.evaluate(MESS, [a, None, None]); kurve = {'heck': 'riese', 'front': 'gross', 'reifen': 'b4'} if auto else {'front': 'winglets', 'reifen': 'b4', 'daempfer': 'rot'}; gerade = {'auspuff': 'titan', 'spass': 'duese', 'dach': 'hutze'} if auto else {'auspuff': 'titan', 'heck': 'hoecker'}
            k = q.evaluate(MESS, [a, kurve, None]); g = q.evaluate(MESS, [a, gerade, None]); r = lambda x: {n: round(x[n], 2) for n in ('top', 'auf100', 'bremsweg', 'kurve')}
            ok(k['kurve'] < s['kurve'] * 0.93 and k['top'] < s['top'] and k['bremsweg'] < s['bremsweg'], f'{a}: Kurven-Tuning = mehr Kurve, kürzerer Bremsweg, etwas weniger Spitze', [r(s), r(k)]); ok(g['top'] > s['top'] and g['auf100'] < s['auf100'], f'{a}: Motor-Tuning = schneller und besserer Anzug', r(g))
            ok(1 < k['ki'] < k['g'] / s['g'], f'{a}: Computer bekommt einen Teil davon', round(k['ki'], 3))
        a = autos[1]; v = q.evaluate(MESS, [a, {'heck': 'riese'} if auto else {'front': 'winglets'}, {'spielart': 'pokal'}]); s = q.evaluate(MESS, [a, None, None]); ok(abs(v['g'] - s['g']) < 1e-9, 'Pokal (Verdienen): frei gewählte Teile zählen dort nicht')
        # Werkstatt: jede Kachel mit Wirkung beschriftet, Tafel ändert sich
        q.evaluate("()=>{const S=Rennspiel.spiel;S.zumMenue&&S.zumMenue();S.menue.garageOeffnen()}"); q.wait_for_timeout(500)
        r = q.evaluate("""(a)=>{const w=Rennspiel.Pimp.offen,W=Rennspiel.Pimp.W;w.id=a;w.laden();w.look={};w.bauen(false);const fehlt=[];Object.keys(W.TAB).forEach(g=>{w.gruppe=g;w.zeichnen();Rennspiel.Pimp.TEILE[g].forEach(t=>{if(!W.TAB[g][t.id])fehlt.push(g+':'+t.id)});if(document.querySelectorAll('.wk-raster .wk-t').length!==document.querySelectorAll('.wk-raster .wk-w').length)fehlt.push(g)});w.gruppe=window.MOTORRAD?'reifen':'heck';w.zeichnen();const t0=document.querySelector('.wk-tafel').textContent;w.waehlen(w.gruppe,window.MOTORRAD?'b4':'riese');const t1=document.querySelector('.wk-tafel').textContent,f=document.querySelector('.wk-feld').getBoundingClientRect(),l=document.querySelector('.wk-tafel').getBoundingClientRect();return {fehlt,neu:t0!==t1,satz:document.querySelector('.wk-satz').textContent,passt:l.bottom<=f.bottom+1&&l.right<=f.right+1}}""", autos[0])
        ok(not r['fehlt'] and r['neu'] and r['passt'], spiel + ': jede Kachel sagt ihre Wirkung, die Tafel ändert sich', r); q.wait_for_timeout(600); q.screenshot(path=B + f'/tw_{spiel}.png')
        q.set_viewport_size({'width': 844, 'height': 390}); q.wait_for_timeout(500); q.screenshot(path=B + f'/tw_{spiel}_klein.png'); ok(q.evaluate("()=>{const r=document.querySelector('.wk-raster').getBoundingClientRect();return r.height>70}"), spiel + ' Handy: Kacheln bleiben erreichbar', q.evaluate("()=>document.querySelector('.wk-raster').getBoundingClientRect().height")); ok(not F, spiel + ': keine Fehler', F[:3]); q.close()
    b.close()
print('ALLES GUT' if not schlecht else f'{schlecht} FEHLER'); raise SystemExit(1 if schlecht else 0)
