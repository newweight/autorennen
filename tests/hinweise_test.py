# Erklärungen zu den Anzeigen: jede sichtbare HUD-Anzeige zeigt bei Maus und Finger einen Hinweis im Bild. Aufruf: python3 tests/hinweise_test.py [Bildordner]
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0; BILD = sys.argv[1] if len(sys.argv) > 1 else None
def ok(b, t, i=''):
    global schlecht
    if not b: schlecht += 1
    print(('ok   ' if b else 'FEHL ') + t, i, flush=True)
SOLL = {'LKW': ['.lk-h', '.lk-w', '.lf-d', '.lf-n', '.lw-h', '.lw-pct', '.lk-t', '.cp-tacho', '.cp-drehzahl', '.hud-platz', '.hud-minimap', '.hud-spiegel'], 'Autorennen': ['.hud-muenzen', '.hud-runde', '.z-beste', '.cp-mitte', '.hud-minimap'], 'Motorrad': ['.mz-m', '.mz-f', '.moto-stunt', '.hud-platz', '.hud-minimap'], 'Monster': ['.mo-kraft', '.mo-herz', '#mo-uhr', '#mo-karte2', '.kr-kraft']}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    for touch in (False, True):
        for n, sel in SOLL.items():
            if touch and n not in ('LKW', 'Motorrad'): continue
            q = b.new_context(viewport={'width': 1280, 'height': 720}, has_touch=touch).new_page(); q.set_default_timeout(240000); F = []; q.on('pageerror', lambda e: F.append(str(e)[:200]))
            q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(1500); q.evaluate("()=>Rennspiel.Grafik.waehlen('normal')")
            q.evaluate("""()=>{const R=Rennspiel,S=R.spiel;if(window.MONSTER)R.Monster.wahl=R.Monster.arena.id;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo',gegner:3,streckeId:'wald'}));S.autopilot(0,true);S.laeuft=false;let t=performance.now();const e=S.renderer.render;for(let i=0;i<420;i++){S.renderer.render=i<419?()=>{}:e;S.uhr.letzte=t;t+=1000/60;S._frameRumpf(t)}}""")
            txt = set()
            if touch: q.touchscreen.tap(640, 500); q.wait_for_timeout(400); sel = [s for s in sel if s != '.lk-t']      # erster Tipp schaltet auf Touch-Bedienung um; dort gibt es Knöpfe statt Tasten-Text
            for s in sel:
                o = q.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(x=>x.getBoundingClientRect().width>1);if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}", s)
                if not o: ok(False, f'{n}: {s} nicht zu sehen'); continue
                q.mouse.move(640, 330); q.wait_for_timeout(80); q.evaluate("()=>Rennspiel.Hinweise.weg()"); (q.touchscreen.tap if touch else q.mouse.move)(*o); q.wait_for_timeout(260)
                r = q.evaluate("()=>{const e=document.getElementById('hinweis');if(!e||!e.classList.contains('an'))return null;const b=e.getBoundingClientRect();return [e.querySelector('b').textContent,b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight]}"); txt.add(r and r[0]); print('' if r else q.evaluate("o=>{const e=document.elementFromPoint(...o);return e.outerHTML.slice(0,150)+Rennspiel.spiel.zustand}",o)) if not r else 0; ok(bool(r and r[1]), f'{n} {"Finger" if touch else "Maus"} {s}', r and r[0])
                if BILD and s in ('.lf-n', '.mo-herz') and not touch: q.screenshot(path=f'{BILD}/hinweis_{n}.png')
            ok(len(txt) == len(sel), f'{n}: jede Anzeige hat ihre eigene Erklärung', len(txt)); ok(not F, f'{n}: keine Fehler', F[:2]); q.close()
    b.close()
print('ALLES GUT' if not schlecht else f'{schlecht} FEHLER'); raise SystemExit(1 if schlecht else 0)
