# Unterwasser: unter dem Glasdach ist es trocken (23.12.2026) – keine Fische, Rochen, Wale, Blasen, Korallen, kein Tang, U-Boot … in der Röhre. Misst alle Spiele und Grafikstufen über 3 Minuten Schwimmzeit.
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0
def ok(b, t):
    global schlecht
    print(('ok   ' if b else 'FEHL ') + t, flush=True); schlecht += 0 if b else 1
START = """([mon,stufe])=>{const R=Rennspiel,S=R.spiel;S.laeuft=false;if(R.Grafik.auto)R.Grafik.waehlen(stufe);if(mon)R.Monster.wahl='unterwasser';const e={streckeId:'unterwasser',gegner:1,modus:'solo',spielart:'rennen',tageszeit:'tag'};S.rennenStarten(Object.assign({},S.einstellungen,mon?R.Monster.einst('unterwasser'):{},e));if(S.autopilot)S.autopilot(0,true)}"""
MESS = """n=>{const S=Rennspiel.spiel,st=S.strecke,sp=st.spline,P=[];for(const e of (st.katalog&&st.katalog.glasTunnel)||[])for(let s=e.s0;s<=e.s1;s+=2){const p=sp.punktBei(s);P.push([p.x,p.z,st.hoeheAn(p.x,p.z)])}
const innen=(x,y,z)=>{for(const p of P){const d=Math.hypot(p[0]-x,p[1]-z);if(d<12.8&&y>p[2]-3&&Math.hypot(d,Math.max(0,y-p[2]))<12.8)return true}return false};
const r=S.renderer;r.render=()=>{};window._n=window._n||performance.now();performance.now=()=>window._n;const T={},m=new THREE.Matrix4(),v=new THREE.Vector3(),mal=[];let sprung=0;const alt={};
const pruef=(alle)=>{S.szene.updateMatrixWorld(true);S.szene.traverseVisible(o=>{const N=o.name||'';if(!alle&&!/^(Ozean_|Blasen|Welt_uboot)/.test(N))return;if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);v.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);if(v.y>-500&&innen(v.x,v.y,v.z)){T[N]=(T[N]||0)+1}if(/^Ozean_/.test(N)){const k=N+i,a=alt[k];if(a&&!alle)sprung=Math.max(sprung,Math.hypot(v.x-a[0],v.y-a[1],v.z-a[2]));alt[k]=[v.x,v.y,v.z]}}}else if(o.isPoints&&N==='Blasen'){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>-500&&innen(p.getX(i),p.getY(i),p.getZ(i)))T[N]=(T[N]||0)+1}})};
for(let i=0;i<n;i++){S.uhr.letzte=window._n;window._n+=1000/60;S._frameRumpf(window._n);if(i%6===5){for(const k in alt)delete alt[k];pruef(false);S.uhr.letzte=window._n;window._n+=1000/60;S._frameRumpf(window._n);pruef(false)}}pruef(true);return {T,sprung:+sprung.toFixed(2),st:S.strecke.id||S.strecke.katalog.id,da:(S.szene.getObjectByName('Ozean_fisch')||{count:-1}).count}}"""
with sync_playwright() as p:
    for n, stufe in [('Autorennen', 'normal'), ('Autorennen', 'schoen'), ('Motorrad', 'normal'), ('Monster', 'normal')]:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); q = b.new_page(viewport={'width': 320, 'height': 180}); F = []; q.on('pageerror', lambda e: F.append(str(e)[:200])); q.on('console', lambda m: F.append(m.text[:200]) if m.type == 'error' and 'Welten' in m.text else 0); q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(500)
        q.evaluate(START, [n == 'Monster', stufe]); r = q.evaluate(MESS, 3000); T = r['T']; ERL = ('Schlagloch',)
        tier = {k: v for k, v in T.items() if k.startswith(('Ozean', 'Blasen', 'Welt_', 'Korallen', 'Seetang', 'Muschel'))}; ok(not tier, f"{n} {stufe}: unter dem Glas schwimmt und wächst nichts {tier}"); ok(n == 'Monster' or (r['da'] > 0 and r['sprung'] < 1.2), f"{n} {stufe}: {r['da']} Fische da, schwimmen ohne Sprung (größter Schritt {r['sprung']} m)"); ok(not F, f'{n}: keine Fehler {F[:1]}'); print('     sonst unter dem Glas:', {k: v for k, v in T.items() if k not in tier}); b.close()
print('FEHLER: %d' % schlecht if schlecht else 'ALLES GUT'); sys.exit(1 if schlecht else 0)
