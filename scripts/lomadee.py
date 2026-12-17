#!/usr/bin/env python3
"""Ofertas da Lomadee (API de afiliados): preço, preço original, foto, EAN, disponibilidade e link rastreado.

- Chave só no segredo LOMADEE_API_KEY (cabeçalho x-api-key); sem ela, nada é feito.
- Busca produtos por termos das categorias do Qual Levar, só disponíveis, e acrescenta as ofertas em
  data/ofertas/ofertas.json (mantém as da Awin; substitui as da Lomadee da coleta anterior).
- Link: deep link oficial https://lmdee.link/deep/<canal>?url=<página>&mdasc=<categoria>. Se a marca exigir
  aprovação do canal (aviso em channels[].message), a oferta entra sem link rastreado (url direta) e marcada.
- Gera ops/lomadee-perfil.md com marcas, cobertura por categoria, EAN e fotos.
Limite da API: 60 requisições por minuto; o script espera ~1,1 s entre chamadas.
"""
import json, os, pathlib, re, sys, time, urllib.parse, urllib.request, urllib.error, datetime, collections
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from ofertas_awin import categoria as categoria_awin  # mesma regra de categorias da Awin

API = 'https://api.lomadee.com.br'
CANAL = os.environ.get('LOMADEE_CANAL', 'qualevar')
CHAVE = os.environ.get('LOMADEE_API_KEY', '').strip()
SAIDA = pathlib.Path('data/ofertas')
TERMOS = {  # termo de busca -> categoria esperada (a categoria final vem da regra comum)
    'smart tv': 'televisores', 'televisor': 'televisores', 'geladeira': 'geladeiras', 'refrigerador': 'geladeiras',
    'lavadora': 'lavadoras', 'lava e seca': 'lavadoras', 'ar condicionado split': 'ar-condicionado', 'micro-ondas': 'micro-ondas',
    'smartphone': 'smartphones', 'creatina': 'creatina', 'whey protein': 'whey', 'tenis corrida': 'tenis', 'smartwatch': 'relogios', 'relogio gps': 'relogios',
}
EXTRA = [('creatina', re.compile(r'\bcreatin', re.I)), ('whey', re.compile(r'\bwhey\b', re.I)),
         ('tenis', re.compile(r'\bt[eê]nis\b.*\b(corrida|running)\b|\b(corrida|running)\b.*\bt[eê]nis\b', re.I)),
         ('relogios', re.compile(r'\b(smartwatch|rel[oó]gio (inteligente|gps|esportivo)|forerunner|amazfit|galaxy watch|apple watch)\b', re.I))]
PECA = re.compile(r'\b(display|placa|sensor|termostato|bot[aã]o|controle|motor|compressor|capacitor|ventilador interno|h[eé]lice|borracha|gaxeta|dobradi[cç]a|puxador|prateleira|gaveta|kit|bomba|mangueira|v[aá]lvula|resist[eê]ncia|livro|brinquedo|mini geladeira de brinquedo|capa|suporte|pel[ií]cula)\b', re.I)
# Regra positiva: o nome precisa começar pelo tipo de produto e o preço precisa ser plausível para o aparelho inteiro.
# Peças, acessórios, livros e brinquedos que só citam a categoria ficam de fora (conferido em 10/12/2026: Friopeças vende muitas peças).
TIPO = {
    'televisores': (re.compile(r'^\s*(smart\s*)?(tv|televis[oã]r)\b', re.I), 400),
    'geladeiras': (re.compile(r'^\s*(geladeira|refrigerador)\b(?!.*\b(brinquedo|mini brands)\b)', re.I), 900),
    'lavadoras': (re.compile(r'^\s*(lavadora|lava e seca|m[aá]quina de lavar)\b(?!.*\b(pe[cç]as|alta press[aã]o|pisos?|carros?)\b)', re.I), 400),
    'lava-loucas': (re.compile(r'^\s*lava[- ]?lou[cç]as\b', re.I), 900),
    'ar-condicionado': (re.compile(r'^\s*(ar[- ]condicionado|condicionador de ar)\b', re.I), 900),
    'micro-ondas': (re.compile(r'^\s*(forno de )?micro[- ]?ondas\b', re.I), 250),
    'smartphones': (re.compile(r'^\s*(smartphone|celular|iphone)\b', re.I), 300),
    'creatina': (re.compile(r'\bcreatin', re.I), 30), 'whey': (re.compile(r'\bwhey\b', re.I), 40),
    'tenis': (re.compile(r'^\s*t[eê]nis\b', re.I), 100), 'relogios': (re.compile(r'\b(smartwatch|rel[oó]gio)\b', re.I), 150),
}
# A regra comum (ofertas_awin) devolve algumas categorias com outro nome: a checagem de "produto completo"
# precisa existir para todas, senão a oferta cai em "não é o aparelho completo" (era o caso de Wellness e eletrônicos).
TIPO.update({
    'whey-protein': TIPO['whey'], 'tenis-corrida': TIPO['tenis'], 'relogios-esportivos': TIPO['relogios'],
    'notebooks': (re.compile(r'^\s*(notebook|laptop|macbook|chromebook)\b', re.I), 900),
    'tablets': (re.compile(r'^\s*(tablet|ipad)\b', re.I), 300),
    'monitores': (re.compile(r'^\s*monitor\b', re.I), 300),
    'fones': (re.compile(r'\b(fone|headphone|headset|earbuds?|airpods|buds)\b', re.I), 40),
    'air-fryers': (re.compile(r'^\s*(fritadeira|air ?fryer)', re.I), 150),
    'cafeteiras': (re.compile(r'^\s*(cafeteira|m[aá]quina de caf[eé])', re.I), 80),
    'robos-aspiradores': (re.compile(r'^\s*(rob[oô] aspirador|aspirador rob[oô])', re.I), 400),
    'pneus': (re.compile(r'^\s*pneu\b', re.I), 150),
})


def aparelho(o):
    t = TIPO.get(o['categoria'])
    return bool(t) and bool(t[0].search(o['nome'])) and o['preco'] >= t[1]


PAGINAS = int(os.environ.get('LOMADEE_PAGINAS', '5'))


def get(caminho, params):
    url = f'{API}{caminho}?{urllib.parse.urlencode(params)}'
    req = urllib.request.Request(url, headers={'x-api-key': CHAVE, 'Accept': 'application/json', 'User-Agent': 'QualLevar/1.0 (+https://qualevar.com.br)'})
    for t in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                time.sleep(1.1)
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(30); continue
            corpo = e.read()[:300].decode('utf-8', 'replace')
            raise RuntimeError(f'{e.code} em {caminho}: {corpo}')
        except Exception:
            time.sleep(5 * (t + 1))
    raise RuntimeError(f'falha em {caminho}')


def marcas():
    out, pg = {}, 1
    while True:
        d = get('/affiliate/brands', {'page': pg, 'limit': 20})
        for b in d.get('data', []):
            msgs = [c.get('message') for c in (b.get('channels') or []) if c.get('message')]
            out[b['id']] = {'nome': b.get('name'), 'site': b.get('site'), 'segmento': b.get('segment'),
                            'comissao': (b.get('commission') or {}).get('value'), 'restricao': '; '.join(msgs) or None}
        tp = (d.get('pagination') or {}).get('totalPages') or 1
        if pg >= tp or pg >= 30: break
        pg += 1
    return out


def centavos(v):
    # Conferido em 10/12/2026 contra o painel: o campo vem em reais (2448 = R$ 2.448,00), apesar da documentação falar em centavos.
    try: return round(float(v), 2)
    except (TypeError, ValueError): return None


def ean_valido(e):
    d = re.sub(r'\D', '', str(e or ''))
    if len(d) not in (8, 12, 13, 14) or not d.strip('0'): return None
    n = d.zfill(14); s = sum(int(n[i]) * (3 if i % 2 == 0 else 1) for i in range(13))
    return d if (10 - s % 10) % 10 == int(n[13]) else None


DESCARTES = collections.Counter()


CTX = {}
POR_CAT, POR_LOJA, EXEMPLOS = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter), collections.defaultdict(list)
def fora(motivo):
    DESCARTES[motivo] += 1
    POR_CAT[motivo][CTX.get('cat') or '?'] += 1
    POR_LOJA[motivo][str(CTX.get('loja') or '?')] += 1
    if sum(1 for e in EXEMPLOS[motivo] if e['termo'] == CTX.get('termo')) < 3: EXEMPLOS[motivo].append({'termo': CTX.get('termo'), 'nome': (CTX.get('nome') or '')[:90], 'loja': CTX.get('loja'), 'tem_ean': bool(CTX.get('ean'))})
    return None


def oferta(p, mapa, agora):
    CTX.update(nome=p.get('name') or '', loja=p.get('organizationId'), ean=(((p.get('options') or [{}])[0]) or {}).get('ean'))
    if not p.get('available'): return fora('indisponível na loja')
    ops = p.get('options') or [{}]
    op = next((o for o in ops if o.get('pricing')), ops[0])
    pr = (op.get('pricing') or [{}])[0]
    preco, antigo = centavos(pr.get('price')), centavos(pr.get('listPrice'))
    if not preco or preco <= 0: return fora('sem preço')
    nome = p.get('name') or ''
    b = mapa.get(p.get('organizationId'))
    if not b: return fora('loja fora do programa do canal')  # sem link rastreado garantido
    if PECA.search(nome): return fora('peça ou acessório')
    o = {'loja': b.get('nome') or 'Loja na Lomadee', 'loja_id': p.get('organizationId'), 'nome': nome, 'marca': '', 'modelo': '',
         'ean': ean_valido(op.get('ean')), 'preco': preco, 'preco_antigo': antigo if antigo and antigo > preco else None, 'frete': None,
         'imagem': ((p.get('images') or op.get('images') or [{}])[0] or {}).get('url'), 'categoria_loja': ' '.join(map(str, p.get('categories') or [])),
         'atualizado_loja': p.get('updatedAt'), 'coletado_em': agora, 'fonte': 'lomadee'}
    o['categoria'] = categoria_awin(o) or next((c for c, r in EXTRA if r.search(nome)), None)
    if not o['categoria']: return fora('fora das categorias do site')
    if not p.get('url'): return fora('sem link')
    if not aparelho(o): return fora('não é o aparelho completo (nome ou preço)')
    if b.get('restricao'):
        o['url'], o['rastreado'], o['aviso_link'] = p['url'], False, b['restricao']
    else:
        o['url'] = f"https://lmdee.link/deep/{CANAL}?" + urllib.parse.urlencode({'url': p['url'], 'mdasc': o['categoria']})
        o['rastreado'] = True
    return o


IDADES, PARADOS = collections.Counter(), []
def idade_h(o):
    try: return (datetime.datetime.now(datetime.timezone.utc) - datetime.datetime.fromisoformat(str(o.get('atualizado_loja') or '').replace('Z', '+00:00'))).total_seconds() / 3600
    except (ValueError, TypeError): return None
def faixa(o):
    h = idade_h(o)
    if h is None: return 'data ilegível: ' + str(o.get('atualizado_loja'))[:25]
    return '72-168 h' if h < 168 else '7-30 dias' if h < 720 else '30-90 dias' if h < 2160 else 'mais de 90 dias'


def coerentes(ofertas, max_horas=72):
    """Descarta preços que não dá para confiar.
    - Cadastro da loja parado há mais de 72 h (a Lomadee sincroniza o catálogo de tempos em tempos).
    - Variante sem desconto muito mais cara que outra variante do mesmo produto na mesma loja.
      Conferido em 10/12/2026: Consul CRA30MB 127 V veio a R$ 4.014,78 (preço "de") e a loja vendia por R$ 1.787,37."""
    lim = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=max_horas)
    def recente(o):
        try: return datetime.datetime.fromisoformat((o.get('atualizado_loja') or '').replace('Z', '+00:00')) >= lim
        except ValueError: return False
    base = lambda o: (o['loja_id'], re.sub(r'\s*[-–]?\s*(bivolt|\d{3}\s*v(olts)?)\s*$', '', o['nome'].lower()).strip())
    menor = {}
    for o in ofertas: menor[base(o)] = min(menor.get(base(o), o['preco']), o['preco'])
    ok = []
    for o in ofertas:
        if not recente(o):
            DESCARTES['cadastro da loja desatualizado (mais de 72 h)'] += 1
            POR_CAT['cadastro da loja desatualizado (mais de 72 h)'][o.get('categoria') or '?'] += 1
            IDADES[faixa(o)] += 1
            PARADOS.append(o)
        elif not o.get('preco_antigo') and o['preco'] > 1.4 * menor[base(o)]: DESCARTES['preço incoerente com outra versão do mesmo produto'] += 1
        else: ok.append(o)
    return ok


def main():
    if not CHAVE:
        print('LOMADEE_API_KEY ausente: nada a fazer'); return
    agora = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ')
    mapa = marcas()
    vistos, novas, brutos = set(), [], collections.Counter()
    for termo in TERMOS:
        for pg in range(1, PAGINAS + 1):
            d = get('/affiliate/products', {'search': termo, 'isAvailable': 'true', 'limit': 100, 'page': pg})
            itens = d.get('data') or []
            brutos[termo] += len(itens)
            for p in itens:
                k = p.get('id') or p.get('_id')
                if k in vistos: continue
                vistos.add(k)
                CTX.clear(); CTX['termo'] = termo; CTX['cat'] = TERMOS.get(termo)
                o = oferta(p, mapa, agora)
                if o: novas.append(o)
            if len(itens) < 100: break
    brutos_total = len(vistos)
    novas = coerentes(novas)
    # Proteção contra falha da fonte: se a coleta vier muito menor que a anterior, mantém a anterior
    # (ela expira sozinha no site depois de 3 dias) e registra o alerta.
    anterior = json.loads((SAIDA / 'lomadee.json').read_text()).get('ofertas', []) if (SAIDA / 'lomadee.json').exists() else []
    alerta = None
    parados = DESCARTES['cadastro da loja desatualizado (mais de 72 h)']
    if anterior and len(novas) < 0.4 * len(anterior):
        # A coleta anterior só é mantida se os preços dela ainda estiverem dentro do prazo de 72 h.
        # Se a própria Lomadee parou de atualizar o catálogo das lojas, nenhum preço antigo é reaproveitado:
        # o site deixa de mostrar esses preços até a fonte voltar a atualizar (decisão de 14/12/2026).
        lim = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=72)
        def dentro(o):
            try: return datetime.datetime.fromisoformat((o.get('atualizado_loja') or '').replace('Z', '+00:00')) >= lim
            except ValueError: return False
        validas_ant = [o for o in anterior if dentro(o)]
        if parados and parados >= 0.5 * len(anterior):
            alerta = f'Lomadee sem atualização de preços: {parados} ofertas com cadastro da loja parado há mais de 72 h; preços retirados do site até a fonte atualizar'
        else:
            alerta = f'coleta anormal: {len(novas)} ofertas contra {len(anterior)} na anterior; mantidas {len(validas_ant)} ofertas anteriores ainda no prazo'
        print('ALERTA', alerta); novas = novas or validas_ant
    SAIDA.mkdir(parents=True, exist_ok=True)
    # Quarentena: as ofertas da Lomadee ficam em arquivo próprio e só entram no site depois de conferidas
    # (escala de preço, link rastreado funcionando e loja aprovada). Para liberar: LOMADEE_PUBLICAR=1.
    (SAIDA / 'lomadee.json').write_text(json.dumps({'coletado_em': agora, 'ofertas': novas}, ensure_ascii=False))
    arq = SAIDA / 'ofertas.json'
    if arq.exists():
        base = json.loads(arq.read_text())
        base['ofertas'] = [o for o in base.get('ofertas', []) if o.get('fonte') != 'lomadee']
        if os.environ.get('LOMADEE_PUBLICAR') == '1':
            base['ofertas'] += [o for o in novas if o['rastreado']]
        arq.write_text(json.dumps(base, ensure_ascii=False))
    (SAIDA / 'lomadee-descartes.json').write_text(json.dumps({'coletado_em': agora, 'brutos': brutos_total, 'validas': len(novas), 'alerta': alerta, 'motivos': dict(DESCARTES.most_common()), 'por_categoria': {k: dict(v) for k, v in POR_CAT.items()}, 'por_loja': {k: dict(v.most_common(10)) for k, v in POR_LOJA.items()}, 'exemplos': dict(EXEMPLOS), 'idade_cadastro_parado': dict(IDADES), 'validas_por_categoria': dict(collections.Counter(o['categoria'] for o in novas))}, ensure_ascii=False, indent=1))
    # Catálogo de disponibilidade SEM preço: lojas do programa com cadastro parado entre 72 h e 30 dias. Indício de venda, não preço.
    (SAIDA / 'lomadee-catalogo.json').write_text(json.dumps({'coletado_em': agora, 'aviso': 'sem preço; cadastro da loja parado há mais de 72 h', 'itens': [{k: o.get(k) for k in ('loja', 'nome', 'ean', 'categoria', 'url', 'atualizado_loja')} for o in PARADOS if (idade_h(o) or 1e9) < 720]}, ensure_ascii=False, indent=1))
    (SAIDA / 'lomadee-marcas.json').write_text(json.dumps(mapa, ensure_ascii=False, indent=0))
    # perfil
    porcat = collections.defaultdict(lambda: collections.Counter())
    for o in novas:
        c = porcat[o['categoria']]; c['ofertas'] += 1; c['ean'] += bool(o['ean']); c['foto'] += bool(o['imagem']); c['rastreado'] += o['rastreado']
    lojas = collections.Counter(o['loja'] for o in novas)
    rel = [f'# Lomadee: perfil da coleta\n\nColeta de {agora}. Canal: `{CANAL}`. Marcas no programa: {len(mapa)}; '
           f'com restrição ao canal: {sum(1 for b in mapa.values() if b["restricao"])}.\n',
           '| Categoria | Ofertas | Com EAN | Com foto | Com link rastreado |', '| --- | --- | --- | --- | --- |']
    rel += [f'| {c} | {v["ofertas"]} | {v["ean"]} | {v["foto"]} | {v["rastreado"]} |' for c, v in sorted(porcat.items(), key=lambda x: -x[1]['ofertas'])]
    rel += ['\nResultados brutos por termo: ' + ', '.join(f'{t} {n}' for t, n in brutos.items()),
            '\nLojas com ofertas aproveitadas: ' + ', '.join(f'{l} ({n})' for l, n in lojas.most_common(30)),
            '\nMarcas com restrição ao canal: ' + '; '.join(f'{b["nome"]}: {b["restricao"]}' for b in mapa.values() if b['restricao'])[:3000]]
    pathlib.Path('ops/lomadee-perfil.md').write_text('\n'.join(rel) + '\n')
    print('\n'.join(rel)[:4000])


if __name__ == '__main__':
    main()
