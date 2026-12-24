# 24.12.2026: Tablet nur für ein Kind · LKW-Räder stecken nicht im Belag · Start-Hinweise überdecken sich nicht. Aufruf: python3 tests/kleinigkeiten_test.py
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0
def ok(b, t, i=''):
    global schlecht
    if not b: schlecht += 1
    print(('ok   ' if b else 'FEHL ') + t, i, flush=True)
src = open(W + '/tests/stunttasten_test.py').read(); HILFE = src.split('HILFE = """')[1].split('"""')[0]
def seite(b, n, touch=False, w=1280, h=720):
    q = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch).new_page(); q.set_default_timeout(240000); q.F = []; q.on('pageerror', lambda e: q.F.append(str(e)[:200])); q.on('console', lambda m: q.F.append(m.text[:200]) if m.type == 'error' else 0)
    q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(1500); q.evaluate("()=>Rennspiel.Grafik.waehlen('normal')"); q.evaluate(HILFE); return q
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    for n in (() if 'kurz' in sys.argv else ('Autorennen', 'Motorrad', 'LKW', 'Monster')):
        for touch in (True, False):
            q = seite(b, n, touch, 1180, 820); r = q.evaluate("""()=>{const S=Rennspiel.spiel,m=S.menue;m.e.modus='zwei';m.schritt=0;m.zeichnen();const s=[...document.querySelectorAll('.menue [data-a],.menue [data-art],.menue [data-jd]')].filter(e=>e.offsetWidth&&/zwei|duell/.test(e.dataset.a||e.dataset.art||e.dataset.jd)).length;if(window.MONSTER)Rennspiel.Monster.wahl='wald';S.rennenStarten(Object.assign({},S.einstellungen,{modus:'zwei',gegner:2,streckeId:'wald'}));T.bild(5);return [s,S.kameras.length]}""")
            ok(r == [0, 1] if touch else r[0] > 0 and r[1] == 2, f'{n} {"Tablet: kein „zu zweit“, Start allein" if touch else "Tastatur: „zu zweit“ wie immer"}', r); ok(not q.F, f'{n}: keine Fehler', q.F[:2]); q.close()
    q = seite(b, 'LKW')
    r = q.evaluate("""()=>{const S=Rennspiel.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:3,streckeId:'alpen',runden:1,wetter:'klar'}));S.fahrzeuge.forEach((f,i)=>f.istSpieler&&S.autopilot(i,true));const v=new THREE.Vector3(),d=[];for(let i=0;i<3600;i++){T.bild(1);if(i%6)continue;S.fahrzeuge.forEach(f=>{if(f.ausgeschieden||f.polizei||!f.nah||f.flug&&f.flug.aktiv)return;f.mesh.updateMatrixWorld(true);f.mesh.userData.radAuf.forEach(w=>{v.set(w.x,w.y-w.r,w.z).applyMatrix4(f.mesh.matrixWorld);d.push(v.y-S.strecke.hoeheAn(v.x,v.z,f.index))})})}d.sort((a,b)=>a-b);return [d.length,d[0],d[d.length>>1]]}"""); ok(r[1] > -0.06 and 0.03 < r[2] < 0.12, 'LKW Alpen: Räder nie tief im Belag', [round(x, 3) for x in r]); q.close()
    for n, m, e in (('Autorennen', 'solo', "wetter:'regen',autoIds:['troc-cabrio','troc-cabrio']"), ('Autorennen', 'zwei', "wetter:'schnee'"), ('LKW', 'zwei', "wetter:'regen'")):
        q = seite(b, n); r = q.evaluate("(m)=>{const S=Rennspiel.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:m,gegner:2,streckeId:'wald'},{%s}));T.bild(30,1);const aus=[];document.querySelectorAll('.hud').forEach(h=>{const l=['.hud-meldung','.hud-dach','.hud-countdown','.hud-hinweis','.lf-auf'].map(s=>[s,h.querySelector(s)||(s==='.lf-auf'?document.querySelector(s):null)]).filter(x=>x[1]&&x[1].textContent&&getComputedStyle(x[1]).display!=='none'&&+getComputedStyle(x[1]).opacity>.3).map(x=>{const r=x[1].getBoundingClientRect(),k=x[0]==='.hud-countdown'?r.height*.12:0;return [x[0],r.top+k,r.bottom-k]});l.forEach((a,i)=>l.forEach((c,j)=>{if(j>i&&a[1]<c[2]-3&&c[1]<a[2]-3)aus.push(a[0]+c[0])}))});return aus}" % e, m); ok(not r, f'{n} {m}: Start-Hinweise stehen untereinander', r); q.close()
    for n, ort in (('Autorennen', 'mond'), ('Motorrad', 'mond')):      # in der Magnet-Röhre voll bremsen: niemand bleibt kopfüber hängen
        q = seite(b, n); r = q.evaluate("""([ort])=>{const S=Rennspiel.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:1,streckeId:ort,runden:2,wetter:'klar'}));const i=S.fahrzeuge.findIndex(f=>f.istSpieler),f=S.fahrzeuge[i],inn=()=>!!(f.flug&&f.flug.z&&f.flug.z.mag);S.autopilot(i,true);let n=0;while(n++<12000&&!inn())T.bild(1);if(!inn())return 'keine Röhre';for(let k=0;k<30;k++)T.bild(1);S.autopilot(i,false);['ArrowDown','KeyS'].forEach(c=>window.dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c,bubbles:true})));T.bild(150);['ArrowDown','KeyS'].forEach(c=>window.dispatchEvent(new KeyboardEvent('keyup',{code:c,key:c,bubbles:true})));let k=0;while(k++<1800&&inn())T.bild(1);const v=f.vehicle||f,nq=S.strecke.spline.naechster(v.x,v.z).seitenabstand;return inn()?'hängt':[k/60,v.vLaengs,nq]}""", [ort]); ok(isinstance(r, list) and r[1] > 0 and abs(r[2]) < 3, n + ': Magnet-Röhre trägt auch nach Vollbremsung bis zum Ausgang, Ankunft in der Straßenmitte', r)
        q.screenshot(path='/tmp/roehre_%s.png' % n); q.close()
    b.close()
print('ALLES GUT' if not schlecht else f'{schlecht} FEHLER'); raise SystemExit(1 if schlecht else 0)
