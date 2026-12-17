import sys, pathlib
from playwright.sync_api import sync_playwright
from base import pagina
import posts
OUT = pathlib.Path('out/feed'); OUT.mkdir(parents=True, exist_ok=True)
sel = sys.argv[1:]
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1080, 'height': 1350})
    for nome, f in posts.POSTS:
        if sel and not any(nome.startswith(s) for s in sel): continue
        d = OUT / nome; d.mkdir(exist_ok=True)
        for k, s in enumerate(f()):
            pg.set_content(pagina(s)); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(80)
            pg.screenshot(path=str(d / f'slide-{k+1:02d}.png'))
        print(nome, 'ok')
    b.close()
