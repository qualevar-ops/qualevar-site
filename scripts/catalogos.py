#!/usr/bin/env python3
"""Coleta de catálogos de fontes abertas para as categorias novas.

- Anatel, produtos homologados (dados abertos, atualização semanal): celulares e relógios inteligentes
  vendidos legalmente no Brasil (fabricante, modelo, nome comercial, número de homologação).
  Serve para mapear marcas, linhas, gerações e modelos; não traz especificações nem preço.
- Open Food Facts (ODbL; fotos CC BY-SA): creatina e whey protein com código de barras, rótulo
  transcrito por colaboradores e foto da embalagem. Dados marcados como "colaborativos, a conferir
  com o rótulo"; nunca usados sem atribuição.

Saídas: data/catalogos/*.json e ops/catalogos-perfil.md (cobertura e qualidade de cada fonte).
"""
import csv, io, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request, zipfile
from collections import Counter
from datetime import date

UA = 'QualLevar/1.0 (+https://qualevar.com.br/como-avaliamos/)'
OUT = 'data/catalogos'
ANATEL = 'https://www.anatel.gov.br/dadosabertos/paineis_de_dados/certificacao_de_produtos/produtos_certificados.zip'
OFF = 'https://world.openfoodfacts.org/cgi/search.pl'


def get(url, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            print(f'  tentativa {i + 1} falhou: {e}', file=sys.stderr)
            time.sleep(5 * (i + 1))
    raise RuntimeError(f'falha ao baixar {url}')


def norm(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def coluna(cab, *alvos):
    n = {norm(c): c for c in cab}
    for a in alvos:
        for k, c in n.items():
            if a in k:
                return c
    return None


# Tipos de produto da Anatel que interessam (comparação por texto normalizado)
TIPOS = {  # tipo exato da Anatel; relógios vêm de tipos genéricos e são filtrados pelo nome comercial
    'celulares': {'tipos': ['telefone movel celular']},
    'relogios': {'tipos': ['transceptor de radiacao restrita', 'equipamento de radiocomunicacao de radiacao restrita', 'telefone movel celular'],
                 'nome': re.compile(r'\b(watch|relogio|smartwatch|forerunner|fenix|venu|vivoactive|instinct|enduro|epix|amazfit|polar|coros|suunto|galaxy fit|mi band|smart band|pace|vertix|apex)\b')},
}
DESDE = '2022'  # homologações a partir deste ano (modelos com chance real de estar à venda)
# Marcas relevantes no varejo brasileiro (as demais ficam no arquivo, mas fora do resumo de linhas)
MARCAS_CEL = ['samsung', 'motorola', 'apple', 'xiaomi', 'realme', 'lg', 'asus', 'oppo', 'honor', 'infinix', 'tcl', 'positivo', 'multilaser', 'nokia', 'zte', 'tecno', 'poco', 'redmi', 'google', 'sony', 'huawei', 'vivo', 'oneplus', 'nothing']
MARCAS_REL = ['garmin', 'apple', 'samsung', 'amazfit', 'huami', 'xiaomi', 'polar', 'coros', 'suunto', 'huawei', 'fitbit', 'google', 'mormaii', 'haylou']


def anatel(rel):
    print('Anatel: baixando produtos homologados…')
    z = zipfile.ZipFile(io.BytesIO(get(ANATEL)))
    nomes = [n for n in z.namelist() if n.lower().endswith('.csv')]
    rel.append(f'## Anatel, produtos homologados\n\nArquivo: `{ANATEL}` ({", ".join(nomes)}), baixado em {date.today()}.\n')
    linhas = []
    for n in nomes:
        txt = z.read(n).decode('utf-8-sig', errors='replace')
        sep = ';' if txt[:2000].count(';') > txt[:2000].count(',') else ','
        rd = csv.DictReader(io.StringIO(txt), delimiter=sep)
        linhas += list(rd)
        rel.append(f'- `{n}`: colunas {", ".join(rd.fieldnames or [])}')
    cab = list(linhas[0].keys()) if linhas else []
    c_tipo = coluna(cab, 'tipo do produto', 'tipo produto', 'tipo')
    c_fab = coluna(cab, 'nome do fabricante', 'fabricante')
    c_mod = coluna(cab, 'modelo')
    c_com = coluna(cab, 'nome comercial', 'comercial')
    c_hom = coluna(cab, 'numero de homologacao', 'homologacao', 'certificado')
    c_data = coluna(cab, 'data da homologacao', 'data homologacao', 'data')
    rel.append(f'\nColunas usadas: tipo={c_tipo}, fabricante={c_fab}, modelo={c_mod}, nome comercial={c_com}, homologação={c_hom}, data={c_data}.\n')
    tipos = Counter(norm(l.get(c_tipo)) for l in linhas)
    rel.append('Tipos de produto mais frequentes (para conferir o filtro):\n\n| Tipo | Registros |\n| --- | --- |')
    rel += [f'| {t} | {n} |' for t, n in tipos.most_common(40)]
    c_sit = coluna(cab, 'situacao do certificado')
    for cat, regra in TIPOS.items():
        def ok(l):
            if norm(l.get(c_tipo)) not in regra['tipos']:
                return False
            if regra.get('nome') and not regra['nome'].search(norm(f"{l.get(c_com) or ''} {l.get(c_mod) or ''}")):
                return False
            dt = str(l.get(c_data) or '')
            ano = (re.findall(r'(20\d\d)', dt) or ['0'])[0]
            return ano >= DESDE and 'cancel' not in norm(l.get(c_sit))
        sel = [l for l in linhas if ok(l)]
        vist, regs = set(), []
        for l in sel:
            fab, mod = (l.get(c_fab) or '').strip(), (l.get(c_mod) or '').strip()
            k = (norm(fab), norm(mod))
            if not mod or k in vist:
                continue
            vist.add(k)
            regs.append({'fabricante': fab, 'modelo': mod, 'nome_comercial': (l.get(c_com) or '').strip() or None,
                         'homologacao': (l.get(c_hom) or '').strip() or None, 'data': (l.get(c_data) or '').strip() or None,
                         'tipo': (l.get(c_tipo) or '').strip()})
        json.dump({'fonte': 'Anatel, produtos homologados (dados abertos)', 'url': ANATEL, 'coletado_em': str(date.today()), 'registros': regs},
                  open(f'{OUT}/anatel-{cat}.json', 'w'), ensure_ascii=False, indent=0)
        alvo = MARCAS_CEL if cat == 'celulares' else MARCAS_REL
        fabs = Counter(norm(r['fabricante']).split(' ')[0] for r in regs)
        rel.append(f'\n### {cat}: {len(regs)} modelos distintos ({len(sel)} registros)\n\n| Fabricante (1ª palavra) | Modelos | Com nome comercial |\n| --- | --- | --- |')
        for f, n in fabs.most_common(30):
            nc = sum(1 for r in regs if norm(r['fabricante']).split(' ')[0] == f and r['nome_comercial'])
            rel.append(f'| {f}{" ★" if f in alvo else ""} | {n} | {nc} |')
        ex = [r for r in regs if r['nome_comercial']][:15]
        rel.append('\nExemplos: ' + '; '.join(f"{r['fabricante']} {r['modelo']} = {r['nome_comercial']}" for r in ex))


def off(rel):
    rel.append('\n## Open Food Facts (creatina e whey protein vendidos no Brasil)\n')
    for cat, termos in {'creatina': ['creatina', 'creatine'], 'whey': ['whey']}.items():
        vist, regs = set(), []
        for t in termos:
            for pg in range(1, 6):
                q = urllib.parse.urlencode({'search_terms': t, 'tagtype_0': 'countries', 'tag_contains_0': 'contains', 'tag_0': 'brazil',
                                            'json': 1, 'page_size': 100, 'page': pg,
                                            'fields': 'code,product_name,brands,quantity,serving_size,nutriments,image_front_url,image_nutrition_url,last_modified_t,ingredients_text,categories_tags'})
                try:
                    d = json.loads(get(f'{OFF}?{q}'))
                except Exception as e:  # noqa: BLE001
                    rel.append(f'- falha na busca "{t}" pág. {pg}: {e}')
                    break
                ps = d.get('products', [])
                for p in ps:
                    if p.get('code') in vist:
                        continue
                    vist.add(p.get('code'))
                    nu = p.get('nutriments') or {}
                    regs.append({'gtin': p.get('code'), 'nome': p.get('product_name'), 'marca': p.get('brands'), 'quantidade': p.get('quantity'),
                                 'porcao': p.get('serving_size'), 'proteina_100g': nu.get('proteins_100g'), 'proteina_porcao': nu.get('proteins_serving'),
                                 'foto': p.get('image_front_url'), 'foto_tabela': p.get('image_nutrition_url'), 'ingredientes': p.get('ingredients_text'),
                                 'atualizado': p.get('last_modified_t'), 'url': f"https://world.openfoodfacts.org/product/{p.get('code')}"})
                time.sleep(7)  # limite da API de busca: 10 por minuto
                if len(ps) < 100:
                    break
        # só suplementos de fato: creatina com o termo no nome; whey em pó com proteína declarada >= 50 g/100 g
        if cat == 'creatina':
            regs = [r for r in regs if re.search(r'creatin', norm(r['nome']))]
        else:
            regs = [r for r in regs if isinstance(r['proteina_100g'], (int, float)) and r['proteina_100g'] >= 50]
        comp = [r for r in regs if r['quantidade'] and r['porcao'] and r['foto']]
        json.dump({'fonte': 'Open Food Facts', 'licenca': 'ODbL (dados), CC BY-SA (fotos)', 'coletado_em': str(date.today()), 'registros': regs},
                  open(f'{OUT}/off-{cat}.json', 'w'), ensure_ascii=False, indent=0)
        marcas = Counter(norm(r['marca'] or '?') for r in regs)
        rel.append(f'### {cat}: {len(regs)} produtos; {len(comp)} com quantidade, porção e foto\n')
        rel.append('Marcas: ' + ', '.join(f'{m} ({n})' for m, n in marcas.most_common(25)) + '\n')


def main():
    os.makedirs(OUT, exist_ok=True)
    rel = [f'# Perfil dos catálogos de fontes abertas\n\nGerado em {date.today()} por `scripts/catalogos.py`. Nada daqui é publicado sem revisão e sem a regra de qualidade da categoria.\n']
    ok = True
    for f in (anatel, off):
        try:
            f(rel)
        except Exception as e:  # noqa: BLE001
            ok = False
            rel.append(f'\n**Falha em {f.__name__}:** {e}\n')
    open('ops/catalogos-perfil.md', 'w').write('\n'.join(rel) + '\n')
    print('\n'.join(rel)[:6000])
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
