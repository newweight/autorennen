# Wetter und Wind wirken in ALLEN vier Spielen auf Bremsweg, Kurvenfahrt und Beschleunigung (23.12.2026). Misst im echten Spiel (Browser) mit dem Fahrzeug des Spielers.
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0
def ok(b, t):
    global schlecht
    print(('ok   ' if b else 'FEHL ') + t); schlecht += 0 if b else 1
MESS = """([w,wind,mon])=>{const R=Rennspiel,S=R.spiel;S.laeuft=false;if(R.Grafik&&R.Grafik.auto)R.Grafik.waehlen('normal');
const e={streckeId:'wiese',gegner:1,modus:'solo',spielart:'rennen',wetter:w,windStaerke:wind,windRichtung:90,jahreszeit:w==='schnee'||w==='hagel'?'winter':'sommer',tageszeit:'tag',fahrhilfe:'aus',fahrhilfen:['aus','aus']};
if(mon&&R.Monster){R.Monster.wetterWahl=wind>0?'sturm':w}
S.rennenStarten(Object.assign({},S.einstellungen,mon?(R.Monster.einst?R.Monster.einst('arena'):{}):{},e));
const u=S.wetter&&S.wetter.umwelt?S.wetter.umwelt():null,f=S.fahrzeuge[0],P=f.vehicle,dt=1/60,neu=()=>{const v=new R.Vehicle(f.auto.fahrwerte,{tempoKlasse:S.tempoKlasse});v.setzen(0,0,0);v.untergrund='strasse';if(P.lkw)v.lkw=R.LKW.Kern.neu();return v};
const fahr=(v,s,c)=>{for(let i=0;i<s*60;i++)v.schritt(dt,c,null,u)};
let v=neu();fahr(v,2.5,{gas:1,bremse:0,lenkung:0});const an=v.vLaengs;
v=neu();v.vLaengs=22;let n=0,x=v.x,z=v.z;while(v.vLaengs>0.5&&n++<2000)v.schritt(dt,{gas:0,bremse:1,lenkung:0},null,u);const br=Math.hypot(v.x-x,v.z-z);
v=neu();v.vLaengs=20;fahr(v,1.2,{gas:.5,bremse:0,lenkung:1});const k=Math.abs(v.heading)/1.2;
v=neu();v.vLaengs=25;fahr(v,2,{gas:.6,bremse:0,lenkung:0});const seit=Math.abs(v.x);
return {art:S.wetter&&S.wetter.wetterArt,u,an:+an.toFixed(2),br:+br.toFixed(1),k:+k.toFixed(3),seit:+seit.toFixed(2)}}"""
with sync_playwright() as p:
    for n in ['Autorennen', 'Motorrad', 'LKW', 'Monster']:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); q = b.new_page(viewport={'width': 480, 'height': 270}); F = []; q.on('pageerror', lambda e: F.append(str(e)[:200])); q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(500); m = n == 'Monster'
        T = q.evaluate(MESS, ['klar', 0, m])
        for w in ['regen', 'schnee', 'hagel']:
            r = q.evaluate(MESS, [w, 0, m]); ok(r['art'] == w and r['br'] > T['br'] * 1.08 and r['k'] <= T['k'] and r['an'] <= T['an'] and (r['k'] < T['k'] * 0.99 or r['an'] < T['an'] * 0.97), f"{n} {w}: Bremsweg {T['br']} → {r['br']} m, Kurve {T['k']} → {r['k']} rad/s, nach 2,5 s {T['an']} → {r['an']} m/s")
        r = q.evaluate(MESS, ['klar', 5, m]); ok(r['seit'] > T['seit'] + 0.15, f"{n} Sturm: seitlich versetzt {T['seit']} → {r['seit']} m"); ok(not F, f'{n}: keine Fehler {F[:1]}'); b.close()
print('FEHLER: %d' % schlecht if schlecht else 'ALLES GUT'); sys.exit(1 if schlecht else 0)
