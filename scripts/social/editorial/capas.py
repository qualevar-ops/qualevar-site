from playwright.sync_api import sync_playwright
from base import pagina, LOGO, C
import ilu
pts=''.join(f'<i style="width:30px;height:30px;border-radius:50%;display:block;background:{"#FFC83D" if k<51 else "#ffffff26"}"></i>' for k in range(100))
def capa(fundo, cor, kicker, titulo, extra=''):
    return f'''<div class="s" style="background:{fundo};color:{cor}">
<div style="position:absolute;left:100px;right:100px;top:330px;display:flex;justify-content:space-between;align-items:center">
<div style="display:flex;align-items:center;gap:14px;font:800 32px Archivo">{LOGO(58, cor, fundo)}Qual Levar</div><span class="k" style="opacity:.7">{kicker}</span></div>
<div style="position:absolute;left:100px;right:100px;top:560px"><div class="h" style="font-size:150px;color:{cor}">{titulo}</div></div>{extra}
<div style="position:absolute;left:100px;right:100px;top:1560px;height:3px;background:{cor};opacity:.25"></div></div>'''
CAPAS = [('r1-metade-60hz', capa(C['tinta'], '#fff', 'Dado', 'Metade das TVs ainda tem <em style="color:#FFC83D">60 Hz.</em>', f'<div style="position:absolute;left:100px;top:1110px;display:grid;grid-template-columns:repeat(20,30px);gap:14px 14.5px">{pts}</div>')),
         ('r2-duas-letras', capa('#fff', '#14243B', 'Parecem iguais', 'Duas letras, <em>outra TV.</em>',
          '<div class="mono" style="position:absolute;left:100px;top:1200px;font-size:96px;color:#14243B">55QNED80<span style="background:#FFC83D">SR</span>A</div>')),
         ('r3-ar-no-teste', capa(C['ceu'], '#14243B', 'Ar-condicionado', '12.000 BTUs na caixa. <em>E no teste?</em>', f'<div style="position:absolute;left:100px;top:1270px">{ilu.ar(560, "23°", False)}</div><div style="position:absolute;left:820px;top:1130px">{ilu.termometro(100, 0.82)}</div>'))]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for nome, h in CAPAS:
        pg = b.new_page(viewport={'width': 1080, 'height': 1920}); pg.set_content(pagina(h, 1080, 1920)); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(80)
        pg.screenshot(path=f'out/reels/capa-{nome}.jpg', type='jpeg', quality=92); pg.close()
    b.close()
print('ok')
