# Ilustrações vetoriais originais, em estilo de desenho técnico editorial (traço fino, cotas, um ponto de cor).
# Nenhuma representa um modelo específico: são aparelhos genéricos.
T = '#14243B'
A = '#FFC83D'

def svg(w, h, vb, corpo, extra=''):
    return f'<svg width="{w}" height="{h}" viewBox="{vb}" fill="none" stroke="{T}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" {extra}>{corpo}</svg>'

def cota_h(x1, x2, y, rot, cor=T, tam=22):
    m = (x1 + x2) / 2
    return (f'<g stroke="{cor}" stroke-width="2"><path d="M{x1} {y}H{x2}"/><path d="M{x1} {y-12}V{y+12}M{x2} {y-12}V{y+12}"/>'
            f'<path d="M{x1+14} {y-7}L{x1} {y}L{x1+14} {y+7}M{x2-14} {y-7}L{x2} {y}L{x2-14} {y+7}"/></g>'
            f'<rect x="{m-len(rot)*tam*0.33-14}" y="{y-tam*0.75}" width="{len(rot)*tam*0.66+28}" height="{tam*1.5}" fill="#F3EFE6" stroke="none"/>'
            f'<text x="{m}" y="{y+tam*0.36}" text-anchor="middle" fill="{cor}" stroke="none" font-family="JB" font-weight="500" font-size="{tam}">{rot}</text>')

def tv(w=520, tela='#1C2F4A', brilho=True, pe='pes', marca_cor=None):
    W, H = 400, 262
    g = f'<rect x="8" y="8" width="384" height="220" rx="7" fill="{T}"/><rect x="15" y="15" width="370" height="206" rx="3" fill="{tela}" stroke="none"/>'
    if brilho:
        g += '<path d="M240 15L385 15L385 120Z" fill="#ffffff" opacity=".07" stroke="none"/><path d="M15 221L120 15L170 15L60 221Z" fill="#ffffff" opacity=".05" stroke="none"/>'
    if pe == 'pes':
        g += '<path d="M70 228L52 254M330 228L348 254"/><path d="M40 254H66M334 254H360"/>'
    else:
        g += '<path d="M200 228V246"/><path d="M150 252H250"/>'
    if marca_cor:
        g += f'<circle cx="370" cy="210" r="0" fill="{marca_cor}"/>'
    return svg(w, w * H / W, f'0 0 {W} {H}', g)

def geladeira(w=300, porta=A):
    W, H = 200, 400
    g = (f'<rect x="10" y="10" width="180" height="380" rx="16" fill="#fff"/><path d="M10 140H190"/>'
         f'<path d="M30 46V104M30 168V262" stroke-width="6"/><rect x="138" y="30" width="34" height="18" rx="4" fill="{porta}" stroke-width="2"/>'
         '<path d="M30 390V396M170 390V396" stroke-width="5"/>')
    return svg(w, w * H / W, f'0 0 {W} {H}', g)

def lavadora(w=320, agua='#BFD6EC'):
    W, H = 220, 260
    g = (f'<rect x="10" y="10" width="200" height="240" rx="14" fill="#fff"/><path d="M10 58H210"/>'
         f'<circle cx="40" cy="34" r="10"/><path d="M64 34H110"/><rect x="150" y="24" width="44" height="20" rx="4" fill="{A}" stroke-width="2"/>'
         f'<circle cx="110" cy="150" r="64" fill="#EEF2F6"/><circle cx="110" cy="150" r="48" fill="{agua}" stroke-width="2"/>'
         '<path d="M70 160C90 150 130 172 150 158" stroke-width="2" opacity=".6"/>')
    return svg(w, w * H / W, f'0 0 {W} {H}', g)

def ar(w=620, visor='24°', vento=True):
    W, H = 420, 210
    g = (f'<rect x="10" y="10" width="400" height="104" rx="22" fill="#fff"/><path d="M34 86H386" stroke-width="2"/><path d="M34 98H386" stroke-width="2" opacity=".5"/>'
         f'<rect x="312" y="28" width="74" height="40" rx="8" fill="{T}" stroke="none"/><text x="349" y="57" text-anchor="middle" fill="#9CE3FF" stroke="none" font-family="JB" font-weight="700" font-size="26">{visor}</text>')
    if vento:
        for i, x in enumerate((80, 160, 240, 320)):
            g += f'<path d="M{x} 136C{x+10} 150 {x-10} 162 {x} 176C{x+10} 190 {x-6} 198 {x} 204" stroke="#7FB4DE" stroke-width="3" opacity="{0.9 - i*0.08}"/>'
    return svg(w, w * H / W, f'0 0 {W} {H}', g)

def micro(w=520, interior='#F7E7B8', prato=True):
    W, H = 400, 250
    g = (f'<rect x="10" y="10" width="380" height="222" rx="16" fill="#fff"/><rect x="30" y="30" width="250" height="182" rx="8" fill="{interior}"/>'
         '<path d="M300 30V212" stroke-width="2"/><rect x="314" y="40" width="58" height="26" rx="4" fill="#14243B" stroke="none"/>'
         '<circle cx="343" cy="108" r="12"/><circle cx="343" cy="150" r="12"/><path d="M330 190H356"/><path d="M40 232V240M360 232V240" stroke-width="5"/>')
    if prato:
        g += '<ellipse cx="155" cy="184" rx="96" ry="18" fill="#fff" stroke-width="2.5"/>'
    return svg(w, w * H / W, f'0 0 {W} {H}', g)

def termometro(w=120, nivel=0.7, cor='#E25A4A'):
    W, H = 80, 300
    y = 236 - 190 * nivel
    g = (f'<rect x="26" y="12" width="28" height="236" rx="14" fill="#fff"/><circle cx="40" cy="258" r="30" fill="{cor}" stroke="{T}"/>'
         f'<rect x="33" y="{y}" width="14" height="{250-y}" fill="{cor}" stroke="none"/>')
    for k in range(6):
        g += f'<path d="M58 {46 + k*36}H68" stroke-width="2"/>'
    return svg(w, w * H / W, f'0 0 {W} {H}', g)
