# Voreinstellung Grafik (23.12.2026): alle vier Spiele starten frisch mit Ultra, auch wenn vorher alte Werte gespeichert waren; eigene Wahl und „Auto“ bleiben gespeichert.
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0
def ok(b, t):
    global schlecht
    print(('ok   ' if b else 'FEHL ') + t, flush=True); schlecht += 0 if b else 1
ST = "()=>[Rennspiel.Grafik.stufe,Rennspiel.Grafik.auto.an]"; BEREIT = "()=>window.Rennspiel&&Rennspiel.spiel"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    for n in ('Autorennen', 'Motorrad', 'Monster', 'LKW'):
        c = b.new_context(viewport={'width': 640, 'height': 360}); q = c.new_page(); F = []; q.on('pageerror', lambda e: F.append(str(e)[:200])); U = 'file://' + W + '/' + n + '.html'
        lade = lambda: (q.goto(U), q.wait_for_function(BEREIT, timeout=90000), q.wait_for_timeout(300))
        q.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('spiel.grafikauto.v1','{\"an\":true,\"l\":{}}');['lkw','monster','motorrad','rennspiel'].forEach(k=>localStorage.setItem(k+'.grafik.v1','normal'))}")
        lade(); a = q.evaluate(ST); ok(a == ['ultra', False], f'{n}: startet mit {a[0]}, Auto {a[1]}')
        q.evaluate("()=>{const S=Rennspiel.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo'}))}"); q.wait_for_timeout(1500); ok(q.evaluate(ST)[0] == 'ultra', f'{n}: auch im Rennen Ultra')
        q.evaluate("()=>Rennspiel.Grafik.waehlen('schoen')"); lade(); ok(q.evaluate(ST) == ['schoen', False], f'{n}: eigene Wahl bleibt'); q.evaluate("()=>Rennspiel.Grafik.waehlen('auto')"); lade(); ok(q.evaluate(ST)[1], f'{n}: Auto bleibt wählbar'); ok(not F, f'{n}: keine Fehler {F[:2]}'); c.close()
    b.close()
print('FEHLER: %d' % schlecht if schlecht else 'ALLES GUT'); sys.exit(1 if schlecht else 0)
