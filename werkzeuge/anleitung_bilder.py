# Bilder und Streckendaten für die Anleitung (src/ui/anleitung/): je Spiel die vier Ansichten, je Strecke ein Bild, dazu Streckenform, Länge und Höhenunterschied.
# Aufruf: python3 werkzeuge/anleitung_bilder.py [ansichten|strecken|krass]   (braucht playwright + pillow)
import io, json, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); Z = W + '/src/ui/anleitung/'; WAS = sys.argv[1:] or ['ansichten', 'strecken', 'krass']
LAUF = """n=>{const S=Rennspiel.spiel;S.laeuft=false;if(!window._n){window._n=performance.now();performance.now=()=>window._n}const r=S.renderer,a=r.render;for(let i=0;i<n;i++){r.render=i<n-3?()=>{}:a;S.uhr.letzte=window._n;window._n+=1000/60;S._frameRumpf(window._n)}r.render=a}"""
AUS = """()=>{const s=document.createElement("style");s.textContent="body *{visibility:hidden!important}.nurbild{visibility:visible!important}";document.head.appendChild(s);Rennspiel.spiel.renderer.domElement.classList.add("nurbild")}"""
def bild(q, name, breite=560):
    im = Image.open(io.BytesIO(q.screenshot(type='png'))).convert('RGB'); im.resize((breite, breite * 9 // 16), Image.LANCZOS).save(Z + 'bilder/' + name + '.jpg', quality=80, optimize=True, progressive=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    def seite(n):
        q = b.new_context(viewport={'width': 1120, 'height': 630}).new_page(); q.set_default_timeout(180000); q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(1500); q.evaluate("()=>{Rennspiel.spiel.laeuft=false;Rennspiel.Grafik.waehlen('ultra')}"); return q
    if 'ansichten' in WAS:
        for n, auto in (('Autorennen', 'troc-cabrio'), ('Motorrad', 'crossmaschine'), ('Monster', 'monster-dino'), ('LKW', 'lkw-kipper')):
            q = seite(n); q.evaluate("""([n,a])=>{const R=Rennspiel,S=R.spiel,o={modus:'solo',gegner:3,autoIds:[a,a],streckeId:'wiese',wetter:'klar',tageszeit:'tag',jahreszeit:'sommer',runden:3};if(n==='Monster'){R.Monster.wahl=R.Monster.arena.id;delete o.streckeId;delete o.tageszeit;delete o.runden}S.rennenStarten(Object.assign({},S.einstellungen,o));S.autopilot(0,true)}""", [n, auto]); q.evaluate(LAUF, 760 if n == 'Motorrad' else 560); q.evaluate(AUS)
            for i, m in enumerate(('verfolger', 'cockpit', 'weit', 'oben')):
                q.evaluate("i=>{const k=Rennspiel.spiel.kameras[0];k._gemerkt=true;k._motoStart=true;k.modusIndex=i;k._erstesMal=true}", i); q.evaluate(LAUF, 5); q.wait_for_timeout(150); bild(q, 'sicht_' + n.lower() + '_' + m); print(n, m, flush=True)
            q.close()
    if 'krass' in WAS:      # die acht Sondertasten: auslösen, halten und nach n Bildern fotografieren (Motorrad: Kamera von schräg hinten)
        MON = (('hupf', 32), ('trick', 34), ('rakete', 40), ('riese', 50), ('fluegel', 55), ('magnet', 45), ('beben', 26), ('zufall', 24)); MOT = (('sprung', 32, .7, 5.2, 1.2), ('drehung', 32, .5, 5, 1), ('backflip', 36, 1.35, 5.2, .8), ('superman', 48, 1.3, 4.8, .6), ('handstand', 52, 1.2, 5, 1), ('wheelie', 90, 1.25, 4.6, 1), ('stoppie', 40, 1.25, 4.6, 1), ('burnout', 100, .8, 6, 1.7))
        for n, auto, l in (('Monster', 'monster-dino', MON), ('Motorrad', 'crossmaschine', MOT)):
            for i, (art, warten, *nah) in enumerate(l):
                q = seite(n); q.evaluate("""([n,a])=>{const R=Rennspiel,S=R.spiel,o={modus:'solo',gegner:n==='Monster'?3:0,autoIds:[a,a],streckeId:'regenbogenland',wetter:'klar',tageszeit:'tag',jahreszeit:'sommer',runden:3,spass:false,zauber:false};if(n==='Monster'){R.Monster.wahl=R.Monster.arena.id;delete o.streckeId;delete o.tageszeit;delete o.runden}R.Krass.wahl='an';S.rennenStarten(Object.assign({},S.einstellungen,o));S.autopilot(0,true);const k=S.kameras[0];k._gemerkt=true;k._motoStart=true;k.modusIndex=0;k._erstesMal=true}""", [n, auto])
                q.evaluate(LAUF, 330 + 20 * i); q.evaluate("a=>{const S=Rennspiel.spiel,X=Rennspiel.Krass;S._krass.fz[0].kraft=100;if(a==='zufall'){const U=X.spiel.UEBER;Object.keys(U).forEach(k=>{if(k!=='party')delete U[k]})}if(a==='burnout'){S.autopilot(0,false);S.fahrzeuge[0].vehicle.vLaengs=0;const st=S.input.steuerung.bind(S.input);S.input.steuerung=n=>Object.assign({},st(n),{lenkung:-.5,gas:0})}X.halten(S,0,a,true);X.tu(S,0,a)}", art); q.evaluate(LAUF, warten); q.evaluate(AUS)
                if nah: q.evaluate("""a=>{const S=Rennspiel.spiel,f=S.fahrzeuge[0],p=f.mesh.position,h=f.vehicle.heading+a[0],r=S.renderer,c=S.kameras[0].kamera.clone();c.position.set(p.x+Math.sin(h)*a[1],p.y+a[2],p.z+Math.cos(h)*a[1]);c.up.set(0,1,0);c.lookAt(p.x,p.y+.75,p.z);c.updateMatrixWorld();r.setScissorTest(false);r.setViewport(0,0,innerWidth,innerHeight);r.render(S.szene,c)}""", list(nah))
                q.wait_for_timeout(150); bild(q, 'krass_' + n.lower() + '_' + art); print(n, art, flush=True); q.close()
    if 'strecken' in WAS:
        q = seite('Autorennen'); D = {}
        for t in q.evaluate("()=>Rennspiel.trackCatalog.map(t=>t.id)"):
            r = q.evaluate("""id=>{const S=Rennspiel.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:3,streckeId:id,wetter:'klar',tageszeit:'tag',jahreszeit:'sommer'}));S.autopilot(0,true);const sp=S.strecke.spline,P=sp.punkte,n=90,o=[];let a=1e9,b=-1e9;P.forEach(p=>{const y=p.y||0;a=Math.min(a,y);b=Math.max(b,y)});const q=(v)=>Math.round(v);for(let i=0;i<n;i++){const p=P[Math.floor(i*P.length/n)];o.push(q(p.x),q(p.z))}return {l:Math.round(sp.laenge||P[P.length-1].s),h:Math.round(b-a),p:o}}""", t); D[t] = r
            q.evaluate(LAUF, 700); q.evaluate(AUS); q.evaluate("()=>{const k=Rennspiel.spiel.kameras[0];k._gemerkt=true;k.modusIndex=2;k._erstesMal=true}"); q.evaluate(LAUF, 5); q.wait_for_timeout(150); bild(q, 'strecke_' + t); print(t, r['l'], r['h'], flush=True)
        open(Z + 'strecken.js', 'w').write('// Erzeugt von werkzeuge/anleitung_bilder.py: je Strecke Länge l (m), Höhenunterschied h (m), Umriss p [x, z, …]\nwindow.ANLEITUNG_STRECKEN = ' + json.dumps(D, separators=(',', ':')) + ';\n'); q.close()
        q = seite('Monster'); q.evaluate("()=>{const R=Rennspiel,S=R.spiel;R.Monster.wahl=R.Monster.arena.id;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo'}));S.autopilot(0,true)}"); q.evaluate(LAUF, 1100); q.evaluate(AUS)
        q.evaluate("""()=>{const S=Rennspiel.spiel,A=Rennspiel.Monster.arena,r=S.renderer,c=S.kameras[0].kamera.clone();c.position.set(A.mx+120,62,A.mz+215);c.up.set(0,1,0);c.lookAt(A.mx-10,0,A.mz+20);c.updateMatrixWorld();r.setScissorTest(false);r.setViewport(0,0,innerWidth,innerHeight);r.render(S.szene,c)}"""); bild(q, 'strecke_monsterarena')
    b.close()
