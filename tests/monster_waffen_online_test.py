# 24.12.2026: Monster-Waffen online (Jonas Stadion): Host schießt mit 9, 0, ß – Gast und Host sehen dasselbe, der Server rechnet Schaden, Netz und Ausrutschen, Sperrzeit gilt auch gegen Schummeln.
import os, sys, socket, subprocess, time
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0; B = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
def ok(b, t, i=''):
    global schlecht
    print(('ok   ' if b else 'FEHL ') + t, i, flush=True); schlecht += 0 if b else 1
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen(['node', W + '/server/server.js', '--port', str(port), '--host', '127.0.0.1', '--motorrad'], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True); time.sleep(2.5); U = 'http://127.0.0.1:%d/Monster.html' % port
LOBBY = "()=>{const u=Rennspiel.spiel.menue.onlineUi;return u&&u.lobby&&u.ansicht==='lobby'}"
MERK = "()=>{window.G={feuer:0,netz:0,rutsch:0,netze:0,oel:0,min:100,text:[]};const M=Rennspiel.Monster,b=M.ui.blase;const z=M.online.zustand;M.online.zustand=function(){const r=z.apply(this,arguments);const w=M.show,S=Rennspiel.spiel._waff;if(!w||!S)return r;w.trucks.forEach((k,i)=>{if(k.feuerT>0)G.feuer|=1<<i;if(k.netz>0)G.netz|=1<<i;if(k.rutsch)G.rutsch|=1<<i;if(i)G.min=Math.min(G.min,k.kraft)});G.netze=Math.max(G.netze,S.netze.length);G.oel=Math.max(G.oel,S.oel.length);return r};new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{if(n.className==='mo-blase')G.text.push(n.textContent)}))).observe(document.body,{childList:true,subtree:true})}"
JAGD = "()=>{const s=Rennspiel.spiel;s.input.steuerung=n=>{if(n)return{gas:0,bremse:0,lenkung:0};const v=s.fahrzeuge[0].vehicle,b=s.fahrzeuge[1].vehicle,a=Math.atan2(-(b.x-v.x),-(b.z-v.z)),d=Math.hypot(b.x-v.x,b.z-v.z);let w=a-v.heading;w=Math.atan2(Math.sin(w),Math.cos(w));return{gas:d>9?0.55:0,bremse:d<7&&v.vLaengs>2?0.6:0,lenkung:Math.max(-1,Math.min(1,-w*2))}}}"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); F = []
        def seite(u):
            q = b.new_context(viewport={'width': 560, 'height': 330}).new_page(); q.on('pageerror', lambda e: F.append(str(e)[:200])); q.on('console', lambda m: F.append(m.text[:200]) if m.type == 'error' and 'favicon' not in m.text and '404' not in m.text else 0); q.add_init_script("try{localStorage.setItem('rennspiel.grafik','normal')}catch(e){}"); q.goto(u, timeout=120000); q.wait_for_function('()=>window.Rennspiel&&Rennspiel.spiel', timeout=90000); q.wait_for_timeout(900); return q
        h = seite(U); h.keyboard.press('KeyO'); h.wait_for_timeout(500); h.click('[data-a="erstellen"]'); h.wait_for_function(LOBBY, timeout=15000); code = h.evaluate("()=>Rennspiel.spiel.menue.onlineUi.lobby.code"); h.evaluate("()=>Rennspiel.spiel.menue.onlineUi.verb.senden({t:'einstellungen',einstellungen:{gegner:0}})")
        g = seite(U + '?raum=' + code); g.wait_for_timeout(700)
        if not g.evaluate(LOBBY): g.keyboard.press('Enter')
        g.wait_for_function(LOBBY, timeout=20000); g.click('[data-a="bereit"]'); h.wait_for_timeout(600); h.click('[data-a="start"]')
        for q in (h, g): q.wait_for_function("()=>Rennspiel.spiel.zustand==='online'&&Rennspiel.spiel.rennen&&Rennspiel.spiel.rennen.gasErlaubt", timeout=90000); q.evaluate(MERK)
        ok(h.locator('.kr-leiste button').count() == 3, 'drei Knöpfe online'); LAGE = "()=>{const f=Rennspiel.spiel.fahrzeuge,a=f[0].vehicle,b=f[1].vehicle,x=b.x-a.x,z=b.z-a.z,w=Math.atan2(-x,-z)-a.heading;return [Math.hypot(x,z),Math.abs(Math.atan2(Math.sin(w),Math.cos(w)))]}"
        g.evaluate("()=>{Rennspiel.spiel.input.steuerung=n=>({gas:n?0:0.6,bremse:0,lenkung:0})}"); g.wait_for_timeout(1900); g.evaluate("()=>{const s=Rennspiel.spiel;s.input.steuerung=n=>({gas:0,bremse:!n&&s.fahrzeuge[0].vehicle.vLaengs>1?1:0,lenkung:0})}"); h.evaluate(JAGD)
        def ran(weit=14):
            for _ in range(75):
                l = h.evaluate(LAGE)
                if 5 < l[0] < weit and l[1] < 0.2: break
                h.wait_for_timeout(150)
            return l
        l = ran()
        print('     Abstand, Winkel:', [round(x, 2) for x in l])
        # Öl: direkt vor dem Gast wegfahren geht nicht zuverlässig → Host legt Öl, der Gast fährt gleich durch die Pfützen
        h.keyboard.press('Digit9'); h.wait_for_timeout(2600); l = ran(25); h.keyboard.press('Digit0'); h.wait_for_timeout(700); g.screenshot(path=B + '/mwo_netz.png'); h.wait_for_timeout(1500)
        a, c = h.evaluate('()=>G'), g.evaluate('()=>G'); ok(a['feuer'] == 1 and c['feuer'] == 2, 'Feuer: beide sehen es am richtigen Truck', [a['feuer'], c['feuer']]); ok(a['min'] < 95, 'Feuer kostet den Gast Kraft', a['min']); ok(a['netz'] == 2 and c['netz'] == 1, 'Netz: der Gast ist gefangen, beide sehen es', [a['netz'], c['netz'], a['netze'], c['netze']])
        ok(any('Gefangen' in t or 'brennst' in t for t in c['text']) and any('FEUER' in t for t in a['text']), 'Texte kommen beim Richtigen an', [a['text'][:4], c['text'][:4]])
        # Schummeln: 20-mal Feuer senden – die Sperrzeit am Server hält
        n0 = h.evaluate("()=>G.text.filter(t=>t.includes('FEUER')).length"); h.evaluate("()=>{const u=Rennspiel.spiel.online;let i=0;const t=setInterval(()=>{const s=u.verb.senden;u.verb.senden=function(m){if(m&&m.n!==undefined)m.w=1;return s.call(this,m)};if(++i>0)clearInterval(t)},10)}"); h.wait_for_timeout(8500); n1 = h.evaluate("()=>G.text.filter(t=>t.includes('FEUER')).length"); ok(n1 - n0 <= 2, 'Sperrzeit gilt auch bei Dauerfeuer vom Client', [n0, n1])
        g.keyboard.press('Minus'); g.wait_for_timeout(1500); h.evaluate(JAGD.replace('d>9?0.55:0', '0.6').replace('d<7&&v.vLaengs>2?0.6:0', '0')); h.wait_for_timeout(9000); a, c = h.evaluate('()=>G'), g.evaluate('()=>G')
        ok(a['oel'] >= 2 and c['oel'] >= 2, 'Öl liegt auf beiden Bildschirmen', [a['oel'], c['oel']]); tausch = ((a['rutsch'] & 1) << 1) | ((a['rutsch'] >> 1) & 1); ok(a['rutsch'] > 0 and tausch == c['rutsch'], 'im Öl rutscht einer aus, beide sehen denselben Truck', [a['rutsch'], c['rutsch']])
        ok(not F, 'keine Fehler', F[:3]); b.close()
finally: srv.kill()
print('FEHLER: %d' % schlecht if schlecht else 'ALLES GUT'); sys.exit(1 if schlecht else 0)
