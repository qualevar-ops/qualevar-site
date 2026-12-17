#!/usr/bin/env python3
"""Simulações de aprovação de um kit do CMO (não altera nenhuma arte; só gera imagens de conferência).

Uso: python3 scripts/social/simular_kit.py content/social/kits/<id>
Lê <id>/kit.json (gerado por kit.mjs) e grava em <id>/simulacao/:
  grade.jpg     perfil com o recorte real da grade (3:4), na ordem do calendário (mais recente no topo)
  recortes.jpg  cada capa com as áreas que somem: grade 3:4 (vermelho), feed 4:5 dos Reels (laranja),
                interface de Stories e Reels (azul) e a margem de segurança recomendada (linha ciano)
  celular.jpg   feed e Stories em tamanho real de celular (390 pt de largura)
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

KIT = sys.argv[1]
OUT = os.path.join(KIT, 'simulacao')
os.makedirs(OUT, exist_ok=True)
kit = json.load(open(os.path.join(KIT, 'kit.json'), encoding='utf-8'))


def fonte(t):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, t)
    return ImageFont.load_default()


def abrir(rel):
    return Image.open(os.path.join(KIT, rel)).convert('RGB')


def capa(p):
    """Imagem que representa a peça na grade/feed (primeira do carrossel ou capa do Reel)."""
    if p['formato'] == 'reels':
        return abrir(p['arquivos'][1])
    imgs = [a for a in p['arquivos'] if not a.lower().endswith(('.mp4', '.mov'))]
    return abrir(imgs[0]) if imgs else None


def recorte(im, r):
    """Recorte central na proporção r (largura/altura)."""
    w, h = im.size
    if w / h > r:
        nw = h * r
        return im.crop((int((w - nw) / 2), 0, int((w + nw) / 2), h))
    nh = w / r
    return im.crop((0, int((h - nh) / 2), w, int((h + nh) / 2)))


pecas = sorted(kit['pecas'], key=lambda p: (p['dia_relativo'], p['n']))
grade = [p for p in pecas if p['formato'] in ('feed', 'reels')]

# ---------- grade do perfil ----------
T, G = 360, 4
cols = 3
lin = max(1, (len(grade) + 2) // 3)
g = Image.new('RGB', (cols * T + (cols - 1) * G, 70 + lin * (T * 4 // 3 + G)), 'white')
d = ImageDraw.Draw(g)
d.text((10, 20), f"{kit['id']}: grade do perfil (recorte 3:4, mais recente no topo)", fill='black', font=fonte(22))
for i, p in enumerate(reversed(grade)):
    im = capa(p)
    if im is None:
        continue
    t = recorte(im, 3 / 4).resize((T, T * 4 // 3), Image.LANCZOS)
    if p['formato'] == 'reels':
        ImageDraw.Draw(t).polygon([(T - 34, 12), (T - 34, 36), (T - 14, 24)], fill='white')
    if len(p['arquivos']) > 1 and p['formato'] == 'feed':
        ImageDraw.Draw(t).rectangle([T - 34, 12, T - 14, 32], outline='white', width=3)
    g.paste(t, ((i % 3) * (T + G), 70 + (i // 3) * (T * 4 // 3 + G)))
g.save(os.path.join(OUT, 'grade.jpg'), quality=92)

# ---------- recortes ----------
quadros = []
for p in pecas:
    im = capa(p) if p['formato'] != 'stories' else (abrir(p['arquivos'][0]) if not p['arquivos'][0].lower().endswith(('.mp4', '.mov')) else None)
    if im is None:
        continue
    w, h = im.size
    o = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(o)
    if p['formato'] == 'feed':
        m = (w - h * 3 / 4) / 2
        d.rectangle([0, 0, m, h], fill=(255, 0, 0, 110)); d.rectangle([w - m, 0, w, h], fill=(255, 0, 0, 110))
        s = m + (w - 2 * m) * 0.05
        d.line([s, 0, s, h], fill=(0, 255, 255, 255), width=4); d.line([w - s, 0, w - s, h], fill=(0, 255, 255, 255), width=4)
    else:
        k = w / 1080
        if p['formato'] == 'reels':
            f45 = (h - w * 5 / 4) / 2  # o feed mostra o Reel em 4:5
            d.rectangle([0, 0, w, f45], fill=(255, 140, 0, 90)); d.rectangle([0, h - f45, w, h], fill=(255, 140, 0, 90))
            g34 = (h - w * 4 / 3) / 2  # a grade mostra 3:4
            d.rectangle([0, 0, w, g34], fill=(255, 0, 0, 110)); d.rectangle([0, h - g34, w, h], fill=(255, 0, 0, 110))
            d.rectangle([0, h - 420 * k, w, h], outline=(0, 120, 255, 255), width=6)  # legenda e nome
            d.rectangle([w - 140 * k, h - 1000 * k, w, h - 420 * k], outline=(0, 120, 255, 255), width=6)  # botões
        else:
            d.rectangle([0, 0, w, 250 * k], fill=(0, 120, 255, 90)); d.rectangle([0, h - 340 * k, w, h], fill=(0, 120, 255, 90))
    q = Image.alpha_composite(im.convert('RGBA'), o).convert('RGB')
    q.thumbnail((400, 712))
    quadros.append((p, q))
if quadros:
    W = 420
    H = max(q.height for _, q in quadros) + 50
    folha = Image.new('RGB', (W * min(4, len(quadros)), H * ((len(quadros) + 3) // 4)), 'white')
    d = ImageDraw.Draw(folha)
    for i, (p, q) in enumerate(quadros):
        x, y = (i % 4) * W + 10, (i // 4) * H + 10
        d.text((x, y), f"{p['n']} · {p['formato']} · dia {p['dia_relativo']}", fill='black', font=fonte(16))
        folha.paste(q, (x, y + 28))
    folha.save(os.path.join(OUT, 'recortes.jpg'), quality=92)

# ---------- celular (1x) ----------
L = 390
cel = []
for p in pecas:
    im = capa(p) if p['formato'] != 'stories' else (abrir(p['arquivos'][0]) if not p['arquivos'][0].lower().endswith(('.mp4', '.mov')) else None)
    if im is None:
        continue
    if p['formato'] == 'reels':
        im = recorte(im, 4 / 5)
    cel.append(im.resize((L, round(L * im.height / im.width)), Image.LANCZOS))
if cel:
    H = max(c.height for c in cel) + 20
    folha = Image.new('RGB', ((L + 10) * min(4, len(cel)) + 10, H * ((len(cel) + 3) // 4) + 10), '#e9e9e9')
    for i, c in enumerate(cel):
        folha.paste(c, (10 + (i % 4) * (L + 10), 10 + (i // 4) * H))
    folha.save(os.path.join(OUT, 'celular.jpg'), quality=92)
print(f"{kit['id']}: simulações em {OUT}")
