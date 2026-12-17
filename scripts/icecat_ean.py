#!/usr/bin/env python3
"""Fichas e fotos oficiais pelo EAN das ofertas das lojas parceiras (Open Icecat, API Live).

Para cada EAN visto nos feeds (data/ofertas/ofertas.json) das categorias novas, consulta o Open Icecat
pelo GTIN. Só aceita a resposta quando o GTIN devolvido contém o EAN consultado: nunca a ficha ou a foto
de outro modelo. O produto é vendido no Brasil (está no feed de uma loja brasileira); a ficha é do fabricante.

Saída: data/icecat-ean/<categoria>.json  [{ean, marca, modelo, nome, familia, serie, imagem, galeria, specs, icecat_id}]
Cache incremental: data/icecat-ean/_tentados.json (EAN -> data da consulta sem resultado), refeito após 30 dias.
Credenciais: ICECAT_USER (segredo do GitHub). Termos: Open Icecat Fair Use Policy; exibir
"conteúdo fornecido pelo fabricante via Open Icecat, no estado em que se encontra".
Uso: python3 scripts/icecat_ean.py [--limite 900]
"""
import json, os, sys, time, datetime, urllib.parse, urllib.request, base64

USER, PASS = os.environ.get('ICECAT_USER', ''), os.environ.get('ICECAT_PASS', '')
LIMITE = int(sys.argv[sys.argv.index('--limite') + 1]) if '--limite' in sys.argv else 900
CATS = ['notebooks', 'monitores', 'fones', 'smartphones', 'tablets', 'robos-aspiradores', 'relogios-esportivos', 'cafeteiras', 'air-fryers']
OUT = 'data/icecat-ean'
HOJE = datetime.date.today().isoformat()


def req(url):
    for t in range(3):
        try:
            r = urllib.request.Request(url, headers={'User-Agent': 'QualLevar/1.0 (+https://qualevar.com.br)'})
            if USER and PASS:
                r.add_header('Authorization', 'Basic ' + base64.b64encode(f'{USER}:{PASS}'.encode()).decode())
            with urllib.request.urlopen(r, timeout=30) as f:
                return f.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code in (400, 403, 404):
                try:
                    return e.read().decode('utf-8', 'replace')
                except Exception:
                    return None
            time.sleep(2 * (t + 1))
        except Exception:
            time.sleep(2 * (t + 1))
    return None


def consulta(ean, lang):
    q = urllib.parse.urlencode({'lang': lang, 'shopname': USER or 'openicecat-live', 'GTIN': ean, 'content': 'generalinfo,featuregroups,gallery,image'})
    raw = req('https://live.icecat.biz/api?' + q)
    if not raw:
        return None
    try:
        return json.loads(raw).get('data')
    except Exception:
        return None


def normaliza(ean, d):
    gi = d.get('GeneralInfo') or {}
    gt = gi.get('GTIN') or []
    if isinstance(gt, str):
        gt = [gt]
    if not any(str(g).lstrip('0') == str(ean).lstrip('0') for g in gt):
        return None  # Icecat devolveu outro produto: descarta
    specs = {}
    for g in d.get('FeaturesGroups') or []:
        for f in g.get('Features') or []:
            nome = ((f.get('Feature') or {}).get('Name') or {}).get('Value')
            val = f.get('PresentationValue') or f.get('Value')
            if nome and val not in (None, ''):
                specs[nome] = val
    img = d.get('Image') or {}
    gal = [x.get('Pic') for x in (d.get('Gallery') or []) if x.get('Pic')][:6]
    return {
        'ean': ean,
        'icecat_id': gi.get('IcecatId'),
        'marca': gi.get('Brand'),
        'modelo': gi.get('BrandPartCode'),
        'nome': gi.get('Title') or gi.get('ProductName'),
        'familia': ((gi.get('ProductFamily') or {}).get('Value') or '').strip() or None,
        'serie': ((gi.get('ProductSeries') or {}).get('Value') or '').strip() or None,
        'categoria_icecat': ((gi.get('Category') or {}).get('Name') or {}).get('Value'),
        'imagem': img.get('HighPic') or img.get('Pic500x500') or None,
        'galeria': gal,
        'specs': specs,
        'coletado_em': HOJE,
    }


def main():
    os.makedirs(OUT, exist_ok=True)
    ofertas = json.load(open('data/ofertas/ofertas.json'))['ofertas']
    tentados_p = f'{OUT}/_tentados.json'
    tentados = json.load(open(tentados_p)) if os.path.exists(tentados_p) else {}
    limite_cache = (datetime.date.today() - datetime.timedelta(days=30)).isoformat()
    feitos, achados, resumo = 0, 0, {}
    for cat in CATS:
        arq = f'{OUT}/{cat}.json'
        atuais = {p['ean']: p for p in (json.load(open(arq)) if os.path.exists(arq) else [])}
        eans = sorted({o['ean'] for o in ofertas if o.get('categoria') == cat and o.get('ean')})
        for ean in eans:
            if ean in atuais or tentados.get(ean, '') > limite_cache:
                continue
            if feitos >= LIMITE:
                break
            feitos += 1
            p = None
            for lang in ('pt', 'en'):
                d = consulta(ean, lang)
                if d:
                    p = normaliza(ean, d)
                    if p:
                        p['idioma'] = lang
                        break
            if p:
                atuais[ean] = p
                achados += 1
                tentados.pop(ean, None)
            else:
                tentados[ean] = HOJE
            time.sleep(0.35)
        json.dump(sorted(atuais.values(), key=lambda x: x['ean']), open(arq, 'w'), ensure_ascii=False, indent=1)
        resumo[cat] = {'eans_no_feed': len(eans), 'com_ficha': len(atuais)}
    json.dump(tentados, open(tentados_p, 'w'), indent=0, sort_keys=True)
    linhas = [f'# Icecat por EAN ({HOJE})', '', f'Consultas nesta execução: {feitos}; novas fichas: {achados}.', '', '| Categoria | EANs no feed | Com ficha oficial |', '|---|---:|---:|']
    linhas += [f'| {c} | {r["eans_no_feed"]} | {r["com_ficha"]} |' for c, r in resumo.items()]
    open('ops/icecat-ean.md', 'w').write('\n'.join(linhas) + '\n')
    print('\n'.join(linhas))


# ---------- 2) Categorias novas: ficha em inglês -> formato do catálogo (reaproveita icecat.montar) ----------
# Só categorias cujo arquivo em data/produtos não é escrito pelo catálogo de ofertas (mesmo nome do feed).
# notebooks, robôs, cafeteiras e air fryers entram quando o catálogo de ofertas passar a usar outro nome de arquivo.
NOSSA = {'fones': 'fones-de-ouvido'}


def produtos_catalogo():
    sys.path.insert(0, 'scripts')
    import icecat  # mesmas regras de mapeamento e foto da coleta original
    import re
    for feed, cat in NOSSA.items():
        arq = f'{OUT}/{feed}.json'
        if not os.path.exists(arq) or cat not in icecat.MAPA:
            continue
        fichas = json.load(open(arq))
        destino = f'data/produtos/{cat}.json'
        atual = json.load(open(destino)) if os.path.exists(destino) else {}
        produtos = [p for p in (atual.get('produtos') or []) if (p.get('fonte') or {}).get('id') == 'open-icecat']
        chave = lambda p: (str(p.get('marca') or '').upper(), re.sub(r'[^A-Z0-9]', '', str(p.get('modelo_ui') or '').upper()))
        vistos = {chave(p) for p in produtos}
        novos = 0
        for f in fichas:
            if not f.get('icecat_id'):
                continue
            d = icecat.ficha(f['icecat_id'])
            if not d:
                continue
            p, _ = icecat.montar(cat, {'ean_upc': f['ean']}, d)
            p['ean'] = p.get('ean') or f['ean']
            if str(p['ean']).lstrip('0') != str(f['ean']).lstrip('0'):
                continue  # nunca associar a ficha a outro EAN
            k = chave(p)
            if not p.get('modelo_ui') or k in vistos:
                continue
            vistos.add(k); produtos.append(p); novos += 1
            time.sleep(0.2)
        json.dump({'categoria': cat, 'descricao': 'Modelos vendidos por lojas parceiras no Brasil, casados pelo EAN com a ficha oficial do fabricante no Open Icecat.',
                   'coletado_em': HOJE, 'produtos': produtos}, open(destino, 'w'), ensure_ascii=False, indent=1)
        print(f'{cat}: {len(produtos)} produtos com ficha oficial ({novos} novos)')


if __name__ == '__main__':
    main()
    if USER:
        produtos_catalogo()
