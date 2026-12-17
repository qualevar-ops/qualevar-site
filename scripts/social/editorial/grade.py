import base64, pathlib
from playwright.sync_api import sync_playwright
from base import pagina, LOGO
ORDEM = ['n02-dado-60hz', 'n01-tv-dobro-do-preco', 'n06-lavadora-roupa-seca', 'n03-duas-letras', 'n04-ar-35-graus', 'n09-mais-barato', 'n05-geladeira-glossario', 'n07-nao-pague-mais', 'n08-micro-ondas-travessa']
b64 = lambda p: base64.b64encode(pathlib.Path(p).read_bytes()).decode()
tiles = ''.join(f'<div style="height:519px;background:url(data:image/png;base64,{b64(f"out/feed/{n}/slide-01.png")}) center/cover"></div>' for n in ORDEM)
corpo = f'''<div class="s" style="background:#fff;font-family:Archivo;color:#111">
<div style="padding:60px 40px 0;display:flex;align-items:center;gap:56px">{LOGO(190)}
<div style="display:flex;gap:70px;font:600 30px Archivo;text-align:center"><div>9<br><span style="font-weight:400;font-size:26px">posts</span></div><div>4<br><span style="font-weight:400;font-size:26px">seguidores</span></div><div>16<br><span style="font-weight:400;font-size:26px">seguindo</span></div></div></div>
<div style="padding:28px 40px 0;font:700 30px Archivo">Qual Levar</div>
<div style="padding:8px 40px 0;font:400 28px/1.4 Archivo">Comprar bem é saber escolher.<br>Comparações com dados de fontes oficiais. Comissão nunca muda o ranking.<br><b style="color:#00376B">qualevar.com.br</b></div>
<div style="display:flex;justify-content:space-around;margin-top:40px;border-top:1px solid #ddd;padding:22px 0;font:600 26px Archivo;opacity:.8"><span style="border-bottom:3px solid #111;padding-bottom:16px">▦ Posts</span><span>▷ Reels</span><span>◎ Marcados</span></div>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px">{tiles}</div></div>'''
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1170, 'height': 2300})
    pg.set_content(pagina(corpo, 1170, 2300)); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(100)
    pg.screenshot(path="out/grade.png", clip={"x":0,"y":0,"width":1170,"height":2140}); b.close()
print('ok')
