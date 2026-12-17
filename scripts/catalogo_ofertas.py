"""Catálogo a partir das ofertas das lojas parceiras, para categorias que não dependem do Inmetro.

Lê data/ofertas/ofertas.json e grava data/produtos/<categoria>.json com um produto por EAN (ou marca + modelo),
com a origem rastreada. Só entram ofertas com marca e código de modelo identificáveis. As categorias do Inmetro
não são tocadas aqui: nelas a oferta é casada com produtos existentes no build.
A publicação de cada categoria continua dependendo do quality gate e de uma metodologia própria.
"""
import json, pathlib, re, collections
INMETRO = {"televisores", "geladeiras", "lavadoras", "ar-condicionado", "micro-ondas"}
arq = pathlib.Path("data/ofertas/ofertas.json")
if not arq.exists():
    print("sem ofertas"); raise SystemExit(0)
dados = json.loads(arq.read_text())
porcat = collections.defaultdict(dict)
for o in dados["ofertas"]:
    c = o.get("categoria")
    if not c or c in INMETRO or not o["marca"] or len(o["modelo"]) < 4: continue
    chave = o["ean"] or re.sub(r"[^A-Z0-9]", "", o["marca"].upper()) + ":" + o["modelo"]
    p = porcat[c].setdefault(chave, {"marca": o["marca"].strip().title() if o["marca"].isupper() and len(o["marca"]) > 3 else o["marca"].strip(),
                                    "modelo_ui": o["modelo"], "nome_loja": o["nome"], "ean": o["ean"], "imagem": o["imagem"], "lojas": set(),
                                    "fonte": {"id": "ofertas-awin", "nome": "Feeds de produtos das lojas parceiras (Awin)", "url": "https://www.awin.com/br", "coletado_em": dados["coletado_em"][:10], "metodo": "catálogo das lojas, sem verificação técnica"}})
    p["lojas"].add(o["loja"])
for c, itens in porcat.items():
    prods = [dict(p, lojas=sorted(p["lojas"])) for p in itens.values()]
    pathlib.Path("data/produtos").mkdir(parents=True, exist_ok=True)
    pathlib.Path(f"data/produtos/{c}.json").write_text(json.dumps({"categoria": c, "descricao": "Produtos vistos nos catálogos das lojas parceiras.", "produtos": prods}, ensure_ascii=False, indent=0))
    print(f"{c}: {len(prods)} produtos de {len({l for p in prods for l in p['lojas']})} lojas")
