import base64, pathlib
from playwright.sync_api import sync_playwright
from base import pagina, LOGO, C
import ilu
b64 = lambda p: base64.b64encode(pathlib.Path(p).read_bytes()).decode()
OUT = pathlib.Path('out/stories'); OUT.mkdir(parents=True, exist_ok=True)
def ab(x, y, w, h): return f'position:absolute;left:{x}px;top:{y}px;width:{w}px;' + (f'height:{h}px;' if h else '')
def marca(cor='#14243B', fundo='#14243B', traco='#fff'):
    return f'<div style="{ab(90,270,600,0)}display:flex;align-items:center;gap:14px;font:800 30px Archivo;color:{cor}">{LOGO(52, fundo, traco)}Qual Levar</div>'
def sticker(linhas, x=140, y=1180, w=800):
    ops = ''.join(f'<div style="border-top:2px solid #e5e5e5;padding:26px 0;text-align:center;font:600 34px Archivo;color:#2D5BFF">{o}</div>' for o in linhas[1:])
    return (f'<div style="{ab(x,y,w,0)}background:#fff;border-radius:28px;box-shadow:0 8px 30px #0002;overflow:hidden;outline:4px dashed #FF3B6B;outline-offset:10px">'
            f'<div style="padding:30px;text-align:center;font:800 32px Archivo;color:#111;text-transform:uppercase">{linhas[0]}</div>{ops}</div>'
            f'<div style="{ab(x,y+w*0+ (len(linhas))*92+40,w,0)}text-align:center;font:600 22px Archivo;color:#FF3B6B">figurinha nativa, adicionada no app (só nesta prévia)</div>')
S = []
S.append(('s1-enquete-ar', f'''<div class="s" style="background:{C['ceu']}">{marca()}
<div style="{ab(90,370,900,0)}" class="h"><div class="h" style="font-size:104px">Sem mentir: <em>em quantos graus</em> fica o ar aí?</div></div>
<div style="{ab(240,800,600,0)}">{ilu.ar(600, '— °')}</div>{sticker(['Temperatura do ar', '17 a 20 °C', '21 a 23 °C', '24 °C ou mais'], 190, 1110, 700)}</div>'''))
S.append(('s2-quiz-lavadora', f'''<div class="s" style="background:{C['amarelo']}">{marca()}
<div style="{ab(90,370,900,0)}"><div class="h" style="font-size:100px">Uma lavadora de 12 kg lava 12 kg de roupa…</div></div>
<div style="{ab(640,760,300,0)}">{ilu.lavadora(260, '#fff')}</div>{sticker(['Teste rápido', 'seca', 'molhada'], 190, 1120, 700)}</div>'''))
capa = b64('out/feed/n03-duas-letras/slide-01.png')
S.append(('s3-novo-post', f'''<div class="s" style="background:{C['tinta']};color:#fff">{marca('#fff', '#fff', '#14243B')}
<div style="{ab(90,370,900,0)}"><div class="k" style="color:#FFC83D;margin-bottom:26px">Novo no feed</div><div class="h" style="font-size:96px;color:#fff">Duas letras de diferença. <em style="color:#FFC83D">Duas TVs diferentes.</em></div></div>
<div style="{ab(300,820,480,600)}background:url(data:image/png;base64,{capa}) center/cover;border-radius:24px;transform:rotate(-3deg);box-shadow:0 30px 60px #0006"></div>
<div style="{ab(90,1500,900,0)}text-align:center;font:700 34px Archivo;color:#fff">Toque no post para ver a ficha lado a lado →</div></div>'''))
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1080, 'height': 1920})
    for nome, h in S:
        pg.set_content(pagina(h, 1080, 1920)); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(80)
        pg.screenshot(path=str(OUT / f'{nome}.png'))
    b.close()
print('ok')
