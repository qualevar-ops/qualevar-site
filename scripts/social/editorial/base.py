import base64, pathlib
X = pathlib.Path(__file__).parent / 'x'
def _f(pkg, nome):
    return base64.b64encode((X / pkg / 'package/files' / nome).read_bytes()).decode()
FONTS = ''
for fam, pkg, pesos in (('Fraunces', 'fontsource-fraunces-5.3.2', ['400-normal', '400-italic', '500-normal', '600-normal', '600-italic', '700-normal']),
                        ('Archivo', 'fontsource-archivo-5.3.1', ['400-normal', '500-normal', '600-normal', '700-normal', '800-normal']),
                        ('JB', 'fontsource-jetbrains-mono-5.3.1', ['500-normal', '700-normal'])):
    for p in pesos:
        w, st = p.split('-')
        FONTS += f"@font-face{{font-family:{fam};src:url(data:font/woff2;base64,{_f(pkg, f'{pkg.split(chr(45))[1] if fam != chr(74)+chr(66) else 0}')}) format('woff2');}}" if False else ''
        nome = {'Fraunces': 'fraunces', 'Archivo': 'archivo', 'JB': 'jetbrains-mono'}[fam]
        FONTS += f"@font-face{{font-family:{fam};font-weight:{w};font-style:{st};src:url(data:font/woff2;base64,{_f(pkg, f'{nome}-latin-{w}-{st}.woff2')}) format('woff2')}}\n"

C = dict(papel='#F3EFE6', branco='#FFFFFF', tinta='#14243B', tinta2='#0E1726', amarelo='#FFC83D', azul='#2D5BFF',
         mudo='#6E7480', linha='#D8D1C3', ceu='#E4ECF5', salvia='#E2E8DF', areia='#EAE3D6')

LOGO = lambda s=48, fundo='#14243B', traco='#fff': f'<svg width="{s}" height="{s}" viewBox="0 0 130 130"><circle cx="65" cy="65" r="65" fill="{fundo}"/><circle cx="62" cy="58.5" r="31.5" fill="none" stroke="{traco}" stroke-width="11"/><path d="M72.5 80.5L90.5 99" fill="none" stroke="{traco}" stroke-width="10.5" stroke-linecap="round"/><path d="M46.5 58L61 72L96 36" fill="none" stroke="#FFC83D" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>'

CSS = """
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:#000}
.s{position:relative;overflow:hidden;color:#14243B;font-family:Archivo;-webkit-font-smoothing:antialiased}
.k{font:700 25px/1 Archivo;letter-spacing:.16em;text-transform:uppercase}
.h{font-family:Fraunces;font-weight:600;letter-spacing:-.025em;line-height:1.0}
.h em{font-style:italic;font-weight:400;letter-spacing:-.02em}
.mk{background:linear-gradient(transparent 58%,#FFC83D 58%,#FFC83D 92%,transparent 92%);padding:0 .06em}
.p{font:400 34px/1.38 Archivo}
.pm{font:500 30px/1.4 Archivo}
.mono{font-family:JB;font-weight:500;letter-spacing:-.01em}
.top{position:absolute;left:100px;right:100px;top:84px;display:flex;justify-content:space-between;align-items:center}
.rod{position:absolute;left:100px;right:100px;bottom:72px;display:flex;justify-content:space-between;align-items:center;font:600 24px/1 Archivo}
.marca{display:flex;align-items:center;gap:14px;font:800 26px/1 Archivo;letter-spacing:-.01em}
.fio{height:2px;background:currentColor;opacity:.9}
.tag{display:inline-block;font:700 22px/1 Archivo;letter-spacing:.12em;text-transform:uppercase;padding:12px 16px;border:2px solid currentColor;border-radius:100px}
"""

def pagina(corpo, w=1080, h=1350, extra=''):
    return f"<!doctype html><html><head><meta charset='utf-8'><style>{FONTS}{CSS}.s{{width:{w}px;height:{h}px}}{extra}</style></head><body>{corpo}</body></html>"

def rodape(i, n, cor='#14243B', sobre='light', fonte=''):
    fundo, traco = ('#14243B', '#fff') if sobre == 'light' else ('#FFFFFF', '#14243B')
    pg = f'<span style="opacity:.6">{i}/{n}</span>' if n > 1 else ''
    fs = f'<span style="font:500 20px/1.3 Archivo;opacity:.62;max-width:560px;text-align:right">{fonte}</span>' if fonte else pg
    return f'<div class="rod" style="color:{cor}"><div class="marca">{LOGO(44, fundo, traco)}Qual Levar</div>{fs}</div>'

def topo(kicker, direita='', cor='#14243B'):
    return f'<div class="top" style="color:{cor}"><span class="k">{kicker}</span><span class="k" style="opacity:.55">{direita}</span></div>'
