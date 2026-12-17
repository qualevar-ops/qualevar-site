#!/usr/bin/env python3
"""Open Icecat: fichas técnicas e fotos oficiais dos fabricantes, para o mercado brasileiro.

Duas saídas, as duas com a fonte registrada por produto:
  1. data/produtos/<categoria>.json para as categorias novas (smartphones, notebooks, fones, air fryers,
     robôs aspiradores, cafeteiras): só modelos marcados no Icecat como à venda no Brasil (country_market BR).
  2. data/imagens/<categoria>.json para as categorias atuais: foto do produto EXATO, casado pelo EAN do registro.

Credenciais (segredos do GitHub, nunca no código): ICECAT_USER e ICECAT_PASS (conta gratuita Open Icecat).
O índice exige usuário e senha; as fichas usam a API Live com o nome de usuário.
Uso: python3 scripts/icecat.py [--so-imagens] [--limite 400]
Termos: Open Icecat Fair Use Policy (https://iceclog.com/open-icecat-fair-use-policy/) — exibimos o aviso
"conteúdo fornecido pelo fabricante via Open Icecat, no estado em que se encontra".
"""
import csv, gzip, io, json, os, re, sys, time, urllib.request, urllib.parse, base64
from concurrent.futures import ThreadPoolExecutor
from datetime import date

USER, PASS = os.environ.get('ICECAT_USER', ''), os.environ.get('ICECAT_PASS', '')
HOJE = date.today().isoformat()
LIMITE = int(sys.argv[sys.argv.index('--limite') + 1]) if '--limite' in sys.argv else 400
SO_IMAGENS = '--so-imagens' in sys.argv
csv.field_size_limit(10 ** 7)

def req(url, auth=False, tentativas=3):
    r = urllib.request.Request(url, headers={'User-Agent': 'QualLevar/1.0 (+https://qualevar.com.br)'})
    if auth: r.add_header('Authorization', 'Basic ' + base64.b64encode(f'{USER}:{PASS}'.encode()).decode())
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(r, timeout=120) as f: return f.read()
        except urllib.error.HTTPError as e:
            if e.code in (400, 403, 404): return None
            time.sleep(2 * (i + 1))
        except Exception:
            time.sleep(2 * (i + 1))
    return None

# ---------- categorias novas: nome da categoria no Icecat → nossa categoria ----------
CATS = {
    'smartphones': r'^(Smartphones|Mobile phones)$',
    'notebooks': r'^Notebooks$',
    'fones-de-ouvido': r'^(Headphones|Headphones & Headsets|Headsets)$',
    'air-fryers': r'^(Fryers|Air fryers)$',
    'robos-aspiradores': r'^(Robot vacuums|Robotic vacuum cleaners)$',
    'cafeteiras': r'^(Coffee makers|Coffee machines)$',
    'relogios-esportivos': r'^(Smartwatches|Smartwatches & Sport Watches|Sport watches|Activity trackers)$',
}

num = lambda s: float(re.search(r'-?\d+(?:[.,]\d+)?', s).group().replace(',', '.')) if s and re.search(r'\d', s) else None
def gb(s):
    v = num(s)
    if v is None: return None
    return v * 1024 if re.search(r'\bTB\b', s) else v
def pol(s):
    m = re.search(r'\(([\d.]+)"\)', s or '') or re.search(r'([\d.]+)\s*"', s or '')
    return float(m.group(1)) if m else (round(num(s) / 2.54, 1) if s and 'cm' in s else None)
simnao = lambda s: None if s in (None, '') else ('Sim' if str(s).strip().lower() in ('yes', 'y', 'sim', '1', 'true') else 'Não')

# Mapeamento: campo nosso → (regex do nome do atributo no Icecat, em inglês; conversão)
MAPA = {
    # Relógios esportivos: só o que o fabricante declara; autonomia em dias (horas convertidas).
    'relogios-esportivos': {
        'gps': (r'^(GPS|GPS \(satellite\)|Built-in GPS|GPS \(built-in\))$', simnao),
        'autonomia_dias': (r'^(Battery life \(max\)|Battery life|Smartwatch mode battery life)$', lambda s: (round(num(s) / 24, 1) if num(s) is not None and re.search(r'\bh', s) and not re.search(r'day', s) else num(s))),
        'frequencia_pulso': (r'^(Heart rate monitor|Heart rate sensor|Heart rate)$', simnao),
        'natacao': (r'^(Swimming|Swim tracking|Swimming tracking)$', simnao),
        'resistencia_agua': (r'^(Water resistant|Water resistance|Water resistance depth|Water resistance level)$', str),
        'compatibilidade': (r'^(Compatible operating systems|Mobile operating systems supported|Platform compatibility)$', str),
        'tela_tipo': (r'^Display (technology|type)$', str),
    },
    'smartphones': {
        'tela_pol': (r'^Display diagonal$', pol), 'armazenamento_gb': (r'^Internal storage capacity$', gb), 'ram_gb': (r'^RAM capacity$', gb),
        'bateria_mah': (r'^Battery capacity$', num), 'camera_mp': (r'^Rear camera resolution \(numeric\)$', num), 'taxa_hz': (r'^(Maximum|Native) refresh rate$', num),
        'rede_5g': (r'^Mobile network generation$', lambda s: 'Sim' if '5G' in s else 'Não'), 'nfc': (r'^Near Field Communication \(NFC\)$', simnao),
        'tela_tipo': (r'^Display (technology|type)$', str), 'sistema': (r'^Platform$', str), 'processador': (r'^Processor model$', str),
        'zoom_optico': (r'^Optical zoom$', num), 'ip': (r'^(International Protection \(IP\) code|IP code)$', str), 'carga_sem_fio': (r'^Wireless charging$', simnao),
    },
    'notebooks': {
        'tela_pol': (r'^Display diagonal$', pol), 'processador': (r'^Processor model$', str), 'processador_familia': (r'^Processor family$', str),
        'ram_gb': (r'^Internal memory$', gb), 'armazenamento_gb': (r'^Total storage capacity$', gb), 'gpu_dedicada': (r'^Discrete graphics card model$', str),
        'peso_kg': (r'^Weight$', lambda s: num(s) / 1000 if s and ' g' in s and 'kg' not in s else num(s)), 'bateria_wh': (r'^Battery capacity$', num),
        'sistema': (r'^Operating system installed$', str), 'resolucao': (r'^Display resolution$', str), 'taxa_hz': (r'^Native refresh rate$', num),
        'tela_tipo': (r'^Display technology$', str), 'tela_toque': (r'^Touchscreen$', simnao),
    },
    'fones-de-ouvido': {
        'estilo': (r'^Wearing style$', str), 'formato': (r'^Product type$', str), 'conexao': (r'^Connectivity technology$', str),
        'anc': (r'^Active Noise Cancelling \(ANC\)$', simnao), 'bateria_h': (r'^(Continuous audio playback time|Battery life \(max\)|Playback time)$', num),
        'bluetooth': (r'^Bluetooth version$', str), 'microfone': (r'^Microphone$', simnao), 'ip': (r'^(International Protection \(IP\) code|IP code)$', str),
        'estojo_h': (r'^Charging case battery life$', num),
    },
    'air-fryers': {
        'capacidade_l': (r'^(Capacity|Fryer capacity|Basket capacity)$', num), 'potencia_w': (r'^Power$', num), 'tipo': (r'^(Product type|Fryer type)$', str),
        'cestos': (r'^Number of baskets$', num), 'janela': (r'^Viewing window$', simnao), 'temp_max': (r'^Maximum temperature$', num),
        'lava_louca': (r'^Dishwasher-proof parts$', simnao), 'programas': (r'^Number of cooking programs$', num),
    },
    'robos-aspiradores': {
        'succao_pa': (r'^Suction power$', num), 'autonomia_min': (r'^(Battery run time|Run time|Battery life)$', num), 'navegacao': (r'^(Navigation system|Navigation)$', str),
        'esfrega': (r'^(Mopping|Mopping function|Wet cleaning)$', simnao), 'auto_esvazia': (r'^(Self-emptying|Self emptying)$', simnao),
        'app': (r'^(Smartphone app|App control|Remote control via smartphone)$', simnao), 'deposito_l': (r'^(Dust capacity|Dust container capacity)$', num),
    },
    'cafeteiras': {
        'tipo': (r'^Product type$', str), 'entrada': (r'^Coffee input type$', str), 'pressao_bar': (r'^(Pressure|Maximum pressure)$', num),
        'reservatorio_l': (r'^Water tank capacity$', num), 'potencia_w': (r'^Power$', num), 'moedor': (r'^Built-in grinder$', simnao),
        'leite': (r'^(Milk frother|Cappuccinatore|Milk system)$', lambda s: 'Não' if str(s).lower() in ('no', 'none') else 'Sim'), 'xicaras': (r'^Cups$', num),
    },
}

def baixar_indice():
    """Índice do Open Icecat: só linhas com mercado BR. Devolve (linhas_br, categorias)."""
    cats = {}
    raw = req('https://data.icecat.biz/export/freexml/refs/CategoriesList.xml.gz', auth=True)
    if raw:
        xml = gzip.decompress(raw).decode('utf-8', 'ignore')
        for m in re.finditer(r'<Category ID="(\d+)"[^>]*>(.*?)</Category>', xml, re.S):
            n = re.search(r'<Name[^>]*langid="1"[^>]*Value="([^"]+)"', m.group(2)) or re.search(r'<Name[^>]*Value="([^"]+)"[^>]*langid="1"', m.group(2))
            if n: cats[m.group(1)] = n.group(1)
    print(f'categorias do Icecat: {len(cats)}')
    url = 'https://data.icecat.biz/export/freexml/EN/files.index.csv.gz'
    r = urllib.request.Request(url, headers={'Authorization': 'Basic ' + base64.b64encode(f'{USER}:{PASS}'.encode()).decode(), 'User-Agent': 'QualLevar/1.0'})
    linhas = []
    with urllib.request.urlopen(r, timeout=600) as f:
        txt = io.TextIOWrapper(gzip.GzipFile(fileobj=f), encoding='utf-8', errors='ignore')
        leitor = csv.reader(txt, delimiter='\t')
        cab = [c.strip().lower() for c in next(leitor)]
        ix = {c: i for i, c in enumerate(cab)}
        print('colunas do índice:', cab)
        for row in leitor:
            if len(row) < len(cab): continue
            mk = row[ix.get('country_market', -1)] if 'country_market' in ix else ''
            if 'BR' not in [x.strip().upper() for x in re.split(r'[;,]', mk)]: continue
            linhas.append({c: row[i] for c, i in ix.items()})
    print(f'produtos com mercado BR no índice: {len(linhas)}')
    return linhas, cats

def ficha(icecat_id):
    q = urllib.parse.urlencode({'lang': 'en', 'shopname': USER, 'icecat_id': icecat_id, 'content': 'generalinfo,featuregroups,gallery'})
    raw = req('https://live.icecat.biz/api?' + q)
    if not raw: return None
    try: return json.loads(raw).get('data')
    except Exception: return None

def foto(d):
    g = sorted(d.get('Gallery') or [], key=lambda x: (x.get('IsMain') != 'Y', int(x.get('No') or 99)))
    for x in g:
        u = x.get('Pic500x500') or x.get('Pic') or x.get('LowPic')
        # logotipos da marca às vezes vêm na galeria: nunca servem como foto do produto
        if u and '/img/brand/' not in u and str(x.get('Type') or '').lower() not in ('logo', 'brand'): return u
    return None

def atributos(d):
    out = {}
    for grp in d.get('FeaturesGroups') or []:
        for f in grp.get('Features') or []:
            out[f['Feature']['Name']['Value']] = str(f.get('PresentationValue') or f.get('Value') or '')
    return out

def montar(cat, linha, d):
    gi = d.get('GeneralInfo') or {}
    feats = atributos(d)
    p = {'marca': gi.get('Brand') or linha.get('supplier_name') or '', 'modelo_ui': gi.get('BrandPartCode') or linha.get('prod_id'),
         'nome_fabricante': (gi.get('ProductName') or gi.get('Title') or '').strip(), 'serie': ((gi.get('ProductSeries') or {}).get('Value') or '').strip(),
         'familia': ((gi.get('ProductFamily') or {}).get('Value') or '').strip(), 'ean': (gi.get('GTIN') or [None])[0] if isinstance(gi.get('GTIN'), list) else linha.get('ean_upc') or None,
         'icecat_id': gi.get('IcecatId')}
    for campo, (rx, conv) in MAPA[cat].items():
        for nome, val in feats.items():
            if re.search(rx, nome, re.I) and val:
                try: v = conv(val)
                except Exception: v = None
                if v not in (None, ''): p[campo] = v.strip() if isinstance(v, str) else v
                break
    # Normalização para os grupos de comparação (em português, sem jargão)
    low = lambda k: str(p.get(k) or '').lower()
    if cat == 'fones-de-ouvido':
        t = low('estilo') + ' ' + low('formato')
        p['formato_br'] = 'Intra-auricular' if re.search(r'in-ear|earbud|intraaural|ear-bud', t) else 'Sobre a orelha' if re.search(r'head-band|headband|over|on-ear|around', t) else None
        p['sem_fio'] = 'Sim' if re.search(r'wireless|bluetooth|true wireless', low('conexao')) else 'Não' if 'wired' in low('conexao') else None
    if cat == 'cafeteiras':
        t = low('tipo') + ' ' + low('entrada')
        p['tipo_br'] = 'Cápsula' if 'capsule' in t or 'pod' in t else 'Espresso' if ('espresso' in t or (p.get('pressao_bar') or 0) >= 9) else 'Filtro' if re.search(r'drip|filter', t) else None
    if cat == 'robos-aspiradores':
        p['funcao_br'] = 'Aspira e passa pano' if p.get('esfrega') == 'Sim' else 'Só aspira' if p.get('esfrega') == 'Não' else None
    if cat == 'smartphones' and p.get('armazenamento_gb'):
        p['armazenamento_gb'] = int(round(p['armazenamento_gb']))
    for k, v in list(p.items()):
        if isinstance(v, float) and v.is_integer(): p[k] = int(v)
    img = foto(d)
    if img: p['imagem'], p['imagem_fonte'] = img, f'{p["marca"]} via Open Icecat'
    p['fonte'] = {'id': 'open-icecat', 'nome': f'Ficha oficial {p["marca"]} (Open Icecat)', 'url': f'https://icecat.biz/p/{p["icecat_id"]}.html' if p.get('icecat_id') else 'https://icecat.biz',
                  'coletado_em': HOJE, 'metodo': 'extração determinística da ficha técnica fornecida pelo fabricante ao Open Icecat'}
    return p, feats

def main():
    if not USER or not PASS: sys.exit('Defina ICECAT_USER e ICECAT_PASS (conta gratuita Open Icecat).')
    linhas, cats = baixar_indice()
    os.makedirs('data/imagens', exist_ok=True)
    perfil = ['# Open Icecat: perfil da coleta', '', f'Coleta de {HOJE}. Produtos com mercado BR no índice: {len(linhas)}.', '']
    # 1) Fotos das categorias atuais, por EAN do registro do Inmetro (produto exato)
    eans = {}  # EANs do catálogo atual (build/catalog.json, gerado por npm run build antes deste script)
    if os.path.exists('build/catalog.json'):
        for p in json.load(open('build/catalog.json'))['produtos']:
            for e in [p.get('ean')] + [v.get('ean') for v in p.get('variantes') or []]:
                if e and p['categoria'] not in CATS: eans[str(e).strip().zfill(13)] = p['categoria']
    por_ean = {}
    for l in linhas:
        for e in re.split(r'[;,]', l.get('ean_upc', '')):
            e = e.strip()
            if e and e.zfill(13) in eans: por_ean[e.zfill(13)] = l
    print(f'EANs do catálogo atual encontrados no Icecat (mercado BR): {len(por_ean)}')
    fotos = {}
    with ThreadPoolExecutor(8) as ex:
        for e, d in zip(por_ean, ex.map(lambda e: ficha(por_ean[e]['product_id']), por_ean)):
            if d and foto(d): fotos.setdefault(eans[e], []).append({'ean': e, 'marca': (d.get('GeneralInfo') or {}).get('Brand'), 'modelo': (d.get('GeneralInfo') or {}).get('BrandPartCode'), 'url': foto(d), 'fonte': f'{(d.get("GeneralInfo") or {}).get("Brand")} via Open Icecat', 'licenca': 'Open Icecat (conteúdo do fabricante)', 'verificado_em': HOJE})
    # 1b) Sem EAN no registro: busca pela marca + código do fabricante (API Live). Só aceita quando o código
    #     devolvido pelo Icecat é o mesmo do registro (normalizado): nunca a foto de outro modelo.
    if os.path.exists('build/catalog.json'):
        N = lambda s: re.sub(r'[^A-Z0-9]', '', str(s or '').upper())
        ja = {N(i.get('marca')) + ':' + N(i.get('modelo')) for v in fotos.values() for i in v}
        alvo = [p for p in json.load(open('build/catalog.json'))['produtos'] if p.get('categoria') in ('televisores', 'ar-condicionado') and p.get('recomendavel') and p.get('modelo_ui') and N(p.get('marca')) + ':' + N(p.get('modelo_ui')) not in ja][:LIMITE * 5]
        def por_codigo(p):
            q = urllib.parse.urlencode({'lang': 'pt', 'shopname': USER, 'brand': p['marca'], 'productcode': p['modelo_ui'], 'content': 'generalinfo,gallery'})
            raw = req('https://live.icecat.biz/api?' + q)
            try: return json.loads(raw).get('data') if raw else None
            except Exception: return None
        achou = 0
        with ThreadPoolExecutor(8) as ex:
            for p, d in zip(alvo, ex.map(por_codigo, alvo)):
                gi = (d or {}).get('GeneralInfo') or {}
                if not d or not foto(d) or N(gi.get('BrandPartCode')) != N(p['modelo_ui']): continue
                achou += 1
                fotos.setdefault(p['categoria'], []).append({'ean': (gi.get('GTIN') or [None])[0], 'gtin': gi.get('GTIN') or [], 'marca': p['marca'], 'modelo': p['modelo_ui'], 'url': foto(d), 'fonte': f'{gi.get("Brand") or p["marca"]} via Open Icecat', 'licenca': 'Open Icecat (conteúdo do fabricante)', 'regra': 'mesmo código do fabricante', 'verificado_em': HOJE})
        print(f'Fotos por código do fabricante: {achou} de {len(alvo)} consultados')
        perfil.append(f'- Busca por marca + código do fabricante: {achou} de {len(alvo)} modelos com foto e código idênticos.')
    for c, itens in fotos.items():
        json.dump({'fonte': 'Open Icecat', 'regra': 'mesmo EAN ou mesmo código do fabricante: foto do produto exato', 'itens': itens}, open(f'data/imagens/{c}.json', 'w'), ensure_ascii=False, indent=1)
        perfil.append(f'- Fotos para {c}: {len(itens)} produtos com EAN idêntico.')
    if SO_IMAGENS: open('ops/icecat-perfil.md', 'w').write('\n'.join(perfil) + '\n'); return
    # 2) Categorias novas
    for cat, rx in CATS.items():
        ids = {k for k, n in cats.items() if re.search(rx, n, re.I)}
        cand = [l for l in linhas if l.get('catid') in ids]
        cand.sort(key=lambda l: (l.get('on_market') != '1', -(int(l.get('quality') == 'ICECAT') ), l.get('updated', '')), reverse=False)
        cand = cand[:LIMITE * 2]
        produtos, vistos, nomes_feats = [], set(), {}
        with ThreadPoolExecutor(8) as ex:
            for l, d in zip(cand, ex.map(lambda l: ficha(l['product_id']), cand)):
                if not d: continue
                p, feats = montar(cat, l, d)
                for n in feats: nomes_feats[n] = nomes_feats.get(n, 0) + 1
                k = (p['marca'].upper(), re.sub(r'[^A-Z0-9]', '', str(p['modelo_ui']).upper()))
                if k in vistos or not p['modelo_ui']: continue
                vistos.add(k); produtos.append(p)
                if len(produtos) >= LIMITE: break
        json.dump({'categoria': cat, 'descricao': 'Modelos com mercado Brasil no Open Icecat; características e foto da ficha oficial do fabricante.', 'coletado_em': HOJE, 'produtos': produtos},
                  open(f'data/produtos/{cat}.json', 'w'), ensure_ascii=False, indent=1)
        cfg = f'categories/{cat}/category.json'
        if os.path.exists(cfg):
            c = json.load(open(cfg)); c['fontes'][0].update({'coletado_em': HOJE, 'data_referencia': HOJE}); json.dump(c, open(cfg, 'w'), ensure_ascii=False, indent=2)
        marcas = sorted({p['marca'] for p in produtos})
        perfil += [f'## {cat}', f'- categorias Icecat: {", ".join(cats[i] for i in ids) or "nenhuma encontrada"}', f'- candidatos BR: {len(cand)}; com ficha aberta: {len(produtos)}; marcas: {len(marcas)} ({", ".join(marcas[:20])})',
                   f'- com foto: {sum(1 for p in produtos if p.get("imagem"))}', '- cobertura dos campos: ' + ', '.join(f'{k} {sum(1 for p in produtos if p.get(k) not in (None, ""))}' for k in MAPA[cat]),
                   '- atributos mais frequentes no Icecat: ' + '; '.join(f'{n} ({q})' for n, q in sorted(nomes_feats.items(), key=lambda x: -x[1])[:60]), '']
        print(f'{cat}: {len(produtos)} produtos, {len(marcas)} marcas')
    open('ops/icecat-perfil.md', 'w').write('\n'.join(perfil) + '\n')

if __name__ == '__main__':
    main()
